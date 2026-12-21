// Server degli avvisi del Fantacampo, per Cloudflare Workers (piano gratuito).
// Manda gli avvisi ai telefoni anche con l'app chiusa (Web Push) e, ogni 5 minuti,
// il promemoria mezz'ora prima del blocco della formazione.
// Serve un archivio KV collegato con il nome ISCRITTI e un timer (cron) "*/5 * * * *".
// Le chiavi per firmare gli avvisi le crea da solo alla prima chiamata.

// Siti che possono usare questo server
const ORIGINI = ['https://bolgino.github.io', 'http://localhost:8000'];
const SOGGETTO = 'https://bolgino.github.io/fantacampo/';

const te = new TextEncoder();
const unisci = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
export const b64u = {
  da: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)),
  a: b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
};

// --- chiavi VAPID: create una volta e tenute nell'archivio
async function chiavi(env) {
  let k = await env.ISCRITTI.get('vapid', 'json');
  if (!k) {
    const c = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    k = { privata: await crypto.subtle.exportKey('jwk', c.privateKey), pubblica: b64u.a(await crypto.subtle.exportKey('raw', c.publicKey)) };
    await env.ISCRITTI.put('vapid', JSON.stringify(k));
  }
  return k;
}
async function firma(env, endpoint) {
  const k = await chiavi(env), u = new URL(endpoint);
  const testa = b64u.a(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const corpo = b64u.a(te.encode(JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SOGGETTO })));
  const chiave = await crypto.subtle.importKey('jwk', k.privata, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const f = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chiave, te.encode(testa + '.' + corpo));
  return `vapid t=${testa}.${corpo}.${b64u.a(f)}, k=${k.pubblica}`;
}

// --- cifratura del messaggio (RFC 8291, aes128gcm)
async function hkdf(sale, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sale, info }, k, n * 8));
}
export async function cifra(sub, testo) {
  const ua = b64u.da(sub.keys.p256dh), auth = b64u.da(sub.keys.auth);
  const io = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const mia = new Uint8Array(await crypto.subtle.exportKey('raw', io.publicKey));
  const sua = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const segreto = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: sua }, io.privateKey, 256));
  const ikm = await hkdf(auth, segreto, unisci(te.encode('WebPush: info\0'), ua, mia), 32);
  const sale = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sale, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sale, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, unisci(te.encode(testo), new Uint8Array([2]))));
  return unisci(sale, new Uint8Array([0, 0, 16, 0]), new Uint8Array([mia.length]), mia, cif);
}

// Manda un avviso a un telefono. Risponde false se l'iscrizione non vale più.
async function spedisci(env, sub, msg) {
  try {
    const r = await fetch(sub.endpoint, { method: 'POST', body: await cifra(sub, JSON.stringify(msg)), headers: {
      Authorization: await firma(env, sub.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high', ...(msg.tag ? { Topic: msg.tag.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) } : {}) } });
    return ![404, 410].includes(r.status);
  } catch { return true; }
}

// --- archivio: per ogni lobby un solo documento con le iscrizioni dei telefoni
const LOBBY = /^[A-Z0-9]{6}$/;
const iscritti = async (env, l) => (await env.ISCRITTI.get('sub:' + l, 'json')) || {};
async function manda(env, l, a, escludi, msg) {
  const tutti = await iscritti(env, l), via = [];
  const pids = (a || Object.keys(tutti)).filter(p => p !== escludi && tutti[p]);
  await Promise.all(pids.flatMap(p => tutti[p].map(async s => { if (!await spedisci(env, s, { ...msg, lobby: l })) via.push([p, s.endpoint]); })));
  if (via.length) { const t = await iscritti(env, l); for (const [p, e] of via) t[p] = (t[p] || []).filter(s => s.endpoint !== e); await env.ISCRITTI.put('sub:' + l, JSON.stringify(t)); }
  return pids.length;
}

// --- promemoria della formazione
export function oraLocale(fuso, ora = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ora).map(x => [x.type, x.value]));
  return { giorno: `${p.year}-${p.month}-${p.day}`, minuti: +p.hour * 60 + +p.minute };
}
const piuGiorni = (g, n) => { const d = new Date(g + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export async function promemoria(env, ora = new Date()) {
  const elenco = (await env.ISCRITTI.get('campi', 'json')) || [], mandati = [];
  for (const l of elenco) {
    const x = await env.ISCRITTI.get('lob:' + l, 'json'); if (!x || x.stato !== 'campo' || !x.formazione || !x.inizio) continue;
    const { giorno, minuti } = oraLocale(x.fuso || 'Europe/Rome', ora), [h, m] = x.blocco.split(':').map(Number), manca = h * 60 + m - minuti;
    const dentro = giorno >= x.inizio && giorno <= piuGiorni(x.inizio, (+x.giorni || 1) - 1);
    if (!dentro || manca <= 0 || manca > 30 || await env.ISCRITTI.get(`prom:${l}:${giorno}`)) continue;
    await env.ISCRITTI.put(`prom:${l}:${giorno}`, '1', { expirationTtl: 172800 });
    await manda(env, l, null, null, { titolo: x.nome, testo: `Mancano ${manca} minuti al blocco della formazione.`, tag: 'formazione' });
    mandati.push(l);
  }
  return mandati;
}

// --- richieste dall'app
const testo = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
async function rispondi(req, env) {
  const u = new URL(req.url), o = req.headers.get('Origin') || '';
  const cors = { 'Access-Control-Allow-Origin': ORIGINI.includes(o) ? o : ORIGINI[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
  const js = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (u.pathname === '/chiave') return js({ chiave: (await chiavi(env)).pubblica });
  if (req.method !== 'POST') return js({ ok: true, servizio: 'avvisi del Fantacampo' });
  if (o && !ORIGINI.includes(o)) return js({ errore: 'origine' }, 403);
  let d; try { d = await req.json(); } catch { return js({ errore: 'json' }, 400); }
  const l = d.lobby, pid = testo(d.pid, 40);
  if (!LOBBY.test(l || '')) return js({ errore: 'lobby' }, 400);

  if (u.pathname === '/iscrivi') {
    const s = d.sub; if (!pid || !s?.endpoint?.startsWith('https://') || !s.keys?.p256dh || !s.keys?.auth) return js({ errore: 'iscrizione' }, 400);
    const t = await iscritti(env, l), pulita = { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
    t[pid] = [pulita, ...(t[pid] || []).filter(x => x.endpoint !== s.endpoint)].slice(0, 5);
    await env.ISCRITTI.put('sub:' + l, JSON.stringify(t)); return js({ ok: true });
  }
  if (u.pathname === '/togli') {
    const t = await iscritti(env, l); if (t[pid]) { t[pid] = t[pid].filter(x => x.endpoint !== d.endpoint); await env.ISCRITTI.put('sub:' + l, JSON.stringify(t)); }
    return js({ ok: true });
  }
  if (u.pathname === '/lobby') {
    const x = { nome: testo(d.nome, 40), stato: testo(d.stato, 20), formazione: !!d.formazione, blocco: /^\d\d:\d\d$/.test(d.blocco) ? d.blocco : '09:00', inizio: /^\d{4}-\d\d-\d\d$/.test(d.inizio) ? d.inizio : '', giorni: Math.min(60, +d.giorni || 1), fuso: testo(d.fuso, 60) || 'Europe/Rome' };
    try { oraLocale(x.fuso); } catch { x.fuso = 'Europe/Rome'; }
    await env.ISCRITTI.put('lob:' + l, JSON.stringify(x), { expirationTtl: 90 * 86400 });
    const c = new Set((await env.ISCRITTI.get('campi', 'json')) || []), serve = x.stato === 'campo' && x.formazione;
    if (serve !== c.has(l)) { serve ? c.add(l) : c.delete(l); await env.ISCRITTI.put('campi', JSON.stringify([...c])); }
    return js({ ok: true });
  }
  if (u.pathname === '/manda') {
    const a = Array.isArray(d.a) ? d.a.map(p => testo(p, 40)).slice(0, 50) : null;
    const n = await manda(env, l, a, testo(d.escludi, 40), { titolo: testo(d.titolo, 60) || 'Fantacampo', testo: testo(d.testo, 200), tag: testo(d.tag, 40) });
    return js({ ok: true, a: n });
  }
  return js({ errore: 'percorso' }, 404);
}

export default {
  fetch: (req, env) => rispondi(req, env).catch(e => new Response(JSON.stringify({ errore: String(e) }), { status: 500 })),
  scheduled: (ev, env, ctx) => ctx.waitUntil(promemoria(env)),
};
