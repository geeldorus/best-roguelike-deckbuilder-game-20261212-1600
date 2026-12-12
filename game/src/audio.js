// WebAudio synth: no audio files, everything is oscillators and noise.
let ctx = null;
export function beep(freq, dur = 0.12, type = 'triangle', vol = 0.12, slide = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* audio is decoration */ }
}
export const sfx = {
  play: () => beep(520, 0.09, 'triangle', 0.10, 220),
  hit: () => beep(160, 0.16, 'sawtooth', 0.14, -90),
  block: () => beep(300, 0.10, 'square', 0.07, -60),
  coin: () => { beep(880, 0.08, 'sine', 0.10); setTimeout(() => beep(1320, 0.12, 'sine', 0.10), 70); },
  bank: () => { beep(660, 0.1, 'sine', 0.12); setTimeout(() => beep(990, 0.16, 'sine', 0.12), 90); },
  hurt: () => beep(110, 0.22, 'sawtooth', 0.16, -50),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.12), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.12), i * 170)),
};
