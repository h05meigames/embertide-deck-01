// audio.js — small WebAudio synth: no audio files, every sound is two oscillators.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(); const amp = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  play() { tone(520, 0.12, 'triangle', 0.1, 760); },
  strike() { tone(220, 0.16, 'sawtooth', 0.1, 70); tone(880, 0.08, 'square', 0.05, 440); },
  ward() { tone(340, 0.2, 'sine', 0.12, 510); },
  hurt() { tone(160, 0.25, 'sawtooth', 0.13, 60); },
  burn() { tone(700, 0.3, 'triangle', 0.07, 180); },
  draw() { tone(660, 0.07, 'triangle', 0.06, 990); },
  coin() { tone(1180, 0.09, 'square', 0.06); tone(1560, 0.14, 'square', 0.06, null, 0.07); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.15)); },
  bell() { tone(1046, 0.6, 'sine', 0.1); tone(1568, 0.45, 'sine', 0.05); },
};
