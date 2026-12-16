/* AnonCafe · the sound of the night shop. All instruments and foley are synthesized
   locally. A single AudioContext is created only from a host-supplied gesture. */
(() => {
  'use strict';
  let ctx,
    master,
    room,
    running = false,
    enabled = true,
    scene = 'shop';
  let away = document.hidden,
    pauseTimer,
    tickTimer = 0;
  const beds = [],
    cache = new Map(),
    voices = new Set(),
    last = new Map();
  const tau = 2 * Math.PI;
  // Independent of all gameplay and blind-test randomization.
  let seed = 104142;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const noise = () => random() * 2 - 1;
  const active = () => enabled && !away && !document.hidden && scene !== 'research';
  // Surf, wind, hearth, music. The study path has no audio cues about sources or ratings.
  const mixes = {
    island: [0.046, 0.008, 0, 0],
    beach: [0.06, 0.009, 0, 0],
    interior: [0.003, 0, 0.026, 0],
    shop: [0.018, 0, 0.008, 0],
    table: [0.008, 0, 0.014, 0],
    milkbox: [0.014, 0, 0, 0],
    lighthouse: [0.026, 0.006, 0, 0],
    quiet: [0, 0, 0, 0],
    research: [0, 0, 0, 0],
  };
  function gain(to, value) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  }
  function fade(node, level, time) {
    const p = node.gain,
      t = ctx.currentTime;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.setTargetAtTime(level, t, time);
  }
  // Short non-periodic room response. Reflections are deliberately much quieter
  // than the original, so a second click still sounds like a distinct object.
  function reflections() {
    const verb = ctx.createConvolver(),
      rate = ctx.sampleRate;
    const ir = ctx.createBuffer(2, Math.ceil(rate * 0.88), rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let low = 0;
      for (let i = Math.floor(0.022 * rate); i < data.length; i++) {
        low += 0.48 * (noise() - low);
        data[i] = low * Math.exp((-7 * i) / rate);
      }
      [0.034, 0.073, 0.109].forEach((t, j) => {
        data[Math.floor((t + 0.003 * ch) * rate)] += 2 / (j + 1);
      });
    }
    verb.buffer = ir;
    verb.connect(gain(master, 0.18));
    return verb;
  }
  function bed(kind, seconds) {
    const rate = 22050,
      buf = ctx.createBuffer(2, Math.ceil(seconds * rate), rate);
    for (let ch = 0; ch < 2; ch++) {
      const a = buf.getChannelData(ch);
      let slow = 0,
        mid = 0,
        high = 0,
        ember = 0;
      for (let i = 0; i < a.length; i++) {
        const w = noise(),
          t = (tau * i) / a.length;
        slow += 0.022 * (w - slow);
        mid += 0.106 * (w - mid);
        high += 0.51 * (w - high);
        if (kind === 0) {
          const tide = 0.53 + 0.32 * Math.sin(2 * t + ch * 0.43) + 0.15 * Math.sin(3 * t - ch * 0.58);
          a[i] = (mid - slow) * (0.47 + tide) + (high - mid) * tide * tide * 0.32;
        } else if (kind === 1) {
          a[i] = slow * (1.1 + 0.45 * Math.sin(t + ch) + 0.35 * Math.sin(4 * t - ch));
        } else {
          if (random() < 0.00023) ember = 0.22 + random() * 0.58;
          ember *= 0.986;
          a[i] = 0.62 * slow + 0.12 * mid + (high - mid) * ember;
        }
        // Both ends meet at zero; different loop lengths avoid synchronized gaps.
        a[i] *= Math.min(1, i / 700, (a.length - 1 - i) / 700);
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buf;
    source.loop = true;
    source.connect(beds[kind]);
    source.start();
  }
  // Modal resonators plus filtered noise transients, rendered once per variation.
  function make(name, variation) {
    const key = name + variation;
    if (cache.has(key)) return cache.get(key);
    const rate = 24000,
      len = {
        open: 2.15,
        close: 1.35,
        wood: 0.29,
        sand: 0.33,
        floor: 0.28,
        near: 1.17,
        letter: 0.56,
        bottle: 1.46,
        light: 2.5,
        table: 1.94,
        select: 0.26,
        water: 1.19,
        music: 4.3,
      }[name];
    const buf = ctx.createBuffer(1, Math.ceil(len * rate), rate),
      a = buf.getChannelData(0);
    const v = 1 + variation * 0.035;
    function ring(at, hz, vol, decay, attack = 0.003, bend = 0) {
      let phase = 0;
      const first = Math.round(at * rate);
      for (let i = first; i < a.length && i - first < decay * 7 * rate; i++) {
        const t = (i - first) / rate;
        phase += ((tau * hz) / rate) * (1 + bend * Math.exp(-t * 43));
        a[i] += Math.sin(phase) * vol * Math.min(1, t / attack) * Math.exp(-t / decay);
      }
    }
    function brush(at, duration, vol, smoothing, attack = 0.12) {
      let lp = 0,
        bass = 0;
      const first = Math.round(at * rate),
        n = duration * rate;
      for (let i = first; i < first + n && i < a.length; i++) {
        const u = (i - first) / n,
          w = noise();
        lp += smoothing * (w - lp);
        bass += smoothing * 0.23 * (w - bass);
        a[i] += (lp - bass) * Math.min(1, u / attack) * (1 - u) ** 1.6 * vol;
      }
    }
    function knock(at, volume, hz) {
      ring(at, hz, volume, 0.046, 0.002, 0.27);
      ring(at, hz * 1.74, volume * 0.57, 0.033, 0.002, 0.12);
      ring(at, hz * 3.16, volume * 0.26, 0.019);
      brush(at, 0.064, volume * 1.2, 0.52, 0.05);
    }
    function bell(at, f, vol, d) {
      ring(at, f, vol, d);
      ring(at, f * 1.006, vol * 0.38, d * 0.72);
      ring(at, f * 2.62, vol * 0.32, d * 0.39);
      ring(at, f * 4.18, vol * 0.13, d * 0.22);
    }
    function hinge(at, reverse) {
      let p = 0;
      for (let i = 0; i < 0.43 * rate; i++) {
        const u = i / (0.43 * rate),
          t = i / rate,
          k = reverse ? 1 - u : u;
        p += (tau * (264 + 150 * k + 10 * Math.sin(88 * t) + 5 * noise())) / rate;
        const pulse = 0.6 + 0.24 * Math.sin(203 * t + 57 * t * t) + 0.16 * Math.sin(73 * t);
        a[i + Math.round(at * rate)] +=
          (0.105 * Math.sin(p) + 0.031 * Math.sin(2.02 * p) + 0.018 * noise()) *
          pulse *
          Math.sin(Math.PI * u);
      }
    }
    switch (name) {
      case 'open': // brass catch, timber movement, two strikes of the bell over the door
        knock(0, 0.29, 257);
        knock(0.053, 0.21, 504);
        hinge(0.069, false);
        brush(0.11, 0.56, 0.5, 0.071, 0.4);
        bell(0.22, 988, 0.069, 0.29);
        break;
      case 'close':
        hinge(0, true);
        brush(0.04, 0.44, 0.56, 0.1, 0.56);
        knock(0.345, 0.48, 92);
        knock(0.367, 0.24, 228);
        knock(0.414, 0.29, 501);
        break;
      case 'wood': // hollow dock plank
        knock(0, 0.19, 121 * v);
        ring(0.015, 205 * v, 0.087, 0.07);
        brush(0.027, 0.145, 0.185, 0.29);
        knock(0.077, 0.076, 162 * v);
        break;
      case 'floor': // padded heel and toe, less resonance than the jetty
        knock(0, 0.13, 149 * v);
        brush(0.013, 0.127, 0.15, 0.13);
        knock(0.061, 0.058, 206 * v);
        break;
      case 'sand':
        ring(0, 106 * v, 0.093, 0.041, 0.008, 0.12);
        brush(0.002, 0.23, 0.38, 0.34);
        for (let i = 0; i < 16; i++) brush(0.023 + 0.121 * random(), 0.025, 0.105, 0.8);
        brush(0.099, 0.21, 0.15, 0.43);
        break;
      case 'letter':
        brush(0, 0.22, 0.35, 0.68, 0.37);
        brush(0.143, 0.33, 0.32, 0.54, 0.3);
        for (let i = 0; i < 17; i++) brush(0.03 + random() * 0.27, 0.016 + 0.027 * random(), 0.16, 0.86);
        knock(0.345, 0.077, 401);
        break;
      case 'bottle':
        ring(0.01, 411, 0.32, 0.046, 0.003, -0.39);
        brush(0.004, 0.145, 0.49, 0.48);
        bell(0.1, 1174.66, 0.155, 0.24);
        bell(0.21, 1760, 0.069, 0.23);
        break;
      case 'light':
        ring(0, 146.83, 0.198, 0.48, 0.18);
        ring(0.047, 220, 0.13, 0.55, 0.23);
        ring(0.13, 293.66, 0.068, 0.51, 0.14);
        bell(0.234, 739.99, 0.063, 0.45);
        break;
      case 'near':
        bell(0.008, 659.26, 0.08, 0.16);
        bell(0.108, 987.76, 0.055, 0.24);
        break;
      case 'table':
        knock(0, 0.185, 204);
        bell(0.064, 587.33, 0.126, 0.3);
        bell(0.17, 739.99, 0.092, 0.31);
        bell(0.29, 880, 0.073, 0.32);
        break;
      case 'select':
        knock(0, 0.096, 480);
        ring(0.01, 880, 0.046, 0.031);
        break;
      case 'water':
        brush(0, 0.82, 0.62, 0.26, 0.24);
        brush(0.188, 0.87, 0.31, 0.5, 0.17);
        for (let i = 0; i < 13; i++)
          ring(random() * 0.51, 340 + 1000 * random(), 0.064, 0.022, 0.004, -0.44);
        break;
      case 'music': {
        // soft felt-key harmonics; variation is the pitch in Hz
        const f = variation;
        ring(0, f, 0.48, 0.86, 0.016);
        ring(0, f * 1.002, 0.19, 0.93, 0.032);
        ring(0.004, f * 2.001, 0.15, 0.48, 0.013);
        ring(0.008, f * 3.004, 0.08, 0.29, 0.011);
        brush(0, 0.068, 0.055, 0.4);
        break;
      }
    }
    for (let i = a.length - 240; i < a.length; i++) a[i] *= (a.length - 1 - i) / 240;
    cache.set(key, buf);
    return buf;
  }
  function emit(name, variation, bus, pan, delay = 0) {
    if (!active() || voices.size > 30) return;
    const source = ctx.createBufferSource();
    // Two register samples, rather than synthesizing a complete phrase per frame.
    const root = name === 'music' ? (variation < 200 ? 123.47 : 369.99) : variation;
    source.buffer = make(name, root);
    source.playbackRate.value = name === 'music' ? variation / root : 1 + noise() * 0.031;
    const position = ctx.createStereoPanner?.();
    if (position) {
      position.pan.value = pan;
      source.connect(position);
    }
    const end = position || source;
    end.connect(bus);
    if (bus === master) end.connect(room);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      position?.disconnect();
    };
    source.start(ctx.currentTime + delay);
  }
  function mix() {
    beds.forEach((b, i) => fade(b, mixes[scene][i], 0.35));
  }
  function sync() {
    if (!ctx) return;
    clearTimeout(pauseTimer);
    clearInterval(tickTimer);
    if (!active()) {
      running = false;
      fade(master, 0, 0.008);
      for (const v of voices) v.stop(ctx.currentTime + 0.048);
      voices.clear();
      last.clear();
      pauseTimer = setTimeout(() => {
        if (!active() && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 85);
      return;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!running) {
      running = true;
    }
    mix();
    fade(master, 0.33, 0.18);
  }
  function unlock() {
    if (document.hidden || !enabled) return false;
    away = false;
    if (ctx) {
      if (active() && (!running || ctx.state !== 'running')) sync();
      return true;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    try {
      ctx = new Context({ latencyHint: 'interactive' });
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -10;
      limit.knee.value = 8;
      limit.ratio.value = 6;
      limit.attack.value = 0.004;
      limit.release.value = 0.19;
      limit.connect(ctx.destination);
      master = gain(limit, 0);
      room = reflections();
      for (let i = 0; i < 4; i++) beds.push(gain(master, 0));
      // Do not build half a million ambience frames inside the first tap.
      // Keep scene transitions responsive, even on phones and software WebGL.
      [7.7, 8.3, 5.8].forEach((seconds, i) =>
        setTimeout(
          () => {
            if (ctx && ctx.state !== 'closed') bed(i, seconds);
          },
          85 + i * 220,
        ),
      );
      sync();
      return true;
    } catch {
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
      beds.length = 0;
      enabled = false;
      return false;
    }
  }
  const gaps = {
    wood: 0.16,
    sand: 0.16,
    floor: 0.16,
    near: 1.05,
    open: 0.38,
    close: 0.38,
    letter: 0.12,
    bottle: 0.19,
    light: 0.72,
    table: 0.39,
    select: 0.05,
    water: 0.36,
  };
  let right = false;
  function play(name) {
    // Keep only events tied to deliberate, physical actions.
    if (!['open', 'close', 'bottle', 'letter'].includes(name)) return;
    if (ctx && (name === 'bottle' || name === 'letter')) {
      if (ctx.currentTime - (last.get('object') ?? -99) < 3.5) return;
      last.set('object', ctx.currentTime);
    }
    if (!ctx || !active() || !running || !Object.prototype.hasOwnProperty.call(gaps, name)) return;
    const step = name === 'floor' || name === 'sand' || name === 'wood',
      key = step ? 'step' : name;
    if (ctx.currentTime - (last.get(key) ?? -100) < gaps[name]) return;
    last.set(key, ctx.currentTime);
    if (step) right = !right;
    emit(
      name,
      step ? Math.floor(random() * 4) : 0,
      master,
      step ? (right ? 0.12 : -0.12) : noise() * 0.09,
    );
  }
  function setScene(id) {
    if (!Object.prototype.hasOwnProperty.call(mixes, id) || scene === id) return;
    const wasStudy = scene === 'research';
    scene = id;
    if (!ctx) return;
    if (wasStudy || scene === 'research') sync();
    else if (running) mix();
  }
  window.addEventListener('blur', () => {
    away = true;
    sync();
  });
  window.addEventListener('focus', () => {
    away = false;
    sync();
  });
  document.addEventListener('visibilitychange', () => {
    away = document.hidden || !document.hasFocus();
    sync();
  });
  window.addEventListener('pagehide', () => {
    away = true;
    sync();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      away = !document.hasFocus();
      sync();
    }
  });
  window.CafeSound = Object.freeze({
    unlock,
    setScene,
    play,
    toggle() {
      enabled = !enabled;
      sync();
      return enabled;
    },
    get enabled() {
      return enabled;
    },
    get ready() {
      return !!ctx && ctx.state !== 'closed';
    },
  });
})();
