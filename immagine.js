// 🖼️ L'IMMAGINE DA SALVARE: logo, colleghi, "devi fare il regalo a", NOME, budget e consegna.
// Viene disegnata sul telefono (canvas) e salvata nelle Foto con "Salva immagine".

const W = 1080, H = 1350; // formato verticale, come un post

function carica(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
}

// Scrive un testo andando a capo se è troppo largo; restituisce la y finale
function scriviACapo(ctx, testo, x, y, larghezza, interlinea) {
  const parole = String(testo).split(' ');
  // Il cinese non ha spazi: in quel caso vado a capo lettera per lettera
  const pezzi = parole.length > 1 ? parole : Array.from(String(testo));
  const sep = parole.length > 1 ? ' ' : '';
  let riga = '';
  for (const p of pezzi) {
    const prova = riga ? riga + sep + p : p;
    if (ctx.measureText(prova).width > larghezza && riga) { ctx.fillText(riga, x, y); y += interlinea; riga = p; } else riga = prova;
  }
  ctx.fillText(riga, x, y);
  return y + interlinea;
}

// testi = { titolo, regaloA, nome, budget, consegna, consegnaP } → restituisce un file PNG
export async function creaImmagine(testi) {
  try { await document.fonts.ready; } catch { /* niente */ }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Sfondo rosso con luce in alto
  const g = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 0, H * 0.75);
  g.addColorStop(0, '#a3121f'); g.addColorStop(1, '#7d0d17');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Logo
  try { const logo = await carica('img/logo-afterwork.png'); ctx.drawImage(logo, (W - 340) / 2, 70, 340, 340 * 131 / 500); } catch { /* niente */ }

  // La scena con i colleghi (copiata dal disegno della pagina, senza gli "ah ah")
  try {
    const svg = document.getElementById('scene').cloneNode(true);
    svg.querySelectorAll('.haha').forEach((n) => n.remove());
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', '700'); svg.setAttribute('height', '396');
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const img = await carica(url);
    ctx.drawImage(img, (W - 700) / 2, 180, 700, 396);
    URL.revokeObjectURL(url);
  } catch { /* se il telefono non ci riesce, l'immagine resta senza disegno */ }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';

  // Titolo del gioco
  ctx.font = '900 64px Fraunces, Georgia, serif';
  let y = scriviACapo(ctx, testi.titolo, W / 2, 650, 900, 72);

  // Scheda chiara con il nome
  const top = y + 4, alt = 350;
  ctx.fillStyle = '#fbf6ee';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(80, top, W - 160, alt, 36) : ctx.rect(80, top, W - 160, alt); ctx.fill();

  ctx.fillStyle = '#2a1416';
  ctx.font = '500 40px Inter, system-ui, sans-serif';
  ctx.fillText(testi.regaloA, W / 2, top + 80);

  // Il nome, il più grande possibile senza uscire dalla scheda
  ctx.fillStyle = '#a3121f';
  let size = 110;
  do { ctx.font = `900 ${size}px Fraunces, Georgia, serif`; size -= 4; } while (ctx.measureText(testi.nome).width > W - 240 && size > 40);
  ctx.fillText(testi.nome, W / 2, top + 195);

  ctx.fillStyle = '#2a1416';
  ctx.font = '600 40px Inter, system-ui, sans-serif';
  ctx.fillText(testi.budget, W / 2, top + 285);

  // Consegna dei regali
  ctx.fillStyle = '#fff';
  ctx.font = '600 36px Inter, system-ui, sans-serif';
  y = scriviACapo(ctx, testi.consegna, W / 2, top + alt + 70, 900, 46);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.font = '400 30px Inter, system-ui, sans-serif';
  scriviACapo(ctx, testi.consegnaP, W / 2, y + 4, 880, 40);

  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  return new File([blob], 'secret-santa.png', { type: 'image/png' });
}

// Salva: sul telefono apre il menu "Condividi" (→ "Salva immagine"), sul computer scarica il file
export async function salvaImmagine(file) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
