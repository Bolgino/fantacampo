import * as L from './logica.js';
import { locale, remoto, condivisa, configRotta } from './archivio.js';
import { scena, logo, fazzolettone, guidone, coloriDi, icona, COLORI } from './disegni.js';

const $ = s => document.querySelector(s), app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const segno = n => `<span class="toppa ${n > 0 ? 'su' : n < 0 ? 'giu' : ''}">${n > 0 ? '+' : n < 0 ? '−' : ''}${String(Math.abs(n)).replace('.', ',')}</span>`;
const pti = n => String(n).replace('-', '−').replace('.', ',');
const data = (g, o = { weekday: 'long', day: 'numeric', month: 'long' }) => { const [a, m, d] = g.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('it-IT', o); };
const oraDi = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const FREQ = { ogni: 'Vale ogni volta', giorno: 'Solo il primo di ogni giorno', campo: 'Solo il primo del campo' };
const MERCATO = { asta: 'Asta con crediti', turni: 'Scelta a turno', budget: 'Budget libero' };
const COLL = ['capi', 'ragazzi', 'regole', 'acquisti', 'eventi', 'formazioni', 'lotto', 'scambi', 'proposte', 'pronostici', 'voti', 'jolly', 'riparazioni'];
const MOLT = { 1: 'normale', 2: 'punti doppi', 3: 'punti tripli', 0.5: 'punti dimezzati' };
// Nomi di squadra suggeriti dal dado
const NOMI = ['Gli Umpa Lumpa del Bivacco', 'Biglietto d’Oro', 'Fondente al 70%', 'Gavetta di Cioccolata', 'Cioccolata da Hike', 'Le Barrette d’Emergenza', 'Si Scioglie al Primo Sole', 'Il Fiume di Cioccolato', 'I Lupi della Brace', 'Pentole Lucide', 'Scarponi Bagnati', 'Tenda Storta', 'Nodo Piano', 'Cambusa Segreta', 'Bussola Impazzita', 'Gli Spaccalegna', 'Sentiero Sbagliato', 'Borraccia Vuota', 'Zaino Pesante', 'La Pattuglia del Fischietto', 'Fuoco di Bivacco', 'I Ritardatari dell’Alzabandiera'];
const dado = () => '<button type="button" class="dado" data-dado aria-label="Suggerisci un nome">🎲</button>';
const conDado = input => `<span class="condado">${input}${dado()}</span>`;
const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', casuale = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => abc[x % 32]).join('');

// Novità: se su questo telefono l'ultima versione usata è più vecchia, un riquadro spiega cosa c'è di nuovo.
// A ogni aggiornamento con novità da raccontare: aumenta VERSIONE e aggiungi una voce in cima a NOVITA.
const VERSIONE = 7;
const NOVITA = [
  { v: 7, titolo: 'Più veloce da usare, e nuovi giochi', voci: [
    'In Segna: ricerca dei ragazzi e degli eventi, e gli eventi più usati in cima.',
    'Tocca il nome di un ragazzo per vedere la sua scheda: tutto quello che ha combinato, giorno per giorno.',
    'In Classifica c’è anche la classifica delle squadriglie, da raccontare ai ragazzi.',
    'Nuovi giochi da accendere in Impostazioni: ragazzo del giorno, jolly, mercato di riparazione, la giornata in breve.',
    'Copia di sicurezza: chi gestisce scarica tutti i dati dalla scheda Lobby e li ricarica dalla schermata iniziale.'] },
  { v: 6, titolo: 'Archivio dei campi', voci: ['I campi chiusi passano nell’archivio, in fondo alla schermata iniziale, e non stanno più tra le lobby in corso.', 'Per tornare alle tue lobby tocca “‹ Le tue lobby” in alto a sinistra, o il tasto in fondo alla scheda Lobby.', 'L’app riapre da sola l’ultima lobby solo durante il mercato o il campo.'] },
  { v: 5, titolo: 'Squadre segrete durante il mercato', voci: ['Chi gestisce può nascondere le squadre degli altri mentre si fanno, per ogni modalità (asta, turni, budget): si scoprono quando inizia il campo. Si sceglie in Impostazioni, sotto Squadre.'] },
  { v: 4, titolo: 'Nuovi giochi e un’app più chiara', voci: [
    'Sfide testa a testa: ogni giorno i capi si sfidano a coppie, con la loro classifica (da accendere in Impostazioni).',
    'Pronostico del giorno: la mattina indovini chi combinerà cosa e, se succede, prendi punti (da accendere in Impostazioni).',
    'Eventi al volo: durante il campo si propone un evento nuovo da Segna e chi gestisce lo approva (da accendere in Impostazioni).',
    'Scambi più facili: in Squadre c’è “Proponi uno scambio”, e chi gestisce può limitarli o spegnerli.',
    'Premi di fine campo e albo d’oro con i campi già chiusi.',
    'Pallini sulle schede quando c’è qualcosa da guardare, “Come si gioca” in Lobby e la lista dei passi per partire.'] },
  { v: 3, titolo: 'Avvisi anche con l’app chiusa', voci: ['Rilanci, turni, scambi, inizio del campo e promemoria della formazione arrivano anche con il Fantacampo chiuso. Si attivano da Lobby.'] },
  { v: 2, titolo: 'Tante novità per il campo', voci: [
    'Codice di rientro per passare a un altro telefono.', 'Scambi di ragazzi tra capi durante il campo.', 'Giornate speciali con punti doppi.',
    'Note sugli eventi, squadriglie intere in un tocco, annulla l’ultimo evento.', 'Statistiche, podio dei ragazzi e immagine della classifica da condividere.'] },
];
const VER = 'fantacampo-versione';
// Chi non ha mai salvato la versione ma ha già delle lobby usava una versione vecchia (prima della 2 non c'era il riquadro)
const vistaPrima = (() => { try { const v = +localStorage.getItem(VER); if (v) return v; return localStorage.getItem('fantacampo-lobby') ? 1 : VERSIONE; } catch { return VERSIONE; } })();
let novitaChiuse = vistaPrima >= VERSIONE;
if (novitaChiuse) try { localStorage.setItem(VER, VERSIONE); } catch {}
const daRaccontare = () => NOVITA.filter(n => n.v > vistaPrima);
function bannerNovita() {
  if (novitaChiuse) return '';
  const n = daRaccontare(); if (!n.length) return '';
  return `<section class="novita" role="status"><h2>Novità nel Fantacampo</h2><p><b>${esc(n[0].titolo)}</b></p><ul>${n[0].voci.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <div class="fila"><button class="pieno" data-a="novitaok">Ho capito</button>${n.length > 1 || n[0].voci.length > 3 ? '<button data-a="novitatutte">Tutte le novità</button>' : ''}</div></section>`;
}
const mem = { get: () => { try { return (JSON.parse(localStorage.getItem('fantacampo-lobby')) || []).filter(x => x.codice !== 'PROVA'); } catch { return []; } }, set: v => { try { localStorage.setItem('fantacampo-lobby', JSON.stringify(v)); } catch {} } };
let A = null, S = null, stop = [], ui = { vista: 'inizio', sel: [] };

/* ---------- utilità ---------- */
let tAvv;
function avviso(testo, annulla, male) {
  const a = $('#avviso'); a.className = 'on' + (male ? ' male' : ''); a.innerHTML = `<span>${esc(testo)}</span>`;
  if (annulla) { const b = document.createElement('button'); b.textContent = 'Annulla'; b.onclick = () => { annulla(); a.className = ''; }; a.append(b); }
  clearTimeout(tAvv); tAvv = setTimeout(() => a.className = '', annulla ? 7000 : 4000);
}
const errore = t => avviso(t, null, true);
// Avvisi di sistema. Con il server su Cloudflare (server-avvisi.js) arrivano anche ad app chiusa:
// li fa partire il telefono di chi compie l'azione. Senza server, li calcola l'app finché è aperta o in sottofondo.
let SERVER = ''; try { SERVER = String((await import('./server-avvisi.js')).default || '').replace(/\/$/, ''); } catch {}
const AVV = 'fantacampo-avvisi', PUSH = 'fantacampo-push';
const avvisiPossibili = () => 'Notification' in window;
const avvisiAttivi = () => avvisiPossibili() && Notification.permission === 'granted' && localStorage.getItem(AVV) === '1';
const pushPossibile = () => !!SERVER && 'serviceWorker' in navigator && 'PushManager' in window;
const pushAttivo = () => avvisiAttivi() && localStorage.getItem(PUSH) === '1';
// Testo semplice e non JSON: così il browser non chiede il permesso prima (con keepalive Chrome non lo permetterebbe)
const alServer = (via, dati) => SERVER && A?.tipo === 'condivisa' ? fetch(SERVER + via, { method: 'POST', body: JSON.stringify(dati), keepalive: true }).then(r => r.ok ? r.json() : Promise.reject(Error('server ' + r.status))) : Promise.resolve(null);
// Avvisa altri capi (tutti se a è vuoto). Senza rete non parte: non è grave.
const avvisa = (a, testo, tag) => { if (S) alServer('/manda', { lobby: S.codice, a, escludi: S.pid, titolo: S.lobby.nome, testo, tag }).catch(() => {}); };
const registrazione = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(Error('service worker')), 8000))]);
async function iscriviti() {
  const reg = await registrazione(), { chiave } = await (await fetch(SERVER + '/chiave')).json();
  const b = Uint8Array.from(atob(chiave.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - chiave.length % 4) % 4)), c => c.charCodeAt(0));
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b });
  await alServer('/iscrivi', { lobby: S.codice, pid: S.pid, sub: sub.toJSON() });
  localStorage.setItem(PUSH, '1');
}
// Ogni lobby aperta con gli avvisi attivi si iscrive al server, una volta per sessione (anche chi li aveva attivati prima che ci fosse il server)
const iscritte = new Set();
function iscriviLobby() { if (!avvisiAttivi() || !pushPossibile() || A.tipo !== 'condivisa' || iscritte.has(S.codice + S.pid)) return; iscritte.add(S.codice + S.pid); iscriviti().catch(() => iscritte.delete(S.codice + S.pid)); }
// Chi gestisce dice al server orari e date, per il promemoria della formazione
function sincronizza() {
  if (!SERVER || A.tipo !== 'condivisa' || !admin()) return;
  const l = S.lobby, x = { lobby: S.codice, nome: l.nome, stato: l.stato, formazione: !!l.set.formazione, blocco: l.set.blocco, inizio: l.set.inizio, giorni: l.set.giorni, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone };
  const k = 'fantacampo-sync-' + S.codice, j = JSON.stringify(x); if (localStorage.getItem(k) === j) return;
  alServer('/lobby', x).then(() => localStorage.setItem(k, j)).catch(() => {});
}
function notifica(titolo, testo, tag) {
  if (!avvisiAttivi() || !document.hidden || pushAttivo()) return;
  const o = { body: testo, tag, icon: 'icona-192.png', badge: 'icona-192.png' };
  if (navigator.serviceWorker?.controller) navigator.serviceWorker.ready.then(r => r.showNotification(titolo, o)).catch(() => {});
  else try { new Notification(titolo, o); } catch {}
}
function dialogo(html, si = 'Conferma', solo = false) {
  const d = $('#dialogo');
  d.innerHTML = `<form method="dialog">${html}<div class="fila"><button class="pieno" value="si">${esc(si)}</button>${solo ? '' : '<button value="" formnovalidate>Lascia stare</button>'}</div></form>`;
  d.returnValue = ''; d.showModal();
  return new Promise(r => d.onclose = () => r(d.returnValue === 'si' ? Object.fromEntries(new FormData(d.querySelector('form'))) : null));
}
const P = p => `lobby/${S.codice}${p ? '/' + p : ''}`;
// Non si attende l'esito: senza rete Firestore mette in coda e conferma più tardi.
function scrivi(p, v, fondi) { A.scrivi(P(p), v, fondi).catch(e => errore(/permission/.test(e.code) ? 'Modifica rifiutata: qualcuno è arrivato prima o non hai il permesso.' : 'Salvataggio non riuscito.')); }
function togli(p) { A.togli(P(p)).catch(() => errore('Non hai il permesso di togliere questa voce.')); }
const admin = () => !!S.lobby.admins[S.pid];
const host = () => !!S.lobby.host && S.lobby.host === S.pid;
const chi = () => (admin() && ui.come && S.capi.some(c => c.id === ui.come)) ? ui.come : S.pid;
const capo = p => S.capi.find(c => c.id === p) || { nome: 'capo rimosso', squadra: 'Squadra rimossa' };
const rag = r => S.ragazzi.find(x => x.id === r) || { nome: 'ragazzo tolto' };
const reg = r => S.regole.find(x => x.id === r) || { testo: 'evento tolto', pt: 0 };
const faz = (c, l) => fazzolettone(coloriDi(c, S.capi), l);
// Ogni squadriglia ha sempre lo stesso guidone
const gui = r => r.sq ? guidone([...new Set(S.ragazzi.map(x => x.sq).filter(Boolean))].sort().indexOf(r.sq)) : '';
// Giorno o notte come fuori dalla tenda: alba e tramonto calcolati per il nord Italia (45° di latitudine),
// con l'ora legale del telefono. Un quarto d'ora di crepuscolo prima del buio e dopo l'alba.
const notte = (t = new Date()) => {
  const g = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 864e5), dec = -23.44 * Math.cos(2 * Math.PI * (g + 10) / 365) * Math.PI / 180, lat = 45 * Math.PI / 180;
  const durata = 24 / Math.PI * Math.acos(-Math.tan(lat) * Math.tan(dec)), legale = t.getTimezoneOffset() < new Date(t.getFullYear(), 0, 1).getTimezoneOffset();
  const mezzodi = 12.2 + (legale ? 1 : 0), h = t.getHours() + t.getMinutes() / 60, crepuscolo = .25;
  return h < mezzodi - durata / 2 - crepuscolo || h > mezzodi + durata / 2 + crepuscolo;
};
// Da PC la scena si allarga e le sezioni vanno su due colonne
const pc = matchMedia('(min-width:900px)'); pc.addEventListener('change', () => disegna());
const due = (a, b, c = '') => `<div class="col ${c}"><section>${a}</section><section>${b}</section></div>`;
// Installazione: Android e PC usano il prompt del browser, iPhone ha bisogno delle istruzioni
let invito = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; disegna(); });
addEventListener('appinstalled', () => { invito = null; avviso('App installata: la trovi tra le tue app.'); disegna(); });
const installata = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installa = (testo = '') => installata() ? '' : `<div class="installa"><div><b>Installa l’app</b><small>${testo || 'Si apre come le altre app, anche senza rete.'}</small></div><button class="pieno" data-a="installa">${icona('scarica')}Installa</button></div>`;
const oggi = () => L.giornoDi(new Date());

/* ---------- apertura lobby ---------- */
async function apri(codice, dove) {
  chiudi(); A = dove === 'locale' ? locale() : await remoto();
  // Il collegamento già noto si legge dal telefono: con poca rete l'app si apre subito
  const noto = mem.get().find(x => x.codice === codice && x.uid === A.uid && x.pid);
  const acc = noto || await A.leggi(`lobby/${codice}/accessi/${A.uid}`);
  if (!acc) throw Error('Questo telefono non è più collegato alla lobby: rientra con il codice.');
  S = { codice, pid: acc.pid, lobby: null, attesa: {} }; COLL.forEach(c => S[c] = []);
  ui = { vista: null, sel: [], giorno: null };
  const ko = e => { if (S) errore('Dati non leggibili: ' + (e.code || e.message)); };
  stop.push(A.doc(P(), l => {
    if (!S) return; if (!l) { if (S.lobby) { dimentica(codice); esci(); avviso('La lobby è stata eliminata.'); } return; }
    const cambiata = S.lobby && S.lobby.stato !== l.stato; S.lobby = l;
    if (!l.host && l.admins[S.pid]) scrivi('', { host: S.pid }, true); // lobby create prima dell'host
    if (!ui.vista || cambiata) ui.vista = schede()[0][0];
    ricorda(codice, dove, l.nome, l.stato); if (l.stato === 'finito' && l.riassunto) alboLocale.metti({ ...l.riassunto, codice, dove }); for (const x of l.albo || []) alboLocale.metti(x);
    novita(); sincronizza(); iscriviLobby(); disegna();
  }, ko));
  for (const c of COLL) stop.push(A.raccolta(P(c), (r, n) => { if (!S) return; S[c] = r; S.attesa[c] = n; novita(); disegna(); }, ko));
}
// Albo d'oro di questo telefono: i campi chiusi che ha visto, anche se la lobby poi sparisce
const alboLocale = {
  get: () => { try { return JSON.parse(localStorage.getItem('fantacampo-albo')) || []; } catch { return []; } },
  metti(x) { if (!x?.nome) return; const k = q => q.codice || q.nome + q.inizio, l = this.get().filter(q => k(q) !== k(x)); l.push(x); l.sort((a, b) => (b.fine || '') < (a.fine || '') ? -1 : 1); try { localStorage.setItem('fantacampo-albo', JSON.stringify(l.slice(0, 50))); } catch {} },
};
function chiudi() { stop.forEach(f => f()); stop = []; S = null; prec = null; }

// Confronta con l'ultimo stato visto: avvisi di sistema e scambi accettati da completare
let prec = null;
const pronto = () => S?.lobby && COLL.every(c => S.attesa[c] !== undefined);
function novita() {
  if (!pronto()) return;
  const me = S.pid, lo = S.lotto.find(x => x.id === 'corrente') || null, turno = S.lobby.stato === 'mercato' && S.lobby.set.mercato === 'turni' ? L.diTurno(S) : null;
  const ora = { stato: S.lobby.stato, lo, turno, sc: Object.fromEntries(S.scambi.map(x => [x.id, x.stato])) };
  completaScambi();
  // Campi chiusi prima che l'app salvasse il riassunto: lo calcola chi apre la lobby, e chi gestisce lo salva per tutti
  if (S.lobby.stato === 'finito' && !S.lobby.riassunto) {
    const r = L.riassunto(S, L.giorniCampo(S.lobby.set).at(-1) || oggi()); alboLocale.metti({ ...r, codice: S.codice, dove: A.tipo });
    if (admin() && !tentati.has('riassunto' + S.codice)) { tentati.add('riassunto' + S.codice); scrivi('', { riassunto: r }, true); }
  }
  // La vecchia spunta "Cambia telefono" non c'è più: chi gestisce chiude quelle rimaste aperte su capi già collegati
  if (admin() && A.tipo === 'condivisa') for (const c of S.capi) if (c.aperto && c.uid && !tentati.has('ap' + c.id) && (c.id !== S.lobby.host || host())) { tentati.add('ap' + c.id); scrivi('capi/' + c.id, { aperto: false }, true); }
  const p = prec; prec = ora; if (!p) return;
  const nome = S.lobby.nome;
  if (p.stato !== ora.stato) notifica(nome, testoStato(ora.stato), 'stato');
  if (lo && (!p.lo || p.lo.r !== lo.r)) notifica(nome, `All’asta: ${rag(lo.r).nome}.`, 'asta');
  else if (lo && p.lo?.pid === me && lo.pid && lo.pid !== me) notifica(nome, `${L.nascoste(S) ? 'Un altro capo' : capo(lo.pid).nome} ha rilanciato su ${rag(lo.r).nome}: ${lo.prezzo} crediti.`, 'asta');
  if (ora.turno === me && p.turno !== me) notifica(nome, 'Tocca a te scegliere un ragazzo.', 'turno');
  for (const x of S.scambi) {
    if (x.stato === 'proposto' && x.a === me && !p.sc[x.id]) notifica(nome, `${capo(x.da).nome} ti propone uno scambio: ${rag(acqR(x.dai)).nome} per ${rag(acqR(x.ricevi)).nome}.`, 'scambio' + x.id);
    if (x.da === me && p.sc[x.id] === 'proposto' && ['accettato', 'rifiutato'].includes(x.stato)) notifica(nome, `${capo(x.a).nome} ha ${x.stato} lo scambio.`, 'scambio' + x.id);
  }
}
const testoStato = s => ({ mercato: 'Il mercato è aperto: si fanno le squadre.', campo: 'Il campo è iniziato: si segnano i punti.', finito: 'Campo chiuso: guarda chi ha vinto.' }[s] || 'La lobby è tornata in preparazione.');
// Il nome di un ragazzo, da toccare per aprire la sua scheda
const nomeR = r => `<button class="nome" data-a="ragazzo" data-v="${esc(r)}">${esc(rag(r).nome)}</button>`;
const acqR = id => S.acquisti.find(a => a.id === id)?.r;
// Se uno scambio è accettato ma i ragazzi non si sono ancora spostati (rete caduta a metà), lo finisce chi ne fa parte
const tentati = new Set();
function completaScambi() {
  for (const x of S.scambi) {
    // Lo finisce chi ha accettato, e solo se dopo un minuto non è ancora fatto: prima ci pensano le scritture in coda
    if (x.stato !== 'accettato' || tentati.has(x.id) || x.a !== S.pid || Date.now() - (x.fine || 0) < 6e4) continue;
    const da = S.acquisti.find(a => a.id === x.dai), ri = S.acquisti.find(a => a.id === x.ricevi);
    if (!da || !ri || ((da.scambi || []).includes(x.id) && (ri.scambi || []).includes(x.id))) continue;
    tentati.add(x.id);
    for (const [id, v] of L.dopoScambio(S, x, x.id, x.fine || Date.now())) { const q = S.acquisti.find(a => a.id === id); if (!(q.scambi || []).includes(x.id)) scrivi('acquisti/' + id, v, true); }
  }
}
function esci() { chiudi(); ui = { vista: 'inizio', sel: [] }; disegna(); }
// Il colore si fissa all'ingresso, così non cambia quando arrivano altri capi
const tinta = n => { const [col1, col2] = COLORI[n % COLORI.length]; return { col1, col2 }; };
const ricorda = (codice, dove, nome, stato) => mem.set([{ codice, dove, nome, stato, uid: A.uid, pid: S.pid }, ...mem.get().filter(x => x.codice !== codice)]);
const dimentica = codice => mem.set(mem.get().filter(x => x.codice !== codice));

/* ---------- disegno ---------- */
let coda;
function disegna() { cancelAnimationFrame(coda); coda = requestAnimationFrame(ora); }
function ora() {
  // Conserva ciò che si sta scrivendo quando arrivano dati dagli altri telefoni
  const tieni = {}, att = document.activeElement, nome = ui.vista + (ui.sotto || '');
  if (app.dataset.v === nome) app.querySelectorAll('input[id],select[id],textarea[id]').forEach(e => { if (e.dataset.mosso) tieni[e.id] = e.type === 'checkbox' ? e.checked : e.value; });
  const f = app.contains(att) && att.id ? [att.id, att.selectionStart, att.selectionEnd] : null;
  const salto = app.dataset.v !== nome;
  app.innerHTML = S ? (S.lobby ? cornice() : '<p class="attesa">Pianto la tenda…</p>') : inizio();
  app.dataset.v = nome; document.body.classList.toggle('gioco', !!S?.lobby);
  for (const k in tieni) { const e = document.getElementById(k); if (e) { e.dataset.mosso = 1; if (e.type === 'checkbox') e.checked = tieni[k]; else e.value = tieni[k]; } }
  if (f) { const e = document.getElementById(f[0]); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(f[1], f[2]); } catch {} } }
  if (salto) scrollTo(0, 0);
  filtra();
}
// Ricerca nella pagina: nasconde i bottoni che non contengono le lettere scritte, senza ridisegnare
function filtra() {
  for (const box of app.querySelectorAll('[data-filtro]')) {
    const q = (document.getElementById(box.dataset.filtro)?.value || '').trim().toLowerCase(); let n = 0;
    for (const b of box.children) { const si = !q || (b.dataset.n || '').split(/\s+/).some(w => w.startsWith(q)) || (b.dataset.n || '').includes(q); b.hidden = !si; n += si; }
    const v = box.nextElementSibling; if (v?.classList.contains('vuoto')) v.hidden = n > 0;
  }
}

// Archivio personale: i campi chiusi non stanno tra le lobby in corso
function archivio(tutte) {
  // Un campo riaperto torna tra le lobby in corso e lascia l'archivio
  const fin = tutte.filter(m => m.stato === 'finito'), inCorso = new Set(tutte.filter(m => m.stato !== 'finito').map(m => m.codice)), voci = alboLocale.get().filter(x => !inCorso.has(x.codice));
  for (const m of fin) if (!voci.some(x => x.codice === m.codice)) voci.push({ nome: m.nome, codice: m.codice, dove: m.dove });
  if (!voci.length) return '';
  return `<details class="archivio" ${ui.archivio ? 'open' : ''}><summary data-a="archivioApri"><h2>Archivio dei campi <small>(${voci.length})</small></h2></summary><p class="tenue">I campi chiusi finiscono qui. Riaprendo un campo, torna tra le lobby in corso.</p>${albo(voci, true)}</details>`;
}
function inizio() {
  const tutte = mem.get(), mie = tutte.filter(m => m.stato !== 'finito'), cod = new URLSearchParams(location.search).get('l') || '';
  if (ui.entra) return entra();
  return `<main>${bannerNovita()}<div class="copertina ${notte() ? 'notte' : ''}"><div><h1 aria-label="Fantacampo">${logo(pc.matches ? 250 : 230, true)}</h1>
  <p>Ogni capo compra una squadra di ragazzi. Quello che combinano al campo fa punti.</p><p class="piccolo">Crea una lobby per il tuo campo, poi manda il codice agli altri capi.</p></div>${scena([], notte(), true, pc.matches)}</div>
  ${installa(ios ? 'Su iPhone fallo prima di entrare in una lobby.' : '')}${configRotta ? '<p class="nota male">Il file firebase-config.js non è leggibile, quindi la condivisione è spenta. Deve contenere solo “export default { … }”, senza import.</p>' : ''}
  ${due(`${mie.length ? `<h2>Le tue lobby</h2><ul class="elenco">${mie.map(m => `<li><button class="r" data-a="apri" data-v="${esc(m.codice)}" data-d="${esc(m.dove)}"><span class="c"><b>${esc(m.nome)}</b><small>codice ${esc(m.codice)}${m.dove === 'locale' ? ', solo su questo dispositivo' : ''}</small></span><span>Apri</span></button></li>`).join('')}</ul>` : ''}
  ${archivio(tutte)}${condivisa ? `<form data-f="cerca"><h2>Entra in una lobby</h2><label>Codice<input id="cod" name="cod" required maxlength="6" autocapitalize="characters" autocomplete="off" value="${esc(cod)}"></label>
  <p class="tenue">Su iPhone aggiungi prima il sito alla schermata Home ed entra da lì.</p><div class="fila"><button class="pieno">Entra</button></div></form>` : ''}`, `<form data-f="crea"><h2>Crea una lobby</h2>
  ${condivisa ? '' : '<p class="nota">La condivisione tra telefoni si attiva collegando Firebase. Per ora la lobby resta su questo telefono.</p>'}
  <label>Nome del campo<input id="cn" name="nome" required maxlength="40" placeholder="Campo estivo 2027"></label>
  <div class="due"><label>Il tuo nome<input id="ct" name="capo" required maxlength="24"></label><label>La tua squadra${conDado('<input id="cs" name="squadra" required maxlength="28">')}</label></div>
  <div class="fila"><button class="pieno">Crea lobby</button></div></form>
  <h3>Hai una copia di sicurezza?</h3><p class="tenue">Ricaricala in una lobby nuova: tornano ragazzi, squadre, eventi e punti.</p><div class="fila"><button data-a="ricarica">Ricarica da una copia</button></div>`, mie.length || condivisa ? '' : 'una')}</main>`;
}
function entra() {
  const e = ui.entra, ap = e.capi.filter(c => c.aperto);
  return `<main><div class="copertina"><div><h1>${esc(e.nome)}</h1></div>${scena([], false, true, pc.matches)}</div><div class="stretta">
  <form data-f="codice" class="riquadro"><h2>Hai un codice di rientro?</h2><p class="tenue">Se eri già in squadra e hai cambiato telefono. Lo crei dal telefono vecchio (Lobby, Modifica sul tuo nome), oppure te lo manda chi gestisce. Vale 10 minuti.</p><label>Codice<input id="rc" name="k" required maxlength="9" autocapitalize="characters" autocomplete="off" placeholder="ABCD-2345"></label><div class="fila"><button class="pieno">Rientra</button></div></form>
  ${ap.length ? `<h2>Sei già in squadra?</h2><ul class="elenco">${ap.map(c => `<li>${fazzolettone(coloriDi(c, e.capi))}<span class="c"><b>${esc(c.nome)}</b><small>${esc(c.squadra)}</small></span><button data-a="rientra" data-v="${c.id}">Sono io</button></li>`).join('')}</ul>` : '<p class="tenue">Non hai più il telefono vecchio? Chiedi a chi gestisce la lobby un codice di rientro.</p>'}
  ${e.aperta ? `<form data-f="unisci"><h2>Sei un capo nuovo?</h2><p class="tenue">Scegli il tuo nome e quello della squadra.</p><div class="due"><label>Il tuo nome<input id="un" name="capo" required maxlength="24"></label><label>La tua squadra${conDado('<input id="us" name="squadra" required maxlength="28">')}</label></div><div class="fila"><button class="pieno">Entra con una squadra nuova</button></div></form>` : '<p class="nota">Gli ingressi sono chiusi. Chiedi a chi gestisce la lobby di riaprirli.</p>'}
  <div class="fila"><button data-a="indietro">Indietro</button></div></div></main>`;
}

function schede() {
  const s = S.lobby.stato;
  if (s === 'preparazione') return [['lobby', 'Lobby'], ['ragazzi', 'Ragazzi'], ['regole', 'Eventi']];
  if (s === 'mercato') return [['mercato', 'Mercato'], ['squadre', 'Squadre'], ['regole', 'Eventi'], ['lobby', 'Lobby']];
  return [['prima', 'Classifica'], ['segna', 'Segna'], ['squadre', 'Squadre'], ['diario', 'Diario'], ['lobby', 'Lobby']];
}
const VISTE = { lobby, ragazzi, regole, mercato, squadre, prima, segna, diario, impostazioni, statistiche };
function cornice() {
  const pl = pallini();
  const n = Object.values(S.attesa).reduce((a, b) => a + (b || 0), 0), rete = navigator.onLine;
  const st = A.tipo === 'locale' ? 'solo su questo dispositivo' : n ? `<b>${n} da inviare</b>${rete ? '' : '<br>senza rete'}` : rete ? 'tutto inviato' : '<b>senza rete</b>';
  return `<header class="testata"><button data-a="esci" aria-label="Torna alle tue lobby">${logo(48)}<span class="titolo"><span class="g">Fantacampo</span><span class="indietro">‹ Le tue lobby</span></span></button><div class="stato">${esc(S.lobby.nome)}<br>${st}</div></header>
  <main>${bannerNovita()}${S.attesa.capi !== undefined && !S.capi.some(c => c.id === S.pid) ? '<p class="nota male">Non fai più parte di questa partita: puoi guardare, ma non segnare.</p>' : ''}${VISTE[ui.vista]()}</main>
  <nav aria-label="Sezioni"><div>${schede().map(([k, t]) => `<button data-a="vai" data-v="${k}" ${k === ui.vista || (k === 'lobby' && ui.vista === 'impostazioni') || (k === 'diario' && ui.vista === 'statistiche') ? 'aria-current="page"' : ''}>${icona(k)}${t}${pl[k] ? `<span class="pallino" aria-label="${pl[k]} da guardare">${pl[k]}</span>` : ''}</button>`).join('')}</div></nav>`;
}
// Quante cose aspettano il capo in ogni scheda
function pallini() {
  const me = S.pid, v = {};
  v.squadre = S.scambi.filter(x => x.stato === 'proposto' && x.a === me && L.scambioValido(S, x)).length;
  if (admin()) v.lobby = S.proposte.filter(x => x.stato === 'proposto').length;
  if (pronosticoAperto() && !mioPronostico()) v.segna = 1;
  return v;
}
const selCome = () => admin() && S.capi.length > 1 ? `<label>Agisci per<select id="come" data-c="come">${S.capi.map(c => `<option value="${c.id}" ${c.id === chi() ? 'selected' : ''}>${esc(c.squadra)} (${esc(c.nome)})</option>`).join('')}</select></label>` : '';

/* --- lobby --- */
// Cosa manca per partire: la lista dei passi per chi gestisce
function passi() {
  const l = S.lobby, s = l.set;
  const p = [[!!s.inizio, 'Imposta le date del campo', 'impostazioni'], [S.ragazzi.length > 0, `Aggiungi i ragazzi${S.ragazzi.length ? ` (${S.ragazzi.length})` : ''}`, 'ragazzi'],
    [S.regole.length > 0, `Controlla gli eventi e i punti (${S.regole.length})`, 'regole'], [S.capi.length > 1, `Fai entrare gli altri capi${S.capi.length > 1 ? ` (${S.capi.length} in gioco)` : ': manda il link di invito'}`, A.tipo === 'condivisa' ? 'invito' : '']];
  const pronti = p.slice(0, 3).every(x => x[0]);
  return `<h2>Per partire</h2><ol class="passi">${p.map(([ok, t, v]) => `<li class="${ok ? 'fatto' : ''}"><span class="spunta" aria-hidden="true">${ok ? '✓' : ''}</span><span class="c">${esc(t)}</span>${v ? `<button class="filo" data-a="${v === 'invito' ? 'copialink' : 'vai'}" data-v="${v}">${v === 'invito' ? 'Copia invito' : ok ? 'Rivedi' : 'Vai'}</button>` : ''}</li>`).join('')}
  <li class="${pronti ? 'pronto' : ''}"><span class="spunta" aria-hidden="true"></span><span class="c">${pronti ? 'Tutto pronto: apri il mercato e fate le squadre' : 'Poi apri il mercato e fate le squadre'}</span></li></ol>`;
}
function albo(lista, senzaTitolo) {
  return lista.length ? `${senzaTitolo ? '' : '<h2>Albo d’oro</h2>'}<ul class="elenco albo">${lista.map((x, i) => `<li><button class="r" data-a="albo" data-v="${i}" data-l="${esc(JSON.stringify(x))}"><span class="coppa" aria-hidden="true">🏆</span><span class="c"><b>${esc(x.nome)}</b><small>${esc(x.classifica?.[0]?.squadra || '')}${x.classifica?.[0] ? ` (${esc(x.classifica[0].nome)}), ${pti(x.classifica[0].tot)} punti` : ''}${x.fine ? ', ' + esc(new Date(x.fine).getFullYear()) : ''}</small></span><span>Vedi</span></button></li>`).join('')}</ul>` : '';
}
function lobby() {
  const l = S.lobby, s = l.set, ad = admin();
  const passo = { preparazione: ['mercato', 'Apri il mercato'], mercato: ['campo', 'Inizia il campo'], campo: ['finito', 'Chiudi il campo'], finito: ['campo', 'Riapri il campo'] }[l.stato];
  const prop = ad ? S.proposte.filter(x => x.stato === 'proposto') : [];
  return (ad && l.stato === 'preparazione' ? `<div class="stretta">${passi()}</div>` : '') + due(`${prop.length ? `<h2>Eventi proposti</h2>${propostePerGestore(prop)}` : ''}${A.tipo === 'condivisa' ? `<h2>Codice per entrare</h2><div class="g codice">${esc(S.codice)}</div><div class="fila"><button data-a="copialink">Copia link di invito</button></div>` : ''}
  ${installa('Così la apri con un tocco durante il campo.')}<h2>Capi in gioco</h2><ul class="elenco">${S.capi.map(c => `<li>${faz(c)}<span class="c"><b>${esc(c.squadra)}</b><small>${esc(c.nome)}${c.id === l.host ? ', host della lobby' : l.admins[c.id] ? ', gestisce la lobby' : ''}${c.aperto ? ', non ha ancora collegato il telefono' : ''}</small></span>${ad && (c.id !== l.host || c.id === S.pid) ? `<button class="filo" data-a="capo" data-v="${c.id}">Modifica</button>` : c.id === S.pid ? `<button class="filo" data-a="capo" data-v="${c.id}">Modifica</button>` : ''}</li>`).join('')}</ul>
  ${ad && l.stato !== 'finito' ? `<div class="fila"><button data-a="nuovocapo">Aggiungi un capo a mano</button></div>` : ''}`,
  `<h2>Regole della partita</h2>
  <ul class="elenco voci"><li><span>Squadre</span><b>${MERCATO[s.mercato]}, ${s.rosa} ragazzi</b></li>
  ${s.mercato !== 'turni' ? `<li><span>Crediti a testa</span><b>${s.crediti}</b></li>` : ''}
  <li><span>Formazione</span><b>${s.formazione ? `${s.titolari} titolari${s.capitano ? ', capitano x2' : ''}, entro le ${esc(s.blocco)}` : 'non si usa'}</b></li>
  <li><span>Segna gli eventi</span><b>${s.segna === 'tutti' ? 'ogni capo' : 'solo chi gestisce'}</b></li>
  <li><span>Campo</span><b>${s.inizio ? `dal ${data(s.inizio, { day: 'numeric', month: 'long' })}, ${s.giorni} giorni` : 'date da impostare'}</b></li>
  ${speciali().map(g => `<li><span>${esc(data(g))}</span><b>${MOLT[L.molt(S, g)]}</b></li>`).join('')}
  <li><span>Squadre degli altri durante il mercato</span><b>${(s.nascoste || {})[s.mercato] ? 'nascoste fino all’inizio del campo' : 'si vedono'}</b></li>
  <li><span>Scambi</span><b>${L.imp(S, 'scambi') ? `sì${+L.imp(S, 'maxScambi') ? `, al massimo ${L.imp(S, 'maxScambi')} a testa` : ''}${L.imp(S, 'scambiFino') ? `, fino al ${esc(data(L.imp(S, 'scambiFino'), { day: 'numeric', month: 'long' }))}` : ''}: Squadre, Proponi uno scambio` : 'no'}</b></li>
  ${L.imp(S, 'sfide') ? '<li><span>Sfide testa a testa</span><b>ogni giorno, a coppie</b></li>' : ''}
  ${L.imp(S, 'pronostici') ? `<li><span>Pronostico del giorno</span><b>${+L.imp(S, 'ptPronostico')} punti se lo azzecchi, entro le ${esc(s.blocco)}</b></li>` : ''}
  ${L.imp(S, 'proposte') ? '<li><span>Eventi al volo</span><b>si propongono da Segna</b></li>' : ''}
  ${L.imp(S, 'riparazione') ? `<li><span>Mercato di riparazione</span><b>${l.riparazioneAperta ? 'aperto ora, in Squadre' : 'lo apre chi gestisce'}</b></li>` : ''}
  ${L.imp(S, 'mvp') ? `<li><span>Ragazzo del giorno</span><b>${+L.imp(S, 'ptMvp')} punti, si vota in Segna</b></li>` : ''}
  ${L.imp(S, 'jolly') ? '<li><span>Jolly</span><b>uno a testa, in Squadre</b></li>' : ''}
  ${L.imp(S, 'giornata') ? '<li><span>La giornata in breve</span><b>in Classifica e nel Diario</b></li>' : ''}</ul>
  <div class="fila"><button data-a="guida">Come si gioca</button>${ad ? '<button data-a="vai" data-v="impostazioni">Modifica impostazioni</button>' : ''}${schede().some(x => x[0] === 'ragazzi') ? '' : '<button data-a="vai" data-v="ragazzi">Ragazzi</button>'}${schede().some(x => x[0] === 'regole') ? '' : '<button data-a="vai" data-v="regole">Eventi e punti</button>'}</div>
  ${ad ? `<h2>Avanti</h2><button class="blu largo" data-a="stato" data-v="${passo[0]}">${passo[1]}</button>${l.stato === 'mercato' ? '<h3>Hai sbagliato qualcosa?</h3><p class="tenue">Annullando il mercato si cancellano tutti gli acquisti e puoi di nuovo cambiare le regole delle squadre. Ragazzi, capi ed eventi restano.</p><div class="fila"><button data-a="stato" data-v="preparazione">Annulla il mercato</button></div>' : ''}` : l.stato === 'preparazione' ? '<p class="nota">Chi gestisce la lobby sta preparando ragazzi ed eventi. Il mercato si apre da solo su questo telefono.</p>' : ''}
  ${ad && l.stato === 'campo' && L.imp(S, 'riparazione') ? `<h3>Mercato di riparazione</h3><p class="tenue">${l.riparazioneAperta ? 'È aperto: ogni capo può lasciare un ragazzo e prenderne uno libero, una volta sola.' : 'Quando lo apri, ogni capo può lasciare un ragazzo e prenderne uno libero, una volta sola.'}</p><div class="fila"><button data-a="riparazione" data-v="${l.riparazioneAperta ? 0 : 1}">${l.riparazioneAperta ? 'Chiudi il mercato di riparazione' : 'Apri il mercato di riparazione'}</button></div>` : ''}
  ${albo([...(l.albo || [])].reverse())}
  ${ad ? '<h3>Copia di sicurezza</h3><p class="tenue">Scarica un file con tutti i dati della lobby. Se qualcosa va storto, dalla schermata iniziale lo ricarichi in una lobby nuova.</p><div class="fila"><button data-a="copiasicura">Scarica una copia</button></div>' : ''}
  ${avvisiBox()}
  ${ad ? '<h3>Prossimo campo</h3><p class="tenue">Una lobby nuova con le stesse impostazioni ed eventi, senza squadre.</p><div class="fila"><button data-a="copialobby">Nuova lobby con queste regole</button></div>' : ''}
  <div class="fila"><button data-a="esci">‹ Torna alle tue lobby</button></div>
  <div class="fila"><button class="filo" data-a="lascia">${A.tipo === 'locale' ? 'Elimina da questo dispositivo' : 'Nascondi da questo dispositivo'}</button></div>${host() && A.tipo === 'condivisa' ? '<h3>Elimina la lobby</h3><p class="tenue">Cancella la partita per tutti i capi, con ragazzi, squadre ed eventi.</p><div class="fila"><button class="rosso" data-a="elimina">Elimina per tutti</button></div>' : ''}`);
}
const speciali = () => L.giorniCampo(S.lobby.set).filter(g => L.molt(S, g) !== 1);
function avvisiBox() {
  if (!avvisiPossibili()) return `<h3>Avvisi su questo telefono</h3><p class="tenue">${ios && !installata() ? 'Su iPhone gli avvisi funzionano solo con l’app installata nella schermata Home.' : 'Questo browser non mostra avvisi.'}</p>`;
  const on = avvisiAttivi(), no = Notification.permission === 'denied';
  return `<h3>Avvisi su questo telefono</h3><p class="tenue">${on ? 'Attivi: rilanci all’asta, il tuo turno, scambi, inizio del campo e blocco della formazione.' : 'Rilanci all’asta, il tuo turno, scambi, inizio del campo e mezz’ora prima del blocco della formazione.'} ${pushPossibile() ? 'Arrivano anche con l’app chiusa.' : 'Arrivano con l’app aperta o in sottofondo, non se la chiudi del tutto.'}</p>
  <div class="fila">${no ? '<p class="giu">Gli avvisi sono bloccati nelle impostazioni del browser per questo sito.</p>' : `<button data-a="avvisi" data-v="${on ? 0 : 1}">${on ? 'Spegni gli avvisi' : 'Attiva gli avvisi'}</button>`}</div>`;
}
// Giornate speciali: si vedono solo quelle scelte, e se ne aggiunge una alla volta
function giornateSpeciali(s) {
  const gg = L.giorniCampo(s);
  if (!ui.spec) ui.spec = gg.filter(g => L.molt(S, g) !== 1).map(g => ({ k: id(), g, m: L.molt(S, g) }));
  const giorno = (r, i) => `<select id="sg_${r.k}" name="sg_${r.k}" aria-label="Giorno">${gg.map(g => `<option value="${g}" ${g === r.g ? 'selected' : ''}>${esc(data(g, { weekday: 'short', day: 'numeric', month: 'short' }))}</option>`).join('')}</select>`;
  const quanto = r => `<select id="sm_${r.k}" name="sm_${r.k}" aria-label="Punti">${Object.entries(MOLT).filter(([k]) => k !== '1').map(([k, t]) => `<option value="${k}" ${+k === r.m ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<h3>Giornate speciali</h3><p class="tenue">I punti di quel giorno valgono di più o di meno. Si può cambiare anche durante il campo.</p>
  ${ui.spec.map(r => `<div class="speciale-riga">${giorno(r)}${quanto(r)}<button type="button" class="filo" data-a="togligiorno" data-v="${r.k}" aria-label="Togli">Togli</button></div>`).join('')}
  ${ui.spec.length < gg.length ? '<div class="fila"><button type="button" data-a="aggiungigiorno">Aggiungi una giornata speciale</button></div>' : ''}`;
}
function impostazioni() {
  if (!admin()) return lobby();
  const s = S.lobby.set, st = S.lobby.stato, m = st !== 'preparazione' ? 'disabled' : '', c = ['campo', 'finito'].includes(st) ? 'disabled' : '';
  const op = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('');
  return `<form class="stretta" data-f="set"><h2>Impostazioni</h2>
  <label>Nome del campo<input id="s0" name="nome" required maxlength="40" value="${esc(S.lobby.nome)}"></label>
  <div class="due"><label>Primo giorno<input id="s1" name="inizio" type="date" required value="${esc(s.inizio)}" ${c}></label><label>Giorni<input id="s2" name="giorni" type="number" min="1" max="60" required value="${s.giorni}"></label></div>
  <h3>Squadre${m ? ' (bloccate: il mercato è già aperto)' : ''}</h3>
  <label>Come si formano<select id="s3" name="mercato" ${m}>${op({ asta: 'Asta con crediti, ogni ragazzo a un solo capo', turni: 'Scelta a turno, senza crediti', budget: 'Budget libero, un ragazzo può stare in più squadre' }, s.mercato)}</select></label>
  <div class="due"><label>Ragazzi per squadra<input id="s4" name="rosa" type="number" min="1" max="30" required value="${s.rosa}" ${m}></label><label>Crediti a testa<input id="s5" name="crediti" type="number" min="1" max="9999" required value="${s.crediti}" ${m}></label></div>
  <p class="riga-titolo">Durante il mercato ognuno vede solo la sua squadra, e le altre si scoprono quando inizia il campo:</p>
  <div class="tre">${Object.entries({ asta: 'con l’asta', turni: 'a turno', budget: 'con il budget' }).map(([k, t]) => `<label class="riga"><input id="n_${k}" name="n_${k}" type="checkbox" ${(s.nascoste || {})[k] ? 'checked' : ''}>${t}</label>`).join('')}</div>
  <h3>Formazione${c ? ' (bloccata: il campo è iniziato)' : ''}</h3>
  <label class="riga"><input id="s6" name="formazione" type="checkbox" ${s.formazione ? 'checked' : ''} ${c}>Ogni giorno si scelgono i titolari</label>
  <label class="riga"><input id="s7" name="capitano" type="checkbox" ${s.capitano ? 'checked' : ''} ${c}>Il capitano vale doppio, anche nei malus</label>
  <div class="due"><label>Titolari<input id="s8" name="titolari" type="number" min="1" max="30" required value="${s.titolari}" ${c}></label><label>Si cambia entro le<input id="s9" name="blocco" type="time" required value="${esc(s.blocco)}" ${c}></label></div>
  ${L.giorniCampo(s).length ? giornateSpeciali(s) : ''}
  <h3>Durante il campo</h3>
  <label>Chi segna gli eventi<select id="s10" name="segna">${op({ tutti: 'Ogni capo', admin: 'Solo chi gestisce la lobby' }, s.segna)}</select></label>
  <label class="riga"><input id="s11" name="aperta" type="checkbox" ${S.lobby.aperta ? 'checked' : ''}>Possono entrare nuovi capi</label>
  <h3>Giochi in più</h3><p class="tenue">Si possono accendere e spegnere anche a campo iniziato.</p>
  <label class="riga"><input id="x1" name="scambi" type="checkbox" ${L.imp(S, 'scambi') ? 'checked' : ''}>Scambi: durante il campo i capi si scambiano ragazzi</label>
  <div class="due"><label>Scambi per capo<select id="x2" name="maxScambi">${[0, 1, 2, 3, 5].map(n => `<option value="${n}" ${n === +L.imp(S, 'maxScambi') ? 'selected' : ''}>${n ? 'al massimo ' + n : 'senza limite'}</option>`).join('')}</select></label>
  <label>Scambi fino al<select id="x3" name="scambiFino"><option value="">per tutto il campo</option>${L.giorniCampo(s).map(g => `<option value="${g}" ${g === L.imp(S, 'scambiFino') ? 'selected' : ''}>${esc(data(g, { weekday: 'short', day: 'numeric', month: 'short' }))}</option>`).join('')}</select></label></div>
  <label class="riga"><input id="x4" name="sfide" type="checkbox" ${L.imp(S, 'sfide') ? 'checked' : ''}>Sfide testa a testa: ogni giorno i capi si sfidano a coppie</label>
  <label class="riga"><input id="x5" name="pronostici" type="checkbox" ${L.imp(S, 'pronostici') ? 'checked' : ''}>Pronostico del giorno: ogni mattina si indovina chi combinerà cosa</label>
  <label>Punti per un pronostico azzeccato<input id="x6" name="ptPronostico" type="number" min="1" max="20" required value="${+L.imp(S, 'ptPronostico')}"></label>
  <label class="riga"><input id="x7" name="proposte" type="checkbox" ${L.imp(S, 'proposte') ? 'checked' : ''}>Eventi al volo: durante il campo i capi propongono eventi nuovi</label>
  <label class="riga"><input id="x8" name="riparazione" type="checkbox" ${L.imp(S, 'riparazione') ? 'checked' : ''}>Mercato di riparazione: a campo iniziato, chi gestisce apre una finestra per lasciare un ragazzo e prenderne uno libero</label>
  <label class="riga"><input id="x9" name="mvp" type="checkbox" ${L.imp(S, 'mvp') ? 'checked' : ''}>Ragazzo del giorno: la sera i capi votano chi si è distinto</label>
  <label>Punti al ragazzo del giorno<input id="x10" name="ptMvp" type="number" min="1" max="20" required value="${+L.imp(S, 'ptMvp')}"></label>
  <label class="riga"><input id="x11" name="jolly" type="checkbox" ${L.imp(S, 'jolly') ? 'checked' : ''}>Jolly: ogni capo, una volta sola, raddoppia un ragazzo per un giorno o annulla un malus</label>
  <label class="riga"><input id="x12" name="giornata" type="checkbox" ${L.imp(S, 'giornata') ? 'checked' : ''}>La giornata in breve: ogni sera un riassunto da leggere al fuoco o mandare ai capi</label>
  <div class="fila"><button class="pieno">Salva impostazioni</button><button type="button" data-a="vai" data-v="lobby">Indietro</button></div></form>`;
}

/* --- ragazzi ed eventi --- */
const perNome = () => [...S.ragazzi].sort((a, b) => a.nome.localeCompare(b.nome));
function ragazzi() {
  const ad = admin(), b = S.lobby.set.mercato === 'budget';
  return due(`${ad ? `<form data-f="ragazzi"><h2>Aggiungi i ragazzi</h2><label>Uno per riga<small>Solo nome o soprannome. Dopo le virgole puoi scrivere la squadriglia e quanti crediti vale: <b>Giulia, Volpi, 12</b>. ${b ? 'Se non scrivi il valore, vale 10.' : 'Il valore conta solo con il mercato a budget libero; se non lo scrivi, vale 10.'}</small><textarea id="rr" name="t" rows="5" required></textarea></label><div class="fila"><button class="pieno">Aggiungi</button></div></form>` : ''}`, `<h2>${S.ragazzi.length} ragazzi</h2>${S.ragazzi.length ? `<ul class="elenco">${perNome().map(r => `<li>${gui(r)}<span class="c"><b>${esc(r.nome)}</b><small>${esc(r.sq)}</small></span>${b ? `<span class="num">${r.prezzo} cr</span>` : ''}${ad ? `<button class="filo" data-a="ragazzo" data-v="${r.id}">Modifica</button>` : ''}</li>`).join('')}</ul>` : '<p>Nessun ragazzo inserito.</p>'}`, ad ? 'fermo' : 'una');
}
const regoleOrd = () => [...S.regole].sort((a, b) => (a.n ?? 999) - (b.n ?? 999));
function regole() {
  const fissi = ['campo', 'finito'].includes(S.lobby.stato), mod = admin() && !fissi;
  return due(`${mod ? `<form data-f="regola"><h2>Aggiungi un evento</h2><label>Giulia…<small>Completa la frase con un verbo</small><input id="g1" name="testo" required maxlength="70" placeholder="si scotta prima di tutti"></label>
  <div class="due"><label>Punti<input id="g2" name="pt" type="number" step="0.5" min="-50" max="50" required placeholder="-3"></label><label>Quando vale<select id="g3" name="freq">${Object.entries(FREQ).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div><div class="fila"><button class="pieno">Aggiungi</button></div></form>` : `<p class="nota">${fissi ? 'Eventi e punti sono fissi per tutto il campo.' : 'Li decide chi gestisce la lobby prima che il campo inizi.'}</p>`}`, `<h2>${S.regole.length} eventi</h2><div class="regole">${regoleOrd().map(r => `<button ${mod ? `data-a="modregola" data-v="${r.id}"` : 'disabled style="opacity:1"'}><span>${esc(r.testo)}${r.freq !== 'ogni' ? `<small>${FREQ[r.freq]}</small>` : ''}</span>${segno(+r.pt)}</button>`).join('')}</div>`, mod ? 'fermo' : 'una');
}

/* --- mercato --- */
function mercato() {
  const s = S.lobby.set, me = chi(), ad = admin(), n = L.rosaDi(S, me).length, lib = L.liberi(S).sort((a, b) => a.nome.localeCompare(b.nome));
  const riga = (r, btn) => `<li>${gui(r)}<span class="c"><b>${esc(r.nome)}</b><small>${esc(r.sq)}</small></span>${btn}</li>`;
  const mio = `<p class="tenue">${esc(capo(me).squadra)}: ${n} ragazzi su ${s.rosa}${s.mercato !== 'turni' ? `, ${L.crediti(S, me)} crediti rimasti` : ''}</p>`;
  if (s.mercato === 'budget') return due(`<h2>Componi la squadra</h2>${selCome()}${mio}`, `<ul class="elenco">${perNome().map(r => {
    const ho = S.acquisti.find(a => a.pid === me && a.r === r.id), no = n >= s.rosa || r.prezzo > L.crediti(S, me);
    return riga(r, `<span class="num">${r.prezzo} cr</span>${ho ? `<button class="pieno" data-a="vendi" data-v="${ho.id}">Togli</button>` : `<button data-a="compra" data-v="${r.id}" ${no ? 'disabled' : ''}>Compra</button>`}`); }).join('')}</ul>`, 'fermo');
  if (s.mercato === 'turni') {
    const t = L.diTurno(S), posso = t && (t === S.pid || ad);
    return t ? due(`<div class="lotto"><h1>${esc(capo(t).squadra)}</h1><p class="prezzo g">${faz(capo(t), 48)}${t === S.pid ? 'Tocca a te' : 'Tocca a ' + esc(capo(t).nome)}</p><small>${L.rosaDi(S, t).length} ragazzi su ${s.rosa}</small></div>`, `<h2>${lib.length} ragazzi liberi</h2><ul class="elenco">${lib.map(r => riga(r, posso ? `<button data-a="scegli" data-v="${r.id}">Scegli</button>` : '')).join('')}</ul>`, 'fermo') : finitoMercato();
  }
  const lo = S.lotto.find(x => x.id === 'corrente'), max = L.offertaMax(S, me);
  if (!lo && (!lib.length || S.capi.every(c => L.rosaDi(S, c.id).length >= s.rosa))) return finitoMercato();
  return due(`${lo ? `<div class="lotto"><h1>${esc(rag(lo.r).nome)}</h1><p class="prezzo g">${lo.pid ? L.nascoste(S) ? lo.pid === me ? `${lo.prezzo} crediti: stai vincendo tu` : `${lo.prezzo} crediti, offerta di un altro capo` : `${faz(capo(lo.pid), 48)}${lo.prezzo} crediti, ${esc(capo(lo.pid).squadra)}` : 'Nessuna offerta'}</p><small>${esc(rag(lo.r).sq)}</small>
    <div class="fila">${[1, 5, 10].map(k => `<button class="blu" data-a="rilancia" data-v="${k}" ${lo.prezzo + k > max || lo.pid === me ? 'disabled' : ''}>+${k}</button>`).join('')}</div>
    ${ad ? `<div class="fila"><button data-a="aggiudica" ${lo.pid ? '' : 'disabled'}>Aggiudica</button><button data-a="ritira">Ritira</button></div>` : ''}</div>${selCome()}${mio}<p class="tenue">Puoi arrivare a ${max}: un credito resta da parte per ogni posto ancora vuoto.</p>`
    : `<h2>${ad ? 'Chi va all’asta?' : 'In attesa del prossimo ragazzo'}</h2>${mio}`}`, `<h3>${lib.length} ragazzi liberi</h3>${ad && !lo ? '<p class="tenue">Se fate l’asta a voce, usa “A mano” per registrare capo e prezzo.</p>' : ''}
  <ul class="elenco">${lib.map(r => riga(r, ad && !lo ? `<button class="filo" data-a="amano" data-v="${r.id}">A mano</button><button data-a="lotto" data-v="${r.id}">All’asta</button>` : '')).join('')}</ul>`, 'fermo');
}
const finitoMercato = () => `<h2>Mercato concluso</h2><p>${admin() ? 'Controlla le squadre, poi inizia il campo dalla scheda Lobby.' : 'Le squadre sono fatte. Chi gestisce la lobby darà inizio al campo.'}</p><div class="fila"><button class="pieno" data-a="vai" data-v="squadre">Vedi le squadre</button></div>`;

/* --- squadre e formazione --- */
function squadre() {
  const s = S.lobby.set, gioco = S.lobby.stato !== 'mercato', cl = L.classifica(S), me = chi(), campo = S.lobby.stato === 'campo';
  const ord = [...cl].sort((a, b) => (b.id === me) - (a.id === me)), posso = campo && S.capi.some(c => c.id === me) && L.rosaDi(S, me).length;
  const puo = posso && L.puoScambiare(S, me, oggi()) && S.capi.some(c => c.id !== me && L.rosaDi(S, c.id).length), max = +L.imp(S, 'maxScambi');
  const box = campo && L.imp(S, 'scambi') && S.capi.some(c => c.id === me) ? `<section class="riquadro scambi-box"><h2>Scambi</h2><p class="tenue">${puo ? 'Proponi a un altro capo un tuo ragazzo in cambio di uno dei suoi. Se accetta, i punti fatti finora restano a chi li ha fatti.' : max && L.scambiFatti(S, me) >= max ? `Hai già fatto ${max === 1 ? 'uno scambio' : max + ' scambi'}: è il massimo.` : L.imp(S, 'scambiFino') && oggi() > L.imp(S, 'scambiFino') ? 'Il tempo degli scambi è finito.' : 'Per scambiare servono ragazzi in entrambe le squadre.'}${max ? ` Ne hai fatti ${L.scambiFatti(S, me)} su ${max}.` : ''}</p>${puo ? '<div class="fila"><button class="pieno" data-a="nuovoscambio">Proponi uno scambio</button></div>' : ''}</section>` : '';
  const cela = L.nascoste(S) && !(admin() && ui.vediTutte);
  const notaSq = L.nascoste(S) ? `<p class="nota">Durante il mercato vedi solo la tua squadra: le altre si scoprono quando inizia il campo.${admin() ? ` <button class="filo" data-a="vediTutte">${ui.vediTutte ? 'Nascondi di nuovo' : 'Mostra tutte (solo chi gestisce)'}</button>` : ''}</p>` : '';
  const coperta = c => `<section class="coperta"><div class="sq">${faz(c, 48)}<h2>${esc(c.squadra)}</h2></div><p class="tenue">${esc(c.nome)}</p><p>${L.rosaDi(S, c.id).length} ragazz${L.rosaDi(S, c.id).length === 1 ? "o" : "i"} su ${s.rosa}</p><small>Si vedrà quando inizia il campo.</small></section>`;
  const inGioco = campo && S.capi.some(c => c.id === me) && L.rosaDi(S, me).length;
  const mioJ = (S.jolly || []).find(j => j.id === me);
  const jollyBox = inGioco && L.imp(S, 'jolly') ? `<section class="riquadro"><h2>Il tuo jolly</h2>${mioJ ? `<p>${mioJ.tipo === 'raddoppio' ? `Hai usato il <b>raddoppio</b> su ${esc(rag(mioJ.r).nome)}, ${mioJ.giorno === oggi() ? 'oggi' : esc(data(mioJ.giorno, { weekday: 'long', day: 'numeric' }))}.` : `Hai usato lo <b>scudo</b> su ${esc(rag(S.eventi.find(e => e.id === mioJ.evento)?.r).nome)}: ${esc(reg(S.eventi.find(e => e.id === mioJ.evento)?.regola).testo)}.`}</p>`
    : `<p class="tenue">Uno solo per tutto il campo. <b>Raddoppio</b>: i punti di un tuo ragazzo valgono doppio per oggi. <b>Scudo</b>: annulli un malus preso da un tuo ragazzo.</p><div class="fila"><button data-a="jolly" data-v="raddoppio">Usa il raddoppio</button><button data-a="jolly" data-v="scudo">Usa lo scudo</button></div>`}</section>` : '';
  const ripFatta = (S.riparazioni || []).find(x => x.id === me);
  const ripBox = inGioco && L.riparazioneAperta(S) ? `<section class="riquadro"><h2>Mercato di riparazione</h2>${ripFatta ? `<p>Hai lasciato ${esc(rag(ripFatta.lasciaR).nome)} e preso ${esc(rag(ripFatta.prendi).nome)}.</p>` : `<p class="tenue">È aperto: lascia uno dei tuoi ragazzi e prendine uno libero, una volta sola. I punti fatti finora restano a chi li ha fatti.</p><div class="fila"><button class="pieno" data-a="ripara">Cambia un ragazzo</button></div>`}</section>` : '';
  return `${gioco && s.formazione && campo ? formazione(me) : ''}${campo ? scambi(me) : ''}${ripBox}${jollyBox}${box}${notaSq}<div class="griglia">${ord.map(c => cela && c.id !== me ? coperta(c) : `<section><div class="sq">${faz(c, 48)}<h2>${esc(c.squadra)}</h2></div><p class="tenue">${esc(c.nome)}${s.mercato !== 'turni' ? `, ${L.crediti(S, c.id)} crediti rimasti` : ''}</p><ul class="elenco">${L.rosaDi(S, c.id).map(a => `<li>${gui(rag(a.r))}<span class="c"><b>${nomeR(a.r)}</b><small>${esc([rag(a.r).sq, s.mercato !== 'turni' && a.prezzo + ' crediti', (a.storia || []).length && 'arrivato con uno scambio'].filter(Boolean).join(', '))}</small></span>${gioco ? segno(c.perR[a.r] || 0) : ''}${admin() && !gioco ? `<button class="filo" data-a="vendi" data-v="${a.id}">Togli</button>` : ''}${posso && c.id !== me && L.puoScambiare(S, me, oggi()) ? `<button class="filo" data-a="scambia" data-v="${a.id}">Scambia</button>` : ''}</li>`).join('') || '<li>Ancora nessun ragazzo</li>'}</ul></section>`).join('')}</div>`;
}
// Proposte di scambio che riguardano il capo
function scambi(me) {
  const ap = S.scambi.filter(x => x.stato === 'proposto' && (x.a === me || x.da === me)).sort((a, b) => b.ora - a.ora);
  if (!ap.length) return '';
  return `<h2>Scambi</h2><ul class="elenco">${ap.map(x => { const ok = L.scambioValido(S, x), dai = rag(acqR(x.dai)).nome, ric = rag(acqR(x.ricevi)).nome;
    return x.a === me
      ? `<li><span class="c"><b>${esc(capo(x.da).squadra)} ti propone ${esc(dai)} per ${esc(ric)}</b><small>${ok ? 'Se accetti, i punti fatti finora restano a chi li ha fatti.' : 'Non più valido: uno dei due ragazzi ha già cambiato squadra.'}</small></span>${ok ? `<button class="pieno" data-a="accetta" data-v="${x.id}">Accetta</button>` : ''}<button data-a="rifiuta" data-v="${x.id}">Rifiuta</button></li>`
      : `<li><span class="c"><b>Hai proposto ${esc(dai)} per ${esc(ric)}</b><small>a ${esc(capo(x.a).squadra)}, in attesa${ok ? '' : '. Non più valido'}</small></span><button data-a="ritirasc" data-v="${x.id}">Ritira</button></li>`; }).join('')}</ul>`;
}
function formazione(me) {
  const s = S.lobby.set, g = L.giornoAperto(s), rosa = L.rosaDi(S, me);
  if (!g) return '<h2>Formazione</h2><p>Le formazioni sono chiuse per il resto del campo.</p>';
  if (!rosa.length) return '';
  const k = me + g; if (ui.fk !== k) { const f = L.schierati(S, me, g); ui.fk = k; ui.tit = [...f.tit]; ui.cap = f.cap; }
  const salvata = S.formazioni.some(f => f.pid === me && f.giorno <= g);
  return `<h2>Formazione di ${data(g, { weekday: 'long', day: 'numeric' })}</h2>${selCome()}<p class="tenue">Si cambia fino alle ${esc(s.blocco)} di ${g === oggi() ? 'oggi' : data(g, { weekday: 'long' })}. Resta valida anche nei giorni dopo.${salvata ? '' : ' Non hai ancora scelto: giocano i primi della rosa.'}</p>
  <h3>Titolari: ${ui.tit.length} su ${Math.min(s.titolari, rosa.length)}</h3><div class="scelte">${rosa.map(a => `<button data-a="tit" data-v="${a.r}" aria-pressed="${ui.tit.includes(a.r)}">${esc(rag(a.r).nome)}</button>`).join('')}</div>
  ${s.capitano ? `<h3>Capitano, vale doppio</h3><div class="scelte">${ui.tit.map(r => `<button data-a="cap" data-v="${r}" aria-pressed="${ui.cap === r}">${esc(rag(r).nome)}</button>`).join('')}</div>` : ''}
  <div class="fila"><button class="pieno" data-a="salvaform">Salva formazione</button></div>`;
}

/* --- campo --- */
const giocati = () => L.giorniCampo(S.lobby.set).filter(g => S.lobby.stato === 'finito' || g <= oggi());
const speciale = () => { const m = L.molt(S, oggi()); return S.lobby.stato === 'campo' && m !== 1 ? `<p class="nota speciale"><b>Giornata speciale:</b> oggi i punti valgono ${{ 2: 'doppio', 3: 'il triplo', 0.5: 'la metà' }[m] || '×' + m}.</p>` : ''; };
function prima() {
  const { validi } = L.valuta(S), u = validi.at(-1), cl = L.classifica(S), fin = S.lobby.stato === 'finito', pr = S.ragazzi.length ? L.puntiRagazzi(S) : [], nr = pr.slice(0, 5);
  const sq = u ? S.acquisti.filter(a => a.r === u.r).map(a => capo(L.proprietario(a, u.ora)).squadra) : [], v = cl.filter(c => c.pos === 1);
  const gg = giocati(), g = gg.includes(ui.clg) ? ui.clg : '', vis = g ? L.classificaDel(S, g) : cl, sf = L.imp(S, 'sfide') && S.capi.length > 1, hasq = S.ragazzi.some(r => r.sq);
  const schedeCl = [['punti', 'Capi'], sf && ['sfide', 'Sfide'], hasq && ['squadriglie', 'Squadriglie']].filter(Boolean), tipo = schedeCl.some(x => x[0] === ui.cltipo) ? ui.cltipo : 'punti';
  const selGiorno = gg.length > 1 || (gg.length && fin) ? `<label>Mostra<select id="clg" data-c="clg"><option value="">Tutto il campo</option>${[...gg].reverse().map(x => `<option value="${x}" ${x === g ? 'selected' : ''}>${x === oggi() ? 'Solo oggi' : 'Solo ' + data(x, { weekday: 'long', day: 'numeric' })}</option>`).join('')}</select></label>` : '';
  const mvpBox = L.imp(S, 'mvp') ? (() => { const x = [...gg].reverse().find(d => (S.lobby.mvpChiusi || {})[d]); if (!x) return ''; const m = L.mvpDel(S, x);
    return m.vincitori.length ? `<h2>Ragazzo del giorno</h2><ul class="elenco">${m.vincitori.map(r => `<li>${gui(rag(r))}<span class="c"><b>${nomeR(r)}</b><small>${x === oggi() ? 'oggi' : esc(data(x, { weekday: 'long', day: 'numeric' }))}, ${m.max} vot${m.max === 1 ? 'o' : 'i'}</small></span><span class="su">+${+L.imp(S, 'ptMvp')}</span></li>`).join('')}</ul>` : ''; })() : '';
  const breve = L.imp(S, 'giornata') && gg.length ? `<div class="fila"><button data-a="giornata" data-v="${gg.at(-1)}">📜 La giornata in breve</button></div>` : '';
  const premiBox = fin ? (() => { const pm = L.premi(S); return pm.length ? `<h2>Premi del campo</h2><ul class="premi">${pm.map(x => `<li><span class="medaglia" aria-hidden="true">${{ sfortuna: '🌧️', attivo: '📣', costante: '🐢', pasticcione: '🩹', profeta: '🔮', sfide: '🥊' }[x.id] || '🏅'}</span><span class="c"><small>${esc(x.titolo)}</small><b>${esc(x.chi)}</b><small>${esc(x.perche)}</small></span></li>`).join('')}</ul>` : ''; })() : '';
  const tabella = tipo === 'squadriglie' ? `<ol class="elenco class">${L.classificaSquadriglie(S, g).map(q => `<li class="${q.pos === 1 && q.tot ? 'capolista' : ''}"><span class="num pos">${q.pos}</span>${gui(S.ragazzi.find(r => r.sq === q.sq))}<span class="c"><b>${esc(q.sq)}</b><small>${q.n} ragazzi</small></span><span class="num t">${pti(q.tot)}</span></li>`).join('')}</ol><p class="tenue">I punti dei ragazzi di ogni squadriglia, senza squadre dei capi né formazioni: si può raccontare ai ragazzi.</p>` : tipo === 'sfide' ? `<ol class="elenco class">${L.classificaSfide(S, oggi()).map(c => `<li class="${c.pos === 1 && c.pt ? 'capolista' : ''} ${c.id === S.pid ? 'io' : ''}"><span class="num pos">${c.pos}</span>${faz(c, 40)}<span class="c"><b>${esc(c.squadra)}</b><small>${c.v} vinte, ${c.n} pari, ${c.p} perse</small></span><span class="num t">${c.pt}</span></li>`).join('')}</ol><p class="tenue">3 punti per ogni sfida vinta, 1 per il pareggio. Contano i giorni finiti${fin ? '' : ': quella di oggi è ancora in corso'}.</p>` : '';
  const oggiSf = sf && S.lobby.stato === 'campo' && L.sfideDel(S, oggi()).length ? `<h2>Le sfide di oggi</h2><ul class="elenco sfide">${L.sfideDel(S, oggi()).map(x => x.b ? `<li><span class="c ${x.pa > x.pb ? 'avanti' : ''}">${faz(capo(x.a), 28)}<b>${esc(capo(x.a).squadra)}</b></span><span class="num">${pti(x.pa)} – ${pti(x.pb)}</span><span class="c dx ${x.pb > x.pa ? 'avanti' : ''}"><b>${esc(capo(x.b).squadra)}</b>${faz(capo(x.b), 28)}</span></li>` : `<li class="riposo"><span class="c">${faz(capo(x.a), 28)}<b>${esc(capo(x.a).squadra)}</b></span><small>oggi riposa</small></li>`).join('')}</ul>` : '';
  const podio = fin && pr.length >= 3 && pr[0].tot > 0 ? `<h2>Podio dei ragazzi</h2><ol class="podio">${[1, 0, 2].map(i => `<li class="p${i + 1}">${gui(pr[i])}<b>${nomeR(pr[i].id)}</b><small>${esc(pr[i].sq)}</small>${segno(pr[i].tot)}<span class="g">${i + 1}</span></li>`).join('')}</ol>` : '';
  return `<section class="prima ${notte() ? 'notte' : ''}"><div>${fin && v.length ? `<h1>${esc(v.map(c => c.squadra).join(' e '))} ${v.length > 1 ? 'vincono' : 'vince'} il Fantacampo</h1><p>${pti(v[0].tot)} punti in ${S.lobby.set.giorni} giorni di campo.</p>`
    : u ? `<h1>${esc(rag(u.r).nome)} ${esc(u.testo)}</h1><p>${segno(u.pt * L.molt(S, u.giorno))}<span>per ${sq.length ? esc(sq.join(', ')) : 'nessuno: è rimasto senza squadra'}</span></p>${u.nota ? `<p class="citazione">“${esc(u.nota)}”</p>` : ''}<small>${u.giorno === oggi() ? 'Oggi' : data(u.giorno, { weekday: 'long' })} alle ${oraDi(u.ora)}, segnato da ${esc(capo(u.da).nome)}</small>`
    : `<h1>Il campo è iniziato</h1><p>Nessuno ha ancora combinato niente.</p>`}</div>${scena([...cl].sort((a, b) => a.id < b.id ? -1 : 1).map(c => ({ tot: c.tot, col: coloriDi(c, S.capi) })), notte(), false, pc.matches)}</section>
  ${speciale()}${due(`<h2>Classifica${tipo === 'sfide' ? ' delle sfide' : g ? ` di ${esc(data(g, { weekday: 'long', day: 'numeric' }))}` : ''}</h2>${schedeCl.length > 1 ? `<div class="schede-mini" role="tablist">${schedeCl.map(([k, t]) => `<button role="tab" data-a="cltipo" data-v="${k}" aria-selected="${tipo === k}">${t}</button>`).join('')}</div>` : ''}${tabella}${tipo !== 'punti' ? (tipo === 'squadriglie' ? selGiorno : '') : `${gg.length > 1 || (gg.length && fin) ? `<label>Mostra<select id="clg" data-c="clg"><option value="">Tutto il campo</option>${[...gg].reverse().map(x => `<option value="${x}" ${x === g ? 'selected' : ''}>${x === oggi() ? 'Solo oggi' : 'Solo ' + data(x, { weekday: 'long', day: 'numeric' })}</option>`).join('')}</select></label>` : ''}
  <ol class="elenco class">${vis.map(c => `<li class="${c.pos === 1 && (!g || c.tot) ? 'capolista' : ''} ${c.id === S.pid ? 'io' : ''}"><span class="num pos">${c.pos}</span>${faz(c, c.pos === 1 ? 54 : 40)}<span class="c"><b>${esc(c.squadra)}</b><small>${esc(c.nome)}${!g && c.oggi ? `, oggi ${c.oggi > 0 ? '+' : ''}${pti(c.oggi)}` : ''}</small></span><span class="num t">${pti(c.tot)}</span></li>`).join('')}</ol>
  `}<div class="fila"><button data-a="copiaclass">Copia per WhatsApp</button><button data-a="resoconto">${icona('scarica')}Immagine della classifica</button></div>${breve}`, `${oggiSf}${mvpBox}${premiBox}${podio}<h2>I ragazzi più in forma</h2><ol class="elenco">${nr.map(r => `<li>${gui(r)}<span class="c"><b>${nomeR(r.id)}</b><small>${esc(r.sq)}</small></span>${segno(r.tot)}</li>`).join('')}</ol>`)}`;
}
// --- pronostico del giorno
const pronosticoAperto = () => L.imp(S, 'pronostici') && S.lobby.stato === 'campo' && S.capi.some(c => c.id === S.pid) && L.giorniCampo(S.lobby.set).includes(oggi()) && !L.bloccato(S.lobby.set, oggi());
const mioPronostico = (g = oggi()) => S.pronostici.find(x => x.id === S.pid + '_' + g);
function pronostico() {
  if (!L.imp(S, 'pronostici') || S.lobby.stato !== 'campo' || !S.capi.some(c => c.id === S.pid) || !L.giorniCampo(S.lobby.set).includes(oggi())) return '';
  const g = oggi(), mio = mioPronostico(g), aperto = !L.bloccato(S.lobby.set, g), { validi } = L.valuta(S), pt = +L.imp(S, 'ptPronostico');
  const frase = x => `<b>${esc(rag(x.r).nome)}</b> ${esc(reg(x.regola).testo)}`;
  if (aperto) return `<form class="riquadro" data-f="pronostico"><h2>Pronostico di oggi</h2><p class="tenue">Indovina chi combinerà cosa oggi: se succede, prendi ${pt} punti. Si cambia fino alle ${esc(S.lobby.set.blocco)}.</p>
    <div class="due"><label>Chi<select name="r" required><option value="">scegli un ragazzo</option>${perNome().map(r => `<option value="${r.id}" ${mio?.r === r.id ? 'selected' : ''}>${esc(r.nome)}</option>`).join('')}</select></label>
    <label>Cosa<select name="regola" required><option value="">scegli un evento</option>${regoleOrd().map(r => `<option value="${r.id}" ${mio?.regola === r.id ? 'selected' : ''}>${esc(r.testo)}</option>`).join('')}</select></label></div>
    <div class="fila"><button class="pieno">${mio ? 'Cambia pronostico' : 'Salva pronostico'}</button></div>${mio ? `<p class="tenue">Ora: ${frase(mio)}.</p>` : ''}</form>`;
  const tutti = S.pronostici.filter(x => x.giorno === g);
  return `<section class="riquadro"><h2>Pronostici di oggi</h2>${tutti.length ? `<ul class="elenco">${tutti.map(x => { const ok = L.pronosticoGiusto(validi, x); return `<li>${faz(capo(x.pid), 28)}<span class="c"><small>${esc(capo(x.pid).nome)}</small><span>${frase(x)}</span></span>${ok ? `<span class="su">+${pt}</span>` : '<small class="tenue">in attesa</small>'}</li>`; }).join('')}</ul>` : '<p class="tenue">Oggi nessuno ha fatto il pronostico.</p>'}${mio ? '' : '<p class="tenue">Il tuo pronostico si fa entro le ' + esc(S.lobby.set.blocco) + ': domani non dimenticarlo.</p>'}</section>`;
}
// --- ragazzo del giorno
function votoDelGiorno() {
  if (!L.imp(S, 'mvp') || !['campo', 'finito'].includes(S.lobby.stato)) return '';
  const g = oggi(), gg = L.giorniCampo(S.lobby.set), chiusi = S.lobby.mvpChiusi || {}, gioco = S.capi.some(c => c.id === S.pid);
  const aperti = gg.filter(x => x <= g && !chiusi[x] && (S.voti || []).some(v => v.giorno === x));
  const mio = (S.voti || []).find(v => v.id === `${S.pid}_${g}`), puo = gioco && gg.includes(g) && !chiusi[g] && S.lobby.stato === 'campo';
  const voto = puo ? `<form data-f="voto"><p class="tenue">Chi si è distinto oggi? Il voto resta segreto finché chi gestisce non chiude la giornata. Chi lo ha in squadra prende ${+L.imp(S, 'ptMvp')} punti.</p>
    <div class="due"><label>Il tuo voto<select name="r" required><option value="">scegli un ragazzo</option>${perNome().map(r => `<option value="${r.id}" ${mio?.r === r.id ? 'selected' : ''}>${esc(r.nome)}</option>`).join('')}</select></label><div class="fila"><button class="pieno">${mio ? 'Cambia voto' : 'Vota'}</button></div></div></form>` : '';
  const chiudi = admin() && aperti.length ? `<div class="fila">${aperti.map(x => `<button data-a="chiudigiorno" data-v="${x}">Chiudi la giornata ${x === g ? 'di oggi' : 'di ' + esc(data(x, { weekday: 'long', day: 'numeric' }))} (${(S.voti || []).filter(v => v.giorno === x).length} voti)</button>`).join('')}</div>` : '';
  return voto || chiudi ? `<section class="riquadro"><h2>Ragazzo del giorno</h2>${voto}${chiudi}</section>` : '';
}
// --- eventi al volo
function propostePerGestore(prop) {
  return `<ul class="elenco">${prop.map(x => `<li><span class="c"><b>${esc(x.testo)} ${segno(x.pt)}</b><small>${esc(FREQ[x.freq] || FREQ.ogni)}, proposto da ${esc(capo(x.da).nome)}</small></span><button class="pieno" data-a="approva" data-v="${x.id}">Approva</button><button data-a="scarta" data-v="${x.id}">No</button></li>`).join('')}</ul>`;
}
const possoSegnare = () => S.lobby.stato === 'campo' && S.capi.some(c => c.id === S.pid) && (admin() || S.lobby.set.segna === 'tutti');
function segna() {
  if (!possoSegnare()) return `<h2>Segna un evento</h2><p>${S.lobby.stato === 'finito' ? 'Il campo è chiuso.' : 'In questa partita segna solo chi gestisce la lobby.'}</p>`;
  const gg = L.giorniCampo(S.lobby.set).filter(g => g <= oggi()), g = ui.giorno ||= gg.at(-1) || oggi(), fuori = !gg.length;
  const sqs = [...new Set(S.ragazzi.map(r => r.sq).filter(Boolean))].sort();
  const mio = [...S.eventi].filter(e => e.da === S.pid && e.creato && !e.annullato && Date.now() - e.creato < 18e5).sort((a, b) => b.creato - a.creato)[0];
  const insieme = mio ? S.eventi.filter(e => e.da === S.pid && e.creato === mio.creato && !e.annullato) : [];
  const prop = admin() ? S.proposte.filter(x => x.stato === 'proposto') : [], mie = S.proposte.filter(x => x.da === S.pid && x.stato === 'proposto');
  const bottone = r => `<button data-a="evento" data-v="${r.id}" data-n="${esc(r.testo.toLowerCase())}" ${ui.sel.length ? '' : 'disabled'}><span>${esc(r.testo)}${r.freq !== 'ogni' ? `<small>${FREQ[r.freq]}</small>` : ''}</span>${segno(+r.pt)}</button>`;
  const fr = S.eventi.length >= 5 ? L.frequenti(S).slice(0, 5) : [];
  const volo = L.imp(S, 'proposte') ? `<h3>Manca un evento?</h3><p class="tenue">${admin() ? 'Aggiungilo: si può segnare subito.' : 'Proponilo: quando chi gestisce lo approva, si può segnare.'}${mie.length ? ` In attesa: ${esc(mie.map(x => x.testo).join(', '))}.` : ''}</p><div class="fila"><button data-a="proponievento">${admin() ? 'Aggiungi un evento' : 'Proponi un evento'}</button></div>` : '';
  return `${pronostico()}${votoDelGiorno()}${prop.length ? `<section class="riquadro"><h2>Eventi proposti</h2>${propostePerGestore(prop)}</section>` : ''}${speciale()}${mio ? `<p class="nota ultimo"><span>Ultimo che hai segnato: <b>${esc(insieme.map(e => rag(e.r).nome).join(', '))}</b> ${esc(reg(mio.regola).testo)}, alle ${oraDi(mio.creato)}</span><button class="filo" data-a="annullaultimo" data-v="${mio.creato}">Annulla</button></p>` : ''}` + due(`<h2>Chi è stato?</h2>${fuori ? '<p class="nota">Il campo non è ancora cominciato secondo le date: quello che segni conta da oggi.</p>' : ''}
  ${sqs.length ? `<h3>Tutta la squadriglia</h3><div class="scelte">${sqs.map(q => { const tutti = S.ragazzi.filter(r => r.sq === q); return `<button data-a="selsq" data-v="${esc(q)}" aria-pressed="${tutti.every(r => ui.sel.includes(r.id))}">${gui(tutti[0])}${esc(q)}</button>`; }).join('')}</div><h3>Oppure uno per uno</h3>` : ''}
  ${S.ragazzi.length > 8 ? '<input id="cercaR" class="cerca" type="search" placeholder="Cerca un ragazzo" autocomplete="off" aria-label="Cerca un ragazzo">' : ''}
  <div class="scelte" data-filtro="cercaR">${perNome().map(r => `<button data-a="sel" data-v="${r.id}" data-n="${esc(r.nome.toLowerCase())}" aria-pressed="${ui.sel.includes(r.id)}">${esc(r.nome)}</button>`).join('')}</div><p class="tenue vuoto" hidden>Nessun ragazzo con questo nome.</p>
  ${gg.length > 1 ? `<label>Giorno<select id="gg" data-c="giorno">${[...gg].reverse().map(x => `<option value="${x}" ${x === g ? 'selected' : ''}>${x === oggi() ? 'Oggi' : data(x)}</option>`).join('')}</select></label>` : ''}`, `<h2>Cosa ha combinato?</h2><div class="fissa">${ui.sel.length ? esc(ui.sel.map(r => rag(r).nome).join(', ')) + '…' : 'Scegli prima uno o più ragazzi'}</div>
  <label>Nota, se vuoi<input id="nota" maxlength="80" autocomplete="off" placeholder="durante il gioco notturno"></label>
  ${fr.length ? `<h3>I più usati</h3><div class="regole">${fr.map(bottone).join('')}</div><h3>Tutti gli eventi</h3>` : ''}
  ${S.regole.length > 8 ? '<input id="cercaE" class="cerca" type="search" placeholder="Cerca un evento" autocomplete="off" aria-label="Cerca un evento">' : ''}
  <div class="regole" data-filtro="cercaE">${regoleOrd().map(bottone).join('')}</div><p class="tenue vuoto" hidden>Nessun evento con queste parole.</p>${volo}`, 'fermo');
}
function diario() {
  const { superati } = L.valuta(S), dop = L.doppioni(S), gg = {};
  // Eventi e scambi fatti, insieme, dal più recente
  const voci = [...S.eventi.map(e => ({ e, t: e.ora, g: e.giorno })), ...S.scambi.filter(x => x.stato === 'accettato').map(x => ({ x, t: x.fine, g: L.giornoDi(new Date(x.fine)) }))];
  voci.sort((a, b) => b.t - a.t).forEach(v => (gg[v.g] ||= []).push(v));
  const k = Object.keys(gg).sort().reverse(), stat = S.eventi.length ? '<div class="fila"><button data-a="vai" data-v="statistiche">Statistiche del campo</button></div>' : '';
  const riga = ({ e, x }) => {
    if (x) return `<li class="scambio"><span class="c"><span><strong>Scambio:</strong> ${esc(rag(acqR(x.dai)).nome)} va a ${esc(capo(x.a).squadra)}, ${esc(rag(acqR(x.ricevi)).nome)} va a ${esc(capo(x.da).squadra)}</span><small>${oraDi(x.fine)}</small></span></li>`;
    const r = reg(e.regola), no = e.annullato || superati.has(e.id), m = L.molt(S, e.giorno);
    const n = e.annullato ? ', annullato' : superati.has(e.id) ? ', non vale: qualcuno è arrivato prima' : dop.has(e.id) ? ', <b class="giu">forse già segnato da un altro capo</b>' : '';
    return `<li><span class="c"><span class="${no ? 'x' : ''}"><strong>${nomeR(e.r)}</strong> ${esc(r.testo)}</span>${e.nota ? `<small class="citazione">“${esc(e.nota)}”</small>` : ''}<small>${oraDi(e.ora)}, ${esc(capo(e.da).nome)}${n}</small></span>${no ? '' : segno(+r.pt * m)}${admin() || e.da === S.pid ? `<button class="filo" data-a="annulla" data-v="${e.id}">${e.annullato ? 'Ripristina' : 'Annulla'}</button>` : ''}</li>`;
  };
  return k.length ? `<div class="stretta">${stat}${k.map(g => `<h2>${g === oggi() ? 'Oggi' : data(g).replace(/^./, x => x.toUpperCase())}${L.molt(S, g) !== 1 ? ` <small class="tenue">${MOLT[L.molt(S, g)]}</small>` : ''}</h2>${L.imp(S, 'giornata') && L.giorniCampo(S.lobby.set).includes(g) ? `<div class="fila"><button class="filo" data-a="giornata" data-v="${g}">📜 In breve</button></div>` : ''}<ul class="elenco">${gg[g].map(riga).join('')}</ul>`).join('')}</div>` : '<h2>Diario vuoto</h2><p>Gli eventi segnati compaiono qui, giorno per giorno, con il nome di chi li ha segnati.</p>';
}

/* --- statistiche --- */
function grafico() {
  const { giorni, serie } = L.andamento(S, S.lobby.stato === 'finito' ? '9999' : oggi());
  if (giorni.length < 2) return '<p class="tenue">Il grafico compare dal secondo giorno di campo.</p>';
  // Sul telefono il disegno è più stretto, così le scritte restano leggibili
  const largo = pc.matches, W = largo ? 640 : 360, H = largo ? 280 : 250, ml = 34, mr = largo ? 150 : 122, mt = 14, mb = 30, corto = largo ? 18 : 10, vals = Object.values(serie).flat(), lo = Math.min(0, ...vals), hi = Math.max(1, ...vals);
  const x = i => ml + (W - ml - mr) * i / (giorni.length - 1), y = v => mt + (H - mt - mb) * (hi - v) / (hi - lo || 1);
  const passo = Math.max(1, Math.ceil((hi - lo) / 5 / 5) * 5), tacche = []; for (let v = Math.ceil(lo / passo) * passo; v <= hi; v += passo) tacche.push(v);
  // Etichette in fondo alle linee, spostate quanto basta per non sovrapporsi
  const fine = S.capi.map(c => ({ c, v: serie[c.id].at(-1), yy: y(serie[c.id].at(-1)) })).sort((a, b) => a.yy - b.yy);
  for (let i = 1; i < fine.length; i++) if (fine[i].yy - fine[i - 1].yy < 16) fine[i].yy = fine[i - 1].yy + 16;
  const linee = S.capi.map(c => { const [a] = coloriDi(c, S.capi), d = serie[c.id].map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    return `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/><path d="${d}" fill="none" stroke="${a}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${serie[c.id].map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="9" fill="transparent"><title>${esc(c.squadra)}, ${esc(data(giorni[i], { weekday: 'short', day: 'numeric' }))}: ${pti(v)} punti</title></circle>`).join('')}`; }).join('');
  return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Punti di ogni squadra giorno per giorno">
  ${tacche.map(v => `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--ink)" stroke-opacity="${v === 0 ? .45 : .12}"/><text x="${ml - 8}" y="${y(v) + 4}" text-anchor="end">${pti(v)}</text>`).join('')}
  ${giorni.map((g, i) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(data(g, { day: 'numeric' }))}</text>`).join('')}
  ${linee}${fine.map(f => `<text x="${W - mr + 10}" y="${f.yy + 4}" class="et">${esc(f.c.squadra.length > corto ? f.c.squadra.slice(0, corto - 1) + '…' : f.c.squadra)} ${pti(f.v)}</text>`).join('')}</svg>`;
}
function statistiche() {
  const st = L.statistiche(S), mx = Math.max(1, ...st.perCapo.map(c => c.n)), me = Math.max(1, ...st.perEvento.map(r => r.n)), { giorni, serie } = L.andamento(S, S.lobby.stato === 'finito' ? '9999' : oggi());
  const barra = (n, m) => `<span class="barra"><i style="width:${Math.max(2, 100 * n / m)}%"></i></span><span class="num">${n}</span>`;
  return `<div class="stretta"><div class="fila"><button data-a="vai" data-v="diario">Torna al diario</button></div>
  <h2>Statistiche</h2><div class="cifre"><div><span class="g">${st.totale}</span><small>eventi che valgono</small></div><div><span class="g">${giorni.length}</span><small>giorni di campo</small></div><div><span class="g">${S.scambi.filter(x => x.stato === 'accettato').length}</span><small>scambi</small></div></div>
  <h3>Punti giorno per giorno</h3>${grafico()}
  <ul class="legenda">${S.capi.map(c => `<li>${faz(c, 24)}${esc(c.squadra)}</li>`).join('')}</ul>
  ${giorni.length ? `<details><summary>Vedi i numeri</summary><div class="tabella"><table><thead><tr><th>Squadra</th>${giorni.map(g => `<th>${esc(data(g, { weekday: 'short', day: 'numeric' }))}</th>`).join('')}</tr></thead><tbody>${S.capi.map(c => `<tr><th>${esc(c.squadra)}</th>${serie[c.id].map(v => `<td>${pti(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : ''}
  <h3>Chi segna di più</h3><ul class="elenco barre">${st.perCapo.map(c => `<li>${faz(c, 32)}<span class="c"><b>${esc(c.nome)}</b></span>${barra(c.n, mx)}</li>`).join('')}</ul>
  <h3>Gli eventi più frequenti</h3>${st.perEvento.length ? `<ul class="elenco barre">${st.perEvento.slice(0, 8).map(r => `<li><span class="c"><b>${esc(r.testo)}</b></span>${barra(r.n, me)}</li>`).join('')}</ul>` : '<p class="tenue">Ancora nessuno.</p>'}</div>`;
}

/* ---------- azioni ---------- */
const copia = async t => { try { await navigator.clipboard.writeText(t); avviso('Copiato.'); } catch { await dialogo(`<label>Copia da qui<textarea rows="6">${esc(t)}</textarea></label>`, 'Fatto'); } };
const AZ = {
  apri: (v, b) => apri(v, b.dataset.d), esci, indietro: esci,
  vai(v) { ui.vista = v; ui.spec = null; disegna(); },
  async rientra(v) { const e = ui.entra; dimentica(e.codice); await A.scrivi(`lobby/${e.codice}/accessi/${A.uid}`, { pid: v }); await A.scrivi(`lobby/${e.codice}/capi/${v}`, { aperto: false, uid: A.uid }, true); await apri(e.codice, 'condivisa'); },
  copialink: () => copia(`Entra nel Fantacampo: ${location.origin}${location.pathname}?l=${S.codice}\nCodice: ${S.codice}`),
  copiaclass: () => copia(`*Fantacampo, ${S.lobby.nome}*\n` + L.classifica(S).map(c => `${c.pos}. ${c.squadra} (${c.nome}): ${pti(c.tot)}`).join('\n')),
  async nuovocapo() { const d = await dialogo(`<h3>Aggiungi un capo</h3><p class="tenue">Potrà collegare il suo telefono più avanti, scegliendo il suo nome all’ingresso.</p><label>Nome<input name="nome" required maxlength="24"></label><label>Squadra${conDado('<input name="squadra" required maxlength="28">')}</label>`, 'Aggiungi'); if (d) scrivi('capi/' + id(), { nome: d.nome.trim(), squadra: d.squadra.trim(), aperto: true, ...tinta(S.capi.length) }); },
  async capo(v) {
    const c = capo(v), ad = admin(), g = !!S.lobby.admins[v], suo = v === S.pid, ho = host();
    const d = await dialogo(`<h3>${esc(c.nome)}</h3><label>Nome<input name="nome" required maxlength="24" value="${esc(c.nome)}"></label><label>Squadra${conDado(`<input name="squadra" required maxlength="28" value="${esc(c.squadra)}">`)}</label><div class="due"><label>Fazzolettone<input type="color" name="col1" value="${coloriDi(c, S.capi)[0]}"></label><label>Bordo<input type="color" name="col2" value="${coloriDi(c, S.capi)[1]}"></label></div>${A.tipo === 'condivisa' && (ho || (ad && v !== S.lobby.host) || suo) ? `<label class="riga"><input type="checkbox" name="codice">${suo ? 'Crea un codice per entrare da un altro telefono' : 'Crea un codice per far rientrare questo capo da un telefono nuovo'}</label>` : ''}${ad && !suo ? `${ho ? `<label class="riga"><input type="checkbox" name="admin" ${g ? 'checked' : ''}>Gestisce la lobby</label>` : g ? '<p class="tenue">Gestisce la lobby. Solo l’host può cambiarlo.</p>' : ''}<label class="riga"><input type="checkbox" name="via">Togli dalla partita, con la sua squadra</label>` : ''}`, 'Salva');
    if (!d || !S) return;
    if (d.via) { if (g && !ho) return errore('Solo l’host può togliere chi gestisce la lobby.'); if (g) scrivi('', { admins: { [v]: false } }, true); if (c.uid) togli('accessi/' + c.uid); S.acquisti.filter(a => a.pid === v).forEach(a => togli('acquisti/' + a.id)); togli('capi/' + v); return; }
    scrivi('capi/' + v, { nome: d.nome.trim(), squadra: d.squadra.trim(), col1: d.col1, col2: d.col2 }, true);
    if (ho && !suo && !!d.admin !== g) scrivi('', { admins: { [v]: !!d.admin } }, true);
    if (d.codice && A.tipo === 'condivisa') {
      const k = casuale(8); scrivi('rientri/' + k, { pid: v, scade: Date.now() + 6e5 });
      await dialogo(`<h3>Codice di rientro</h3><p>${suo ? 'Sull’altro telefono' : `Manda questo codice a ${esc(c.nome)}. Sul telefono nuovo`} apri il Fantacampo, inserisci il codice della lobby <b>${esc(S.codice)}</b>, poi scrivi questo nel riquadro “Hai un codice di rientro?” e premi <b>Rientra</b>:</p><div class="g codice piccolo">${k.slice(0, 4)}-${k.slice(4)}</div><p class="tenue">Vale 10 minuti e una volta sola.${suo ? ' Il telefono che usi ora resta collegato.' : ''}</p>`, 'Fatto', true);
    }
  },
  async stato(v) {
    const s = S.lobby.set, r = S.ragazzi.length, posti = S.capi.length * s.rosa;
    if (v === 'mercato' && S.lobby.stato === 'preparazione') {
      if (!s.inizio) { ui.vista = 'impostazioni'; disegna(); return errore('Imposta prima il giorno di inizio del campo.'); }
      if (!r) { ui.vista = 'ragazzi'; disegna(); return errore('Aggiungi prima i ragazzi.'); }
      if (!S.regole.length) { ui.vista = 'regole'; disegna(); return errore('Aggiungi almeno un evento.'); }
      const poca = s.mercato !== 'budget' && r < posti;
      if (!await dialogo(`<h3>Aprire il mercato?</h3><p>${S.capi.length} capi, ${r} ragazzi, squadre da ${s.rosa}. Le regole del mercato poi non si cambiano.</p>${poca ? `<p class="giu">Servirebbero ${posti} ragazzi: qualche squadra resterà incompleta.</p>` : ''}`, 'Apri il mercato')) return;
      const o = S.capi.map(c => c.id); for (let i = o.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[o[i], o[j]] = [o[j], o[i]]; }
      scrivi('', { stato: v, ordine: o }, true); avvisa(null, testoStato(v), 'stato');
      if (s.mercato === 'turni') avvisa([o[0]], 'Tocca a te scegliere un ragazzo.', 'turno');
      return;
    }
    if (v === 'preparazione') { if (await dialogo('<h3>Annullare il mercato?</h3><p>Tutte le squadre fatte finora vengono svuotate e si torna alla preparazione.</p>', 'Annulla il mercato')) { S.acquisti.forEach(a => togli('acquisti/' + a.id)); S.lotto.forEach(x => togli('lotto/' + x.id)); scrivi('', { stato: v }, true); avvisa(null, testoStato(v), 'stato'); } return; }
    if (v === 'campo' && S.lobby.stato === 'mercato') {
      const inc = S.capi.filter(c => L.rosaDi(S, c.id).length < s.rosa);
      if (!await dialogo(`<h3>Iniziare il campo?</h3><p>Squadre, eventi e punti restano fissi fino alla fine.</p>${inc.length ? `<p class="giu">Squadre incomplete: ${esc(inc.map(c => c.squadra).join(', '))}.</p>` : ''}`, 'Inizia il campo')) return;
      S.lotto.forEach(x => togli('lotto/' + x.id));
    }
    if (v === 'finito' && !await dialogo('<h3>Chiudere il campo?</h3><p>Aspetta che tutti i telefoni abbiano inviato i loro eventi. Puoi sempre riaprirlo.</p>', 'Chiudi il campo')) return;
    scrivi('', { stato: v, ...(v === 'finito' ? { riassunto: L.riassunto(S) } : {}) }, true); avvisa(null, testoStato(v), 'stato');
  },
  async lascia() { const loc = A.tipo === 'locale', c = S.codice; if (!await dialogo(`<h3>${loc ? 'Eliminare la lobby?' : 'Nascondere la lobby?'}</h3><p>${loc ? 'I dati su questo telefono vanno persi.' : 'La partita continua per tutti e puoi riaprirla con il codice.'}</p>`, loc ? 'Elimina' : 'Nascondi')) return; const a = A; dimentica(c); esci(); if (loc) a.svuota('lobby/' + c); },
  async installa() {
    if (invito) { const e = invito; invito = null; e.prompt(); const { outcome } = await e.userChoice; if (outcome !== 'accepted') { invito = e; } return disegna(); }
    const sh = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline;vertical-align:-4px"><path d="M12 3V15M7 8 12 3 17 8M5 12V21H19V12"/></svg>';
    const passi = ios
      ? `<h3>Installa su iPhone</h3><ol class="passi"><li>Apri questa pagina con <b>Safari</b>.</li><li>Tocca ${sh} <b>Condividi</b>, in basso o accanto all’indirizzo.</li><li>Scorri e scegli <b>Aggiungi alla schermata Home</b>, poi <b>Aggiungi</b>.</li><li>Apri il Fantacampo dalla nuova icona ed entra da lì nella lobby.</li></ol>`
      : /android/i.test(navigator.userAgent)
      ? `<h3>Installa su Android</h3><ol class="passi"><li>Apri questa pagina con <b>Chrome</b>.</li><li>Tocca il menu <b>⋮</b> in alto a destra.</li><li>Scegli <b>Installa app</b> o <b>Aggiungi a schermata Home</b>.</li></ol>`
      : `<h3>Installa sul computer</h3><ol class="passi"><li>Apri questa pagina con <b>Chrome</b> o <b>Edge</b>.</li><li>Clicca l’icona di installazione a destra nella barra degli indirizzi, oppure il menu <b>⋮</b> → <b>Trasmetti, salva e condividi</b> → <b>Installa pagina come app</b>.</li></ol><p class="tenue">Firefox e Safari per Mac non installano le web app: lì aggiungila ai preferiti.</p>`;
    await dialogo(passi, 'Ho capito', true);
  },
  async elimina() {
    if (!navigator.onLine) return errore('Per eliminare la lobby serve la rete.');
    const d = await dialogo(`<h3>Eliminare per tutti?</h3><p>Ragazzi, squadre, eventi e classifica di “${esc(S.lobby.nome)}” vengono cancellati. Non si può annullare.</p><label>Scrivi il codice ${esc(S.codice)} per confermare<input name="c" required maxlength="6" autocapitalize="characters" autocomplete="off"></label>`, 'Elimina per tutti');
    if (!d || !S) return; if (d.c.trim().toUpperCase() !== S.codice) return errore('Il codice non corrisponde: la lobby non è stata eliminata.');
    const a = A, base = P(), capi = [...S.capi], dati = { ...S }, via = (c, ids) => Promise.all(ids.map(i => a.togli(`${base}/${c}/${i}`)));
    avviso('Elimino la lobby…');
    // Gli eventi del regolamento si cancellano solo a campo non iniziato, quindi prima si torna alla preparazione
    if (['campo', 'finito'].includes(S.lobby.stato)) await a.scrivi(base, { stato: 'preparazione', aperta: false }, true);
    for (const c of ['eventi', 'formazioni', 'acquisti', 'lotto', 'regole', 'ragazzi', 'capi']) await via(c, dati[c].map(x => x.id));
    await via('accessi', capi.map(c => c.uid).filter(u => u && u !== a.uid));
    await a.togli(base); // gli altri telefoni escono da soli
  },
  async ragazzo(v) {
    const r = rag(v), b = S.lobby.set.mercato === 'budget', usato = S.acquisti.some(a => a.r === v) || S.eventi.some(e => e.r === v);
    const d = await dialogo(`<h3>${esc(r.nome)}</h3><label>Nome<input name="nome" required maxlength="24" value="${esc(r.nome)}"></label><label>Squadriglia<input name="sq" maxlength="24" value="${esc(r.sq)}"></label>${b && S.lobby.stato === 'preparazione' ? `<label>Prezzo<input name="prezzo" type="number" min="0" max="9999" required value="${r.prezzo}"></label>` : ''}${usato ? '' : '<label class="riga"><input type="checkbox" name="via">Togli dall’elenco</label>'}`, 'Salva');
    if (!d) return; if (d.via) return togli('ragazzi/' + v); scrivi('ragazzi/' + v, { nome: d.nome.trim(), sq: d.sq.trim(), ...(d.prezzo ? { prezzo: +d.prezzo } : {}) }, true);
  },
  async modregola(v) {
    const r = reg(v), d = await dialogo(`<h3>Modifica evento</h3><label>Giulia…<input name="testo" required maxlength="70" value="${esc(r.testo)}"></label><label>Punti<input name="pt" type="number" step="0.5" min="-50" max="50" required value="${r.pt}"></label><label>Quando vale<select name="freq">${Object.entries(FREQ).map(([k, t]) => `<option value="${k}" ${k === r.freq ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="riga"><input type="checkbox" name="via">Togli questo evento</label>`, 'Salva');
    if (!d) return; if (d.via) return togli('regole/' + v); scrivi('regole/' + v, { testo: d.testo.trim(), pt: +d.pt, freq: d.freq }, true);
  },
  lotto(v) { scrivi('lotto/corrente', { r: v, pid: null, prezzo: 0 }); avvisa(null, `All’asta: ${rag(v).nome}.`, 'asta'); },
  rilancia(v) {
    const lo = S.lotto.find(x => x.id === 'corrente'), me = chi(), p = lo.prezzo + +v; if (p > L.offertaMax(S, me)) return;
    scrivi('lotto/corrente', { r: lo.r, pid: me, prezzo: p });
    if (lo.pid && lo.pid !== me) avvisa([lo.pid], `${L.nascoste(S) ? 'Un altro capo' : capo(me).nome} ha rilanciato su ${rag(lo.r).nome}: ${p} crediti.`, 'asta');
  },
  ritira: () => togli('lotto/corrente'),
  aggiudica() { const lo = S.lotto.find(x => x.id === 'corrente'); if (!lo?.pid) return; scrivi('acquisti/' + lo.r, { r: lo.r, pid: lo.pid, prezzo: lo.prezzo, ora: Date.now() }); togli('lotto/corrente'); avviso(L.nascoste(S) ? `${rag(lo.r).nome} aggiudicato per ${lo.prezzo} crediti.` : `${rag(lo.r).nome} va a ${capo(lo.pid).squadra} per ${lo.prezzo}.`); avvisa([lo.pid], `${rag(lo.r).nome} va alla tua squadra per ${lo.prezzo} crediti.`, 'asta'); },
  async amano(v) {
    const ok = S.capi.filter(c => L.offertaMax(S, c.id) > 0);
    const d = await dialogo(`<h3>Assegna ${esc(rag(v).nome)}</h3><label>Squadra<select name="pid">${ok.map(c => `<option value="${c.id}">${esc(c.squadra)} (max ${L.offertaMax(S, c.id)})</option>`).join('')}</select></label><label>Prezzo<input name="p" type="number" min="1" step="1" required value="1"></label>`, 'Assegna');
    if (!d || !d.pid) return; if (+d.p > L.offertaMax(S, d.pid)) return errore(`${capo(d.pid).squadra} può spendere al massimo ${L.offertaMax(S, d.pid)} crediti.`);
    scrivi('acquisti/' + v, { r: v, pid: d.pid, prezzo: +d.p, ora: Date.now() });
  },
  scegli(v) {
    const t = L.diTurno(S); if (!t || (t !== S.pid && !admin())) return;
    const nuovo = { id: v, r: v, pid: t, prezzo: 0, ora: Date.now() }; scrivi('acquisti/' + v, { r: v, pid: t, prezzo: 0, ora: nuovo.ora });
    const dopo = L.diTurno({ ...S, acquisti: [...S.acquisti, nuovo] }); if (dopo && dopo !== t) avvisa([dopo], 'Tocca a te scegliere un ragazzo.', 'turno');
  },
  compra(v) { const me = chi(), r = rag(v); if (L.rosaDi(S, me).length < S.lobby.set.rosa && r.prezzo <= L.crediti(S, me)) scrivi(`acquisti/${me}_${v}`, { r: v, pid: me, prezzo: r.prezzo, ora: Date.now() }); },
  vendi: v => togli('acquisti/' + v),
  sel(v) { ui.sel = ui.sel.includes(v) ? ui.sel.filter(x => x !== v) : [...ui.sel, v]; disegna(); },
  async evento(v) {
    const g = ui.giorno, r = reg(v), sel = [...ui.sel], gia = sel.filter(x => S.eventi.some(e => !e.annullato && e.r === x && e.regola === v && e.giorno === g));
    if (gia.length && !await dialogo(`<h3>Già segnato</h3><p>${esc(gia.map(x => rag(x).nome).join(', '))} ${esc(r.testo)}: c’è già in questo giorno. È successo di nuovo?</p>`, 'Segna ancora')) return;
    // Per un giorno passato si usa la fine di quel giorno, così non scavalca chi è stato segnato allora
    const [a, m, d] = g.split('-').map(Number), t = g === oggi() ? Date.now() : new Date(a, m - 1, d, 23, 59).getTime();
    const ne = $('#nota'), nota = (ne?.value || '').trim().slice(0, 80), creato = Date.now();
    const nuovi = sel.map((x, i) => [id(), { r: x, regola: v, giorno: g, ora: t + i, da: S.pid, creato, ...(nota ? { nota } : {}) }]);
    if (ne) { ne.value = ''; ne.dataset.mosso = ''; }
    nuovi.forEach(([k, e]) => scrivi('eventi/' + k, e)); ui.sel = []; disegna(); scrollTo(0, 0);
    avviso(`Segnato: ${sel.map(x => rag(x).nome).join(', ')} ${r.testo}.`, () => nuovi.forEach(([k]) => scrivi('eventi/' + k, { annullato: true, da: S.pid }, true)));
  },
  annulla(v) { const e = S.eventi.find(x => x.id === v); scrivi('eventi/' + v, { annullato: !e.annullato }, true); },
  annullaultimo(v) { const ev = S.eventi.filter(e => e.da === S.pid && String(e.creato) === v && !e.annullato); ev.forEach(e => scrivi('eventi/' + e.id, { annullato: true }, true)); avviso('Annullato.', () => ev.forEach(e => scrivi('eventi/' + e.id, { annullato: false }, true))); },
  selsq(v) { const ids = S.ragazzi.filter(r => r.sq === v).map(r => r.id), tutti = ids.every(x => ui.sel.includes(x)); ui.sel = tutti ? ui.sel.filter(x => !ids.includes(x)) : [...new Set([...ui.sel, ...ids])]; disegna(); },
  async scambia(v) {
    const loro = S.acquisti.find(a => a.id === v), me = chi(), mie = L.rosaDi(S, me);
    if (!loro || !mie.length) return;
    const doppio = mie.some(a => a.r === loro.r);
    if (doppio) return errore(`${rag(loro.r).nome} è già nella tua squadra.`);
    const d = await dialogo(`<h3>Scambio con ${esc(capo(loro.pid).squadra)}</h3><p>Vuoi <b>${esc(rag(loro.r).nome)}</b>. In cambio dai:</p><label>Il tuo ragazzo<select name="dai">${mie.map(a => `<option value="${a.id}">${esc(rag(a.r).nome)}</option>`).join('')}</select></label><p class="tenue">${esc(capo(loro.pid).nome)} deve accettare. I punti fatti finora restano a chi li ha fatti.</p>`, 'Proponi');
    if (!d || !S) return;
    return proponiScambio(me, loro, d.dai);
  },
  accetta(v) {
    const x = S.scambi.find(q => q.id === v); if (!x) return;
    if (!L.scambioValido(S, x)) return errore('Lo scambio non è più valido.');
    const fine = Date.now(); tentati.add(v);
    scrivi('scambi/' + v, { stato: 'accettato', fine }, true);
    for (const [k, val] of L.dopoScambio(S, x, v, fine)) scrivi('acquisti/' + k, val, true);
    avviso(`Scambio fatto: ${rag(acqR(x.ricevi)).nome} va a ${capo(x.da).squadra}.`); avvisa([x.da], `${capo(x.a).nome} ha accettato lo scambio.`, 'scambio' + v);
  },
  rifiuta(v) { const x = S.scambi.find(q => q.id === v); scrivi('scambi/' + v, { stato: 'rifiutato', fine: Date.now() }, true); if (x) avvisa([x.da], `${capo(x.a).nome} ha rifiutato lo scambio.`, 'scambio' + v); },
  ritirasc: v => scrivi('scambi/' + v, { stato: 'ritirato', fine: Date.now() }, true),
  async avvisi(v) {
    if (v === '1') {
      const p = await Notification.requestPermission(); if (p !== 'granted') { disegna(); return errore('Senza il permesso del browser gli avvisi non arrivano.'); }
      localStorage.setItem(AVV, '1');
      if (pushPossibile() && A.tipo === 'condivisa') {
        try { await iscriviti(); iscritte.add(S.codice + S.pid); avviso('Avvisi attivi, anche con l’app chiusa.'); }
        catch (e) { console.error('avvisi', e); localStorage.removeItem(PUSH); errore('Il server degli avvisi non risponde: per ora arrivano solo con l’app aperta.'); }
      } else avviso('Avvisi attivi su questo telefono.');
    } else {
      localStorage.removeItem(AVV); localStorage.removeItem(PUSH); iscritte.clear();
      // Togliendo l'iscrizione dal telefono, il server smette di mandare avvisi per tutte le lobby
      if (pushPossibile()) registrazione().then(r => r.pushManager.getSubscription()).then(s => { if (s) { if (S) alServer('/togli', { lobby: S.codice, pid: S.pid, endpoint: s.endpoint }).catch(() => {}); return s.unsubscribe(); } }).catch(() => {});
      avviso('Avvisi spenti.');
    }
    disegna();
  },
  async copialobby() {
    const me = capo(S.pid), d = await dialogo(`<h3>Nuova lobby</h3><p class="tenue">Copia impostazioni ed eventi. Le date del campo vanno rimesse.</p><label>Nome del campo<input name="nome" required maxlength="40" placeholder="Campo estivo ${new Date().getFullYear() + 1}"></label><label class="riga"><input type="checkbox" name="rag">Copia anche i ragazzi</label>`, 'Crea');
    if (!d || !S) return;
    const vecchio = S, dove = A.tipo;
    const storia = [...(vecchio.lobby.albo || []), ...(vecchio.lobby.riassunto ? [{ ...vecchio.lobby.riassunto, codice: vecchio.codice }] : [])];
    await nuovaLobby({ extra: storia.length ? { albo: storia } : {}, nome: d.nome.trim(), capo: me.nome, squadra: me.squadra, col: { col1: me.col1 || coloriDi(me, vecchio.capi)[0], col2: me.col2 || coloriDi(me, vecchio.capi)[1] }, dove,
      set: { ...vecchio.lobby.set, inizio: '', molt: {} }, regole: vecchio.regole.map(r => ({ testo: r.testo, pt: +r.pt, freq: r.freq, n: r.n ?? 0 })),
      ragazzi: d.rag ? vecchio.ragazzi.map(r => ({ nome: r.nome, sq: r.sq || '', prezzo: r.prezzo ?? 10 })) : [] });
    avviso('Nuova lobby creata. Imposta le date del campo.');
  },
  resoconto: () => resoconto(),
  cltipo(v) { ui.cltipo = v; disegna(); },
  async ragazzo(v) {
    const r = rag(v), st = L.storiaRagazzo(S, v), cela = L.nascoste(S) && !admin();
    const sq = st.squadre.filter(p => !cela || p === S.pid).map(p => capo(p).squadra);
    await dialogo(`<h3>${esc(r.nome)}</h3><p class="tenue">${esc([r.sq && 'squadriglia ' + r.sq, sq.length ? 'nella squadra di ' + sq.join(', ') : cela ? '' : 'in nessuna squadra'].filter(Boolean).join(', '))}</p>
      <p class="totale">${segno(st.tot)} <span>punti in tutto</span></p>
      ${st.giorni.length ? st.giorni.map(d => `<h4>${d.g === oggi() ? 'Oggi' : esc(data(d.g, { weekday: 'long', day: 'numeric' }))} <small class="tenue">${d.tot > 0 ? '+' : ''}${pti(d.tot)}</small></h4><ul class="elenco">${d.eventi.map(e => `<li><span class="c ${e.vale ? '' : 'x'}"><span>${esc(e.testo)}</span>${e.nota ? `<small class="citazione">“${esc(e.nota)}”</small>` : ''}<small>${oraDi(e.ora)}${e.superato ? ', non vale: qualcuno è arrivato prima' : ''}</small></span>${e.vale ? segno(e.pt) : ''}</li>`).join('')}</ul>`).join('') : '<p>Non ha ancora combinato niente.</p>'}`, 'Chiudi', true);
  },
  async giornata(v) {
    const x = L.giornata(S, v), t = testoGiornata(x);
    const r = await dialogo(`<h3>📜 ${v === oggi() ? 'La giornata di oggi' : esc(data(v, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3><div class="breve">${t.html}</div>`, 'Copia per WhatsApp');
    if (r) { try { await navigator.clipboard.writeText(t.testo); avviso('Copiato: incollalo nel gruppo.'); } catch { errore('Non sono riuscito a copiare.'); } }
  },
  chiudigiorno(v) { scrivi('', { mvpChiusi: { [v]: true } }, true); const m = L.mvpDel(S, v); avviso(m.vincitori.length ? `Ragazzo del giorno: ${m.vincitori.map(r => rag(r).nome).join(' e ')}.` : 'Giornata chiusa.'); if (m.vincitori.length) avvisa(null, `Ragazzo del giorno: ${m.vincitori.map(r => rag(r).nome).join(' e ')}.`, 'mvp' + v); },
  riparazione(v) { scrivi('', { riparazioneAperta: v === '1' }, true); if (v === '1') avvisa(null, 'Il mercato di riparazione è aperto: in Squadre puoi cambiare un ragazzo.', 'riparazione'); },
  async ripara() {
    const me = chi(), mie = L.rosaDi(S, me), lib = L.riparabili(S, me).sort((a, b) => a.nome.localeCompare(b.nome));
    if (!lib.length) return errore('Non ci sono ragazzi liberi da prendere.');
    const d = await dialogo(`<h3>Mercato di riparazione</h3><p class="tenue">Una volta sola: scegli con attenzione.</p><label>Lasci<select name="lascia">${mie.map(a => `<option value="${a.id}">${esc(rag(a.r).nome)}</option>`).join('')}</select></label><label>Prendi<select name="prendi">${lib.map(r => `<option value="${r.id}">${esc(r.nome)}${r.sq ? ' (' + esc(r.sq) + ')' : ''}</option>`).join('')}</select></label>`, 'Cambia');
    if (!d || !S || !L.riparazioneAperta(S)) return;
    const ora = Date.now(), x = S.acquisti.find(a => a.id === d.lascia), id2 = S.lobby.set.mercato === 'budget' ? `${me}_${d.prendi}` : d.prendi, y = S.acquisti.find(a => a.id === id2);
    scrivi('riparazioni/' + me, { pid: me, lascia: d.lascia, lasciaR: x.r, prendi: d.prendi, ora });
    scrivi('acquisti/' + d.lascia, { pid: '', storia: [...(x.storia || []), { pid: me, fino: ora }] }, true);
    if (y) scrivi('acquisti/' + id2, { pid: me, storia: [...(y.storia || []), { pid: '', fino: ora }] }, true);
    else scrivi('acquisti/' + id2, { r: d.prendi, pid: me, prezzo: 0, ora, dal: ora });
    avviso(`Fatto: ${rag(x.r).nome} è libero, ${rag(d.prendi).nome} è nella tua squadra.`);
  },
  async jolly(v) {
    const me = chi(), mie = L.rosaDi(S, me);
    if (v === 'raddoppio') {
      const d = await dialogo(`<h3>Raddoppio</h3><p class="tenue">Oggi i punti di questo ragazzo valgono doppio per la tua squadra. Una volta sola in tutto il campo.</p><label>Ragazzo<select name="r">${mie.map(a => `<option value="${a.r}">${esc(rag(a.r).nome)}</option>`).join('')}</select></label>`, 'Usa il jolly');
      if (d && S) { scrivi('jolly/' + me, { tipo: 'raddoppio', r: d.r, giorno: oggi(), ora: Date.now() }); avviso(`Raddoppio su ${rag(d.r).nome} per oggi.`); }
      return;
    }
    const { validi } = L.valuta(S), mieR = new Set(mie.map(a => a.r));
    const malus = validi.filter(e => mieR.has(e.r) && e.pt < 0).sort((a, b) => b.ora - a.ora);
    if (!malus.length) return errore('Nessun malus da annullare per ora: tieni lo scudo per dopo.');
    const d = await dialogo(`<h3>Scudo</h3><p class="tenue">Annulla un malus per la tua squadra. Una volta sola in tutto il campo.</p><label>Malus<select name="e">${malus.map(e => `<option value="${e.id}">${esc(rag(e.r).nome)} ${esc(reg(e.regola).testo)} (${pti(e.pt * L.molt(S, e.giorno))}), ${esc(data(e.giorno, { weekday: 'short', day: 'numeric' }))}</option>`).join('')}</select></label>`, 'Usa il jolly');
    if (d && S) { scrivi('jolly/' + me, { tipo: 'scudo', evento: d.e, ora: Date.now() }); avviso('Scudo usato: quel malus non conta più.'); }
  },
  copiasicura() {
    const dati = { fantacampo: 1, salvata: new Date().toISOString(), codice: S.codice, lobby: S.lobby, ...Object.fromEntries(COLL.map(c => [c, S[c].map(({ id, ...x }) => ({ id, ...x }))])) };
    const nome = `Fantacampo ${S.lobby.nome} ${oggi()}.json`.replace(/[^\p{L}\p{N} ._-]/gu, '');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(dati, null, 1)], { type: 'application/json' })), download: nome }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    avviso('Copia scaricata: tienila al sicuro.');
  },
  ricarica() {
    const f = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    f.onchange = async () => { try { const d = JSON.parse(await f.files[0].text()); if (!d.fantacampo || !d.lobby) throw Error('file'); await ricaricaCopia(d); } catch (e) { if (e.message === 'file') errore('Questo file non è una copia del Fantacampo.'); else guasto(e); } };
    f.click();
  },
  vediTutte() { ui.vediTutte = !ui.vediTutte; disegna(); },
  novitaok() { novitaChiuse = true; try { localStorage.setItem(VER, VERSIONE); } catch {} disegna(); },
  async novitatutte() { await dialogo(`<h3>Novità</h3>${daRaccontare().map(n => `<h4>${esc(n.titolo)}</h4><ul class="punti">${n.voci.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}`, 'Ho capito', true); AZ.novitaok(); },
  async nuovoscambio() {
    const me = chi(), altri = S.capi.filter(c => c.id !== me && L.rosaDi(S, c.id).length);
    const d1 = await dialogo(`<h3>Proponi uno scambio</h3><p class="tenue">1 di 2: con chi?</p><label>Capo<select name="pid">${altri.map(c => `<option value="${c.id}">${esc(c.squadra)} (${esc(c.nome)})</option>`).join('')}</select></label>`, 'Avanti');
    if (!d1 || !S) return;
    const loro = L.rosaDi(S, d1.pid), mie = L.rosaDi(S, me);
    const d2 = await dialogo(`<h3>Scambio con ${esc(capo(d1.pid).squadra)}</h3><p class="tenue">2 di 2: chi vuoi e chi dai in cambio.</p><label>Vuoi<select name="ricevi">${loro.map(a => `<option value="${a.id}">${esc(rag(a.r).nome)}</option>`).join('')}</select></label><label>In cambio dai<select name="dai">${mie.map(a => `<option value="${a.id}">${esc(rag(a.r).nome)}</option>`).join('')}</select></label><p class="tenue">${esc(capo(d1.pid).nome)} riceve la proposta e deve accettare.</p>`, 'Proponi');
    if (!d2 || !S) return;
    return proponiScambio(me, S.acquisti.find(a => a.id === d2.ricevi), d2.dai);
  },
  async proponievento() {
    const ad = admin(), d = await dialogo(`<h3>${ad ? 'Aggiungi un evento' : 'Proponi un evento'}</h3><label>Il ragazzo…<input name="testo" required maxlength="60" placeholder="perde la torcia nel bosco"></label>
      <div class="due"><label>Punti<select name="pt">${[-5, -3, -2, -1, 1, 2, 3, 5].map(n => `<option value="${n}" ${n === -1 ? 'selected' : ''}>${n > 0 ? '+' : ''}${n}</option>`).join('')}</select></label><label>Quando vale<select name="freq">${Object.entries(FREQ).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div>`, ad ? 'Aggiungi' : 'Proponi');
    if (!d || !S) return;
    const x = { testo: d.testo.trim(), pt: +d.pt, freq: d.freq };
    if (ad) { aggiungiRegola(x); return avviso('Evento aggiunto: si può segnare subito.'); }
    const k = id(); scrivi('proposte/' + k, { ...x, da: S.pid, stato: 'proposto', ora: Date.now() }); avviso('Proposta inviata a chi gestisce.');
    avvisa(Object.keys(S.lobby.admins).filter(p => S.lobby.admins[p]), `${capo(S.pid).nome} propone un evento: “${x.testo}”.`, 'proposta' + k);
  },
  approva(v) { const x = S.proposte.find(q => q.id === v); if (!x) return; aggiungiRegola(x); scrivi('proposte/' + v, { stato: 'approvato' }, true); avviso('Evento approvato: si può segnare.'); avvisa([x.da], `Il tuo evento “${x.testo}” è approvato: si può segnare.`, 'proposta' + v); },
  scarta(v) { const x = S.proposte.find(q => q.id === v); scrivi('proposte/' + v, { stato: 'scartato' }, true); if (x) avvisa([x.da], `Il tuo evento “${x.testo}” non è stato approvato.`, 'proposta' + v); },
  async albo(v, b) {
    const x = JSON.parse(b.dataset.l), m = mem.get().find(q => q.codice === x.codice);
    const fz = ['🥇', '🥈', '🥉'];
    const r = await dialogo(`<h3>🏆 ${esc(x.nome)}</h3>${x.inizio ? `<p class="tenue">Dal ${esc(data(x.inizio, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>` : ''}
      ${x.classifica?.length ? '' : '<p>I dettagli di questo campo compaiono dopo che lo apri una volta.</p>'}
      ${x.classifica?.length ? '<h4>Squadre</h4>' : ''}<ol class="elenco">${(x.classifica || []).map((c, i) => `<li><span class="num pos">${fz[i] || c.pos}</span><span class="c"><b>${esc(c.squadra)}</b><small>${esc(c.nome)}</small></span><span class="num t">${pti(c.tot)}</span></li>`).join('')}</ol>
      ${x.podio?.length ? `<h4>Ragazzi</h4><ol class="elenco">${x.podio.map((r, i) => `<li><span class="num pos">${fz[i]}</span><span class="c"><b>${esc(r.nome)}</b><small>${esc(r.sq)}</small></span><span class="num t">${pti(r.tot)}</span></li>`).join('')}</ol>` : ''}
      ${x.premi?.length ? `<h4>Premi</h4><ul class="elenco">${x.premi.map(p => `<li><span class="c"><small>${esc(p.titolo)}</small><b>${esc(p.chi)}</b><small>${esc(p.perche)}</small></span></li>`).join('')}</ul>` : ''}`, m && !S ? 'Apri la lobby' : 'Chiudi', !(m && !S));
    if (r && m && !S) apri(m.codice, m.dove);
  },
  guida: () => dialogo(guida(), 'Ho capito', true),
  archivioApri() { ui.archivio = !ui.archivio; },
  aggiungigiorno() { tieniSpec(); const usati = ui.spec.map(r => r.g), g = L.giorniCampo(S.lobby.set).find(x => !usati.includes(x)); if (g) ui.spec.push({ k: id(), g, m: 2 }); disegna(); },
  togligiorno(v) { tieniSpec(); ui.spec = ui.spec.filter(r => r.k !== v); disegna(); },
  tit(v) { const m = S.lobby.set.titolari; if (ui.tit.includes(v)) { ui.tit = ui.tit.filter(x => x !== v); if (ui.cap === v) ui.cap = null; } else if (ui.tit.length < m) ui.tit.push(v); else return avviso(`Hai già ${m} titolari: togline uno prima.`); disegna(); },
  cap(v) { ui.cap = v; disegna(); },
  salvaform() { const g = L.giornoAperto(S.lobby.set), me = chi(); if (!g || ui.fk !== me + g) { disegna(); return errore('Il tempo per questa giornata è scaduto: controlla la formazione e salva di nuovo.'); } scrivi(`formazioni/${me}_${g}`, { pid: me, giorno: g, tit: ui.tit, cap: ui.cap || null, ora: Date.now() }); avviso('Formazione salvata.'); },
};
function proponiScambio(me, loro, dai) {
  if (!loro || !dai) return;
  if (!L.puoScambiare(S, me, oggi())) return errore('Ora gli scambi non si possono fare.');
  if (S.acquisti.some(a => a.pid === me && a.r === loro.r)) return errore(`${rag(loro.r).nome} è già nella tua squadra.`);
  if (S.acquisti.some(a => a.pid === loro.pid && a.r === acqR(dai))) return errore(`${capo(loro.pid).squadra} ha già ${rag(acqR(dai)).nome}.`);
  const k = id(); scrivi('scambi/' + k, { da: me, a: loro.pid, dai, ricevi: loro.id, stato: 'proposto', ora: Date.now() }); avviso(`Proposta inviata a ${capo(loro.pid).nome}.`);
  avvisa([loro.pid], `${capo(me).nome} ti propone uno scambio: ${rag(acqR(dai)).nome} per ${rag(loro.r).nome}.`, 'scambio' + k);
}
function aggiungiRegola(x) { const n = Math.max(-1, ...S.regole.map(r => +r.n || 0)) + 1; scrivi('regole/' + id(), { testo: x.testo, pt: +x.pt, freq: x.freq || 'ogni', n }); }
// Come si gioca: una spiegazione breve, adatta alle impostazioni della lobby
function guida() {
  const s = S.lobby.set, m = { asta: 'all’asta: chi gestisce mette un ragazzo all’asta e chi offre di più lo prende', turni: 'a turno: ognuno sceglie un ragazzo quando tocca a lui', budget: 'con un budget: ognuno compra chi vuole con i suoi crediti' }[s.mercato];
  const p = [
    ['1. Le squadre', `Ogni capo forma una squadra di ${s.rosa} ragazzi, ${m}. Si fa nella scheda Mercato.${(s.nascoste || {})[s.mercato] ? ' Durante il mercato vedi solo la tua squadra: le altre si scoprono quando inizia il campo.' : ''}`],
    ['2. Il campo', 'Quando un ragazzo combina qualcosa, chi lo vede lo segna in Segna: tocca il ragazzo, poi l’evento. I punti vanno alla squadra che ha quel ragazzo.'],
    s.formazione && ['Formazione', `Ogni giorno, entro le ${s.blocco}, scegli i ${s.titolari} titolari in Squadre: fanno punti solo loro${s.capitano ? ', e il capitano vale doppio' : ''}.`],
    L.imp(S, 'scambi') && ['Scambi', 'Durante il campo, in Squadre, premi “Proponi uno scambio”: scegli un capo, il ragazzo che vuoi e quello che dai. Se accetta, i punti fatti finora restano a chi li ha fatti.'],
    L.imp(S, 'sfide') && ['Sfide', 'Ogni giorno i capi si sfidano a coppie: vince chi fa più punti quel giorno. In Classifica, la scheda Sfide mostra chi ne ha vinte di più.'],
    L.imp(S, 'pronostici') && ['Pronostico', `Ogni mattina, entro le ${s.blocco}, in Segna indovina chi combinerà cosa: se succede prendi ${L.imp(S, 'ptPronostico')} punti.`],
    L.imp(S, 'riparazione') && ['Mercato di riparazione', 'Quando chi gestisce lo apre, in Squadre puoi lasciare un tuo ragazzo e prenderne uno libero, una volta sola.'],
    L.imp(S, 'mvp') && ['Ragazzo del giorno', `La sera, in Segna, vota chi si è distinto. Quando chi gestisce chiude la giornata, chi lo ha in squadra prende ${L.imp(S, 'ptMvp')} punti.`],
    L.imp(S, 'jolly') && ['Jolly', 'In Squadre, una volta sola in tutto il campo: raddoppio (un tuo ragazzo vale doppio per oggi) oppure scudo (annulli un malus).'],
    L.imp(S, 'proposte') && ['Eventi al volo', 'Se succede qualcosa che non è tra gli eventi, proponilo in fondo a Segna: chi gestisce lo approva e si può segnare.'],
    ['Alla fine', 'Chi gestisce chiude il campo: compaiono vincitore, podio dei ragazzi e premi, e il campo entra nell’albo d’oro.'],
  ].filter(Boolean);
  return `<h3>Come si gioca</h3>${p.map(([t, d]) => `<h4>${t}</h4><p>${d}</p>`).join('')}`;
}
// La giornata in breve, come pagina e come testo per WhatsApp
function testoGiornata(x) {
  const sq = id => capo(id).squadra, h = [], t = [`📜 ${S.lobby.nome}: ${x.g === oggi() ? 'la giornata di oggi' : data(x.g, { weekday: 'long', day: 'numeric', month: 'long' })}`];
  if (!x.n) { h.push('<p>Oggi nessuno ha combinato niente. Strano.</p>'); t.push('Nessun evento segnato.'); }
  if (x.eventi.length) { h.push(`<h4>Da ricordare</h4><ul class="punti">${x.eventi.map(e => `<li><b>${esc(rag(e.r).nome)}</b> ${esc(reg(e.regola).testo)} (${e.p > 0 ? '+' : ''}${pti(e.p)})${e.nota ? `: “${esc(e.nota)}”` : ''}</li>`).join('')}</ul>`); t.push('', 'Da ricordare:', ...x.eventi.map(e => `• ${rag(e.r).nome} ${reg(e.regola).testo} (${e.p > 0 ? '+' : ''}${pti(e.p)})${e.nota ? ': “' + e.nota + '”' : ''}`)); }
  const mov = [x.migliore && `La squadra migliore della giornata è ${sq(x.migliore.id)}, con ${pti(x.migliore.oggi)} punti.`, x.su && `${sq(x.su.id)} sale dal ${x.su.da}° al ${x.su.a}° posto.`, x.giu && `${sq(x.giu.id)} scende dal ${x.giu.da}° al ${x.giu.a}° posto.`].filter(Boolean);
  if (mov.length) { h.push(`<h4>In classifica</h4><ul class="punti">${mov.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`); t.push('', ...mov); }
  const sf = x.sfide.filter(y => y.b);
  if (sf.length) { const r = sf.map(y => `${sq(y.a)} ${pti(y.pa)} – ${pti(y.pb)} ${sq(y.b)}`); h.push(`<h4>Sfide</h4><ul class="punti">${r.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`); t.push('', 'Sfide:', ...r.map(m => '• ' + m)); }
  if (x.mvp?.chiuso && x.mvp.vincitori.length) { const m = `Ragazzo del giorno: ${x.mvp.vincitori.map(r => rag(r).nome).join(' e ')}`; h.push(`<h4>${esc(m)}</h4>`); t.push('', '🏅 ' + m); }
  return { html: h.join(''), testo: t.join('\n') };
}
// Ricarica una copia di sicurezza in una lobby nuova. Chi ricarica sceglie quale capo è; gli altri rientrano con "Sono io".
async function ricaricaCopia(d) {
  const capi = d.capi || [];
  if (!capi.length) return errore('Nella copia non ci sono capi.');
  const s = await dialogo(`<h3>Ricarica la copia</h3><p>Lobby <b>${esc(d.lobby.nome)}</b>, salvata il ${esc(new Date(d.salvata).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' }))}.</p><p class="tenue">Diventa una lobby nuova, con un codice nuovo. Gli altri capi entrano con il codice e premono “Sono io”.</p><label>Chi sei tu?<select name="pid">${capi.map(c => `<option value="${esc(c.id)}" ${c.id === d.lobby.host ? 'selected' : ''}>${esc(c.nome)} (${esc(c.squadra)})</option>`).join('')}</select></label>${condivisa ? `<label class="riga"><input type="checkbox" name="loc">Solo su questo telefono</label>` : ''}`, 'Ricarica');
  if (!s) return;
  chiudi(); A = condivisa && !s.loc ? await remoto() : locale(); const c = casuale(6), u = A.uid, io = s.pid, L0 = d.lobby;
  avviso('Ricarico la copia…');
  await A.scrivi('lobby/' + c, { nome: L0.nome, admins: { [u]: true }, host: u, stato: 'preparazione', aperta: true, ordine: [], set: L0.set });
  await A.scrivi(`lobby/${c}/accessi/${u}`, { pid: u });
  for (const k of capi) { const { id: pid, uid, ...x } = k; await A.scrivi(`lobby/${c}/capi/${pid}`, { ...x, aperto: true }); }
  await A.scrivi('lobby/' + c, { admins: { ...(L0.admins || {}), [io]: true, [u]: false }, host: io }, true);
  await A.scrivi(`lobby/${c}/accessi/${u}`, { pid: io });
  await A.scrivi(`lobby/${c}/capi/${io}`, { aperto: false, uid: u }, true);
  for (const col of COLL.filter(x => x !== 'capi')) for (const { id: k, ...x } of d[col] || []) await A.scrivi(`lobby/${c}/${col}/${k}`, x);
  const { admins, host, ...resto } = L0; void admins; void host;
  await A.scrivi('lobby/' + c, { ...resto, aperta: true }, true);
  await apri(c, A.tipo); avviso(`Copia ricaricata. Codice della lobby: ${c}.`);
}
// Crea una lobby: da zero oppure copiando impostazioni, eventi e ragazzi di un'altra
async function nuovaLobby({ extra = {}, nome, capo: n, squadra, dove, set = L.IMPOSTAZIONI, regole = L.EVENTI_BASE.map(([testo, pt, freq], i) => ({ testo, pt, freq, n: i })), ragazzi = [], col = tinta(0) }) {
  chiudi(); A = dove === 'condivisa' ? await remoto() : locale(); const c = casuale(6), u = A.uid;
  await A.scrivi('lobby/' + c, { nome, admins: { [u]: true }, host: u, stato: 'preparazione', aperta: true, ordine: [], set, ...extra });
  await A.scrivi(`lobby/${c}/accessi/${u}`, { pid: u });
  await A.scrivi(`lobby/${c}/capi/${u}`, { nome: n, squadra, uid: u, ...col });
  await Promise.all(regole.map((r, i) => A.scrivi(`lobby/${c}/regole/e${i}`, r)));
  await Promise.all(ragazzi.map(r => A.scrivi(`lobby/${c}/ragazzi/${id()}`, r)));
  await apri(c, A.tipo);
}
// Prima di ridisegnare, ricorda quello che è stato scelto nei menu delle giornate speciali
const tieniSpec = () => { for (const r of ui.spec || []) { const g = document.getElementById('sg_' + r.k), m = document.getElementById('sm_' + r.k); if (g) r.g = g.value; if (m) r.m = +m.value; } };
const FORM = {
  voto(d) {
    const g = oggi(); if ((S.lobby.mvpChiusi || {})[g]) return errore('La giornata è già chiusa.');
    scrivi(`voti/${S.pid}_${g}`, { pid: S.pid, giorno: g, r: d.r, ora: Date.now() }); avviso(`Hai votato ${rag(d.r).nome}. Resta segreto fino alla chiusura della giornata.`);
  },
  pronostico(d) {
    if (!pronosticoAperto()) return errore('Il pronostico di oggi è chiuso.');
    const g = oggi(); scrivi(`pronostici/${S.pid}_${g}`, { pid: S.pid, giorno: g, r: d.r, regola: d.regola, ora: Date.now() }); avviso(`Pronostico salvato: ${rag(d.r).nome} ${reg(d.regola).testo}.`);
  },
  crea: d => nuovaLobby({ nome: d.nome.trim(), capo: d.capo.trim(), squadra: d.squadra.trim(), dove: condivisa ? 'condivisa' : 'locale' }),
  async codice(d) {
    const c = ui.entra.codice, k = d.k.toUpperCase().replace(/[^A-Z0-9]/g, ''), r = k.length === 8 && await A.leggi(`lobby/${c}/rientri/${k}`);
    if (!r || r.scade < Date.now()) return errore('Codice sbagliato o scaduto: creane uno nuovo dal telefono vecchio.');
    dimentica(c);
    await A.scrivi(`lobby/${c}/accessi/${A.uid}`, { pid: r.pid, codice: k });
    await A.scrivi(`lobby/${c}/capi/${r.pid}`, { aperto: false, uid: A.uid }, true);
    A.togli(`lobby/${c}/rientri/${k}`).catch(() => {});
    await apri(c, 'condivisa'); avviso('Sei rientrato da questo telefono.');
  },
  async cerca(d) {
    const c = d.cod.trim().toUpperCase(); A = await remoto(); const l = await A.leggi('lobby/' + c);
    if (!l) return errore('Nessuna lobby con questo codice.');
    if (await A.leggi(`lobby/${c}/accessi/${A.uid}`)) return apri(c, 'condivisa');
    ui = { vista: 'entra', sel: [], entra: { codice: c, nome: l.nome, aperta: l.aperta, capi: await A.elenco(`lobby/${c}/capi`) } }; disegna();
  },
  async unisci(d) { const c = ui.entra.codice, u = A.uid; await A.scrivi(`lobby/${c}/accessi/${u}`, { pid: u }); await A.scrivi(`lobby/${c}/capi/${u}`, { nome: d.capo.trim(), squadra: d.squadra.trim(), uid: u, ...tinta(ui.entra.capi.length) }); await apri(c, 'condivisa'); },
  set(d, f) {
    const s = { ...S.lobby.set }, usa = n => !f.elements[n].disabled;
    for (const n of ['inizio', 'mercato', 'blocco', 'segna']) if (usa(n)) s[n] = d[n];
    for (const n of ['giorni', 'rosa', 'crediti', 'titolari']) if (usa(n)) s[n] = +d[n];
    for (const n of ['formazione', 'capitano']) if (usa(n)) s[n] = !!d[n];
    for (const n of ['scambi', 'sfide', 'pronostici', 'proposte', 'riparazione', 'mvp', 'jolly', 'giornata']) s[n] = !!d[n];
    s.ptMvp = Math.max(1, +d.ptMvp || 3);
    s.nascoste = { asta: !!d.n_asta, turni: !!d.n_turni, budget: !!d.n_budget };
    s.maxScambi = +d.maxScambi || 0; s.scambiFino = d.scambiFino || ''; s.ptPronostico = Math.max(1, +d.ptPronostico || 3);
    // Si scrivono tutti i giorni, anche quelli normali: il salvataggio unisce le mappe e non toglierebbe un giorno
    // Si scrivono anche i giorni tornati normali: il salvataggio unisce le mappe e non toglierebbe una chiave
    s.molt = Object.fromEntries([...Object.keys(s.molt || {}), ...L.giorniCampo(s)].map(g => [g, 1]));
    for (const k in d) if (k.startsWith('sg_')) s.molt[d[k]] = +d['sm_' + k.slice(3)];
    ui.spec = null;
    if (s.formazione && s.titolari > s.rosa) return errore('I titolari non possono essere più dei ragazzi per squadra.');
    if (s.mercato === 'asta' && s.crediti < s.rosa) return errore('Serve almeno un credito per ogni ragazzo della squadra.');
    scrivi('', { nome: d.nome.trim(), aperta: !!d.aperta, set: s }, true); ui.vista = 'lobby'; disegna(); avviso('Impostazioni salvate.');
  },
  ragazzi(d, f) {
    const gia = new Set(S.ragazzi.map(r => r.nome.toLowerCase())), doppi = [];
    for (const riga of d.t.split('\n')) { const [n, q = '', p] = riga.split(',').map(x => x.trim()); if (!n) continue; if (gia.has(n.toLowerCase())) { doppi.push(n); continue; } gia.add(n.toLowerCase()); scrivi('ragazzi/' + id(), { nome: n.slice(0, 24), sq: q.slice(0, 24), prezzo: Math.max(0, Math.round(+p)) || 10 }); }
    f.reset(); f.t.dataset.mosso = ''; if (doppi.length) errore(`Già in elenco: ${doppi.join(', ')}. Aggiungi l’iniziale del cognome.`);
  },
  regola(d, f) { scrivi('regole/' + id(), { testo: d.testo.trim(), pt: +d.pt, freq: d.freq, n: Date.now() }); f.reset(); f.querySelectorAll('[data-mosso]').forEach(e => e.dataset.mosso = ''); },
};
// Immagine della classifica da mandare sul gruppo dei capi: un SVG con i caratteri dentro, passato a PNG
const base64 = async u => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); };
async function resoconto() {
  avviso('Preparo l’immagine…');
  const cl = L.classifica(S), fin = S.lobby.stato === 'finito', pr = S.ragazzi.length ? L.puntiRagazzi(S).slice(0, 3) : [], W = 1080, top = 560;
  const righe = cl.slice(0, 10), H = top + 170 + righe.length * 92 + (pr.length ? 190 : 40) + 70;
  const [lo, ar] = await Promise.all([base64('londrina.woff2'), base64('archivo.woff2')]).catch(() => ['', '']);
  const sc = scena([...cl].sort((a, b) => a.id < b.id ? -1 : 1).map(c => ({ tot: c.tot, col: coloriDi(c, S.capi) })), false, true, false).replace('<svg class="scena"', `<svg x="0" y="0" width="${W}" height="${top}"`).replace('var(--cielo)', '#9fd3ee');
  const fz = (c, x, y, l) => faz(c, l).replace('<svg class="fazz"', `<svg x="${x}" y="${y}"`);
  const t = (x, y, testo, st) => `<text x="${x}" y="${y}" ${st}>${esc(testo)}</text>`, L1 = 'font-family="Londrina" font-weight="900"', A1 = 'font-family="Archivo"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>@font-face{font-family:Londrina;src:url(data:font/woff2;base64,${lo})}@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${ar})}</style>
  <rect width="${W}" height="${H}" fill="#e3efd3"/><rect width="${W}" height="${top}" fill="#9fd3ee"/>${sc}
  <rect y="${top}" width="${W}" height="14" fill="#f5c12e"/>
  ${t(60, top + 92, S.lobby.nome, `${L1} font-size="64" fill="#12331f"`)}${t(60, top + 136, fin ? 'Classifica finale del Fantacampo' : `Classifica dopo ${giocati().length} giorni di campo`, `${A1} font-size="30" fill="#41604b"`)}
  ${righe.map((c, i) => { const y = top + 170 + i * 92; return `${c.pos === 1 ? `<rect x="40" y="${y}" width="${W - 80}" height="84" rx="14" fill="#f5c12e"/>` : `<line x1="60" x2="${W - 60}" y1="${y + 88}" y2="${y + 88}" stroke="#12331f55" stroke-width="2" stroke-dasharray="6 6"/>`}
    ${t(74, y + 58, c.pos, `${L1} font-size="40" fill="#12331f"`)}${fz(c, 120, y + 14, 56)}${t(196, y + 44, c.squadra, `${L1} font-size="38" fill="#12331f"`)}${t(196, y + 74, c.nome, `${A1} font-size="24" fill="#41604b"`)}${t(W - 70, y + 58, pti(c.tot), `${L1} font-size="46" fill="#12331f" text-anchor="end"`)}`; }).join('')}
  ${pr.length ? `${t(60, H - 210, 'I ragazzi più in forma', `${L1} font-size="40" fill="#12331f"`)}${pr.map((r, i) => t(60, H - 160 + i * 40, `${i + 1}. ${r.nome}${r.sq ? ' (' + r.sq + ')' : ''}: ${pti(r.tot)}`, `${A1} font-size="28" fill="#12331f"`)).join('')}` : ''}
  ${t(W - 60, H - 34, 'Fantacampo', `${L1} font-size="30" fill="#1c5631" text-anchor="end"`)}</svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }); cv.getContext('2d').drawImage(img, 0, 0);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), nome = `Fantacampo ${S.lobby.nome}.png`.replace(/[^\p{L}\p{N} ._-]/gu, '');
  const file = new File([blob], nome, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: S.lobby.nome }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nome }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  window.__ultimoResoconto = svg; avviso('Immagine scaricata.');
}
const guasto = e => { console.error(e); errore(/network|offline|unavailable/.test(e.code || e.message) ? 'Serve la rete per questo passaggio: riprova quando prende.' : /permission/.test(e.code) ? 'Accesso negato. Controlla codice e ingressi aperti.' : /operation-not-allowed|configuration-not-found/.test(e.code) ? 'Attiva l’accesso anonimo in Firebase Authentication.' : e.message); };
app.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; try { await AZ[b.dataset.a](b.dataset.v, b); } catch (x) { guasto(x); } });
app.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button:not([type=button])'); b.disabled = true; try { await FORM[f.dataset.f](Object.fromEntries(new FormData(f)), f); } catch (x) { guasto(x); } b.disabled = false; });
app.addEventListener('input', e => { e.target.dataset.mosso = 1; if (e.target.classList.contains('cerca')) filtra(); });
// Se manca un campo obbligatorio lo diciamo noi: nell'app installata su iPhone il browser a volte non mostra niente
let ultimoVuoto = 0;
document.addEventListener('invalid', e => { const i = e.target; if (Date.now() - ultimoVuoto < 500) return; ultimoVuoto = Date.now(); const l = i.closest('label'), n = l ? (l.childNodes[0]?.textContent || '').trim() : ''; errore(n ? `Scrivi prima: ${n}.` : 'Manca qualcosa da scrivere.'); i.focus(); }, true);
// Il dado propone un nome di squadra, nella pagina e nei riquadri
document.addEventListener('click', e => { const b = e.target.closest('[data-dado]'); if (!b) return; e.preventDefault(); const i = b.parentElement.querySelector('input'), altri = NOMI.filter(n => n !== i.value); i.value = altri[Math.random() * altri.length | 0]; i.dataset.mosso = 1; });
app.addEventListener('change', e => { const c = e.target.dataset.c; if (c) { ui[c] = e.target.value; e.target.dataset.mosso = ''; disegna(); } });
addEventListener('online', disegna); addEventListener('offline', disegna);
// A mezzanotte o all'ora di blocco la pagina si aggiorna da sola
let eraNotte = notte();
setInterval(() => {
  if (S && !$('#dialogo').open) { const g = oggi(); if (ui.ieri && ui.ieri !== g) ui.giorno = null; ui.ieri = g; disegna(); }
  else if (!S && !$('#dialogo').open && notte() !== eraNotte) disegna();   // la schermata iniziale cambia cielo al tramonto e all'alba
  eraNotte = notte(); promemoria();
}, 60000);
// Mezz'ora prima del blocco della formazione, una volta al giorno
function promemoria() {
  if (!pronto() || S.lobby.stato !== 'campo' || !S.lobby.set.formazione || !S.capi.some(c => c.id === S.pid)) return;
  const g = L.giornoAperto(S.lobby.set), k = 'fantacampo-prom-' + S.codice + g; if (g !== oggi()) return;
  const manca = new Date(`${g}T${S.lobby.set.blocco}:00`) - Date.now();
  if (manca > 0 && manca <= 18e5 && !localStorage.getItem(k)) { localStorage.setItem(k, 1); notifica(S.lobby.nome, `Mancano ${Math.ceil(manca / 6e4)} minuti al blocco della formazione.`, 'formazione'); }
}

disegna();
// Si riapre da sola solo l'ultima lobby con il mercato o il campo in corso: lì serve fare in fretta.
// Le altre si scelgono dalla schermata iniziale.
const ultima = mem.get()[0];
if (ultima && ['mercato', 'campo'].includes(ultima.stato) && !new URLSearchParams(location.search).get('l')) apri(ultima.codice, ultima.dove).catch(e => { esci(); guasto(e); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
