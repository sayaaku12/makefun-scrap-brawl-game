// All sound is synthesized with WebAudio — no audio files, no network.
// A tiny synth: square/triangle oscillators through a gain envelope, plus
// filtered noise for impacts. Created lazily on the first user gesture so
// headless screenshot runs stay silent and error-free.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure() || ctx.state === 'suspended') return;
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is cosmetic; never break the game */ }
  }

  function noise(dur, vol, cutoff) {
    if (muted || !ensure() || ctx.state === 'suspended') return;
    try {
      const t0 = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0);
    } catch { /* cosmetic */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    jab() { tone(220, 0.07, 'square', 0.25, 140); noise(0.05, 0.15, 3000); },
    haymaker() { tone(120, 0.18, 'sawtooth', 0.4, 55); noise(0.16, 0.4, 900); },
    kick() { tone(160, 0.1, 'square', 0.3, 90); noise(0.08, 0.25, 1800); },
    stomp() { tone(70, 0.25, 'sine', 0.55, 35); noise(0.2, 0.45, 500); },
    block() { tone(520, 0.05, 'triangle', 0.2, 420); },
    whiff() { noise(0.09, 0.12, 5000); },
    zap() { tone(880, 0.22, 'sawtooth', 0.3, 180); tone(1320, 0.14, 'square', 0.12, 900); },
    magnet() { tone(180, 0.3, 'sine', 0.3, 720); },
    grapple() { noise(0.12, 0.3, 2500); tone(300, 0.15, 'triangle', 0.3, 640); },
    jump() { tone(260, 0.12, 'triangle', 0.15, 520); },
    ko() { tone(90, 0.7, 'sawtooth', 0.45, 40); noise(0.5, 0.4, 700); tone(55, 0.8, 'sine', 0.5, 30); },
    round() { tone(440, 0.12, 'square', 0.25); setTimeout(() => tone(660, 0.2, 'square', 0.25), 130); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.28), i * 140)); },
    click() { tone(700, 0.05, 'square', 0.15); },
  };
}
