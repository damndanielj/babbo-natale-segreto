// 🔑 AREA ORGANIZZATORE (pagina nascosta: …/#organizzatore)
// - Prima della chiusura: si sceglie una password (una volta sola).
// - Al sorteggio ogni nome pescato viene salvato anche in "riserva", chiuso con questa password.
// - Dopo il sorteggio: con la password si ritrova chi deve fare il regalo a chi,
//   per aiutare chi ha perso il codice. In italiano, perché la usa solo l'organizzatore.
import {
  collection, doc, getDoc, getDocs, setDoc, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { creaChiavi, apriChiave, decifra } from './cifratura.js?v=10';

const testo = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (id) => document.getElementById(id);

export async function paginaOrganizzatore(card, db, chiuse) {
  card.innerHTML = '<h2>Area organizzatore</h2><p class="muted">Caricamento…</p>';
  const snap = await getDoc(doc(db, 'organizzatore', 'chiave'));
  if (!snap.exists()) return chiuse() ? troppoTardi(card) : creaPassword(card, db);
  return entra(card, db, snap.data());
}

function troppoTardi(card) {
  card.innerHTML = `<h2>Area organizzatore</h2>
    <p>La password da organizzatore non era stata creata prima della chiusura:
      per questo sorteggio non c'è la copia di riserva.</p>`;
}

// 1) Prima volta: scegliere la password
function creaPassword(card, db) {
  card.innerHTML = `
    <h2>Area organizzatore</h2>
    <p>Scegli una password che conosci solo tu. Con questa, dopo il sorteggio, potrai ritrovare
      il nome pescato da chi ha perso il codice.</p>
    <p class="muted">Almeno 10 caratteri. Salvala in un posto sicuro (es. Portachiavi o Note del Mac):
      se la perdi non si recupera, e non si può cambiare.</p>
    <form id="f" novalidate>
      <label for="pw">Password</label>
      <input id="pw" type="password" autocomplete="new-password">
      <label for="pw2">Ripeti la password</label>
      <input id="pw2" type="password" autocomplete="new-password">
      <p class="error" id="err" hidden></p>
      <button id="btn">Crea la password</button>
    </form>`;
  $('f').onsubmit = async (e) => {
    e.preventDefault();
    const errore = (msg) => { $('err').textContent = msg; $('err').hidden = false; $('btn').disabled = false; $('btn').textContent = 'Crea la password'; };
    const pw = $('pw').value;
    if (pw.length < 10) return errore('Servono almeno 10 caratteri.');
    if (pw !== $('pw2').value) return errore('Le due password non sono uguali.');
    $('btn').disabled = true; $('btn').textContent = 'Un attimo…';
    try {
      const chiavi = await creaChiavi({ password: pw });
      await setDoc(doc(db, 'organizzatore', 'chiave'), { ...chiavi, creato: serverTimestamp() });
      card.innerHTML = `<h2>Password creata</h2>
        <p class="ok">Fatto. Dal sorteggio in poi ogni nome pescato avrà anche la copia di riserva.</p>
        <p>Torna su questa pagina dopo il 24 dicembre alle 8:00 e inserisci la password.</p>`;
    } catch (err) {
      console.error(err);
      errore('Non sono riuscito a salvarla (forse esiste già, o le iscrizioni sono chiuse). Ricarica la pagina.');
    }
  };
}

// 2) Entrare con la password
function entra(card, db, chiaveOrg) {
  card.innerHTML = `
    <h2>Area organizzatore</h2>
    <form id="f" novalidate>
      <label for="pw">Password da organizzatore</label>
      <input id="pw" type="password" autocomplete="current-password">
      <p class="error" id="err" hidden></p>
      <button id="btn">Entra</button>
    </form>`;
  $('f').onsubmit = async (e) => {
    e.preventDefault();
    $('btn').disabled = true; $('btn').textContent = 'Controllo…';
    let privata;
    try {
      privata = await apriChiave(chiaveOrg, { password: $('pw').value });
    } catch {
      $('err').textContent = 'Password sbagliata.'; $('err').hidden = false;
      $('btn').disabled = false; $('btn').textContent = 'Entra';
      return;
    }
    mostraAbbinamenti(card, db, privata);
  };
}

// 3) Gli abbinamenti: si cerca una persona; "Mostra tutti" solo se serve
async function mostraAbbinamenti(card, db, privata) {
  card.innerHTML = '<h2>Area organizzatore</h2><p class="muted">Apro la copia di riserva…</p>';
  const [iscritti, riserva] = await Promise.all([
    getDocs(collection(db, 'iscritti')),
    getDocs(collection(db, 'riserva')),
  ]);
  const nomi = Object.fromEntries(iscritti.docs.map((d) => [d.id, d.data().nome]));
  if (riserva.empty) {
    card.innerHTML = `<h2>Area organizzatore</h2>
      <p class="ok">Password giusta.</p>
      <p>Il sorteggio non è ancora stato fatto. Iscritti finora: <strong>${iscritti.size}</strong>.
        Dal 24 dicembre alle 8:00 qui potrai cercare chi fa il regalo a chi.</p>`;
    return;
  }
  const coppie = [];
  for (const d of riserva.docs) {
    coppie.push({ da: nomi[d.id] || d.id, a: await decifra(privata, d.data().nome) });
  }
  coppie.sort((x, y) => x.da.localeCompare(y.da, 'it'));

  card.innerHTML = `
    <h2>Area organizzatore</h2>
    <p class="muted">${coppie.length} abbinamenti. Cerca la persona che ha perso il codice:
      vedrai solo il suo. Attenzione: "Mostra tutti" rivela anche chi fa il regalo a te.</p>
    <label for="cerca">Nome di chi ha perso il codice</label>
    <input id="cerca" autocomplete="off" placeholder="Es. Laura">
    <ul class="coppie" id="coppie"></ul>
    <button class="link" id="tutti">Mostra tutti</button>`;
  const riga = (c) => `<li><strong>${testo(c.da)}</strong> fa il regalo a <strong>${testo(c.a)}</strong></li>`;
  const filtra = () => {
    const q = $('cerca').value.trim().toLowerCase();
    $('coppie').innerHTML = q.length < 2 ? '' : coppie.filter((c) => c.da.toLowerCase().includes(q)).map(riga).join('')
      || '<li class="muted">Nessun nome trovato.</li>';
  };
  $('cerca').oninput = filtra;
  $('tutti').onclick = () => { $('coppie').innerHTML = coppie.map(riga).join(''); $('tutti').hidden = true; };
}
