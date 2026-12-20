// Çelik Yol — düşük maliyetli, dış dosya gerektirmeyen WebAudio efektleri.
(() => {
  'use strict';
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, enabled = true, motorA = null, motorB = null, motorGain = null, motorFilter = null, mGain = null, noiseBuf = null;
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
        // Motor sesi: iki osilatör + alçak geçiren filtre (önceki sürümde bu zincir hiç kurulmuyordu).
        motorFilter = ctx.createBiquadFilter(); motorFilter.type = 'lowpass'; motorFilter.frequency.value = 420; motorFilter.Q.value = 1.4;
        motorGain = ctx.createGain(); motorGain.gain.value = .0001;
        motorA = ctx.createOscillator(); motorA.type = 'sawtooth'; motorA.frequency.value = 60;
        motorB = ctx.createOscillator(); motorB.type = 'square'; motorB.frequency.value = 120;
        const subMix = ctx.createGain(); subMix.gain.value = .4;
        motorA.connect(motorFilter); motorB.connect(subMix); subMix.connect(motorFilter); motorFilter.connect(motorGain); motorGain.connect(master);
        motorA.start(); motorB.start();
        // Müzik yolu: kendi ses seviyesi ve yumuşatma filtresi.
        const mLP = ctx.createBiquadFilter(); mLP.type = 'lowpass'; mLP.frequency.value = 3400;
        mGain = ctx.createGain(); mGain.gain.value = .0001; mGain.connect(mLP); mLP.connect(master);
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .3), ctx.sampleRate);
        const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      mApply();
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
    const now = performance.now(), wait = name === 'impact' ? 90 : name === 'down' ? 85 : name === 'gun' ? 55 : name === 'crack' ? 60 : name === 'chop' ? 120 : 170;
    if (cooldown[name] && now - cooldown[name] < wait) return;
    cooldown[name] = now; wake(); if (!ctx) return;
    switch (name) {
      case 'down': oscillator(440, .09, 'triangle', .07, -150); oscillator(220, .13, 'sine', .06, -70, .06); break;
      case 'impact': noise(.13, .28, 680); oscillator(82, .18, 'sine', .13, -38); break;
      case 'emp': oscillator(520, .12, 'sine', .1, -170); oscillator(280, .2, 'triangle', .08, 120, .06); break;
      case 'warning': oscillator(690, .08, 'square', .035, 0); oscillator(540, .1, 'square', .035, 0, .11); break;
      case 'boost': noise(.4, .09, 900); oscillator(90, .45, 'sawtooth', .07, 310); break;
      case 'pickup': oscillator(620, .09, 'sine', .08, 170); oscillator(940, .14, 'sine', .07, 160, .09); break;
      case 'fail': noise(.55, .2, 540); oscillator(150, .48, 'triangle', .12, -95); break;
      case 'woodbreak': noise(.16, .18, 620); oscillator(170, .12, 'triangle', .07, -90); break;
      case 'metalbreak': noise(.12, .13, 2400); oscillator(520, .22, 'triangle', .07, -360); break;
      case 'splat': noise(.11, .12, 420); oscillator(95, .12, 'sine', .06, -45); break;
      case 'rocket': noise(.32, .16, 1400); oscillator(72, .34, 'sawtooth', .08, 210); break;
      case 'success': oscillator(523, .14, 'triangle', .08, 0); oscillator(659, .14, 'triangle', .08, 0, .12); oscillator(784, .24, 'triangle', .1, 0, .24); break;
      case 'combo': oscillator(660, .08, 'triangle', .07, 0); oscillator(880, .08, 'triangle', .07, 0, .07); oscillator(1320, .16, 'triangle', .07, 0, .14); break;
      case 'boom': noise(.7, .34, 360); oscillator(58, .6, 'sawtooth', .16, -40); oscillator(120, .3, 'square', .06, -80, .03); break;
      case 'gun': noise(.05, .09, 2600); oscillator(210, .05, 'square', .035, -120); break;
      case 'crack': noise(.09, .13, 1500); oscillator(300, .07, 'triangle', .05, -140); break;
      case 'click': oscillator(420, .035, 'triangle', .035, 80); break;
      case 'roar': noise(.9, .26, 520); oscillator(78, .85, 'sawtooth', .13, 46); oscillator(52, .9, 'square', .06, -14, .05); break;
      case 'slam': noise(.55, .34, 280); oscillator(46, .5, 'sine', .22, -14); break;
      case 'cannon': noise(.35, .3, 900); oscillator(96, .3, 'sawtooth', .14, -50); oscillator(180, .1, 'square', .05, -90); break;
      case 'chop': noise(.06, .07, 700); break;
      case 'bossdown': noise(1.1, .3, 420); oscillator(70, 1, 'sawtooth', .16, -42); oscillator(523, .16, 'triangle', .08, 0, .5); oscillator(659, .16, 'triangle', .08, 0, .66); oscillator(880, .3, 'triangle', .1, 0, .82); break;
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
    motorGain.gain.setTargetAtTime(.04 + Math.min(.08, velocity / 8000) + (boosting ? .035 : 0), now, .16);
  }
  // Prosedürel müzik (dış dosya yok): 104 BPM, la minör. Menüde yumuşak pad, oyunda vuruş + bas + arpej.
  const SP = 60 / 104 / 4, ROOTS = [55, 43.65, 65.41, 49], ARP = [[0, 3, 7, 12], [0, 4, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10]];
  let musicOn = true, scene = 'menu', mTimer = 0, mStep = 0, mNext = 0;
  const hz = (r, semis) => r * Math.pow(2, semis / 12);
  function mTone(freq, t, dur, type, vol) {
    const o = ctx.createOscillator(), v = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(v); v.connect(mGain); o.start(t); o.stop(t + dur + .03);
  }
  function mNoise(t, dur, vol, hp) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    src.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f); f.connect(v); v.connect(mGain); src.start(t); src.stop(t + dur + .02);
  }
  function mKick(t) {
    const o = ctx.createOscillator(), v = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .14);
    v.gain.setValueAtTime(.7, t); v.gain.exponentialRampToValueAtTime(.0001, t + .2);
    o.connect(v); v.connect(mGain); o.start(t); o.stop(t + .22);
  }
  function mStepPlay(step, t) {
    const bar = (step >> 4) & 3, s = step & 15, root = ROOTS[bar], run = scene === 'run';
    if (run) {
      if (s % 4 === 0) mKick(t);
      if (s === 4 || s === 12) mNoise(t, .12, .22, 1400);
      if (s % 4 === 2) mNoise(t, .04, .08, 6500);
      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) mTone(root * 2, t, SP * 2.4, 'sawtooth', .26);
      if (s % 2 === 0) mTone(hz(root * 4, ARP[bar][(s >> 1) & 3]), t, .16, 'triangle', .1);
    } else {
      if (s === 0) { mTone(root * 2, t, SP * 15, 'triangle', .13); mTone(root * 3, t, SP * 15, 'triangle', .08); }
      if (s % 4 === 0) mTone(hz(root * 4, ARP[bar][(s >> 2) & 3]), t, .5, 'sine', .07);
    }
  }
  function mSched() {
    if (!ctx || !musicOn || !noiseBuf || ctx.state !== 'running') return;
    if (mNext < ctx.currentTime) mNext = ctx.currentTime + .05;
    while (mNext < ctx.currentTime + .28) { mStepPlay(mStep, mNext); mNext += SP; mStep = (mStep + 1) & 63; }
  }
  function mApply() {
    if (!ctx || !mGain) return;
    mGain.gain.setTargetAtTime(!musicOn ? .0001 : scene === 'run' ? .3 : scene === 'pause' ? .09 : .2, ctx.currentTime, .25);
    if (musicOn && !mTimer) mTimer = setInterval(mSched, 80);
    if (!musicOn && mTimer) { clearInterval(mTimer); mTimer = 0; }
  }
  // Uygulama arka plana alınınca tüm ses durur.
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
    if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });
  window.AudioFX = { unlock: wake, setEnabled(value) { enabled = !!value; if (!enabled && ctx && motorGain) motorGain.gain.setTargetAtTime(.0001, ctx.currentTime, .1); }, setMusic(v) { musicOn = !!v; mApply(); }, scene(name) { scene = name; mApply(); }, updateEngine, play };
})();
