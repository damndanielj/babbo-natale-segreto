// 🎅 IL FUNZIONAMENTO DEL SITO
// Fasi: 1) iscrizioni aperte → 2) chiusura: sorteggio automatico → 3) ognuno vede il suo nome.
// I testi sono in lingue.js: qui si usa t('chiave').
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, onSnapshot, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { FIREBASE, CHIUSURA, FESTA, BUDGET } from './config.js?v=9';
import {
  nuovoCodice, idDaNome, creaChiavi, apriChiave, cifraPer, decifra, abbinamenti, segretoDesideri, firmaDi,
} from './cifratura.js?v=9';
import { preparaAudio, campanelle } from './suoni.js?v=9';
import { festa, coriandoli } from './scena.js?v=9';
import { t, locale, applica, apriScelta, linguaScelta, quandoCambia } from './lingue.js?v=9';
import { creaImmagine, salvaImmagine } from './immagine.js?v=9';
import { paginaOrganizzatore } from './organizzatore.js?v=9';

const $ = (id) => document.getElementById(id);
const card = $('card');
const fineIscrizioni = new Date(CHIUSURA).getTime();
const festaPersonale = new Date(FESTA).getTime();

// ---------- Schermata di caricamento ----------
// Resta almeno 1,4 secondi (per vedere il regalo che cade), poi sparisce appena arrivano i dati.
const inizio = Date.now();
let caricato = false;
function togliSplash() {
  if (caricato) return;
  caricato = true;
  setTimeout(() => {
    const sp = $('splash');
    if (!sp) return;
    sp.classList.add('via');
    setTimeout(() => sp.remove(), 600);
  }, Math.max(0, 1400 - (Date.now() - inizio)));
}
setTimeout(togliSplash, 6000); // se la rete è lenta, dopo 6 secondi si entra comunque

// ---------- Lingua ----------
$('budget').textContent = BUDGET;
$('lang-btn').onclick = apriScelta;
applica();
scriviDataChiusura();
if (!linguaScelta()) apriScelta(); // prima visita: chiedo la lingua
quandoCambia(() => {
  scriviDataChiusura();
  aggiornaCountdown();
  mostraIscritti();
  schermataAttuale = ''; // ridisegna la scheda nella nuova lingua
  mostra();
});

// "Consegna dei regali: festa del personale, venerdì 15 gennaio"
function testoConsegna() {
  return t('consegna', {
    data: new Date(festaPersonale + 12 * 3600000).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Zurich' }),
  });
}

function scriviDataChiusura() {
  $('consegna').textContent = testoConsegna();
  $('cd-date').textContent = t('chiusura') + ': ' + new Date(fineIscrizioni).toLocaleString(locale(), {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich',
  });
}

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
// Testo tradotto, già pronto da mettere nell'HTML
const tt = (chiave, valori) => testo(t(chiave, valori));

// ---------- Conto alla rovescia ----------
function aggiornaCountdown() {
  const prima = !chiuse();
  const meta = prima ? fineIscrizioni : festaPersonale;
  $('cd-label').textContent = t(prima ? 'cdAperto' : 'cdChiuso');
  let resto = Math.max(0, meta - Date.now());
  const g = Math.floor(resto / 86400000); resto -= g * 86400000;
  const h = Math.floor(resto / 3600000); resto -= h * 3600000;
  const m = Math.floor(resto / 60000); resto -= m * 60000;
  const s = Math.floor(resto / 1000);
  cifra('cd-g', String(g));
  cifra('cd-h', String(h).padStart(2, '0'));
  cifra('cd-m', String(m).padStart(2, '0'));
  cifra('cd-s', String(s).padStart(2, '0'));
}
// Cambia una cifra con un piccolo salto (solo se è davvero cambiata)
function cifra(id, valore) {
  const el = $(id);
  if (el.textContent === valore) return;
  el.textContent = valore;
  el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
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
  togliSplash();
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
  togliSplash();
  schermataAttuale = 'rete';
  card.innerHTML = `<h2>${tt('reteT')}</h2><p>${tt('reteP')}</p>`;
}

// ---------- Numero di iscritti (sotto la scheda) ----------
// Si mostra solo quante persone partecipano, non i nomi.
function mostraIscritti() {
  const n = stato.iscritti.length;
  $('people').hidden = n === 0;
  $('people-title').textContent = n === 1 ? t('iscritto1') : t('iscritti', { n });
}

// ---------- Quale schermata mostrare ----------
// Ridisegno la scheda solo quando cambia la schermata, così non si cancella quello che stai scrivendo.
let schermataAttuale = '';
const modoOrganizzatore = () => location.hash === '#organizzatore';
window.addEventListener('hashchange', () => { schermataAttuale = ''; mostra(); });

function mostra() {
  // Pagina nascosta dell'organizzatore (…/#organizzatore)
  if (modoOrganizzatore()) {
    if (schermataAttuale !== 'organizzatore') {
      schermataAttuale = 'organizzatore';
      paginaOrganizzatore(card, db, chiuse).catch((err) => { console.error(err); erroreRete(); });
    }
    return;
  }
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
    attesa: () => { card.innerHTML = `<p class="muted">${tt('caricamento')}</p>`; },
    sorteggio: schermataSorteggio,
    rivela: schermataRivela,
    'entra-dopo': () => schermataEntra(true),
  })[s]();
}

// 1) Modulo di iscrizione
function schermataIscrizione() {
  card.innerHTML = `
    <h2>${tt('partecipa')}</h2>
    <p>${tt('partecipaP')}</p>
    <form id="f" novalidate>
      <label for="nome">${tt('nome')}</label>
      <input id="nome" autocomplete="name" maxlength="50" required placeholder="${tt('nomeEs')}">
      <p class="error" id="err" hidden></p>
      <button id="btn">${tt('iscrivimi')}</button>
    </form>
    <button class="link" id="vai-entra">${tt('giaIscritto')}</button>`;
  $('vai-entra').onclick = () => { stato.modo = 'entra'; mostra(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault();
    const nome = $('nome').value.trim().replace(/\s+/g, ' ');
    const id = idDaNome(nome);
    const pulsante = (attesa) => { $('btn').disabled = attesa; $('btn').textContent = t(attesa ? 'attimo' : 'iscrivimi'); };
    const errore = (chiave) => { $('err').textContent = t(chiave); $('err').hidden = false; pulsante(false); };
    if (nome.length < 3 || !id) return errore('errNome');
    pulsante(true);
    try {
      if ((await getDoc(doc(db, 'iscritti', id))).exists()) return errore('errDoppio');
      const codice = nuovoCodice();
      const chiavi = await creaChiavi(codice);
      const firma = await firmaDi(await segretoDesideri(codice, id, 0)); // per la lista dei desideri
      await setDoc(doc(db, 'iscritti', id), { nome, ...chiavi, firma, n: 0, desideri: '', creato: serverTimestamp() });
      stato.io = { id, nome, codice };
      salvaIo(stato.io);
      mostraIscritti();
      mostra();
      coriandoli(true); // 🎉
    } catch (err) {
      console.error(err);
      errore(chiuse() ? 'errChiuse' : 'errGenerico');
    }
  };
}

// Il riquadro con il codice personale
const riquadroCodice = (codice) => `
  <div class="codebox"><span class="muted">${tt('tuoCodice')}</span><strong>${testo(codice)}</strong></div>`;

// 1b) Già iscritto (prima della chiusura)
function schermataIscritto() {
  const io = stato.io;
  card.innerHTML = `
    <h2>${tt('dentro', { nome: io.nome.split(' ')[0] })}</h2>
    <p class="ok">${tt('fatto')}</p>
    ${riquadroCodice(io.codice)}
    <p><strong>${tt('screenshot')}</strong> ${tt('screenshotP')}</p>
    <p class="muted">${tt('torna', { budget: BUDGET })}</p>
    <div class="wish" id="wish" hidden>
      <label for="des">${tt('desT')}</label>
      <p class="muted">${tt('desP')}</p>
      <textarea id="des" maxlength="300" rows="3" placeholder="${tt('desEs')}"></textarea>
      <p class="error" id="des-msg" hidden></p>
      <button id="des-btn">${tt('desSalva')}</button>
    </div>
    <button class="link" id="esci">${tt('esci', { nome: io.nome })}</button>`;
  preparaDesideri(io);
  $('esci').onclick = () => { salvaIo(null); stato.io = null; stato.modo = 'iscriviti'; mostraIscritti(); mostra(); };
}

// Lista dei desideri: si mostra solo per le iscrizioni con la firma (quelle nuove)
async function preparaDesideri(io) {
  const snap = await getDoc(doc(db, 'iscritti', io.id));
  if (!snap.exists() || typeof snap.data().firma !== 'string' || !$('wish')) return;
  $('des').value = snap.data().desideri || '';
  $('wish').hidden = false;
  $('des-btn').onclick = async () => {
    const msg = (chiave, ok) => { $('des-msg').textContent = t(chiave); $('des-msg').className = ok ? 'ok' : 'error'; $('des-msg').hidden = false; };
    $('des-btn').disabled = true;
    try {
      // Leggo il numero attuale, mostro la "prova" n° n e lascio la firma del n° n + 1
      const attuale = (await getDoc(doc(db, 'iscritti', io.id))).data();
      const n = attuale.n || 0;
      await updateDoc(doc(db, 'iscritti', io.id), {
        desideri: $('des').value.trim().slice(0, 300),
        prova: await segretoDesideri(io.codice, io.id, n),
        firma: await firmaDi(await segretoDesideri(io.codice, io.id, n + 1)),
        n: n + 1,
      });
      msg('desSalvati', true);
    } catch (err) {
      console.error(err);
      msg('desErr', false);
    }
    $('des-btn').disabled = false;
  };
}

// 1c / 3b) Entrare con nome + codice
function schermataEntra(dopoChiusura) {
  card.innerHTML = `
    <h2>${tt(dopoChiusura ? 'scopriT' : 'entraT')}</h2>
    <p>${tt(dopoChiusura ? 'entraDopoP' : 'entraP')}</p>
    <form id="f" novalidate>
      <label for="nome">${tt('nome')}</label>
      <input id="nome" autocomplete="name" maxlength="50">
      <label for="codice">${tt('codice')}</label>
      <input id="codice" class="code" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="XXXX-XXXX">
      <p class="error" id="err" hidden></p>
      <button id="btn">${tt('entra')}</button>
    </form>
    ${dopoChiusura ? '' : `<button class="link" id="vai-iscr">${tt('nonIscritto')}</button>`}`;
  if (!dopoChiusura) $('vai-iscr').onclick = () => { stato.modo = 'iscriviti'; mostra(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault();
    const errore = (chiave) => {
      $('err').textContent = t(chiave); $('err').hidden = false;
      $('btn').disabled = false; $('btn').textContent = t('entra');
    };
    const id = idDaNome($('nome').value);
    const codice = $('codice').value.trim();
    if (!id || !codice) return errore('errNomeCodice');
    $('btn').disabled = true; $('btn').textContent = t('controllo');
    try {
      const snap = await getDoc(doc(db, 'iscritti', id));
      if (!snap.exists()) return errore('errNonTrovato');
      await apriChiave(snap.data(), codice); // se il codice è sbagliato qui dà errore
      stato.io = { id, nome: snap.data().nome, codice: codice.toUpperCase() };
      salvaIo(stato.io);
      mostraIscritti();
      mostra();
    } catch (err) {
      console.error(err);
      errore('errCodice');
    }
  };
}

// 2) Sorteggio: lo fa il primo telefono che apre il sito dopo la chiusura
let sorteggioInCorso = false;
function schermataSorteggio() {
  if (stato.iscrittiPronti && stato.iscritti.length < 3) {
    card.innerHTML = `<h2>${tt('pochiT')}</h2><p>${tt('pochiP')}</p>`;
    return;
  }
  card.innerHTML = `<h2>${tt('sorteggioT')}</h2><p class="muted">${tt('sorteggioP')}</p>`;
  faiSorteggio();
}

async function faiSorteggio() {
  if (sorteggioInCorso) return;
  sorteggioInCorso = true;
  try {
    // Leggo l'elenco direttamente dal server, completo
    const snap = await getDocs(collection(db, 'iscritti'));
    const persone = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (persone.length < 3) { sorteggioInCorso = false; schermataAttuale = ''; stato.iscrittiPronti = true; return mostra(); }
    // Lucchetto dell'organizzatore (se ha creato la password): per la copia di riserva
    const org = await getDoc(doc(db, 'organizzatore', 'chiave'));
    const batch = writeBatch(db);
    for (const { da, a } of abbinamenti(persone)) {
      // Il nome di chi riceve viene chiuso con il lucchetto di chi regala
      batch.set(doc(db, 'sorteggio', da.id), { nome: await cifraPer(da.pub, a.nome) });
      // …e una copia chiusa con il lucchetto dell'organizzatore
      if (org.exists()) batch.set(doc(db, 'riserva', da.id), { nome: await cifraPer(org.data().pub, a.nome) });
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
      <h2>${tt('prontoT')}</h2>
      <p class="muted">${tt('prontoP')}</p>
      <button id="apri">${tt('apri')}</button>
      <div id="risultato"></div>
    </div>`;
  $('apri').onclick = async () => {
    preparaAudio(); // va fatto subito nel tocco, altrimenti il telefono blocca il suono
    $('apri').disabled = true; $('apri').textContent = t('apro');
    try {
      const io = stato.io;
      const [mio, abbinato] = await Promise.all([
        getDoc(doc(db, 'iscritti', io.id)),
        getDoc(doc(db, 'sorteggio', io.id)),
      ]);
      if (!mio.exists() || !abbinato.exists()) {
        $('apri').hidden = true;
        $('risultato').innerHTML = `<p>${tt('nonNelSorteggio')}</p>`;
        return;
      }
      // Mentre il regalo trema e si apre, il telefono decifra il nome
      const [nome] = await Promise.all([
        apriChiave(mio.data(), io.codice).then((chiave) => decifra(chiave, abbinato.data().nome)),
        festa(),
      ]);
      campanelle(); // 🔔
      try { navigator.vibrate?.([80, 50, 160]); } catch { /* iPhone: niente vibrazione */ }
      // I desideri di chi ricevi (se li ha scritti)
      const ricevente = await getDoc(doc(db, 'iscritti', idDaNome(nome))).catch(() => null);
      const desideri = ricevente?.exists() ? (ricevente.data().desideri || '').trim() : '';
      $('apri').hidden = true;
      $('risultato').innerHTML = `
        <p>${tt('regaloA')}</p>
        <p class="name pop">${testo(nome)}</p>
        <p>${tt('budgetMax')} <strong>${testo(BUDGET)}</strong>. ${tt('segreto')}</p>
        <div class="wish-show">
          <strong>${tt('suoiDes')}</strong>
          <p>${desideri ? testo(desideri) : `<span class="muted">${tt('nessunDes')}</span>`}</p>
        </div>
        <p class="muted">${testo(testoConsegna())}. ${tt('consegnaP')}</p>
        <button id="salva" disabled>${tt('preparo')}</button>
        <img class="foto" id="foto" alt="">
        <p class="muted" id="nota" hidden>${tt('salvaNota')}</p>`;
      // Preparo subito l'immagine, così "Salva immagine" funziona al primo tocco
      creaImmagine({
        titolo: t('titolo'), regaloA: t('regaloA'), nome,
        budget: `${t('budgetMax')} ${BUDGET}`, consegna: testoConsegna(), consegnaP: t('consegnaP'),
      }).then((file) => {
        $('foto').src = URL.createObjectURL(file);
        $('foto').alt = `${t('regaloA')} ${nome}`;
        $('nota').hidden = false;
        $('salva').disabled = false; $('salva').textContent = t('salva');
        $('salva').onclick = () => salvaImmagine(file);
      }).catch((err) => { console.error(err); $('salva').hidden = true; });
      setTimeout(() => $('risultato').scrollIntoView({ behavior: 'smooth', block: 'center' }), 1200);
    } catch (err) {
      console.error(err);
      $('apri').disabled = false; $('apri').textContent = t('riprova');
      $('risultato').innerHTML = `<p class="error">${tt('errApri')}</p>`;
    }
  };
}
