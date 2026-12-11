// 🔐 CIFRATURA E SORTEGGIO
// Funzioni pure (senza Firebase), così si possono anche provare da sole.
//
// Come funziona il segreto:
// - all'iscrizione il telefono crea una coppia di chiavi: una "lucchetto" (pubblica)
//   e una "chiave" (privata). La chiave privata viene chiusa con il codice personale;
// - al sorteggio, il nome di chi ricevi viene chiuso con il TUO lucchetto:
//   lo puoi aprire solo tu, con il tuo codice. Nemmeno chi organizza può leggerlo.

const enc = new TextEncoder();
const dec = new TextDecoder();

// Da byte a testo (base64) e ritorno, per salvarli nel database
const aBase64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const daBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// Un numero casuale "vero" tra 0 e max-1
function casuale(max) {
  const n = new Uint32Array(1);
  // Scarta i valori che renderebbero alcune scelte più probabili di altre
  const limite = Math.floor(0x100000000 / max) * max;
  do crypto.getRandomValues(n); while (n[0] >= limite);
  return n[0] % max;
}

// Codice personale tipo "K7MQ-4PXA": niente lettere che si confondono (0/O, 1/I/L)
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function nuovoCodice() {
  let s = '';
  for (let i = 0; i < 8; i++) s += ALFABETO[casuale(ALFABETO.length)];
  return s.slice(0, 4) + '-' + s.slice(4);
}

// Accetta il codice scritto in qualunque modo: "k7mq 4pxa" = "K7MQ-4PXA"
export function pulisciCodice(codice) {
  return String(codice).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// "Màrio  Rossi" → "mario-rossi": serve come identificativo unico del nome
export function idDaNome(nome) {
  return String(nome)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Dal codice ricava la chiave che chiude la chiave privata (lento apposta: difficile da indovinare).
// Il codice personale si "pulisce" (maiuscole, senza trattini); la password dell'organizzatore no.
async function chiaveDaCodice(codice, salt) {
  const testo = typeof codice === 'object' ? codice.password : pulisciCodice(codice);
  const base = await crypto.subtle.importKey('raw', enc.encode(testo), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

// All'iscrizione: crea lucchetto + chiave e chiude la chiave con il codice.
// Per l'organizzatore si passa { password: '…' } al posto del codice.
export async function creaChiavi(codice) {
  const coppia = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['encrypt', 'decrypt'],
  );
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pub = await crypto.subtle.exportKey('spki', coppia.publicKey);
  const privata = await crypto.subtle.exportKey('pkcs8', coppia.privateKey);
  const chiusa = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chiaveDaCodice(codice, salt), privata);
  return { pub: aBase64(pub), priv: aBase64(chiusa), salt: aBase64(salt), iv: aBase64(iv) };
}

// Apre la chiave privata con il codice. Se il codice è sbagliato lancia un errore.
export async function apriChiave(iscritto, codice) {
  const chiave = await chiaveDaCodice(codice, daBase64(iscritto.salt));
  const privata = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: daBase64(iscritto.iv) }, chiave, daBase64(iscritto.priv));
  return crypto.subtle.importKey('pkcs8', privata, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
}

// Chiude un testo con il lucchetto (pubblico) di una persona
export async function cifraPer(pubBase64, testo) {
  const pub = await crypto.subtle.importKey('spki', daBase64(pubBase64), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  return aBase64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, enc.encode(testo)));
}

// Apre un testo con la propria chiave privata
export async function decifra(chiavePrivata, base64) {
  return dec.decode(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, chiavePrivata, daBase64(base64)));
}

// IL SORTEGGIO: mescola le persone e le mette in cerchio.
// Ognuno fa il regalo a chi gli sta dopo; l'ultimo al primo.
// Così nessuno pesca sé stesso e non ci sono coppie che si scambiano a vicenda.
export function abbinamenti(persone) {
  const p = [...persone];
  for (let i = p.length - 1; i > 0; i--) {
    const j = casuale(i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p.map((da, i) => ({ da, a: p[(i + 1) % p.length] }));
}

// ---------- Firma per la lista dei desideri ----------
// Il segreto n° n si ricava dal codice: solo chi ha il codice lo conosce.
// Nel database c'è la sua impronta (firma). Per cambiare i desideri si mostra il segreto
// e si lascia l'impronta del segreto successivo (n + 1).
const sha256Hex = async (testo) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(testo))))
  .map((b) => b.toString(16).padStart(2, '0')).join('');
export const segretoDesideri = (codice, id, n) => sha256Hex(`${pulisciCodice(codice)}|${id}|${n}`);
export const firmaDi = (segreto) => sha256Hex(segreto);
