// Procedural WebAudio sound effects — no audio files, no network.
"use strict";
const Snd = (() => {
  let ctx = null, master = null;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, when, freq) {
    if (!ensure()) return;
    const t = ctx.currentTime + (when || 0);
    const len = Math.max(1, (ctx.sampleRate * dur) | 0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 900; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }
  return {
    unlock() { ensure(); },
    click() { tone(660, 0.06, "triangle", 0.12); },
    hover() { tone(880, 0.03, "sine", 0.03); },
    page() { noise(0.18, 0.10, 0, 1800); },
    pickup() { tone(523, 0.12, "triangle", 0.18); tone(784, 0.16, "triangle", 0.18, 0.09); },
    keyTurn() { noise(0.08, 0.16, 0, 2400); tone(196, 0.14, "square", 0.06, 0.07); noise(0.06, 0.2, 0.16, 3000); },
    drawer() { noise(0.35, 0.12, 0, 420); },
    screw() { for (let i = 0; i < 4; i++) noise(0.05, 0.12, i * 0.14, 2600); },
    clank() { tone(142, 0.3, "square", 0.10); tone(311, 0.22, "triangle", 0.12, 0.02); noise(0.12, 0.14, 0, 700); },
    beep(n) { tone(700 + (n || 0) * 40, 0.09, "sine", 0.16); },
    buzz() { tone(140, 0.35, "sawtooth", 0.14); tone(147, 0.35, "sawtooth", 0.10); },
    chime() { [659, 523, 784, 1047].forEach((f, i) => tone(f, 0.55, "sine", 0.16, i * 0.16)); },
    power() { tone(90, 0.5, "sawtooth", 0.05, 0, 180); tone(1047, 0.2, "sine", 0.14, 0.35); },
    door() { noise(0.9, 0.16, 0, 240); tone(65, 1.0, "sine", 0.22, 0, 49); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.7, "triangle", 0.18, i * 0.15)); },
    tick() { noise(0.03, 0.08, 0, 3200); },
  };
})();
