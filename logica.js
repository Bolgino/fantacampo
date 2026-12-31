// Regole di gioco: solo funzioni pure, nessun accesso a schermo o rete.

export const IMPOSTAZIONI = {
  inizio: '', giorni: 10,
  mercato: 'asta',        // asta | turni | budget
  crediti: 100, rosa: 5,
  segna: 'tutti',         // tutti | admin
  formazione: false, titolari: 3, capitano: true, blocco: '09:00',
  molt: {},               // giornate speciali: { '2027-07-21': 2 }
  // giochi in più, da attivare in Impostazioni
  scambi: true, maxScambi: 0, scambiFino: '',   // 0 = senza limite, '' = per tutto il campo
  sfide: false,           // testa a testa giornalieri
  pronostici: false, ptPronostico: 3,
  proposte: false,        // eventi inventati al volo durante il campo
  nascoste: { asta: false, turni: false, budget: false },  // durante il mercato ognuno vede solo la sua squadra
  riparazione: false,     // mercato di riparazione durante il campo
  mvp: false, ptMvp: 3,   // ragazzo del giorno votato dai capi
  jolly: false,           // un jolly a testa: raddoppio o scudo
  giornata: false,        // la giornata in breve
};
// Lobby create prima dei giochi in più: valgono i valori di base
export const imp = (S, k) => S.lobby.set[k] ?? IMPOSTAZIONI[k];
// Durante il mercato, con la modalità in uso, le squadre degli altri restano nascoste?
export const nascoste = S => S.lobby.stato === 'mercato' && !!(S.lobby.set.nascoste || {})[S.lobby.set.mercato];

// freq: ogni = vale sempre, giorno = solo il primo della giornata, campo = solo il primo di tutto il campo
export const EVENTI_BASE = [
  ['si scotta prima di tutti', -3, 'campo'],
  ['chiede un cerotto prima di tutti', -1, 'campo'],
  ['si bagna gli scarponi prima di tutti', -2, 'campo'],
  ['finisce i calzini puliti prima di tutti', -2, 'campo'],
  ['è in uniforme prima di tutti', 2, 'giorno'],
  ['si addormenta prima di tutti', -1, 'giorno'],
  ['perde la borraccia', -1, 'ogni'],
  ['dimentica la gavetta', -1, 'ogni'],
  ['brucia la cena', -2, 'ogni'],
  ['arriva in ritardo all’alzabandiera', -1, 'ogni'],
  ['chiede quanto manca durante l’hike', -1, 'ogni'],
  ['lava le pentole senza che glielo chiedano', 3, 'ogni'],
  ['accende il fuoco con un solo fiammifero', 3, 'ogni'],
  ['canta un assolo al bivacco', 2, 'ogni'],
  ['fa ridere tutto il campo', 2, 'ogni'],
  ['aiuta qualcuno in difficoltà', 3, 'ogni'],
  ['vince il grande gioco', 3, 'ogni'],
  ['conquista una specialità', 5, 'ogni'],
];

const p2 = n => String(n).padStart(2, '0');
export const giornoDi = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const piuGiorni = (g, n) => { const [a, m, d] = g.split('-').map(Number); return giornoDi(new Date(a, m - 1, d + n)); };
export const giorniCampo = set => set.inizio ? Array.from({ length: Math.max(1, +set.giorni || 1) }, (_, i) => piuGiorni(set.inizio, i)) : [];
export const bloccato = (set, g, ora = new Date()) => ora >= new Date(`${g}T${set.blocco || '00:00'}:00`);
// Primo giorno la cui formazione si può ancora cambiare
export const giornoAperto = (set, ora = new Date()) => giorniCampo(set).find(g => !bloccato(set, g, ora)) || null;

export const rosaDi = (S, pid) => S.acquisti.filter(a => a.pid === pid).sort((a, b) => a.ora - b.ora);
export const speso = (S, pid) => rosaDi(S, pid).reduce((s, a) => s + (+a.prezzo || 0), 0);
export const crediti = (S, pid) => S.lobby.set.crediti - speso(S, pid);
export const liberi = S => { const presi = new Set(S.acquisti.filter(a => a.pid).map(a => a.r)); return S.ragazzi.filter(r => !presi.has(r.id)); };

// Offerta massima: resta almeno 1 credito per ogni posto ancora da riempire
export function offertaMax(S, pid) {
  const posti = S.lobby.set.rosa - rosaDi(S, pid).length;
  return posti <= 0 ? 0 : Math.max(0, crediti(S, pid) - (posti - 1));
}

// Scelta a turno "a serpente": 1-2-3, 3-2-1, 1-2-3...
export function diTurno(S) {
  const ids = S.capi.map(c => c.id);
  const ordine = [...(S.lobby.ordine || []).filter(i => ids.includes(i)), ...ids.filter(i => !(S.lobby.ordine || []).includes(i)).sort()];
  if (!ordine.length || !liberi(S).length) return null;
  const n = Object.fromEntries(ordine.map(i => [i, rosaDi(S, i).length]));
  const giro = Math.min(...Object.values(n));
  if (giro >= S.lobby.set.rosa) return null;
  return (giro % 2 ? [...ordine].reverse() : ordine).find(i => n[i] === giro);
}

// Eventi validi: gli annullati non contano. Per i "primi" vale chi ha l'orario più basso,
// anche se il suo telefono si è sincronizzato dopo.
export function valuta(S) {
  const regole = Object.fromEntries(S.regole.map(r => [r.id, r]));
  const visti = {}, validi = [], superati = new Set();
  for (const e of [...S.eventi].sort((a, b) => a.ora - b.ora || (a.id < b.id ? -1 : 1))) {
    const r = regole[e.regola];
    if (e.annullato || !r) continue;
    const k = r.freq === 'campo' ? r.id : r.freq === 'giorno' ? r.id + e.giorno : null;
    if (k && visti[k]) { superati.add(e.id); continue; }
    if (k) visti[k] = 1;
    validi.push({ ...e, pt: +r.pt, testo: r.testo });
  }
  return { validi, superati };
}

// Stesso ragazzo, stesso evento, due capi diversi entro 30 minuti
export function doppioni(S) {
  const out = new Set(), v = S.eventi.filter(e => !e.annullato).sort((a, b) => a.ora - b.ora);
  v.forEach((e, i) => { for (let j = i - 1; j >= 0 && e.ora - v[j].ora <= 18e5; j--) if (v[j].r === e.r && v[j].regola === e.regola && v[j].da !== e.da) out.add(e.id); });
  return out;
}

// Chi possiede un acquisto in un istante: dopo uno scambio i punti fatti prima restano al vecchio capo
export const proprietario = (a, t) => { if (a.dal && t < a.dal) return ''; for (const h of a.storia || []) if (t < h.fino) return h.pid; return a.pid; };
// Moltiplicatore della giornata (giornate speciali)
export const molt = (S, g) => +(S.lobby.set.molt || {})[g] || 1;
const inizioDi = g => { const [a, m, d] = g.split('-').map(Number); return new Date(a, m - 1, d).getTime(); };
export const rosaAl = (S, pid, t) => S.acquisti.filter(a => proprietario(a, t) === pid).sort((a, b) => a.ora - b.ora).map(a => a.r);
// I ragazzi di un capo in un giorno: quelli che aveva all'inizio più quelli arrivati con uno scambio
const rosaDel = (S, pid, g) => [...new Set([...rosaAl(S, pid, inizioDi(g)), ...rosaAl(S, pid, inizioDi(piuGiorni(g, 1)) - 1)])];

// Formazione valida in un giorno: l'ultima salvata fino a quel giorno, altrimenti i primi della rosa
export function schierati(S, pid, giorno) {
  const { titolari, capitano } = S.lobby.set, rosa = rosaDel(S, pid, giorno);
  const f = S.formazioni.filter(x => x.pid === pid && x.giorno <= giorno).sort((a, b) => a.giorno < b.giorno ? 1 : -1)[0];
  if (!f) return { tit: rosa.slice(0, titolari), cap: null, auto: true };
  const tit = f.tit.filter(r => rosa.includes(r)).slice(0, titolari);
  return { tit, cap: capitano && tit.includes(f.cap) ? f.cap : null, auto: false };
}

export function classifica(S, oggi = giornoDi(new Date())) {
  const { validi } = valuta(S), { formazione } = S.lobby.set;
  const R = Object.fromEntries(S.capi.map(c => [c.id, { ...c, tot: 0, oggi: 0, perR: {}, malus: 0, bonus: 0 }])), cache = {};
  const jo = imp(S, 'jolly') ? Object.fromEntries((S.jolly || []).map(j => [j.id, j])) : {};
  for (const e of validi) {
    const m = molt(S, e.giorno);
    for (const a of S.acquisti) {
      if (a.r !== e.r) continue;
      const pid = proprietario(a, e.ora), c = R[pid]; if (!c) continue;
      let f = 1;
      if (formazione) { const s = cache[pid + e.giorno] ||= schierati(S, pid, e.giorno); f = s.tit.includes(e.r) ? (s.cap === e.r ? 2 : 1) : 0; }
      let p = e.pt * f * m; const j = jo[pid];
      if (j?.tipo === 'raddoppio' && j.r === e.r && j.giorno === e.giorno) p *= 2;
      if (j?.tipo === 'scudo' && j.evento === e.id && p < 0) p = 0;
      c.tot += p; c.perR[e.r] = (c.perR[e.r] || 0) + p; if (p < 0) c.malus += p;
      if (e.giorno === oggi) c.oggi += p;
    }
  }
  // Ragazzo del giorno: punti a chi lo ha in squadra a fine giornata, quando la giornata è chiusa
  if (imp(S, 'mvp')) {
    const pt = +imp(S, 'ptMvp') || 0;
    for (const g of Object.keys(S.lobby.mvpChiusi || {})) {
      if (!S.lobby.mvpChiusi[g]) continue;
      const fine = inizioDi(piuGiorni(g, 1)) - 1;
      for (const r of mvpDel(S, g).vincitori) for (const a of S.acquisti) if (a.r === r) { const c = R[proprietario(a, fine)]; if (c) { c.tot += pt; c.bonus += pt; if (g === oggi) c.oggi += pt; } }
    }
  }
  // Pronostici azzeccati: punti in più al capo
  if (imp(S, 'pronostici')) {
    const pt = +imp(S, 'ptPronostico') || 0;
    for (const x of S.pronostici || []) { const c = R[x.pid]; if (!c || !pronosticoGiusto(validi, x)) continue; c.tot += pt; c.bonus += pt; if (x.giorno === oggi) c.oggi += pt; }
  }
  const righe = Object.values(R).sort((a, b) => b.tot - a.tot || a.squadra.localeCompare(b.squadra));
  righe.forEach((r, i) => r.pos = i && righe[i - 1].tot === r.tot ? righe[i - 1].pos : i + 1);
  return righe;
}

// Voti per il ragazzo del giorno: chi ne prende di più (anche a pari merito)
export function mvpDel(S, g) {
  const n = {}; for (const v of S.voti || []) if (v.giorno === g && v.r) n[v.r] = (n[v.r] || 0) + 1;
  const max = Math.max(0, ...Object.values(n));
  return { voti: n, max, vincitori: max ? Object.keys(n).filter(r => n[r] === max) : [], chiuso: !!(S.lobby.mvpChiusi || {})[g] };
}
// Classifica delle squadriglie dei ragazzi: i punti dei loro ragazzi, senza capi né formazioni
export function classificaSquadriglie(S, g = '') {
  const { validi } = valuta(S), sq = {}, di = Object.fromEntries(S.ragazzi.map(r => [r.id, r.sq || '']));
  for (const r of S.ragazzi) if (r.sq) sq[r.sq] ||= { sq: r.sq, tot: 0, n: 0, oggi: 0 };
  for (const r of S.ragazzi) if (r.sq) sq[r.sq].n++;
  for (const e of validi) { const q = di[e.r]; if (!q || (g && e.giorno !== g)) continue; sq[q].tot += e.pt * molt(S, e.giorno); }
  const righe = Object.values(sq).sort((a, b) => b.tot - a.tot || a.sq.localeCompare(b.sq));
  righe.forEach((r, i) => r.pos = i && righe[i - 1].tot === r.tot ? righe[i - 1].pos : i + 1);
  return righe;
}
// Eventi in ordine di uso: i più segnati prima
export function frequenti(S) {
  const n = {}; for (const e of S.eventi) if (!e.annullato) n[e.regola] = (n[e.regola] || 0) + 1;
  return S.regole.filter(r => n[r.id]).sort((a, b) => n[b.id] - n[a.id] || (+a.n || 0) - (+b.n || 0)).map(r => ({ ...r, volte: n[r.id] }));
}
// La storia di un ragazzo, giorno per giorno
export function storiaRagazzo(S, r) {
  const { validi, superati } = valuta(S), gg = {};
  for (const e of [...S.eventi].filter(e => e.r === r && !e.annullato).sort((a, b) => a.ora - b.ora)) {
    const reg = S.regole.find(x => x.id === e.regola) || {}, vale = validi.some(v => v.id === e.id);
    (gg[e.giorno] ||= []).push({ ...e, testo: reg.testo || 'evento tolto', pt: vale ? (+reg.pt || 0) * molt(S, e.giorno) : 0, vale, superato: superati.has(e.id) });
  }
  const tot = Object.values(gg).flat().reduce((s, e) => s + e.pt, 0);
  return { giorni: Object.keys(gg).sort().map(g => ({ g, eventi: gg[g], tot: gg[g].reduce((s, e) => s + e.pt, 0) })), tot, squadre: S.acquisti.filter(a => a.r === r && a.pid).map(a => a.pid) };
}
// La giornata in breve: gli eventi che hanno pesato di più, chi è salito e chi è sceso, sfide e ragazzo del giorno
export function giornata(S, g) {
  const { validi } = valuta(S), gg = giorniCampo(S.lobby.set), i = gg.indexOf(g);
  const ev = validi.filter(e => e.giorno === g).map(e => ({ ...e, p: e.pt * molt(S, e.giorno) }))
    .sort((a, b) => (!!b.nota - !!a.nota) || Math.abs(b.p) - Math.abs(a.p) || a.ora - b.ora).slice(0, 3);
  const { serie } = andamento(S, g), pos = k => { const v = S.capi.map(c => [c.id, k < 0 ? 0 : serie[c.id][k] ?? 0]).sort((a, b) => b[1] - a[1]); return Object.fromEntries(v.map(([id, x]) => [id, 1 + v.filter(y => y[1] > x).length])); };
  const ieri = pos(i - 1), ora = pos(i), salti = S.capi.map(c => ({ id: c.id, da: ieri[c.id], a: ora[c.id], d: ieri[c.id] - ora[c.id] }));
  const su = i > 0 ? salti.filter(x => x.d > 0).sort((a, b) => b.d - a.d)[0] : null, giu = i > 0 ? salti.filter(x => x.d < 0).sort((a, b) => a.d - b.d)[0] : null;
  const cl = classifica(S, g).sort((a, b) => b.oggi - a.oggi);
  return { g, eventi: ev, su: su || null, giu: giu || null, migliore: cl[0]?.oggi > 0 ? cl[0] : null, sfide: imp(S, 'sfide') ? sfideDel(S, g) : [], mvp: imp(S, 'mvp') ? mvpDel(S, g) : null, n: validi.filter(e => e.giorno === g).length };
}
// Mercato di riparazione: chi un capo può prendere al posto di uno dei suoi
export const riparabili = (S, pid) => S.lobby.set.mercato === 'budget' ? S.ragazzi.filter(r => !S.acquisti.some(a => a.pid === pid && a.r === r.id)) : liberi(S);
export const riparazioneAperta = S => S.lobby.stato === 'campo' && imp(S, 'riparazione') && !!S.lobby.riparazioneAperta;

// Il pronostico è giusto se quel ragazzo, quel giorno, ha fatto quell'evento (e l'evento vale)
export const pronosticoGiusto = (validi, x) => validi.some(e => e.giorno === x.giorno && e.r === x.r && e.regola === x.regola);

// Sfide testa a testa: ogni giorno un turno del girone all'italiana (metodo del cerchio).
// Con un numero dispari di capi, a turno uno riposa.
export function calendarioSfide(S) {
  const ids = [...(S.lobby.ordine || []).filter(id => S.capi.some(c => c.id === id)), ...S.capi.map(c => c.id).filter(id => !(S.lobby.ordine || []).includes(id)).sort()];
  if (ids.length < 2) return {};
  const n = ids.length % 2 ? [...ids, null] : ids, m = n.length, out = {};
  giorniCampo(S.lobby.set).forEach((g, k) => {
    const r = k % (m - 1), resto = n.slice(1), giro = [n[0], ...resto.slice(resto.length - r), ...resto.slice(0, resto.length - r)];
    out[g] = Array.from({ length: m / 2 }, (_, i) => [giro[i], giro[m - 1 - i]]).map(([a, b]) => a === null ? [b, null] : [a, b]);
  });
  return out;
}
// Le sfide di un giorno con i punti fatti da ciascuno quel giorno
export function sfideDel(S, g) {
  const pt = Object.fromEntries(classifica(S, g).map(c => [c.id, c.oggi]));
  return (calendarioSfide(S)[g] || []).map(([a, b]) => ({ a, b, pa: pt[a] ?? 0, pb: b ? pt[b] ?? 0 : null }));
}
// Classifica delle sfide: 3 punti la vittoria, 1 il pareggio. Contano i giorni finiti (tutti, a campo chiuso).
export function classificaSfide(S, oggi = giornoDi(new Date())) {
  const fin = S.lobby.stato === 'finito', R = Object.fromEntries(S.capi.map(c => [c.id, { ...c, v: 0, n: 0, p: 0, pt: 0, fatti: 0 }]));
  for (const g of giorniCampo(S.lobby.set).filter(g => fin || g < oggi)) for (const x of sfideDel(S, g)) {
    if (!x.b || !R[x.a] || !R[x.b]) continue;
    const [A, B] = [R[x.a], R[x.b]]; A.fatti += x.pa; B.fatti += x.pb;
    if (x.pa > x.pb) { A.v++; B.p++; A.pt += 3; } else if (x.pa < x.pb) { B.v++; A.p++; B.pt += 3; } else { A.n++; B.n++; A.pt++; B.pt++; }
  }
  const righe = Object.values(R).sort((a, b) => b.pt - a.pt || b.v - a.v || b.fatti - a.fatti || a.squadra.localeCompare(b.squadra));
  righe.forEach((r, i) => r.pos = i && righe[i - 1].pt === r.pt && righe[i - 1].v === r.v && righe[i - 1].fatti === r.fatti ? righe[i - 1].pos : i + 1);
  return righe;
}

// Premi di fine campo, calcolati dai dati
export function premi(S) {
  const { validi } = valuta(S), cl = classifica(S), out = [], st = statistiche(S);
  const sf = cl.filter(c => c.malus < 0).sort((a, b) => a.malus - b.malus)[0];
  if (sf) out.push({ id: 'sfortuna', titolo: 'Squadra più sfortunata', chi: sf.squadra, perche: `${-sf.malus} punti di malus` });
  if (st.perCapo[0]?.n) out.push({ id: 'attivo', titolo: 'Capo più attivo', chi: st.perCapo[0].nome, perche: `${st.perCapo[0].n} event${st.perCapo[0].n === 1 ? 'o segnato' : 'i segnati'}` });
  const giorni = {}, somma = {}, neg = {};
  for (const e of validi) { const p = e.pt * molt(S, e.giorno); somma[e.r] = (somma[e.r] || 0) + p; if (p > 0) (giorni[e.r] ||= new Set()).add(e.giorno); if (p < 0) neg[e.r] = (neg[e.r] || 0) + p; }
  const rg = id => S.ragazzi.find(r => r.id === id);
  const co = Object.entries(giorni).filter(([r]) => rg(r)).sort((a, b) => b[1].size - a[1].size || (somma[b[0]] || 0) - (somma[a[0]] || 0))[0];
  if (co && co[1].size > 1) out.push({ id: 'costante', titolo: 'Ragazzo più costante', chi: rg(co[0]).nome, perche: `punti in ${co[1].size} giorni diversi` });
  const pa = Object.entries(neg).filter(([r]) => rg(r)).sort((a, b) => a[1] - b[1])[0];
  if (pa) out.push({ id: 'pasticcione', titolo: 'Ragazzo più pasticcione', chi: rg(pa[0]).nome, perche: `${-pa[1]} punti di malus` });
  if (imp(S, 'pronostici')) {
    const giusti = {}; for (const x of S.pronostici || []) if (pronosticoGiusto(validi, x)) giusti[x.pid] = (giusti[x.pid] || 0) + 1;
    const pr = Object.entries(giusti).sort((a, b) => b[1] - a[1])[0], c = pr && S.capi.find(c => c.id === pr[0]);
    if (c) out.push({ id: 'profeta', titolo: 'Re dei pronostici', chi: c.nome, perche: `${pr[1]} pronostic${pr[1] === 1 ? 'o' : 'i'} azzeccat${pr[1] === 1 ? 'o' : 'i'}` });
  }
  if (imp(S, 'sfide')) { const t = classificaSfide(S)[0]; if (t?.v) out.push({ id: 'sfide', titolo: 'Imbattibile nelle sfide', chi: t.squadra, perche: `${t.v} sfid${t.v === 1 ? 'a vinta' : 'e vinte'}` }); }
  return out;
}

// Riassunto di un campo chiuso, per l'albo d'oro
export function riassunto(S, fine = giornoDi(new Date())) {
  const cl = classifica(S), pr = S.ragazzi.length ? puntiRagazzi(S).slice(0, 3) : [];
  return { nome: S.lobby.nome, inizio: S.lobby.set.inizio || '', fine, classifica: cl.slice(0, 3).map(c => ({ squadra: c.squadra, nome: c.nome, tot: c.tot, pos: c.pos })),
    podio: pr.map(r => ({ nome: r.nome, sq: r.sq || '', tot: r.tot })), premi: premi(S).map(({ titolo, chi, perche }) => ({ titolo, chi, perche })) };
}

// Quanti scambi ha già fatto un capo, e se ne può fare ancora
export const scambiFatti = (S, pid) => (S.scambi || []).filter(x => x.stato === 'accettato' && (x.da === pid || x.a === pid)).length;
export function puoScambiare(S, pid, oggi = giornoDi(new Date())) {
  if (S.lobby.stato !== 'campo' || !imp(S, 'scambi')) return false;
  const fino = imp(S, 'scambiFino'), max = +imp(S, 'maxScambi') || 0;
  return (!fino || oggi <= fino) && (!max || scambiFatti(S, pid) < max);
}

// Classifica di un solo giorno
export function classificaDel(S, g) {
  const righe = classifica(S, g).map(c => ({ ...c, tot: c.oggi })).sort((a, b) => b.tot - a.tot || a.squadra.localeCompare(b.squadra));
  righe.forEach((r, i) => r.pos = i && righe[i - 1].tot === r.tot ? righe[i - 1].pos : i + 1);
  return righe;
}

// Punti accumulati da ogni squadra giorno per giorno
export function andamento(S, fino = giornoDi(new Date())) {
  const giorni = giorniCampo(S.lobby.set).filter(g => g <= fino), serie = Object.fromEntries(S.capi.map(c => [c.id, []]));
  for (const g of giorni) for (const c of classifica(S, g)) { const s = serie[c.id]; s.push((s.at(-1) || 0) + c.oggi); }
  return { giorni, serie };
}

// Chi segna di più e quali eventi capitano più spesso
export function statistiche(S) {
  const { validi } = valuta(S), perCapo = {}, perEvento = {};
  for (const e of S.eventi) if (!e.annullato) perCapo[e.da] = (perCapo[e.da] || 0) + 1;
  for (const e of validi) perEvento[e.regola] = (perEvento[e.regola] || 0) + 1;
  return {
    perCapo: S.capi.map(c => ({ ...c, n: perCapo[c.id] || 0 })).sort((a, b) => b.n - a.n),
    perEvento: S.regole.map(r => ({ ...r, n: perEvento[r.id] || 0 })).filter(r => r.n).sort((a, b) => b.n - a.n),
    totale: validi.length,
  };
}

// Uno scambio si può fare se i due ragazzi sono ancora dei due capi
export function scambioValido(S, sc) {
  const x = S.acquisti.find(a => a.id === sc.dai), y = S.acquisti.find(a => a.id === sc.ricevi);
  return !!x && !!y && x.pid === sc.da && y.pid === sc.a && sc.da !== sc.a;
}
// I due acquisti dopo lo scambio, con la storia dei proprietari
export function dopoScambio(S, sc, k, ora) {
  return [[sc.dai, sc.a], [sc.ricevi, sc.da]].map(([id, a]) => {
    const x = S.acquisti.find(q => q.id === id);
    return [id, { pid: a, storia: [...(x.storia || []), { pid: x.pid, fino: ora }], scambi: [...(x.scambi || []), k] }];
  });
}

export function puntiRagazzi(S) {
  const t = {}; for (const e of valuta(S).validi) t[e.r] = (t[e.r] || 0) + e.pt * molt(S, e.giorno);
  return S.ragazzi.map(r => ({ ...r, tot: t[r.id] || 0 })).sort((a, b) => b.tot - a.tot || a.nome.localeCompare(b.nome));
}
