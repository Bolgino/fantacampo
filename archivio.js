// Due archivi con la stessa interfaccia: locale (questo telefono) e Firestore (condiviso, con coda offline).
// Un errore in firebase-config.js non deve bloccare l'app: si segnala e si continua sul telefono.
let config = null, rotta = false;
try { config = (await import('./firebase-config.js')).default || null; if (config && !(config.apiKey && config.projectId)) throw 0; } catch { config = null; rotta = true; }
export const condivisa = !!config, configRotta = rotta;

const unisci = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? unisci(o[k] || {}, b[k]) : b[k]; return o; };

export function locale() {
  const K = 'fantacampo-dati'; let db = {}, asc = new Set();
  try { db = JSON.parse(localStorage.getItem(K)) || {}; } catch {}
  const salva = () => { try { localStorage.setItem(K, JSON.stringify(db)); } catch {} asc.forEach(f => f()); };
  const sotto = p => Object.keys(db).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(k => ({ ...db[k], id: k.slice(p.length + 1) }));
  const osserva = f => { asc.add(f); queueMicrotask(f); return () => asc.delete(f); };
  return {
    tipo: 'locale', uid: 'io',
    leggi: async p => db[p] || null, elenco: async p => sotto(p),
    async scrivi(p, v, fondi) { db[p] = fondi ? unisci(db[p] || {}, v) : v; salva(); },
    async togli(p) { delete db[p]; salva(); },
    async svuota(p) { for (const k in db) if (k === p || k.startsWith(p + '/')) delete db[k]; salva(); },
    doc: (p, cb) => osserva(() => cb(db[p] || null)),
    raccolta: (p, cb) => osserva(() => cb(sotto(p), 0)),
  };
}

let online;
export const remoto = () => online ||= (async () => {
  const f = await import('./firebase.js'), app = f.initializeApp(config);
  const db = f.initializeFirestore(app, { localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() }) });
  const auth = f.getAuth(app); await auth.authStateReady();
  if (!auth.currentUser) await f.signInAnonymously(auth);
  const D = p => f.doc(db, p), C = p => f.collection(db, p);
  const righe = s => s.docs.map(d => ({ ...d.data(), id: d.id }));
  return {
    tipo: 'condivisa', uid: auth.currentUser.uid,
    leggi: async p => { const s = await f.getDoc(D(p)); return s.exists() ? s.data() : null; },
    elenco: async p => righe(await f.getDocs(C(p))),
    scrivi: (p, v, fondi) => f.setDoc(D(p), v, { merge: !!fondi }),
    togli: p => f.deleteDoc(D(p)),
    doc: (p, cb, err) => f.onSnapshot(D(p), s => cb(s.exists() ? s.data() : null), err),
    raccolta: (p, cb, err) => f.onSnapshot(C(p), { includeMetadataChanges: true }, s => cb(righe(s), s.docs.filter(d => d.metadata.hasPendingWrites).length), err),
  };
})().catch(e => { online = null; throw e; });
