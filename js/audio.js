// Çelik Yol — düşük maliyetli, dış dosya gerektirmeyen WebAudio efektleri.
(() => {
  'use strict';
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, enabled = true, motorA = null, motorB = null, motorGain = null, motorFilter = null;
  const cooldown = Object.create(null);
  function wake() {
    if (!AudioCtx) return;
    try {
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain(); master.gain.value = .22;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 4;
        master.connect(comp); comp.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) { ctx = null; master = null; }
  }
  function oscillator(freq, duration, type, volume, glide = 0, delay = 0) {
    if (!ctx || !master) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), v = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(Math.max(30, freq), t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + glide), t + duration);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), t + .012);
    v.gain.exponentialRampToValueAtTime(.0001, t + duration);
    o.connect(v); v.connect(master); o.start(t); o.stop(t + duration + .025);
  }
  function noise(duration, volume, lowpass = 1800, delay = 0) {
    if (!ctx || !master) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 1.4;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = lowpass;
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay); gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + delay + duration);
    src.connect(filter); filter.connect(gain); gain.connect(master); src.start(ctx.currentTime + delay);
  }
  function play(name) {
    if (!enabled) return;
    const now = performance.now(), wait = name === 'shot' ? 65 : name === 'impact' ? 90 : 170;
    if (cooldown[name] && now - cooldown[name] < wait) return;
    cooldown[name] = now; wake(); if (!ctx) return;
    switch (name) {
      case 'shot': noise(.055, .22, 2600); oscillator(125, .07, 'triangle', .11, -55); break;
      case 'down': oscillator(440, .09, 'triangle', .07, -150); oscillator(220, .13, 'sine', .06, -70, .06); break;
      case 'impact': noise(.13, .28, 680); oscillator(82, .18, 'sine', .13, -38); break;
      case 'emp': oscillator(520, .12, 'sine', .1, -170); oscillator(280, .2, 'triangle', .08, 120, .06); break;
      case 'warning': oscillator(690, .08, 'square', .035, 0); oscillator(540, .1, 'square', .035, 0, .11); break;
      case 'boost': noise(.4, .09, 900); oscillator(90, .45, 'sawtooth', .07, 310); break;
      case 'pickup': oscillator(620, .09, 'sine', .08, 170); oscillator(940, .14, 'sine', .07, 160, .09); break;
      case 'fail': noise(.55, .2, 540); oscillator(150, .48, 'triangle', .12, -95); break;
      case 'click': oscillator(420, .035, 'triangle', .035, 80); break;
    }
  }
  function updateEngine(rpm, speed, active, boosting) {
    if (!enabled || !active) {
      if (ctx && motorGain) motorGain.gain.setTargetAtTime(.0001, ctx.currentTime, .12);
      return;
    }
    wake(); if (!ctx || !motorA || !motorB || !motorGain) return;
    const rev = Math.max(850, Math.min(8200, Number(rpm) || 900));
    const velocity = Math.max(0, Math.min(900, Number(speed) || 0));
    const base = 26 + rev / 48;
    const now = ctx.currentTime;
    motorA.frequency.setTargetAtTime(base + (boosting ? 20 : 0), now, .09);
    motorB.frequency.setTargetAtTime(base * 1.98 + (boosting ? 38 : 0), now, .11);
    motorFilter.frequency.setTargetAtTime(280 + rev * .16 + velocity * .36, now, .13);
    motorGain.gain.setTargetAtTime(.025 + Math.min(.055, velocity / 11500) + (boosting ? .025 : 0), now, .16);
  }
  window.AudioFX = { unlock: wake, setEnabled(value) { enabled = !!value; if (!enabled && ctx && motorGain) motorGain.gain.setTargetAtTime(.0001, ctx.currentTime, .1); }, updateEngine, play };
})();
