# Server degli avvisi (Cloudflare, gratis)

Serve per far arrivare gli avvisi anche con il Fantacampo chiuso. Si fa una volta sola, in circa 10 minuti, dal browser del computer. Non serve la carta di credito.

## 1. Account
Vai su <https://dash.cloudflare.com/sign-up> e crea un account gratuito.

## 2. L'archivio
1. Nel menu a sinistra: **Storage & Databases → KV**.
2. **Create a namespace**, nome `fantacampo-avvisi`, poi **Add**.

## 3. Il server
1. Nel menu a sinistra: **Workers & Pages → Create → Create Worker** (parti da "Hello World").
2. Come nome scrivi `fantacampo-avvisi` e premi **Deploy**.
3. Premi **Edit code**. Cancella tutto il codice che c'è e incolla il contenuto di [`avvisi/worker.js`](worker.js): su GitHub apri il file e usa il pulsante di copia in alto a destra.
4. Premi **Deploy**.

## 4. Collega l'archivio
1. Apri il worker `fantacampo-avvisi` → **Settings → Bindings → Add → KV Namespace**.
2. **Variable name**: `ISCRITTI` (tutto maiuscolo, esattamente così).
3. **KV namespace**: `fantacampo-avvisi`. Salva con **Deploy**.

## 5. Il timer del promemoria
1. Sempre in **Settings**, sezione **Triggers** (o **Trigger events**) → **Cron Triggers → Add**.
2. Scegli l'espressione personalizzata e scrivi `*/5 * * * *` (ogni 5 minuti). Salva.

Può volerci qualche minuto prima che il timer parta.

## 6. Prova
Copia l'indirizzo del worker (tipo `https://fantacampo-avvisi.TUONOME.workers.dev`) e aprilo aggiungendo `/chiave` in fondo.
Deve comparire una riga che comincia con `{"chiave":`. Se la vedi, il server funziona.

## 7. Collega l'app
Nel repo, apri `server-avvisi.js` e metti l'indirizzo tra le virgolette, senza `/chiave`:

```js
export default 'https://fantacampo-avvisi.TUONOME.workers.dev';
```

Chi aveva già attivato gli avvisi è iscritto da solo alla prima apertura. Gli altri vanno in **Lobby → Attiva gli avvisi**.
Su iPhone gli avvisi arrivano solo con il Fantacampo installato nella schermata Home.

## Se qualcosa non va
- **"Il server degli avvisi non risponde"**: controlla l'indirizzo in `server-avvisi.js` e il punto 6.
- **Il promemoria non arriva**: controlla il timer (punto 5) e che nella lobby sia attiva la formazione. Il server sa orari e date quando chi gestisce apre la lobby dopo averli cambiati.
- **Il sito ha un altro indirizzo** (non `bolgino.github.io`): aggiungilo in `ORIGINI`, in cima a `worker.js`, e rifai il **Deploy**.

## Limiti del piano gratuito
Bastano per un campo: circa 1.000 scritture e 100.000 letture al giorno nell'archivio, e 100.000 richieste al giorno al worker.
Chi conosce il codice di una lobby potrebbe mandare avvisi ai suoi capi: è lo stesso livello di protezione del resto dell'app.
