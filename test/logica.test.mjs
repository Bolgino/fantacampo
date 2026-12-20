import test from 'node:test'; import a from 'node:assert/strict'; import * as L from '../logica.js';
const base = (set = {}) => ({ lobby: { ordine: ['a', 'b', 'c'], set: { ...L.IMPOSTAZIONI, inizio: '2027-07-20', giorni: 3, rosa: 2, ...set } },
  capi: ['a', 'b', 'c'].map(id => ({ id, nome: id, squadra: id })), ragazzi: ['1', '2', '3', '4', '5', '6'].map(id => ({ id, nome: id })),
  regole: [{ id: 'x', testo: 'x', pt: -3, freq: 'campo' }, { id: 'y', testo: 'y', pt: 2, freq: 'giorno' }, { id: 'z', testo: 'z', pt: 1, freq: 'ogni' }], acquisti: [], eventi: [], formazioni: [] });
const acq = (S, pid, r, prezzo = 1) => S.acquisti.push({ id: r, pid, r, prezzo, ora: S.acquisti.length });
const ev = (S, r, regola, ora, giorno = '2027-07-20', da = 'a') => S.eventi.push({ id: 'e' + S.eventi.length, r, regola, ora, giorno, da });
test('turni a serpente', () => { const S = base(), o = []; for (let i = 1; i <= 6; i++) { const t = L.diTurno(S); o.push(t); acq(S, t, String(i)); } a.equal(o.join(''), 'abccba'); a.equal(L.diTurno(S), null); });
test('offerta massima lascia 1 credito per posto', () => { const S = base({ crediti: 100, rosa: 5 }); a.equal(L.offertaMax(S, 'a'), 96); acq(S, 'a', '1', 50); a.equal(L.offertaMax(S, 'a'), 47); });
test('il primo è chi ha l’orario minore, non chi sincronizza prima', () => { const S = base(); acq(S, 'a', '1'); acq(S, 'b', '2'); ev(S, '1', 'x', 200); ev(S, '2', 'x', 100);
  const c = Object.fromEntries(L.classifica(S).map(r => [r.id, r.tot])); a.deepEqual(c, { a: 0, b: -3, c: 0 }); S.eventi[1].annullato = true; a.equal(L.classifica(S).find(r => r.id === 'a').tot, -3); });
test('primo del giorno riparte ogni giorno', () => { const S = base(); acq(S, 'a', '1'); ev(S, '1', 'y', 1); ev(S, '1', 'y', 2); ev(S, '1', 'y', 3, '2027-07-21'); a.equal(L.classifica(S)[0].tot, 4); });
test('formazione: titolari, capitano doppio, resta valida nei giorni dopo', () => { const S = base({ formazione: true, titolari: 1 }); acq(S, 'a', '1'); acq(S, 'a', '2');
  ev(S, '1', 'z', 1); ev(S, '2', 'z', 2); a.equal(L.classifica(S)[0].tot, 1);
  S.formazioni.push({ pid: 'a', giorno: '2027-07-21', tit: ['2'], cap: '2' }); ev(S, '2', 'z', 3, '2027-07-22'); ev(S, '1', 'z', 4, '2027-07-22'); a.equal(L.classifica(S)[0].tot, 3); });
test('blocco formazione', () => { const s = base().lobby.set; a.equal(L.giornoAperto(s, new Date('2027-07-20T08:59:00')), '2027-07-20'); a.equal(L.giornoAperto(s, new Date('2027-07-20T09:00:00')), '2027-07-21'); a.equal(L.giornoAperto(s, new Date('2027-07-22T09:00:00')), null); });
test('doppioni e cambio ora legale', () => { const S = base(); ev(S, '1', 'z', 0); ev(S, '1', 'z', 60000, '2027-07-20', 'b'); ev(S, '1', 'z', 9e6, '2027-07-20', 'b'); a.deepEqual([...L.doppioni(S)], ['e1']); a.equal(L.piuGiorni('2027-03-27', 2), '2027-03-29'); });
