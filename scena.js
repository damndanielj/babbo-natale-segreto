// 🎨 LA SCENA DISEGNATA: il regalo al centro, 4 colleghi che ridono, la neve, i coriandoli.
// Tutto in SVG (disegni vettoriali), niente immagini da scaricare.
import { t } from './lingue.js?v=10';

// ⭐ I personaggi: posizione, pelle, capelli, maglione, cappello, braccio alzato
const PERSONE = [
  { x: 38,  pelle: '#f1c7a5', capelli: '#3b2417', tipo: 'corti',  maglia: '#1f6b45', cappello: 'babbo', braccio: 'sx' },
  { x: 104, pelle: '#8d5a3b', capelli: '#1b1210', tipo: 'ricci',  maglia: '#f2c14e', cappello: null,    braccio: null },
  { x: 296, pelle: '#f5d2b8', capelli: '#c9772f', tipo: 'lunghi', maglia: '#fbf6ee', cappello: 'elfo',  braccio: null },
  { x: 362, pelle: '#c68b62', capelli: '#2a1a12', tipo: 'coda',   maglia: '#2d5f8a', cappello: 'babbo', braccio: 'dx' },
];

// Capelli: 4 tipi diversi
function capelli(p) {
  const c = p.capelli;
  if (p.tipo === 'corti') return `<path d="M-24 -78 Q-24 -102 0 -102 Q24 -102 24 -78 Q14 -92 -4 -88 Q-16 -86 -24 -78Z" fill="${c}"/>`;
  if (p.tipo === 'ricci') return [[-18,-90],[-8,-98],[4,-100],[16,-94],[22,-82],[-23,-78]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${c}"/>`).join('');
  if (p.tipo === 'lunghi') return `<path d="M-26 -50 Q-30 -104 0 -103 Q30 -104 26 -50 L18 -52 Q22 -84 0 -88 Q-22 -84 -18 -52Z" fill="${c}"/>`;
  return `<path d="M-24 -78 Q-24 -103 0 -103 Q24 -103 24 -78 Q10 -90 -24 -78Z" fill="${c}"/>
          <path d="M20 -86 Q40 -80 34 -58 Q30 -72 20 -76Z" fill="${c}"/>`;
}

// Cappello di Babbo Natale (rosso) o da elfo (verde)
function cappello(p) {
  if (!p.cappello) return '';
  const [colore, ombra] = p.cappello === 'babbo' ? ['#d62832', '#a3121f'] : ['#2f8a57', '#1f6b45'];
  return `<g transform="rotate(-8 0 -96)">
    <path d="M-22 -96 Q-6 -136 26 -128 Q12 -118 20 -96Z" fill="${colore}"/>
    <path d="M6 -98 Q12 -118 26 -128 Q16 -112 20 -96Z" fill="${ombra}"/>
    <rect x="-25" y="-101" width="48" height="11" rx="5.5" fill="#fff"/>
    <circle cx="27" cy="-128" r="6.5" fill="#fff"/></g>`;
}

// Un braccio: alzato a festeggiare oppure giù
function braccio(p, lato) {
  const s = lato === 'sx' ? -1 : 1;
  const su = p.braccio === lato;
  const d = su ? `M${s * 22} -40 Q${s * 40} -60 ${s * 36} -88` : `M${s * 22} -40 Q${s * 34} -24 ${s * 30} -8`;
  const [hx, hy] = su ? [s * 36, -92] : [s * 30, -6];
  return `<g class="${su ? 'arm-up' : ''}"><path d="${d}" stroke="${p.maglia}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <circle cx="${hx}" cy="${hy}" r="7" fill="${p.pelle}"/></g>`;
}

// Una persona intera (i piedi sono a y = 0)
function persona(p, i) {
  return `<g transform="translate(${p.x} 212)"><g class="pp" data-i="${i}" style="--d:${i * 0.23}s">
    <ellipse cx="0" cy="2" rx="30" ry="5" fill="#000" opacity=".2"/>
    ${braccio(p, 'sx')}${braccio(p, 'dx')}
    <path d="M-30 0 Q-32 -50 0 -54 Q32 -50 30 0Z" fill="${p.maglia}"/>
    <path d="M-30 0 Q-32 -50 0 -54 Q32 -50 30 0Z" fill="url(#luce)"/>
    ${p.tipo === 'lunghi' ? capelli(p) : ''}
    <g class="head">
      <circle cx="0" cy="-76" r="24" fill="${p.pelle}"/>
      ${p.tipo !== 'lunghi' ? capelli(p) : `<path d="M-22 -84 Q-12 -100 6 -96 Q18 -94 22 -82 Q4 -90 -22 -84Z" fill="${p.capelli}"/>`}
      <path d="M-13 -79 q4.5 -6 9 0 M4 -79 q4.5 -6 9 0" stroke="#2a1416" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <circle cx="-15" cy="-68" r="4.5" fill="#ff7b7b" opacity=".45"/><circle cx="15" cy="-68" r="4.5" fill="#ff7b7b" opacity=".45"/>
      <path class="mouth" d="M-10 -69 Q0 -54 10 -69Z" fill="#6b1019"/>
      <path d="M-5 -61 Q0 -57 5 -61 Q0 -64 -5 -61Z" fill="#e8636b"/>
      ${cappello(p)}
    </g></g></g>`;
}

// Raggi di luce dietro al regalo aperto (12 spicchi)
const RAGGI = Array.from({ length: 12 }, (_, i) =>
  `<path d="M100 100 L92 -40 L108 -40Z" fill="#ffe9a8" opacity=".35" transform="rotate(${i * 30} 100 100)"/>`).join('');

// Il regalo (al centro): il coperchio si solleva con la classe "open"
const REGALO = `
  <g id="gift" class="gift" transform="translate(130 86) scale(.7)">
    <g class="rays"><circle cx="100" cy="100" r="105" fill="url(#raggi)"/>${RAGGI}</g>
    <g class="box">
      <ellipse cx="100" cy="168" rx="78" ry="9" fill="#000" opacity=".22"/>
      <rect x="32" y="74" width="136" height="92" rx="6" fill="#f6efe4"/>
      <rect x="32" y="74" width="136" height="92" rx="6" fill="url(#ombra)"/>
      <rect x="90" y="74" width="20" height="92" fill="#e2a72e"/>
      <g class="lid">
        <rect x="24" y="52" width="152" height="28" rx="6" fill="#fffaf2"/>
        <rect x="88" y="52" width="24" height="28" fill="#f2c14e"/>
        <path d="M100 52 C 78 20, 46 30, 62 48 C 70 56, 88 54, 100 52 Z" fill="#f2c14e"/>
        <path d="M100 52 C 122 20, 154 30, 138 48 C 130 56, 112 54, 100 52 Z" fill="#e2a72e"/>
        <circle cx="100" cy="51" r="7" fill="#c98a1c"/>
      </g>
    </g>
  </g>`;

const DEFS = `<defs>
  <linearGradient id="ombra" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  <linearGradient id="luce" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></linearGradient>
  <radialGradient id="raggi"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
</defs>`;

// Disegna la scena nell'<svg id="scene">
const scena = document.getElementById('scene');
scena.innerHTML = DEFS + PERSONE.slice(0, 2).map(persona).join('') + REGALO + PERSONE.slice(2).map((p, i) => persona(p, i + 2)).join('');

// "Ah ah!" che spuntano ogni tanto sopra le teste
function risata(p) {
  const t2 = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t2.setAttribute('x', p.x + (p.x < 200 ? -6 : 6));
  t2.setAttribute('y', 72);
  t2.setAttribute('class', 'haha');
  const risate = t('risate'); // nella lingua scelta
  t2.textContent = risate[Math.floor(Math.random() * risate.length)];
  scena.appendChild(t2);
  setTimeout(() => t2.remove(), 1800);
}
setInterval(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  risata(PERSONE[Math.floor(Math.random() * PERSONE.length)]);
}, 1400);

// Tocchi un collega: salta e ride
scena.addEventListener('click', (e) => {
  const g = e.target.closest('.pp');
  if (!g) return;
  g.classList.remove('hop'); void g.getBBox(); g.classList.add('hop');
  setTimeout(() => g.classList.remove('hop'), 650);
  risata(PERSONE[g.dataset.i]);
});

// La slitta di Babbo Natale con la renna (attraversa il cielo ogni tanto, vedi .sleigh in styles.css)
// Sta dentro una "finestra" (.sky) che taglia ciò che esce dallo schermo:
// così su iPhone la pagina non si allarga quando la slitta supera il bordo.
const slitta = document.createElement('div');
slitta.className = 'sky';
slitta.setAttribute('aria-hidden', 'true');
slitta.innerHTML = `<svg class="sleigh" viewBox="0 0 300 110">
  <g fill="#ffe9a8" opacity=".7"><circle cx="8" cy="66" r="2.5"/><circle cx="20" cy="58" r="2"/><circle cx="14" cy="76" r="1.6"/></g>
  <path d="M138 50 Q170 40 205 48" stroke="#c98a1c" stroke-width="2" fill="none"/>
  <g class="renna">
    <path d="M206 58 l-8 22 M216 60 l-2 22 M252 58 l10 20 M262 56 l14 14" stroke="#7a4a2a" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="236" cy="50" rx="34" ry="14" fill="#9a6034"/>
    <path d="M262 46 Q272 26 284 22 L292 28 Q284 34 276 48Z" fill="#9a6034"/>
    <path d="M280 22 l-6 -14 m3 7 l-8 -2 M288 22 l4 -14 m-2 7 l8 -2" stroke="#e8d3a8" stroke-width="3" stroke-linecap="round" fill="none"/>
    <circle cx="293" cy="28" r="4.5" fill="#ff3b3b"/>
    <circle cx="282" cy="26" r="1.8" fill="#2a1416"/>
  </g>
  <circle cx="62" cy="36" r="15" fill="#8a5a33"/>
  <circle cx="96" cy="34" r="15" fill="#d62832"/>
  <circle cx="99" cy="15" r="9" fill="#f1c7a5"/>
  <path d="M90 18 Q99 34 108 18 Q99 24 90 18Z" fill="#fff"/>
  <path d="M90 11 Q98 -4 112 4 L106 10Z" fill="#d62832"/><circle cx="112" cy="4" r="3.5" fill="#fff"/>
  <path d="M38 44 L138 44 Q146 44 146 52 L146 56 Q146 64 136 64 L54 64 Q40 64 38 52Z" fill="#b3121f"/>
  <path d="M38 44 L138 44 Q146 44 146 52 L146 54 L40 54Z" fill="#d62832"/>
  <path d="M26 80 Q30 72 42 72 L144 72 Q156 72 158 62" stroke="#f2c14e" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M60 64 l-4 8 M128 64 l4 8" stroke="#f2c14e" stroke-width="3"/>
</svg>`;
document.body.prepend(slitta);

// Neve che scende piano (pochi fiocchi, leggeri)
const neve = document.createElement('div');
neve.className = 'snow';
neve.setAttribute('aria-hidden', 'true');
neve.innerHTML = Array.from({ length: 26 }, () => {
  const s = 3 + Math.random() * 5;
  return `<i style="left:${Math.random() * 100}%;width:${s}px;height:${s}px;--t:${8 + Math.random() * 10}s;--d:-${Math.random() * 18}s;--x:${Math.random() * 40 - 20}px"></i>`;
}).join('');
document.body.prepend(neve);

// 🎉 Festa: il regalo trema, si apre, escono i coriandoli e tutti saltano.
// Restituisce una promessa che finisce quando il coperchio è volato via.
export function festa() {
  const gift = document.getElementById('gift');
  scena.scrollIntoView({ behavior: 'smooth', block: 'center' }); // fa vedere il regalo
  scena.classList.add('party');
  gift.classList.remove('open');
  gift.classList.add('shake');
  coriandoli();
  return new Promise((ok) => setTimeout(() => {
    gift.classList.remove('shake');
    gift.classList.add('open');
    coriandoli(true);
    ok();
  }, 1300));
}

// Coriandoli colorati che esplodono dal regalo
function coriandoli(tanti) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colori = ['#f2c14e', '#fff', '#2f8a57', '#ff7b7b', '#7cc4ff'];
  // I coriandoli partono dal regalo ma stanno in uno strato grande quanto lo schermo,
  // che taglia quelli che escono dai bordi (su iPhone altrimenti la pagina si allarga)
  let strato = document.getElementById('coriandoli');
  if (!strato) {
    strato = document.createElement('div');
    strato.id = 'coriandoli'; strato.className = 'confetti-layer'; strato.setAttribute('aria-hidden', 'true');
    document.body.appendChild(strato);
  }
  const r = document.getElementById('gift').getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const n = tanti ? 60 : 12;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'confetto';
    const ang = (Math.random() * 160 + 10) * Math.PI / 180;
    const forza = 90 + Math.random() * (tanti ? 190 : 70);
    c.style.cssText = `left:${cx}px;top:${cy}px;background:${colori[i % colori.length]};--x:${Math.cos(ang) * forza}px;--y:${-Math.sin(ang) * forza}px;--r:${Math.random() * 720 - 360}deg;--t:${1 + Math.random() * 0.9}s`;
    strato.appendChild(c);
    setTimeout(() => c.remove(), 2200);
  }
}
export { coriandoli };
