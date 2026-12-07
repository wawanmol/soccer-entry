// Sawah Strikers — synthetic sound effects with WebAudio, no audio files.
// One job: whistle, kick thump, crowd cheer and UI blips, all generated.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; },
    get muted() { return muted; },
    kick(power = 1) {
      tone(150, 0.09, 'sine', 0.5 * power, 0, 55);
      noise(0.06, 0.25 * power, 900);
    },
    pass() { tone(220, 0.07, 'sine', 0.3, 0, 110); },
    bounce() { tone(120, 0.05, 'sine', 0.18, 0, 70); },
    whistle(long = false) {
      tone(2350, 0.16, 'square', 0.12);
      tone(2350, long ? 0.55 : 0.16, 'square', 0.12, 0.2);
      if (long) tone(2350, 0.5, 'square', 0.12, 0.8);
    },
    cheer() {
      noise(1.4, 0.5, 1100);
      noise(1.1, 0.35, 1800, 0.08);
      tone(523, 0.5, 'triangle', 0.08, 0.05, 784);
    },
    click() { tone(660, 0.05, 'triangle', 0.2); },
  };
}
