// Procedural WebAudio: a puttering radial engine that follows the throttle,
// wind that follows airspeed, and small musical cues. No audio files.
export function createAudio() {
  let ctx = null, master = null, engineOsc = null, engineGain = null;
  let windSrc = null, windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass'; engineFilter.frequency.value = 440;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master);
    engineOsc.start();

    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { // pinkish noise for wind
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    windSrc = ctx.createBufferSource(); windSrc.buffer = buffer; windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 700; windFilter.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(master);
    windSrc.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
    if (!ensure()) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    update(plane, flying) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const rpm = flying ? 0.25 + plane.throttle * 0.75 : 0;
      engineOsc.frequency.setTargetAtTime(52 + rpm * 88, t, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.035 + plane.throttle * 0.075 : 0, t, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.16, plane.speed / 700) : 0, t, 0.15);
    },
    ring() { tone(880, 0.35, 'sine', 0.18); tone(1318, 0.5, 'sine', 0.14, 0.07); },
    centre() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, i * 0.06)); },
    drop() { tone(520, 0.5, 'sine', 0.12, 0, 180); },
    delivered() { tone(659, 0.3, 'triangle', 0.17); tone(988, 0.45, 'triangle', 0.17, 0.1); },
    pop() { tone(300, 0.18, 'square', 0.1, 0, 90); tone(1200, 0.25, 'sine', 0.12, 0.03); },
    thud() { tone(78, 0.4, 'sine', 0.3, 0, 42); },
    warning() { tone(1175, 0.14, 'square', 0.05); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.55, 'triangle', 0.17, i * 0.11)); },
    fail() { [392, 330, 262].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, i * 0.16)); },
    click() { tone(740, 0.08, 'triangle', 0.1); },
  };
}
