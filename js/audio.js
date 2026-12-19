// Concert audio. Either plays a configured royalty-free file, or an original
// song generated live with the Web Audio API (no samples, no copyright).
export function createConcertAudio(src) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return { start() {}, setLevel() {}, setMuted() {}, setMain() {}, setEq() {}, suspend() {}, resume() {}, bpm: 120 };
  const ctx = new AC();
  const master = ctx.createGain();      // distance-based level
  master.gain.value = 0;
  master.connect(ctx.destination);
  // mixer channel: 3-band EQ -> main fader -> master
  const eq = {
    low: Object.assign(ctx.createBiquadFilter(), { type: 'lowshelf' }),
    mid: Object.assign(ctx.createBiquadFilter(), { type: 'peaking' }),
    high: Object.assign(ctx.createBiquadFilter(), { type: 'highshelf' })
  };
  eq.low.frequency.value = 150; eq.mid.frequency.value = 1000; eq.mid.Q.value = 0.9; eq.high.frequency.value = 5000;
  const mainFader = ctx.createGain();
  mainFader.gain.value = 0.8;
  eq.low.connect(eq.mid).connect(eq.high).connect(mainFader).connect(master);
  const input = eq.low;
  let muted = false, level = 0, started = false;
  const bpm = 118;

  // ---------- file-based ----------
  let el = null;
  if (src) {
    el = new Audio();
    el.src = src; el.loop = true; el.crossOrigin = 'anonymous'; el.preload = 'auto';
    ctx.createMediaElementSource(el).connect(input);
  }

  // ---------- generated song ----------
  const bus = ctx.createGain(); bus.gain.value = 0.55; bus.connect(input);
  const noiseBuf = (() => {
    const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  })();
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(bus); o.start(t); o.stop(t + 0.4);
  }
  function noise(t, dur, freq, vol, type = 'highpass') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + dur + 0.02);
  }
  function tone(t, note, dur, type, vol, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = midi(note);
    f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  // A minor pop progression: Am F C G
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const bassRoots = [45, 41, 48, 43];
  const melody = [76, 74, 72, 74, 76, 76, 76, null, 74, 74, 74, null, 76, 79, 79, null];
  let step = 0, nextTime = 0, timer = null;
  const stepDur = 60 / bpm / 4; // 16th notes

  function schedule() {
    while (nextTime < ctx.currentTime + 0.15) {
      const s = step % 16, bar = Math.floor(step / 16) % 4, section = Math.floor(step / 64) % 4;
      const t = nextTime;
      if (s % 4 === 0) kick(t);
      if (s === 4 || s === 12) noise(t, 0.18, 1500, 0.5, 'bandpass');
      if (s % 2 === 0) noise(t, 0.04, 7000, s % 4 === 2 ? 0.25 : 0.12);
      if (s % 2 === 0) tone(t, bassRoots[bar] + (s % 8 === 6 ? 12 : 0), stepDur * 1.8, 'sawtooth', 0.28, 600);
      if (s === 0 || s === 6 || s === 10) chords[bar].forEach(n => tone(t, n + 12, stepDur * 3, 'triangle', 0.07, 2500));
      if (section >= 2 && s % 2 === 0) {
        const n = melody[(step / 2) % 16 | 0];
        if (n) tone(t, n, stepDur * 2.5, 'square', 0.05, 3000);
      }
      nextTime += stepDur; step++;
    }
  }

  function apply() {
    const v = muted ? 0 : level;
    master.gain.setTargetAtTime(v, ctx.currentTime, 0.15);
  }

  return {
    bpm,
    get time() { return ctx.currentTime; },
    start() {
      ctx.resume();
      if (started) return;
      started = true;
      if (el) { el.play().catch(() => {}); return; }
      nextTime = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 40);
    },
    setLevel(v) { level = v; apply(); },
    // main fader 0..1 (0.8 = unity-ish), EQ gain in dB (-12..+12)
    setMain(v) { mainFader.gain.setTargetAtTime(Math.pow(v, 2) * 1.5, ctx.currentTime, 0.05); },
    setEq(band, db) { eq[band]?.gain.setTargetAtTime(db, ctx.currentTime, 0.05); },
    setMuted(m) { muted = m; apply(); },
    suspend() { ctx.suspend(); el?.pause(); },
    resume() { if (started) { ctx.resume(); el?.play().catch(() => {}); } }
  };
}
