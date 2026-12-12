// Tiny synthesized sound effects with WebAudio — no audio files, nothing
// loaded. Every sound is a few oscillators shaped by an envelope.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, seconds, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  amp.gain.setValueAtTime(gain || 0.12, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.06, "triangle", 0.035, 120); },
  bump() { tone(90, 0.09, "square", 0.05, 60); },
  gem() { tone(880, 0.14, "sine", 0.12, 1320); tone(1760, 0.18, "sine", 0.07, null, 0.05); },
  key() { [660, 880, 1100].forEach((f, i) => tone(f, 0.16, "triangle", 0.12, null, i * 0.07)); },
  gate() { tone(140, 0.5, "sawtooth", 0.06, 70); tone(523, 0.3, "triangle", 0.1, null, 0.25); },
  portal() { tone(300, 0.35, "sine", 0.12, 1200); },
  torch() { tone(440, 0.2, "triangle", 0.1, 660); },
  caught() { tone(320, 0.45, "sawtooth", 0.12, 70); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, "triangle", 0.13, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "triangle", 0.12, null, i * 0.14)); },
};
