// Regole di gioco: solo funzioni pure, nessun accesso a schermo o rete.

export const IMPOSTAZIONI = {
  inizio: '', giorni: 10,
  mercato: 'asta',        // asta | turni | budget
  crediti: 100, rosa: 5,
  segna: 'tutti',         // tutti | admin
  formazione: false, titolari: 3, capitano: true, blocco: '09:00',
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

// Formazione valida in un giorno: l'ultima salvata fino a quel giorno, altrimenti i primi della rosa
export function schierati(S, pid, giorno) {
  const { titolari, capitano } = S.lobby.set, rosa = rosaDi(S, pid).map(a => a.r);
  const f = S.formazioni.filter(x => x.pid === pid && x.giorno <= giorno).sort((a, b) => a.giorno < b.giorno ? 1 : -1)[0];
  if (!f) return { tit: rosa.slice(0, titolari), cap: null, auto: true };
  const tit = f.tit.filter(r => rosa.includes(r)).slice(0, titolari);
  return { tit, cap: capitano && tit.includes(f.cap) ? f.cap : null, auto: false };
}

export function classifica(S, oggi = giornoDi(new Date())) {
  const { validi } = valuta(S), { formazione } = S.lobby.set;
  const righe = S.capi.map(c => {
    const rosa = new Set(rosaDi(S, c.id).map(a => a.r)), cache = {};
    let tot = 0, og = 0; const perR = {};
    for (const e of validi) {
      if (!rosa.has(e.r)) continue;
      let f = 1;
      if (formazione) { const s = cache[e.giorno] ||= schierati(S, c.id, e.giorno); f = s.tit.includes(e.r) ? (s.cap === e.r ? 2 : 1) : 0; }
      tot += e.pt * f; perR[e.r] = (perR[e.r] || 0) + e.pt * f;
      if (e.giorno === oggi) og += e.pt * f;
    }
    return { ...c, tot, oggi: og, perR };
  }).sort((a, b) => b.tot - a.tot || a.squadra.localeCompare(b.squadra));
  righe.forEach((r, i) => r.pos = i && righe[i - 1].tot === r.tot ? righe[i - 1].pos : i + 1);
  return righe;
}

export function puntiRagazzi(S) {
  const t = {}; for (const e of valuta(S).validi) t[e.r] = (t[e.r] || 0) + e.pt;
  return S.ragazzi.map(r => ({ ...r, tot: t[r.id] || 0 })).sort((a, b) => b.tot - a.tot || a.nome.localeCompare(b.nome));
}
