// Regole di gioco: solo funzioni pure, nessun accesso a schermo o rete.

export const IMPOSTAZIONI = {
  inizio: '', giorni: 10,
  mercato: 'asta',        // asta | turni | budget
  crediti: 100, rosa: 5,
  segna: 'tutti',         // tutti | admin
  formazione: false, titolari: 3, capitano: true, blocco: '09:00',
  molt: {},               // giornate speciali: { '2027-07-21': 2 }
};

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
export const liberi = S => { const presi = new Set(S.acquisti.map(a => a.r)); return S.ragazzi.filter(r => !presi.has(r.id)); };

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
export const proprietario = (a, t) => { for (const h of a.storia || []) if (t < h.fino) return h.pid; return a.pid; };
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
  const R = Object.fromEntries(S.capi.map(c => [c.id, { ...c, tot: 0, oggi: 0, perR: {} }])), cache = {};
  for (const e of validi) {
    const m = molt(S, e.giorno);
    for (const a of S.acquisti) {
      if (a.r !== e.r) continue;
      const pid = proprietario(a, e.ora), c = R[pid]; if (!c) continue;
      let f = 1;
      if (formazione) { const s = cache[pid + e.giorno] ||= schierati(S, pid, e.giorno); f = s.tit.includes(e.r) ? (s.cap === e.r ? 2 : 1) : 0; }
      const p = e.pt * f * m;
      c.tot += p; c.perR[e.r] = (c.perR[e.r] || 0) + p;
      if (e.giorno === oggi) c.oggi += p;
    }
  }
  const righe = Object.values(R).sort((a, b) => b.tot - a.tot || a.squadra.localeCompare(b.squadra));
  righe.forEach((r, i) => r.pos = i && righe[i - 1].tot === r.tot ? righe[i - 1].pos : i + 1);
  return righe;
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
