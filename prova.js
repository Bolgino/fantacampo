// Dati inventati per la modalità prova
import { IMPOSTAZIONI, EVENTI_BASE, giornoDi, piuGiorni } from './logica.js';
export async function creaProva(A) {
  const L = 'lobby/PROVA', ora = Date.now(), oggi = giornoDi(new Date());
  await A.svuota(L);
  const set = { ...IMPOSTAZIONI, inizio: piuGiorni(oggi, -2), giorni: 8, rosa: 4, crediti: 100, formazione: true, titolari: 3, blocco: '09:00' };
  await A.scrivi(L, { nome: 'Campo di prova', admins: { io: true }, stato: 'campo', aperta: true, ordine: ['io', 'c2', 'c3', 'c4'], set });
  await A.scrivi(L + '/accessi/io', { pid: 'io' });
  const capi = [['io', 'Tu', 'Real Tortellino'], ['c2', 'Marta', 'Atletico Picchetto'], ['c3', 'Davide', 'Dinamo Gavetta'], ['c4', 'Elena', 'Sporting Fazzoletto']];
  for (const [id, nome, squadra] of capi) await A.scrivi(`${L}/capi/${id}`, { nome, squadra });
  const nomi = ['Pietro', 'Giulia', 'Tommaso', 'Anna', 'Samuele', 'Irene', 'Nicola', 'Sofia', 'Filippo', 'Marco', 'Chiara', 'Leo', 'Bianca', 'Andrea', 'Emma', 'Luca', 'Viola', 'Giacomo'];
  const sq = ['Aquile', 'Volpi', 'Lupi'];
  for (let i = 0; i < nomi.length; i++) await A.scrivi(`${L}/ragazzi/r${i}`, { nome: nomi[i], sq: sq[i % 3], prezzo: 10 });
  for (let i = 0; i < EVENTI_BASE.length; i++) { const [testo, pt, freq] = EVENTI_BASE[i]; await A.scrivi(`${L}/regole/e${i}`, { testo, pt, freq, n: i }); }
  const prezzi = [31, 22, 18, 27, 12, 35, 9, 14, 26, 8, 19, 21, 11, 6, 24, 13];
  for (let i = 0; i < 16; i++) await A.scrivi(`${L}/acquisti/r${i}`, { r: 'r' + i, pid: capi[i % 4][0], prezzo: prezzi[i], ora: i });
  // [ragazzo, evento, giorni fa, minuti fa, capo]
  const ev = [[1, 4, 2, 90, 'c2'], [5, 11, 2, 80, 'c3'], [0, 12, 2, 70, 'io'], [8, 15, 2, 40, 'io'], [3, 6, 1, 95, 'c4'], [2, 13, 1, 70, 'c2'], [10, 16, 1, 60, 'c3'], [6, 17, 1, 50, 'c4'], [4, 15, 1, 35, 'io'], [7, 14, 1, 20, 'c2'], [12, 4, 0, 50, 'c4'], [1, 0, 0, 34, 'c3'], [9, 10, 0, 22, 'io'], [2, 11, 0, 14, 'c4'], [0, 8, 0, 6, 'c2']];
  for (let i = 0; i < ev.length; i++) { const [r, e, g, m, da] = ev[i]; await A.scrivi(`${L}/eventi/v${i}`, { r: 'r' + r, regola: 'e' + e, giorno: piuGiorni(oggi, -g), ora: ora - g * 864e5 - m * 6e4, da }); }
}
