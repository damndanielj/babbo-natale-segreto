// 🔔 CAMPANELLE quando si apre il regalo.
// Il suono è creato dal browser (Web Audio), senza file da scaricare.
// I telefoni fanno suonare una pagina solo dopo un tocco: per questo preparaAudio()
// va chiamata subito nel tocco del pulsante, e campanelle() quando il pacco si apre.

let ctx = null;

export function preparaAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

// Una campanella: un tono con due armonici che si spegne piano
function campana(t, freq, volume, durata) {
  for (const [molt, forza] of [[1, 1], [2.76, 0.45], [5.4, 0.2]]) {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * molt;
    vol.gain.setValueAtTime(0, t);
    vol.gain.linearRampToValueAtTime(volume * forza, t + 0.005);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    osc.connect(vol).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + durata + 0.05);
  }
}

export function campanelle() {
  if (!ctx) return;
  const ora = ctx.currentTime + 0.02;
  // Sonagli della slitta: tante campanelline acute a caso
  for (let i = 0; i < 22; i++) campana(ora + Math.random() * 1.6, 2400 + Math.random() * 1800, 0.04, 0.22);
  // "Jingle bells, jingle bells": mi mi mi – mi mi mi
  [[0, 0.5], [0.22, 0.5], [0.44, 0.9], [0.95, 0.5], [1.17, 0.5], [1.39, 1.2]]
    .forEach(([dopo, durata]) => campana(ora + 0.3 + dopo, 659.25, 0.16, durata));
}
