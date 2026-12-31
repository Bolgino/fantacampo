# Fantacampo

Fantacalcio da campo scout, per i capi. Funziona dal browser, si installa sul telefono e continua a registrare anche senza rete.

## Provarla subito

I moduli JavaScript non si aprono con doppio clic su `index.html`: serve un server.

    python3 -m http.server 8000

Poi apri `http://localhost:8000`. Senza Firebase tutto resta sul telefono.

## Condividerla tra i telefoni

1. Su <https://console.firebase.google.com> crea un progetto nuovo (va bene il piano gratuito).
2. **Authentication > Metodo di accesso**: attiva **Anonimo**.
3. **Firestore Database**: crea il database in modalità produzione, in una località europea.
4. **Firestore > Regole**: sostituisci tutto con il contenuto di `firestore.rules` e pubblica.
5. **Impostazioni progetto > Le tue app > Web**: registra l'app e copia `apiKey`, `authDomain`, `projectId`, `appId` in `firebase-config.js`.
6. Carica tutti i file in un repo GitHub e attiva **Settings > Pages**.

I valori in `firebase-config.js` possono stare in un repo pubblico: i dati sono protetti dalle regole del punto 4.

## Prima del campo

1. Crea la lobby, imposta le regole e manda il codice agli altri capi.
2. Inserisci i ragazzi e sistema eventi e punti. Quando inizia il campo restano fissi.
3. Apri il mercato, fate le squadre, inizia il campo.
4. Ogni capo aggiunge il sito alla schermata Home e **lo apre una volta con la rete**. Su iPhone va aggiunto alla Home prima di entrare nella lobby.

L'asta con i rilanci e la scelta a turno vanno fatte con la rete. Senza rete si può fare l'asta a voce: chi gestisce registra tutto con "A mano".

## Senza rete

- Gli eventi restano in coda sul telefono e partono quando torna la rete. In alto si legge quanti ne mancano.
- Per gli eventi "prima di tutti" vale l'orario in cui sono stati segnati, non quello di invio.
- Se due capi segnano la stessa cosa entro 30 minuti, il diario lo segnala: uno dei due la annulla.
- Non cancellare i dati del browser finché ci sono eventi da inviare.

## Cambiare telefono

Si usa il **codice di rientro**: Lobby → Modifica sul nome del capo → "Crea un codice". Sul telefono nuovo si inserisce il codice della lobby e poi quello di rientro. Vale 10 minuti e una volta sola.
- Con il telefono vecchio in mano, ognuno lo crea per sé.
- Se il telefono vecchio non c'è più, lo crea chi gestisce e lo manda al capo. Per l'host può crearlo solo l'host: conviene tenere la lobby aperta anche su un secondo dispositivo.

I capi aggiunti a mano da chi gestisce entrano la prima volta con "Sono io".

## Squadre segrete durante il mercato

In Impostazioni, sotto Squadre, si sceglie per ogni modalità (asta, turni, budget) se durante il mercato ognuno vede solo la sua squadra. Le altre si scoprono quando inizia il campo. Chi gestisce può guardarle con "Mostra tutte". È un'opzione di gioco, non una protezione: i dati restano leggibili da chi è nella lobby, perché all'app servono per il mercato.

## Giochi in più

Si accendono in Impostazioni → "Giochi in più", anche a campo iniziato:
- **Scambi** (accesi di base): in Squadre, "Proponi uno scambio". Si può fissare un massimo per capo e un ultimo giorno.
- **Sfide testa a testa**: ogni giorno i capi si sfidano a coppie (girone all'italiana; con un numero dispari, a turno uno riposa). In Classifica c'è la scheda Sfide: 3 punti la vittoria, 1 il pareggio.
- **Pronostico del giorno**: in Segna, entro l'ora del blocco, si indovina chi combinerà cosa. Se succede, punti in più.
- **Eventi al volo**: da Segna un capo propone un evento nuovo; chi gestisce lo approva in Segna o in Lobby.

- **Mercato di riparazione**: a campo iniziato chi gestisce lo apre in Lobby; in Squadre ogni capo lascia un ragazzo e ne prende uno libero, una volta sola. I punti fatti prima restano a chi li ha fatti.
- **Ragazzo del giorno**: in Segna ogni capo vota; quando chi gestisce chiude la giornata, chi ha il più votato prende punti. Il voto non si mostra fino alla chiusura (lo nasconde l'app).
- **Jolly**: in Squadre, una volta sola: raddoppio (un ragazzo vale doppio per un giorno) o scudo (annulla un malus).
- **La giornata in breve**: in Classifica e nel Diario, un riassunto da leggere o copiare per WhatsApp.

Sempre attivi: ricerca di ragazzi ed eventi in Segna, eventi più usati in cima, scheda del ragazzo (si tocca il nome), classifica delle squadriglie in Classifica.

**Copia di sicurezza**: chi gestisce scarica un file con tutti i dati dalla scheda Lobby; dalla schermata iniziale "Ricarica da una copia" la rimette in una lobby nuova (gli altri capi rientrano con "Sono io").

A fine campo compaiono i **premi** e il campo entra nell'**albo d'oro**: nella schermata iniziale di ogni telefono che l'ha visto, e nelle lobby create con "Nuova lobby con queste regole".

## Novità

Quando l'app si accorge che su un telefono era stata usata una versione vecchia, mostra un riquadro con le novità.
A ogni aggiornamento con novità da raccontare: in `app.js` aumenta `VERSIONE` e aggiungi una voce in cima a `NOVITA`.

## Avvisi

Si attivano da Lobby → "Attiva gli avvisi", su ogni telefono. Avvisano di rilanci all'asta, del proprio turno, degli scambi, di inizio e fine campo e di mezz'ora prima del blocco della formazione.
- Con il server su Cloudflare (gratis, istruzioni in `avvisi/LEGGIMI.md`) arrivano anche con l'app chiusa.
- Senza server (`server-avvisi.js` vuoto) arrivano solo con l'app aperta o in sottofondo.

Su iPhone funzionano solo con l'app installata nella schermata Home.

## Dati dei ragazzi

Usa solo nomi o soprannomi. Dopo il campo chi gestisce può cancellare tutto da Lobby > Elimina per tutti. Su Firestore resta solo qualche riferimento tecnico in `accessi`, senza nomi.

## Se cambi le regole

Ogni volta che `firestore.rules` cambia va ricopiato in **Firestore > Regole** e pubblicato: il push su GitHub non lo aggiorna.

## Se cambi i file

Con la rete i telefoni prendono da soli la versione nuova alla prima apertura. Se aggiungi un file, mettilo anche nell'elenco in `sw.js`.
`firebase-config.js` deve contenere solo `export default { ... }`: il blocco intero copiato da Firebase, con gli `import`, non funziona.
Test delle regole di gioco: `npm test` (Node 22).
