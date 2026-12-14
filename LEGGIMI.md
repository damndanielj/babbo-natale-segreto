# 🎅 Babbo Natale segreto

Sito per il Babbo Natale segreto tra colleghi (budget massimo 15 CHF).

## Come funziona

1. **Fino al 22 dicembre alle 23:59** ognuno apre il link, scrive nome e cognome e riceve un
   **codice personale** (es. `X8A3-4PEC`): deve farne uno screenshot.
2. **Alla chiusura** il primo telefono che apre il sito fa il sorteggio da solo: mette tutti in cerchio
   a caso, così nessuno pesca sé stesso e non ci sono coppie che si regalano a vicenda.
3. Ognuno riapre il sito e tocca il pacco per scoprire il nome. Sullo stesso telefono entra da solo;
   da un altro telefono scrive nome e codice.

**Segreto vero:** il nome pescato viene salvato cifrato con la chiave di chi lo ha pescato, chiusa a
sua volta con il suo codice. Nemmeno tu, guardando il database, puoi sapere chi ha preso chi.
Per lo stesso motivo, **chi perde il codice non può recuperare il nome**: ricordalo ai colleghi.

## File

| File | Cosa contiene |
|---|---|
| `config.js` | ⭐ collegamento a Firebase, data di chiusura, budget, titolo |
| `index.html` | struttura della pagina |
| `styles.css` | colori e stili (in alto le variabili dei colori) |
| `app.js` | il funzionamento: iscrizione, sorteggio, rivelazione |
| `cifratura.js` | chiavi, codici e sorteggio |
| `scena.js` | ⭐ disegni e animazioni: colleghi che ridono (colori, capelli, cappelli in `PERSONE`), regalo, neve, coriandoli |
| `lingue.js` | ⭐ tutti i testi nelle 8 lingue (francese, tedesco, italiano, inglese, portoghese, spagnolo, kriolu, cinese) |
| `img/logo-afterwork.png` | logo dell'hotel (bianco, sfondo trasparente) |
| `img/anteprima.jpg`, `img/icona.png` | anteprima del link (WhatsApp) e icona del sito |
| `suoni.js` | campanelle quando si apre il regalo (suono creato dal browser) |
| `organizzatore.js` | ⭐ area organizzatore (`…/#organizzatore`): password e copia di riserva degli abbinamenti |
| `firestore.rules` | regole di sicurezza del database (le pubblica `pubblica.sh`) |
| `firebase.json`, `.firebaserc`, `pubblica.sh` | pubblicazione su Firebase Hosting |

## Preparazione (una volta sola, circa 10 minuti)

### 1. Crea il database Firebase (gratis)
1. Vai su https://console.firebase.google.com e accedi con un account Google.
2. **Crea un progetto** → nome es. `babbo-natale-segreto` → Google Analytics non serve.
3. Menu a sinistra **Build → Firestore Database → Crea database**
   → posizione `eur3 (Europe)` → **modalità produzione**.
4. Nella scheda **Regole** cancella tutto, incolla il contenuto di `firestore.rules` e premi **Pubblica**.
5. Torna alla **Panoramica del progetto** → icona **`</>`** (aggiungi app web) → un nome qualsiasi
   → **Registra app**. Compare un blocco `const firebaseConfig = { apiKey: "...", ... }`.
6. Copia quei valori in `config.js` (oppure incollali a Claude, che li inserisce per te).
   Non sono password: è normale che stiano nel sito pubblico, la protezione la fanno le regole.

### 2. Metti il sito online (Firebase Hosting)
Indirizzo: **https://secret-santa-afterwork.web.app**. Dal Terminale del Mac:
1. Installa lo strumento di Firebase (una volta sola): `curl -sL https://firebase.tools | bash`
2. Entra con il tuo account Google (una volta sola): `firebase login`
3. Pubblica (ogni volta che il sito cambia):
   `curl -sL https://raw.githubusercontent.com/damndanielj/babbo-natale-segreto/main/pubblica.sh | bash`

Il comando 3 scarica l'ultima versione da GitHub e pubblica sito **e** regole del database
(`firestore.rules`): non serve più incollarle a mano. Le impostazioni sono in `firebase.json`.

## Lista dei desideri (tolta dal sito)

Dopo l'iscrizione ognuno può scrivere fino a 300 caratteri di idee regalo (modificabili fino alla
chiusura); chi lo pesca li vede sotto il nome. Per modificarli serve il codice personale: il database
controlla una "firma" ricavata dal codice, che cambia a ogni salvataggio. Le iscrizioni fatte prima
di questa funzione (senza firma) non hanno la lista.

## Area organizzatore

Pagina nascosta: **https://secret-santa-afterwork.web.app/#organizzatore**
- **Prima del 24 dicembre alle 8:00** scegli una password (una volta sola, non si può cambiare).
- Al sorteggio ogni nome pescato viene salvato anche in `riserva`, chiuso con la tua password.
- Dopo il sorteggio, con la password cerchi chi ha perso il codice e vedi a chi deve fare il regalo.
  "Mostra tutti" rivela anche chi fa il regalo a te.
- Senza password creata prima della chiusura, la copia di riserva non c'è.

## Cose utili

- **Dopo ogni modifica** aumenta il numero `?v=3` in `index.html` e negli `import` di `app.js` e `scena.js`
  (es. `?v=4`): così i telefoni scaricano i file nuovi invece di usare quelli vecchi.

- **Cambiare la data di chiusura:** cambiala in `config.js` **e** in `firestore.rules` (il numero in
  millisecondi; le istruzioni sono nel file), poi ripubblica con `pubblica.sh`.
- **Togliere un'iscrizione sbagliata o finta** (prima della chiusura): Firebase → Firestore →
  raccolta `iscritti` → elimina il documento.
- **Omonimi:** il sito non accetta due nomi uguali; il secondo aggiunge un'iniziale (es. "Marco Rossi B.").
- **Rifare il sorteggio** (es. prova prima del giorno vero): elimina le raccolte `sorteggio` e `stato`.
- Servono almeno 3 iscritti.
- Il sito funziona solo su **https** (la cifratura del browser lo richiede): aprendo `index.html` dal
  computer con doppio clic non parte; usa il link di GitHub Pages.

## Pubblicazione automatica

Il file `.github/workflows/pubblica.yml` pubblica il sito su Firebase a ogni modifica salvata su
GitHub (ramo `main`), in 1-2 minuti. Si segue nella scheda **Actions** del repository.
Serve una volta sola il segreto `FIREBASE_SERVICE_ACCOUNT_SECRET_SANTA_AFTERWORK`, creato dal Mac con
`firebase init hosting:github`. Le regole del database invece si pubblicano ancora con `pubblica.sh`.
