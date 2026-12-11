// 🎅 IL FUNZIONAMENTO DEL SITO
// Fasi: 1) iscrizioni aperte → 2) chiusura: sorteggio automatico → 3) ognuno vede il suo nome.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, writeBatch, onSnapshot, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { FIREBASE, CHIUSURA, BUDGET, TITOLO } from './config.js';
import {
  nuovoCodice, idDaNome, creaChiavi, apriChiave, cifraPer, decifra, abbinamenti,
} from './cifratura.js';
import { festa, coriandoli } from './scena.js';

const $ = (id) => document.getElementById(id);
const card = $('card');
const fineIscrizioni = new Date(CHIUSURA).getTime();
const natale = new Date('2026-12-25T00:00:00+01:00').getTime();

// Testi da config.js
$('titolo').textContent = TITOLO;
$('budget').textContent = BUDGET;
document.title = TITOLO;
$('cd-date').textContent = 'Chiusura: ' + new Date(fineIscrizioni).toLocaleString('it-CH', {
  weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich',
});

// Chi sono su questo telefono (nome + codice), salvato nel browser
const CHIAVE_LOCALE = 'babbonatale.io';
function leggiIo() {
  try { return JSON.parse(localStorage.getItem(CHIAVE_LOCALE)); } catch { return null; }
}
function salvaIo(io) {
  try {
    if (io) localStorage.setItem(CHIAVE_LOCALE, JSON.stringify(io));
    else localStorage.removeItem(CHIAVE_LOCALE);
  } catch { /* navigazione privata: pazienza, si rientra con il codice */ }
}

const stato = {
  io: leggiIo(),          // { id, nome, codice } oppure null
  iscritti: [],           // [{ id, nome, pub, priv, salt, iv }]
  iscrittiPronti: false,  // true quando arrivano dal server (non dalla cache)
  sorteggioFatto: null,   // null = non ancora saputo
  modo: 'iscriviti',      // 'iscriviti' o 'entra' (form mostrato)
};

const chiuse = () => Date.now() >= fineIscrizioni;
const testo = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Conto alla rovescia ----------
function aggiornaCountdown() {
  const prima = !chiuse();
  const meta = prima ? fineIscrizioni : natale;
  $('cd-label').textContent = prima ? 'Le iscrizioni chiudono tra' : 'Iscrizioni chiuse · Natale arriva tra';
  let resto = Math.max(0, meta - Date.now());
  const g = Math.floor(resto / 86400000); resto -= g * 86400000;
  const h = Math.floor(resto / 3600000); resto -= h * 3600000;
  const m = Math.floor(resto / 60000); resto -= m * 60000;
  const s = Math.floor(resto / 1000);
  $('cd-g').textContent = g;
  $('cd-h').textContent = String(h).padStart(2, '0');
  $('cd-m').textContent = String(m).padStart(2, '0');
  $('cd-s').textContent = String(s).padStart(2, '0');
}
let eraChiuso = chiuse();
setInterval(() => {
  aggiornaCountdown();
  // Allo scoccare della chiusura cambia la schermata da sola
  if (chiuse() !== eraChiuso) { eraChiuso = chiuse(); mostra(); }
}, 1000);
aggiornaCountdown();

// ---------- Firebase ----------
if (!FIREBASE.apiKey || !FIREBASE.projectId) {
  card.innerHTML = `<h2>Manca il collegamento a Firebase</h2>
    <p>Apri <strong>config.js</strong> e incolla la configurazione del tuo progetto Firebase.
    Le istruzioni sono nel file <strong>LEGGIMI.md</strong>.</p>`;
  throw new Error('Configurazione Firebase mancante');
}
const db = getFirestore(initializeApp(FIREBASE));

// Elenco iscritti, sempre aggiornato
onSnapshot(collection(db, 'iscritti'), (snap) => {
  stato.iscritti = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  if (!snap.metadata.fromCache) stato.iscrittiPronti = true;
  // Se l'organizzatore ha cancellato la mia iscrizione, dimentico i dati su questo telefono
  if (stato.iscrittiPronti && stato.io && !chiuse() && !stato.iscritti.some((p) => p.id === stato.io.id)) {
    salvaIo(null); stato.io = null;
  }
  mostraIscritti();
  mostra();
}, () => erroreRete());

// Il sorteggio è già stato fatto?
onSnapshot(doc(db, 'stato', 'sorteggio'), (snap) => {
  if (snap.metadata.fromCache && !snap.exists()) return; // aspetto la risposta vera del server
  stato.sorteggioFatto = snap.exists();
  mostra();
}, () => erroreRete());

function erroreRete() {
  card.innerHTML = `<h2>Nessuna connessione</h2><p>Non riesco a raggiungere il database. Controlla la rete e ricarica la pagina.</p>`;
}

// ---------- Elenco iscritti (sotto la scheda) ----------
function mostraIscritti() {
  const n = stato.iscritti.length;
  $('people').hidden = n === 0;
  $('people-title').textContent = n === 1 ? '1 iscritto' : `${n} iscritti`;
  $('people-list').innerHTML = stato.iscritti
    .map((p) => `<li class="${stato.io && p.id === stato.io.id ? 'me' : ''}">${testo(p.nome)}</li>`)
    .join('');
}

// ---------- Quale schermata mostrare ----------
// Ridisegno la scheda solo quando cambia la schermata, così non si cancella quello che stai scrivendo.
let schermataAttuale = '';
function mostra() {
  let s;
  if (!chiuse()) s = stato.io ? 'iscritto' : stato.modo;
  else if (stato.sorteggioFatto === null) s = 'attesa';
  else if (!stato.sorteggioFatto) s = 'sorteggio';
  else s = stato.io ? 'rivela' : 'entra-dopo';
  if (s === schermataAttuale) return;
  schermataAttuale = s;
  $('gift').classList.remove('open');
  $('scene').classList.remove('party');
  ({
    iscriviti: schermataIscrizione,
    entra: () => schermataEntra(false),
    iscritto: schermataIscritto,
    attesa: () => { card.innerHTML = '<p class="muted">Caricamento…</p>'; },
    sorteggio: schermataSorteggio,
    rivela: schermataRivela,
    'entra-dopo': () => schermataEntra(true),
  })[s]();
}

// 1) Modulo di iscrizione
function schermataIscrizione() {
  card.innerHTML = `
    <h2>Partecipa</h2>
    <p>Scrivi nome e cognome come ti conoscono i colleghi. Alla chiusura il sito pesca per te
      il nome di un collega a cui fare il regalo.</p>
    <form id="f" novalidate>
      <label for="nome">Nome e cognome</label>
      <input id="nome" autocomplete="name" maxlength="50" required placeholder="Es. Laura Bianchi">
      <p class="error" id="err" hidden></p>
      <button id="btn">Mi iscrivo</button>
    </form>
    <button class="link" id="vai-entra">Ti sei già iscritto da un altro telefono? Entra</button>`;
  $('vai-entra').onclick = () => { stato.modo = 'entra'; mostra(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault();
    const nome = $('nome').value.trim().replace(/\s+/g, ' ');
    const id = idDaNome(nome);
    const errore = (msg) => { $('err').textContent = msg; $('err').hidden = false; };
    if (nome.length < 3 || !id) return errore('Scrivi il tuo nome e cognome.');
    $('btn').disabled = true; $('btn').textContent = 'Un attimo…';
    try {
      if ((await getDoc(doc(db, 'iscritti', id))).exists()) {
        $('btn').disabled = false; $('btn').textContent = 'Mi iscrivo';
        return errore('Questo nome è già iscritto. Se sei tu, tocca "Entra" qui sotto e usa il tuo codice. Se hai un omonimo, aggiungi un\'iniziale.');
      }
      const codice = nuovoCodice();
      const chiavi = await creaChiavi(codice);
      await setDoc(doc(db, 'iscritti', id), { nome, ...chiavi, creato: serverTimestamp() });
      stato.io = { id, nome, codice };
      salvaIo(stato.io);
      mostraIscritti();
      mostra();
      coriandoli(true); // 🎉
    } catch (err) {
      console.error(err);
      $('btn').disabled = false; $('btn').textContent = 'Mi iscrivo';
      errore(chiuse() ? 'Le iscrizioni sono chiuse.' : 'Qualcosa è andato storto. Riprova tra poco.');
    }
  };
}

// Il riquadro con il codice personale
const riquadroCodice = (codice) => `
  <div class="codebox"><span class="muted">Il tuo codice personale</span><strong>${testo(codice)}</strong></div>`;

// 1b) Già iscritto (prima della chiusura)
function schermataIscritto() {
  const io = stato.io;
  card.innerHTML = `
    <h2>Sei dentro, ${testo(io.nome.split(' ')[0])}!</h2>
    <p class="ok">Iscrizione fatta.</p>
    ${riquadroCodice(io.codice)}
    <p><strong>Fai uno screenshot del codice.</strong> Ti serve per vedere il nome da un altro telefono
      o se cancelli i dati del browser. Senza codice nessuno può recuperarlo, nemmeno l'organizzatore.</p>
    <p class="muted">Alla chiusura delle iscrizioni torna su questa pagina: troverai il nome del collega
      a cui fare il regalo (massimo ${testo(BUDGET)}).</p>
    <button class="link" id="esci">Non sei ${testo(io.nome)}? Esci da questo telefono</button>`;
  $('esci').onclick = () => { salvaIo(null); stato.io = null; stato.modo = 'iscriviti'; mostraIscritti(); mostra(); };
}

// 1c / 3b) Entrare con nome + codice
function schermataEntra(dopoChiusura) {
  card.innerHTML = `
    <h2>${dopoChiusura ? 'Scopri il tuo nome' : 'Entra'}</h2>
    <p>${dopoChiusura
      ? 'Le iscrizioni sono chiuse. Se ti eri iscritto, scrivi il tuo nome e il codice personale che hai ricevuto.'
      : 'Scrivi il nome con cui ti sei iscritto e il tuo codice personale.'}</p>
    <form id="f" novalidate>
      <label for="nome">Nome e cognome</label>
      <input id="nome" autocomplete="name" maxlength="50">
      <label for="codice">Codice personale</label>
      <input id="codice" class="code" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="XXXX-XXXX">
      <p class="error" id="err" hidden></p>
      <button id="btn">Entra</button>
    </form>
    ${dopoChiusura ? '' : '<button class="link" id="vai-iscr">Non ti sei ancora iscritto? Iscriviti</button>'}`;
  if (!dopoChiusura) $('vai-iscr').onclick = () => { stato.modo = 'iscriviti'; mostra(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault();
    const errore = (msg) => { $('err').textContent = msg; $('err').hidden = false; $('btn').disabled = false; $('btn').textContent = 'Entra'; };
    const id = idDaNome($('nome').value);
    const codice = $('codice').value.trim();
    if (!id || !codice) return errore('Scrivi nome e codice.');
    $('btn').disabled = true; $('btn').textContent = 'Controllo…';
    try {
      const snap = await getDoc(doc(db, 'iscritti', id));
      if (!snap.exists()) return errore('Non trovo questo nome tra gli iscritti. Scrivilo come all\'iscrizione.');
      await apriChiave(snap.data(), codice); // se il codice è sbagliato qui dà errore
      stato.io = { id, nome: snap.data().nome, codice: codice.toUpperCase() };
      salvaIo(stato.io);
      mostraIscritti();
      mostra();
    } catch (err) {
      console.error(err);
      errore('Il codice non è giusto. Controlla lo screenshot e riprova.');
    }
  };
}

// 2) Sorteggio: lo fa il primo telefono che apre il sito dopo la chiusura
let sorteggioInCorso = false;
function schermataSorteggio() {
  if (stato.iscrittiPronti && stato.iscritti.length < 3) {
    card.innerHTML = `<h2>Troppo pochi iscritti</h2>
      <p>Per il sorteggio servono almeno 3 persone. Chiedi all'organizzatore di riaprire le iscrizioni.</p>`;
    return;
  }
  card.innerHTML = `<h2>Sorteggio in corso…</h2><p class="muted">Babbo Natale sta mescolando i nomi. Non chiudere la pagina.</p>`;
  faiSorteggio();
}

async function faiSorteggio() {
  if (sorteggioInCorso) return;
  sorteggioInCorso = true;
  try {
    // Leggo l'elenco direttamente dal server, completo
    const snap = await getDocs(collection(db, 'iscritti'));
    const persone = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (persone.length < 3) { schermataAttuale = ''; stato.iscrittiPronti = true; return mostra(); }
    const batch = writeBatch(db);
    for (const { da, a } of abbinamenti(persone)) {
      // Il nome di chi riceve viene chiuso con il lucchetto di chi regala
      batch.set(doc(db, 'sorteggio', da.id), { nome: await cifraPer(da.pub, a.nome) });
    }
    batch.set(doc(db, 'stato', 'sorteggio'), { fatto: true, quando: serverTimestamp(), persone: persone.length });
    await batch.commit(); // tutto insieme: o va tutto, o niente
  } catch (err) {
    // Di solito: qualcun altro l'ha già fatto un attimo prima (va benissimo), o l'orologio è avanti.
    console.warn('Sorteggio non salvato:', err);
    setTimeout(() => { sorteggioInCorso = false; if (schermataAttuale === 'sorteggio') faiSorteggio(); }, 20000);
    return;
  }
  sorteggioInCorso = false;
}

// 3) Il nome rivelato
function schermataRivela() {
  card.innerHTML = `
    <div class="reveal">
      <h2>Il tuo regalo è pronto da scartare</h2>
      <p class="muted">Guardati intorno prima di aprirlo: è un segreto!</p>
      <button id="apri">Tocca per scoprire il nome</button>
      <div id="risultato"></div>
    </div>`;
  $('apri').onclick = async () => {
    $('apri').disabled = true; $('apri').textContent = 'Apro il pacchetto…';
    try {
      const io = stato.io;
      const [mio, abbinato] = await Promise.all([
        getDoc(doc(db, 'iscritti', io.id)),
        getDoc(doc(db, 'sorteggio', io.id)),
      ]);
      if (!mio.exists() || !abbinato.exists()) {
        $('apri').hidden = true;
        $('risultato').innerHTML = `<p>Non risulti nel sorteggio: forse l'iscrizione non era andata a buon fine.
          Scrivi all'organizzatore.</p>`;
        return;
      }
      // Mentre il regalo trema e si apre, il telefono decifra il nome
      const [nome] = await Promise.all([
        apriChiave(mio.data(), io.codice).then((chiave) => decifra(chiave, abbinato.data().nome)),
        festa(),
      ]);
      $('apri').hidden = true;
      $('risultato').innerHTML = `
        <p>Devi fare il regalo a</p>
        <p class="name pop">${testo(nome)}</p>
        <p>Budget massimo <strong>${testo(BUDGET)}</strong>. Non dirlo a nessuno!</p>`;
      setTimeout(() => $('risultato').scrollIntoView({ behavior: 'smooth', block: 'center' }), 1200);
    } catch (err) {
      console.error(err);
      $('apri').disabled = false; $('apri').textContent = 'Riprova';
      $('risultato').innerHTML = '<p class="error">Non riesco ad aprirlo. Controlla la connessione e riprova.</p>';
    }
  };
}
