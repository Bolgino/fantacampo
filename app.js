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
const COLL = ['capi', 'ragazzi', 'regole', 'acquisti', 'eventi', 'formazioni', 'lotto'];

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
const notte = () => { const h = new Date().getHours(); return S?.lobby?.stato === 'finito' || h >= 21 || h < 6; };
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
    ricorda(codice, dove, l.nome); disegna();
  }, ko));
  for (const c of COLL) stop.push(A.raccolta(P(c), (r, n) => { if (!S) return; S[c] = r; S.attesa[c] = n; disegna(); }, ko));
}
function chiudi() { stop.forEach(f => f()); stop = []; S = null; }
function esci() { chiudi(); ui = { vista: 'inizio', sel: [] }; disegna(); }
// Il colore si fissa all'ingresso, così non cambia quando arrivano altri capi
const tinta = n => { const [col1, col2] = COLORI[n % COLORI.length]; return { col1, col2 }; };
const ricorda = (codice, dove, nome) => mem.set([{ codice, dove, nome, uid: A.uid, pid: S.pid }, ...mem.get().filter(x => x.codice !== codice)]);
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
}

function inizio() {
  const mie = mem.get(), cod = new URLSearchParams(location.search).get('l') || '';
  if (ui.entra) return entra();
  return `<main><div class="copertina ${notte() ? 'notte' : ''}"><div><h1 aria-label="Fantacampo">${logo(pc.matches ? 250 : 230, true)}</h1>
  <p>Ogni capo compra una squadra di ragazzi. Quello che combinano al campo fa punti.</p></div>${scena([], notte(), true, pc.matches)}</div>
  ${installa(ios ? 'Su iPhone fallo prima di entrare in una lobby.' : '')}${configRotta ? '<p class="nota male">Il file firebase-config.js non è leggibile, quindi la condivisione è spenta. Deve contenere solo “export default { … }”, senza import.</p>' : ''}
  ${due(`${mie.length ? `<h2>Le tue lobby</h2><ul class="elenco">${mie.map(m => `<li><button class="r" data-a="apri" data-v="${esc(m.codice)}" data-d="${esc(m.dove)}"><span class="c"><b>${esc(m.nome)}</b><small>codice ${esc(m.codice)}${m.dove === 'locale' ? ', solo su questo dispositivo' : ''}</small></span><span>Apri</span></button></li>`).join('')}</ul>` : ''}
  ${condivisa ? `<form data-f="cerca"><h2>Entra in una lobby</h2><label>Codice<input id="cod" name="cod" required maxlength="6" autocapitalize="characters" autocomplete="off" value="${esc(cod)}"></label>
  <p class="tenue">Su iPhone aggiungi prima il sito alla schermata Home ed entra da lì.</p><div class="fila"><button class="pieno">Entra</button></div></form>` : ''}`, `<form data-f="crea"><h2>Crea una lobby</h2>
  ${condivisa ? '' : '<p class="nota">La condivisione tra telefoni si attiva collegando Firebase. Per ora la lobby resta su questo telefono.</p>'}
  <label>Nome del campo<input id="cn" name="nome" required maxlength="40" placeholder="Campo estivo 2027"></label>
  <div class="due"><label>Il tuo nome<input id="ct" name="capo" required maxlength="24"></label><label>La tua squadra<input id="cs" name="squadra" required maxlength="28"></label></div>
  <div class="fila"><button class="pieno">Crea lobby</button></div></form>`, mie.length || condivisa ? '' : 'una')}</main>`;
}
function entra() {
  const e = ui.entra, ap = e.capi.filter(c => c.aperto);
  return `<main><div class="copertina"><div><h1>${esc(e.nome)}</h1></div>${scena([], false, true, pc.matches)}</div><div class="stretta">
  ${e.aperta ? `<form data-f="unisci"><h2>Entra con una squadra nuova</h2><div class="due"><label>Il tuo nome<input id="un" name="capo" required maxlength="24"></label><label>La tua squadra<input id="us" name="squadra" required maxlength="28"></label></div><div class="fila"><button class="pieno">Entra nella lobby</button></div></form>` : '<p class="nota">Gli ingressi sono chiusi. Chiedi a chi gestisce la lobby di riaprirli.</p>'}
  ${ap.length ? `<h2>Sei già in squadra?</h2><ul class="elenco">${ap.map(c => `<li>${fazzolettone(coloriDi(c, e.capi))}<span class="c"><b>${esc(c.nome)}</b><small>${esc(c.squadra)}</small></span><button data-a="rientra" data-v="${c.id}">Sono io</button></li>`).join('')}</ul>` : '<p class="tenue">Hai cambiato telefono? Chiedi a chi gestisce di premere “Cambia telefono” accanto al tuo nome.</p>'}
  <div class="fila"><button data-a="indietro">Indietro</button></div></div></main>`;
}

function schede() {
  const s = S.lobby.stato;
  if (s === 'preparazione') return [['lobby', 'Lobby'], ['ragazzi', 'Ragazzi'], ['regole', 'Eventi']];
  if (s === 'mercato') return [['mercato', 'Mercato'], ['squadre', 'Squadre'], ['regole', 'Eventi'], ['lobby', 'Lobby']];
  return [['prima', 'Classifica'], ['segna', 'Segna'], ['squadre', 'Squadre'], ['diario', 'Diario'], ['lobby', 'Lobby']];
}
const VISTE = { lobby, ragazzi, regole, mercato, squadre, prima, segna, diario, impostazioni };
function cornice() {
  const n = Object.values(S.attesa).reduce((a, b) => a + (b || 0), 0), rete = navigator.onLine;
  const st = A.tipo === 'locale' ? 'solo su questo dispositivo' : n ? `<b>${n} da inviare</b>${rete ? '' : '<br>senza rete'}` : rete ? 'tutto inviato' : '<b>senza rete</b>';
  return `<header class="testata"><button data-a="esci" aria-label="Torna alle lobby">${logo(48)}<span class="g">Fantacampo</span></button><div class="stato">${esc(S.lobby.nome)}<br>${st}</div></header>
  <main>${S.attesa.capi !== undefined && !S.capi.some(c => c.id === S.pid) ? '<p class="nota male">Non fai più parte di questa partita: puoi guardare, ma non segnare.</p>' : ''}${VISTE[ui.vista]()}</main>
  <nav aria-label="Sezioni"><div>${schede().map(([k, t]) => `<button data-a="vai" data-v="${k}" ${k === ui.vista || (k === 'lobby' && ui.vista === 'impostazioni') ? 'aria-current="page"' : ''}>${icona(k)}${t}</button>`).join('')}</div></nav>`;
}
const selCome = () => admin() && S.capi.length > 1 ? `<label>Agisci per<select id="come" data-c="come">${S.capi.map(c => `<option value="${c.id}" ${c.id === chi() ? 'selected' : ''}>${esc(c.squadra)} (${esc(c.nome)})</option>`).join('')}</select></label>` : '';

/* --- lobby --- */
function lobby() {
  const l = S.lobby, s = l.set, ad = admin();
  const passo = { preparazione: ['mercato', 'Apri il mercato'], mercato: ['campo', 'Inizia il campo'], campo: ['finito', 'Chiudi il campo'], finito: ['campo', 'Riapri il campo'] }[l.stato];
  return due(`${A.tipo === 'condivisa' ? `<h2>Codice per entrare</h2><div class="g codice">${esc(S.codice)}</div><div class="fila"><button data-a="copialink">Copia link di invito</button></div>` : ''}
  ${installa('Così la apri con un tocco durante il campo.')}<h2>Capi in gioco</h2><ul class="elenco">${S.capi.map(c => `<li>${faz(c)}<span class="c"><b>${esc(c.squadra)}</b><small>${esc(c.nome)}${c.id === l.host ? ', host della lobby' : l.admins[c.id] ? ', gestisce la lobby' : ''}${c.aperto ? ', in attesa di un telefono' : ''}</small></span>${ad && (c.id !== l.host || c.id === S.pid) ? `<button class="filo" data-a="capo" data-v="${c.id}">Modifica</button>` : c.id === S.pid ? `<button class="filo" data-a="capo" data-v="${c.id}">Modifica</button>` : ''}</li>`).join('')}</ul>
  ${ad && l.stato !== 'finito' ? `<div class="fila"><button data-a="nuovocapo">Aggiungi un capo a mano</button></div>` : ''}`,
  `<h2>Regole della partita</h2>
  <ul class="elenco voci"><li><span>Squadre</span><b>${MERCATO[s.mercato]}, ${s.rosa} ragazzi</b></li>
  ${s.mercato !== 'turni' ? `<li><span>Crediti a testa</span><b>${s.crediti}</b></li>` : ''}
  <li><span>Formazione</span><b>${s.formazione ? `${s.titolari} titolari${s.capitano ? ', capitano x2' : ''}, entro le ${esc(s.blocco)}` : 'non si usa'}</b></li>
  <li><span>Segna gli eventi</span><b>${s.segna === 'tutti' ? 'ogni capo' : 'solo chi gestisce'}</b></li>
  <li><span>Campo</span><b>${s.inizio ? `dal ${data(s.inizio, { day: 'numeric', month: 'long' })}, ${s.giorni} giorni` : 'date da impostare'}</b></li></ul>
  <div class="fila">${ad ? '<button data-a="vai" data-v="impostazioni">Modifica impostazioni</button>' : ''}${schede().some(x => x[0] === 'ragazzi') ? '' : '<button data-a="vai" data-v="ragazzi">Ragazzi</button>'}${schede().some(x => x[0] === 'regole') ? '' : '<button data-a="vai" data-v="regole">Eventi e punti</button>'}</div>
  ${ad ? `<h2>Avanti</h2><button class="blu largo" data-a="stato" data-v="${passo[0]}">${passo[1]}</button>${l.stato === 'mercato' ? '<h3>Hai sbagliato qualcosa?</h3><p class="tenue">Annullando il mercato si cancellano tutti gli acquisti e puoi di nuovo cambiare le regole delle squadre. Ragazzi, capi ed eventi restano.</p><div class="fila"><button data-a="stato" data-v="preparazione">Annulla il mercato</button></div>' : ''}` : l.stato === 'preparazione' ? '<p class="nota">Chi gestisce la lobby sta preparando ragazzi ed eventi. Il mercato si apre da solo su questo telefono.</p>' : ''}
  <div class="fila"><button class="filo" data-a="lascia">${A.tipo === 'locale' ? 'Elimina da questo dispositivo' : 'Nascondi da questo dispositivo'}</button></div>${host() && A.tipo === 'condivisa' ? '<h3>Elimina la lobby</h3><p class="tenue">Cancella la partita per tutti i capi, con ragazzi, squadre ed eventi.</p><div class="fila"><button class="rosso" data-a="elimina">Elimina per tutti</button></div>' : ''}`);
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
  <h3>Formazione${c ? ' (bloccata: il campo è iniziato)' : ''}</h3>
  <label class="riga"><input id="s6" name="formazione" type="checkbox" ${s.formazione ? 'checked' : ''} ${c}>Ogni giorno si scelgono i titolari</label>
  <label class="riga"><input id="s7" name="capitano" type="checkbox" ${s.capitano ? 'checked' : ''} ${c}>Il capitano vale doppio, anche nei malus</label>
  <div class="due"><label>Titolari<input id="s8" name="titolari" type="number" min="1" max="30" required value="${s.titolari}" ${c}></label><label>Si cambia entro le<input id="s9" name="blocco" type="time" required value="${esc(s.blocco)}" ${c}></label></div>
  <h3>Durante il campo</h3>
  <label>Chi segna gli eventi<select id="s10" name="segna">${op({ tutti: 'Ogni capo', admin: 'Solo chi gestisce la lobby' }, s.segna)}</select></label>
  <label class="riga"><input id="s11" name="aperta" type="checkbox" ${S.lobby.aperta ? 'checked' : ''}>Possono entrare nuovi capi</label>
  <div class="fila"><button class="pieno">Salva impostazioni</button><button type="button" data-a="vai" data-v="lobby">Indietro</button></div></form>`;
}

/* --- ragazzi ed eventi --- */
const perNome = () => [...S.ragazzi].sort((a, b) => a.nome.localeCompare(b.nome));
function ragazzi() {
  const ad = admin(), b = S.lobby.set.mercato === 'budget';
  return due(`${ad ? `<form data-f="ragazzi"><h2>Aggiungi i ragazzi</h2><label>Uno per riga<small>Solo nome o soprannome. Dopo la virgola la squadriglia${b ? ' e il prezzo' : ''}: Giulia, Volpi${b ? ', 12' : ''}</small><textarea id="rr" name="t" rows="5" required></textarea></label><div class="fila"><button class="pieno">Aggiungi</button></div></form>` : ''}`, `<h2>${S.ragazzi.length} ragazzi</h2>${S.ragazzi.length ? `<ul class="elenco">${perNome().map(r => `<li>${gui(r)}<span class="c"><b>${esc(r.nome)}</b><small>${esc(r.sq)}</small></span>${b ? `<span class="num">${r.prezzo} cr</span>` : ''}${ad ? `<button class="filo" data-a="ragazzo" data-v="${r.id}">Modifica</button>` : ''}</li>`).join('')}</ul>` : '<p>Nessun ragazzo inserito.</p>'}`, ad ? 'fermo' : 'una');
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
  return due(`${lo ? `<div class="lotto"><h1>${esc(rag(lo.r).nome)}</h1><p class="prezzo g">${lo.pid ? `${faz(capo(lo.pid), 48)}${lo.prezzo} crediti, ${esc(capo(lo.pid).squadra)}` : 'Nessuna offerta'}</p><small>${esc(rag(lo.r).sq)}</small>
    <div class="fila">${[1, 5, 10].map(k => `<button class="blu" data-a="rilancia" data-v="${k}" ${lo.prezzo + k > max || lo.pid === me ? 'disabled' : ''}>+${k}</button>`).join('')}</div>
    ${ad ? `<div class="fila"><button data-a="aggiudica" ${lo.pid ? '' : 'disabled'}>Aggiudica</button><button data-a="ritira">Ritira</button></div>` : ''}</div>${selCome()}${mio}<p class="tenue">Puoi arrivare a ${max}: un credito resta da parte per ogni posto ancora vuoto.</p>`
    : `<h2>${ad ? 'Chi va all’asta?' : 'In attesa del prossimo ragazzo'}</h2>${mio}`}`, `<h3>${lib.length} ragazzi liberi</h3>${ad && !lo ? '<p class="tenue">Se fate l’asta a voce, usa “A mano” per registrare capo e prezzo.</p>' : ''}
  <ul class="elenco">${lib.map(r => riga(r, ad && !lo ? `<button class="filo" data-a="amano" data-v="${r.id}">A mano</button><button data-a="lotto" data-v="${r.id}">All’asta</button>` : '')).join('')}</ul>`, 'fermo');
}
const finitoMercato = () => `<h2>Mercato concluso</h2><p>${admin() ? 'Controlla le squadre, poi inizia il campo dalla scheda Lobby.' : 'Le squadre sono fatte. Chi gestisce la lobby darà inizio al campo.'}</p><div class="fila"><button class="pieno" data-a="vai" data-v="squadre">Vedi le squadre</button></div>`;

/* --- squadre e formazione --- */
function squadre() {
  const s = S.lobby.set, gioco = S.lobby.stato !== 'mercato', cl = L.classifica(S), me = chi();
  const ord = [...cl].sort((a, b) => (b.id === me) - (a.id === me));
  return `${gioco && s.formazione && S.lobby.stato === 'campo' ? formazione(me) : ''}<div class="griglia">${ord.map(c => `<section><div class="sq">${faz(c, 48)}<h2>${esc(c.squadra)}</h2></div><p class="tenue">${esc(c.nome)}${s.mercato !== 'turni' ? `, ${L.crediti(S, c.id)} crediti rimasti` : ''}</p><ul class="elenco">${L.rosaDi(S, c.id).map(a => `<li>${gui(rag(a.r))}<span class="c"><b>${esc(rag(a.r).nome)}</b><small>${esc([rag(a.r).sq, s.mercato !== 'turni' && a.prezzo + ' crediti'].filter(Boolean).join(', '))}</small></span>${gioco ? segno(c.perR[a.r] || 0) : ''}${admin() && !gioco ? `<button class="filo" data-a="vendi" data-v="${a.id}">Togli</button>` : ''}</li>`).join('') || '<li>Ancora nessun ragazzo</li>'}</ul></section>`).join('')}</div>`;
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
function prima() {
  const { validi } = L.valuta(S), u = validi.at(-1), cl = L.classifica(S), fin = S.lobby.stato === 'finito', nr = S.ragazzi.length ? L.puntiRagazzi(S).slice(0, 5) : [];
  const sq = u ? S.acquisti.filter(a => a.r === u.r).map(a => capo(a.pid).squadra) : [], v = cl.filter(c => c.pos === 1);
  return `<section class="prima ${notte() ? 'notte' : ''}"><div>${fin && v.length ? `<h1>${esc(v.map(c => c.squadra).join(' e '))} ${v.length > 1 ? 'vincono' : 'vince'} il Fantacampo</h1><p>${pti(v[0].tot)} punti in ${S.lobby.set.giorni} giorni di campo.</p>`
    : u ? `<h1>${esc(rag(u.r).nome)} ${esc(u.testo)}</h1><p>${segno(u.pt)}<span>per ${sq.length ? esc(sq.join(', ')) : 'nessuno: è rimasto senza squadra'}</span></p><small>${u.giorno === oggi() ? 'Oggi' : data(u.giorno, { weekday: 'long' })} alle ${oraDi(u.ora)}, segnato da ${esc(capo(u.da).nome)}</small>`
    : `<h1>Il campo è iniziato</h1><p>Nessuno ha ancora combinato niente.</p>`}</div>${scena([...cl].sort((a, b) => a.id < b.id ? -1 : 1).map(c => ({ tot: c.tot, col: coloriDi(c, S.capi) })), notte(), false, pc.matches)}</section>
  ${due(`<h2>Classifica</h2><ol class="elenco class">${cl.map(c => `<li class="${c.pos === 1 ? 'capolista' : ''} ${c.id === S.pid ? 'io' : ''}"><span class="num pos">${c.pos}</span>${faz(c, c.pos === 1 ? 54 : 40)}<span class="c"><b>${esc(c.squadra)}</b><small>${esc(c.nome)}${c.oggi ? `, oggi ${c.oggi > 0 ? '+' : ''}${pti(c.oggi)}` : ''}</small></span><span class="num t">${pti(c.tot)}</span></li>`).join('')}</ol>
  <div class="fila"><button data-a="copiaclass">Copia per WhatsApp</button></div>`, `<h2>I ragazzi più in forma</h2><ol class="elenco">${nr.map(r => `<li>${gui(r)}<span class="c"><b>${esc(r.nome)}</b><small>${esc(r.sq)}</small></span>${segno(r.tot)}</li>`).join('')}</ol>`)}`;
}
const possoSegnare = () => S.lobby.stato === 'campo' && S.capi.some(c => c.id === S.pid) && (admin() || S.lobby.set.segna === 'tutti');
function segna() {
  if (!possoSegnare()) return `<h2>Segna un evento</h2><p>${S.lobby.stato === 'finito' ? 'Il campo è chiuso.' : 'In questa partita segna solo chi gestisce la lobby.'}</p>`;
  const gg = L.giorniCampo(S.lobby.set).filter(g => g <= oggi()), g = ui.giorno ||= gg.at(-1) || oggi(), fuori = !gg.length;
  return due(`<h2>Chi è stato?</h2>${fuori ? '<p class="nota">Il campo non è ancora cominciato secondo le date: quello che segni conta da oggi.</p>' : ''}
  <div class="scelte">${perNome().map(r => `<button data-a="sel" data-v="${r.id}" aria-pressed="${ui.sel.includes(r.id)}">${esc(r.nome)}</button>`).join('')}</div>
  ${gg.length > 1 ? `<label>Giorno<select id="gg" data-c="giorno">${[...gg].reverse().map(x => `<option value="${x}" ${x === g ? 'selected' : ''}>${x === oggi() ? 'Oggi' : data(x)}</option>`).join('')}</select></label>` : ''}`, `<h2>Cosa ha combinato?</h2><div class="fissa">${ui.sel.length ? esc(ui.sel.map(r => rag(r).nome).join(', ')) + '…' : 'Scegli prima uno o più ragazzi'}</div>
  <div class="regole">${regoleOrd().map(r => `<button data-a="evento" data-v="${r.id}" ${ui.sel.length ? '' : 'disabled'}><span>${esc(r.testo)}${r.freq !== 'ogni' ? `<small>${FREQ[r.freq]}</small>` : ''}</span>${segno(+r.pt)}</button>`).join('')}</div>`, 'fermo');
}
function diario() {
  const { superati } = L.valuta(S), dop = L.doppioni(S), gg = {};
  [...S.eventi].sort((a, b) => b.ora - a.ora).forEach(e => (gg[e.giorno] ||= []).push(e));
  const k = Object.keys(gg).sort().reverse();
  return k.length ? `<div class="stretta">${k.map(g => `<h2>${g === oggi() ? 'Oggi' : data(g).replace(/^./, x => x.toUpperCase())}</h2><ul class="elenco">${gg[g].map(e => { const r = reg(e.regola), no = e.annullato || superati.has(e.id);
    const n = e.annullato ? ', annullato' : superati.has(e.id) ? ', non vale: qualcuno è arrivato prima' : dop.has(e.id) ? ', <b class="giu">forse già segnato da un altro capo</b>' : '';
    return `<li><span class="c"><span class="${no ? 'x' : ''}"><strong>${esc(rag(e.r).nome)}</strong> ${esc(r.testo)}</span><small>${oraDi(e.ora)}, ${esc(capo(e.da).nome)}${n}</small></span>${no ? '' : segno(+r.pt)}${admin() || e.da === S.pid ? `<button class="filo" data-a="annulla" data-v="${e.id}">${e.annullato ? 'Ripristina' : 'Annulla'}</button>` : ''}</li>`; }).join('')}</ul>`).join('')}</div>` : '<h2>Diario vuoto</h2><p>Gli eventi segnati compaiono qui, giorno per giorno, con il nome di chi li ha segnati.</p>';
}

/* ---------- azioni ---------- */
const copia = async t => { try { await navigator.clipboard.writeText(t); avviso('Copiato.'); } catch { await dialogo(`<label>Copia da qui<textarea rows="6">${esc(t)}</textarea></label>`, 'Fatto'); } };
const AZ = {
  apri: (v, b) => apri(v, b.dataset.d), esci, indietro: esci,
  vai(v) { ui.vista = v; disegna(); },
  async rientra(v) { const e = ui.entra; dimentica(e.codice); await A.scrivi(`lobby/${e.codice}/accessi/${A.uid}`, { pid: v }); await A.scrivi(`lobby/${e.codice}/capi/${v}`, { aperto: false, uid: A.uid }, true); await apri(e.codice, 'condivisa'); },
  copialink: () => copia(`Entra nel Fantacampo: ${location.origin}${location.pathname}?l=${S.codice}\nCodice: ${S.codice}`),
  copiaclass: () => copia(`*Fantacampo, ${S.lobby.nome}*\n` + L.classifica(S).map(c => `${c.pos}. ${c.squadra} (${c.nome}): ${pti(c.tot)}`).join('\n')),
  async nuovocapo() { const d = await dialogo('<h3>Aggiungi un capo</h3><p class="tenue">Potrà collegare il suo telefono più avanti, scegliendo il suo nome all’ingresso.</p><label>Nome<input name="nome" required maxlength="24"></label><label>Squadra<input name="squadra" required maxlength="28"></label>', 'Aggiungi'); if (d) scrivi('capi/' + id(), { nome: d.nome.trim(), squadra: d.squadra.trim(), aperto: true, ...tinta(S.capi.length) }); },
  async capo(v) {
    const c = capo(v), ad = admin(), g = !!S.lobby.admins[v], suo = v === S.pid, ho = host();
    const d = await dialogo(`<h3>${esc(c.nome)}</h3><label>Nome<input name="nome" required maxlength="24" value="${esc(c.nome)}"></label><label>Squadra<input name="squadra" required maxlength="28" value="${esc(c.squadra)}"></label><div class="due"><label>Fazzolettone<input type="color" name="col1" value="${coloriDi(c, S.capi)[0]}"></label><label>Bordo<input type="color" name="col2" value="${coloriDi(c, S.capi)[1]}"></label></div>${A.tipo === 'condivisa' && (ad || suo) ? `<label class="riga"><input type="checkbox" name="aperto" ${c.aperto ? 'checked' : ''}>${suo ? 'Cambia telefono: rientra da un altro dispositivo' : 'Cambia telefono: può rientrare da un altro'}</label>` : ''}${ad && !suo ? `${ho ? `<label class="riga"><input type="checkbox" name="admin" ${g ? 'checked' : ''}>Gestisce la lobby</label>` : g ? '<p class="tenue">Gestisce la lobby. Solo l’host può cambiarlo.</p>' : ''}<label class="riga"><input type="checkbox" name="via">Togli dalla partita, con la sua squadra</label>` : ''}`, 'Salva');
    if (!d || !S) return;
    if (d.via) { if (g && !ho) return errore('Solo l’host può togliere chi gestisce la lobby.'); if (g) scrivi('', { admins: { [v]: false } }, true); if (c.uid) togli('accessi/' + c.uid); S.acquisti.filter(a => a.pid === v).forEach(a => togli('acquisti/' + a.id)); togli('capi/' + v); return; }
    scrivi('capi/' + v, { nome: d.nome.trim(), squadra: d.squadra.trim(), col1: d.col1, col2: d.col2, ...(A.tipo === 'condivisa' && (ad || suo) ? { aperto: !!d.aperto } : {}) }, true);
    if (ho && !suo && !!d.admin !== g) scrivi('', { admins: { [v]: !!d.admin } }, true);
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
      return scrivi('', { stato: v, ordine: o }, true);
    }
    if (v === 'preparazione') { if (await dialogo('<h3>Annullare il mercato?</h3><p>Tutte le squadre fatte finora vengono svuotate e si torna alla preparazione.</p>', 'Annulla il mercato')) { S.acquisti.forEach(a => togli('acquisti/' + a.id)); S.lotto.forEach(x => togli('lotto/' + x.id)); scrivi('', { stato: v }, true); } return; }
    if (v === 'campo' && S.lobby.stato === 'mercato') {
      const inc = S.capi.filter(c => L.rosaDi(S, c.id).length < s.rosa);
      if (!await dialogo(`<h3>Iniziare il campo?</h3><p>Squadre, eventi e punti restano fissi fino alla fine.</p>${inc.length ? `<p class="giu">Squadre incomplete: ${esc(inc.map(c => c.squadra).join(', '))}.</p>` : ''}`, 'Inizia il campo')) return;
      S.lotto.forEach(x => togli('lotto/' + x.id));
    }
    if (v === 'finito' && !await dialogo('<h3>Chiudere il campo?</h3><p>Aspetta che tutti i telefoni abbiano inviato i loro eventi. Puoi sempre riaprirlo.</p>', 'Chiudi il campo')) return;
    scrivi('', { stato: v }, true);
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
  lotto: v => scrivi('lotto/corrente', { r: v, pid: null, prezzo: 0 }),
  rilancia(v) { const lo = S.lotto.find(x => x.id === 'corrente'), me = chi(), p = lo.prezzo + +v; if (p <= L.offertaMax(S, me)) scrivi('lotto/corrente', { r: lo.r, pid: me, prezzo: p }); },
  ritira: () => togli('lotto/corrente'),
  aggiudica() { const lo = S.lotto.find(x => x.id === 'corrente'); if (!lo?.pid) return; scrivi('acquisti/' + lo.r, { r: lo.r, pid: lo.pid, prezzo: lo.prezzo, ora: Date.now() }); togli('lotto/corrente'); avviso(`${rag(lo.r).nome} va a ${capo(lo.pid).squadra} per ${lo.prezzo}.`); },
  async amano(v) {
    const ok = S.capi.filter(c => L.offertaMax(S, c.id) > 0);
    const d = await dialogo(`<h3>Assegna ${esc(rag(v).nome)}</h3><label>Squadra<select name="pid">${ok.map(c => `<option value="${c.id}">${esc(c.squadra)} (max ${L.offertaMax(S, c.id)})</option>`).join('')}</select></label><label>Prezzo<input name="p" type="number" min="1" step="1" required value="1"></label>`, 'Assegna');
    if (!d || !d.pid) return; if (+d.p > L.offertaMax(S, d.pid)) return errore(`${capo(d.pid).squadra} può spendere al massimo ${L.offertaMax(S, d.pid)} crediti.`);
    scrivi('acquisti/' + v, { r: v, pid: d.pid, prezzo: +d.p, ora: Date.now() });
  },
  scegli(v) { const t = L.diTurno(S); if (t && (t === S.pid || admin())) scrivi('acquisti/' + v, { r: v, pid: t, prezzo: 0, ora: Date.now() }); },
  compra(v) { const me = chi(), r = rag(v); if (L.rosaDi(S, me).length < S.lobby.set.rosa && r.prezzo <= L.crediti(S, me)) scrivi(`acquisti/${me}_${v}`, { r: v, pid: me, prezzo: r.prezzo, ora: Date.now() }); },
  vendi: v => togli('acquisti/' + v),
  sel(v) { ui.sel = ui.sel.includes(v) ? ui.sel.filter(x => x !== v) : [...ui.sel, v]; disegna(); },
  async evento(v) {
    const g = ui.giorno, r = reg(v), sel = [...ui.sel], gia = sel.filter(x => S.eventi.some(e => !e.annullato && e.r === x && e.regola === v && e.giorno === g));
    if (gia.length && !await dialogo(`<h3>Già segnato</h3><p>${esc(gia.map(x => rag(x).nome).join(', '))} ${esc(r.testo)}: c’è già in questo giorno. È successo di nuovo?</p>`, 'Segna ancora')) return;
    // Per un giorno passato si usa la fine di quel giorno, così non scavalca chi è stato segnato allora
    const [a, m, d] = g.split('-').map(Number), t = g === oggi() ? Date.now() : new Date(a, m - 1, d, 23, 59).getTime();
    const nuovi = sel.map((x, i) => [id(), { r: x, regola: v, giorno: g, ora: t + i, da: S.pid }]);
    nuovi.forEach(([k, e]) => scrivi('eventi/' + k, e)); ui.sel = []; disegna(); scrollTo(0, 0);
    avviso(`Segnato: ${sel.map(x => rag(x).nome).join(', ')} ${r.testo}.`, () => nuovi.forEach(([k]) => scrivi('eventi/' + k, { annullato: true, da: S.pid }, true)));
  },
  annulla(v) { const e = S.eventi.find(x => x.id === v); scrivi('eventi/' + v, { annullato: !e.annullato }, true); },
  tit(v) { const m = S.lobby.set.titolari; if (ui.tit.includes(v)) { ui.tit = ui.tit.filter(x => x !== v); if (ui.cap === v) ui.cap = null; } else if (ui.tit.length < m) ui.tit.push(v); else return avviso(`Hai già ${m} titolari: togline uno prima.`); disegna(); },
  cap(v) { ui.cap = v; disegna(); },
  salvaform() { const g = L.giornoAperto(S.lobby.set), me = chi(); if (!g || ui.fk !== me + g) { disegna(); return errore('Il tempo per questa giornata è scaduto: controlla la formazione e salva di nuovo.'); } scrivi(`formazioni/${me}_${g}`, { pid: me, giorno: g, tit: ui.tit, cap: ui.cap || null, ora: Date.now() }); avviso('Formazione salvata.'); },
};
const FORM = {
  async crea(d) {
    A = condivisa ? await remoto() : locale(); const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = Array.from(crypto.getRandomValues(new Uint8Array(6)), x => abc[x % 32]).join(''), u = A.uid;
    await A.scrivi('lobby/' + c, { nome: d.nome.trim(), admins: { [u]: true }, host: u, stato: 'preparazione', aperta: true, ordine: [], set: L.IMPOSTAZIONI });
    await A.scrivi(`lobby/${c}/accessi/${u}`, { pid: u });
    await A.scrivi(`lobby/${c}/capi/${u}`, { nome: d.capo.trim(), squadra: d.squadra.trim(), uid: u, ...tinta(0) });
    await Promise.all(L.EVENTI_BASE.map(([testo, pt, freq], n) => A.scrivi(`lobby/${c}/regole/e${n}`, { testo, pt, freq, n })));
    await apri(c, A.tipo);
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
const guasto = e => { console.error(e); errore(/network|offline|unavailable/.test(e.code || e.message) ? 'Serve la rete per questo passaggio: riprova quando prende.' : /permission/.test(e.code) ? 'Accesso negato. Controlla codice e ingressi aperti.' : /operation-not-allowed|configuration-not-found/.test(e.code) ? 'Attiva l’accesso anonimo in Firebase Authentication.' : e.message); };
app.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; try { await AZ[b.dataset.a](b.dataset.v, b); } catch (x) { guasto(x); } });
app.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, b = f.querySelector('button:not([type=button])'); b.disabled = true; try { await FORM[f.dataset.f](Object.fromEntries(new FormData(f)), f); } catch (x) { guasto(x); } b.disabled = false; });
app.addEventListener('input', e => e.target.dataset.mosso = 1);
app.addEventListener('change', e => { const c = e.target.dataset.c; if (c) { ui[c] = e.target.value; e.target.dataset.mosso = ''; disegna(); } });
addEventListener('online', disegna); addEventListener('offline', disegna);
// A mezzanotte o all'ora di blocco la pagina si aggiorna da sola
setInterval(() => { if (S && !$('#dialogo').open) { const g = oggi(); if (ui.ieri && ui.ieri !== g) ui.giorno = null; ui.ieri = g; disegna(); } }, 60000);

disegna();
const ultima = mem.get()[0];
if (ultima && !new URLSearchParams(location.search).get('l')) apri(ultima.codice, ultima.dove).catch(e => { esci(); guasto(e); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
