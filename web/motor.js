/* PLab · motor para el navegador. Entiende las mismas órdenes que el motor de PC, así la interfaz es la misma (ui/app.js). */
(function () {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mtof = n => 440 * 2 ** ((n - 69) / 12), dB = d => 10 ** (d / 20), CLAVE = 'plab.web3';
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), TACTIL = matchMedia('(pointer: coarse)').matches || IOS;
  const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }), SR = ctx.sampleRate, LOOK = .004;
  let oye = []; const di = m => { for (const f of oye) f(m); };
  const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; }, osc = (f, t) => { const o = ctx.createOscillator(); if (t) o.type = t; o.frequency.value = f; o.start(); return o; }, pon = (p, v) => p.setTargetAtTime(v, ctx.currentTime, .012);
  const semilla = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ---------- salida común ---------- */
  const glob = { master: .8, boost: 12, revSize: 2.4, revTone: .5, tempo: 100, metro: 0, metroVol: .5, poly: 96 };
  const bus = G(), master = G(.8), lim = ctx.createDynamicsCompressor(), pre = G(.68), tope = ctx.createWaveShaper(), an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .6;
  lim.threshold.value = -9; lim.knee.value = 5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .2;
  tope.curve = (() => { const n = 4096, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i * 2 / (n - 1) - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < .85 ? a : .85 + .14 * Math.tanh((a - .85) / .14)); } return c; })();
  bus.connect(master); master.connect(lim); lim.connect(pre); pre.connect(tope); tope.connect(an); tope.connect(ctx.destination);
  const revIn = G(), conv = ctx.createConvolver(), tono = ctx.createBiquadFilter(), revOut = G(.9); tono.type = 'lowpass'; tono.Q.value = -3; revIn.connect(conv); conv.connect(tono); tono.connect(revOut); revOut.connect(bus);
  let tR = 0; const sala = ya => { clearTimeout(tR); tR = setTimeout(() => { const s = glob.revSize, n = Math.floor(SR * s * 1.1), b = ctx.createBuffer(2, n, SR), pd = SR * .012 | 0; for (let c = 0; c < 2; c++) { const r = semilla(1234 + c * 77), d = b.getChannelData(c); let y = 0; for (let i = pd; i < n; i++) { const t = (i - pd) / SR, k = .55 * Math.exp(-t * 1.6 / s) + .06; y += ((r() * 2 - 1) - y) * k; d[i] = y * Math.exp(-6.9 * t / s) * Math.min(1, (i - pd) / (SR * .012)) / Math.sqrt(k); } } conv.buffer = b; }, ya ? 0 : 150); };
  const ruido = (() => { const b = ctx.createBuffer(1, SR, SR), d = b.getChannelData(0), r = semilla(99); for (let i = 0; i < SR; i++) d[i] = r() * 2 - 1; return b; })();
  const TAB = (() => { const N = 64, r = semilla(7), dg = Array.from({ length: N + 1 }, (_, n) => (.25 + r()) / Math.max(n, 1) ** .85), F = [n => 1 / n, n => n % 2 ? 1 / n : 0, n => Math.sin(n * Math.PI * .2) / n, n => n % 2 ? (n % 4 === 1 ? 1 : -1) / (n * n) : 0, n => ({ 1: 1, 2: .8, 3: .6, 4: .5, 6: .35, 8: .25 })[n] || 0, n => (n % 2 ? 1 : .3) / n * (1 + 2 * Math.exp(-((n - 7) ** 2) / 6)), n => (n % 2 ? 1 : .25) / n * (1 + 1.6 * Math.exp(-((n - 5) ** 2) / 4)), n => 1 / n * (1 + 2.5 * Math.exp(-((n - 3) ** 2) / 2) + 2 * Math.exp(-((n - 9) ** 2) / 5)), n => ({ 1: 1, 3: .5, 5: .3, 7: .25, 9: .15, 11: .1, 13: .06 })[n] || 0, n => dg[n]]; return F.map(f => { const im = new Float32Array(N + 1); for (let n = 1; n <= N; n++) im[n] = f(n); return ctx.createPeriodicWave(new Float32Array(N + 1), im); }); })();
  const curva = k => { const n = 2048, c = new Float32Array(n), g = 1 + k * 6, a = .06, o = Math.tanh(g * a), m = Math.tanh(g * (1.5 + a)) - o; for (let i = 0; i < n; i++) c[i] = (Math.tanh(g * ((i * 2 / (n - 1) - 1) * 1.5 + a)) - o) / m; return c; };

  /* ---------- muestras: se bajan al elegir el instrumento y se guardan en el navegador ---------- */
  const bancos = new Map();
  async function baja(f) { const u = 'muestras/' + f + '?v=1'; let c = null; try { c = await caches.open('plab-muestras-1'); const h = await c.match(u); if (h) return h; } catch (e) {} const r = await fetch(u); if (!r.ok) throw Error(r.status); if (c) try { await c.put(u, r.clone()); } catch (e) {} return r; }
  function banco(n) {
    let b = bancos.get(n); if (b) { bancos.delete(n); bancos.set(n, b); return b; } b = { ok: false }; bancos.set(n, b);
    b.p = (async () => { const [j, a] = await Promise.all([baja(n + '.json').then(r => r.json()), baja(n + '.aac').then(r => r.arrayBuffer())]), buf = await ctx.decodeAudioData(a), d = buf.getChannelData(0); let k = 0, m = 0; for (let i = 0, e = Math.min(d.length, buf.sampleRate * .22); i < e; i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); k = i; } // pulso de referencia: retraso de cada navegador
      b.off = k / buf.sampleRate - j.marca / j.rate; b.buf = buf; b.z = j.z; b.rate = j.rate; b.gr = [...new Set(j.z.map(z => z[5]))]; b.ok = true; })().catch(() => { bancos.delete(n); }); return b;
  }
  const limpia = () => { const u = new Set(C.map(c => c.banco)), l = [...bancos].filter(([, b]) => b.ok && !u.has(b)); while (l.length > (IOS ? 1 : 5)) bancos.delete(l.shift()[0]); };

  /* ---------- pistas ---------- */
  const DEF = { on: 0, vol: .75, pan: 0, solo: 0, lo: 0, hi: 127, trans: 0, vsens: 1, gain: 1, bright: 1, dyn: 22, attack: .002, decay: 1, sustain: 1, release: .3, tabA: 0, tabB: 3, morph: 0, cutoff: 2000, res: .2, env: .3, detune: 12, unison: 3, sub: 0, noise: 0, motion: 0, lfoRate: 1, width: .6, kt: .3, glide: 0, mono: 0, ratio: 1, index: 1, bark: .3, tine: .5, tineRatio: 14, d1: 8, d2: 8, d3: 8, d4: 0, d5: 0, d6: 0, d7: 0, d8: 0, d9: 0, click: .3, perc: 0, rotary: 0, rotaryFast: 0, eqL: 0, eqM: 0, eqH: 0, drive: 0, trem: 0, tremRate: 5, tremPan: 1, chorus: 0, phaser: 0, dly: 0, dlyTime: .375, dlyFb: .35, rev: .2 };
  const C = Array.from({ length: 8 }, (_, i) => ({ i, p: { ...DEF }, tipo: 'none', banco: null, ent: ['*'], pes: 0, v: new Map(), pila: [], ult: 0, rr: 0, n: null }));
  function nodos(c) { // la cadena de efectos se monta la primera vez que se usa la pista
    if (c.n) return c.n; const n = c.n = { ent: G(), eL: ctx.createBiquadFilter(), eM: ctx.createBiquadFilter(), eH: ctx.createBiquadFilter(), vol: G(0), pan: ctx.createStereoPanner(), sal: G(0), an: ctx.createAnalyser(), rev: G(0), dly: G(0), dL: ctx.createDelay(2), dR: ctx.createDelay(2), dF: G(.35), dT: ctx.createBiquadFilter(), pL: ctx.createStereoPanner(), pR: ctx.createStereoPanner(), fx: {}, ruta: '' };
    n.eL.type = 'lowshelf'; n.eL.frequency.value = 120; n.eM.type = 'peaking'; n.eM.frequency.value = 1000; n.eM.Q.value = .7; n.eH.type = 'highshelf'; n.eH.frequency.value = 6000; n.an.fftSize = 1024; n.dT.type = 'lowpass'; n.dT.frequency.value = 4200; n.pL.pan.value = -.7; n.pR.pan.value = .7;
    n.eL.connect(n.eM); n.eM.connect(n.eH); n.eH.connect(n.pan); n.pan.connect(n.vol); n.vol.connect(n.sal); n.sal.connect(bus); n.vol.connect(n.an); n.sal.connect(n.rev); n.rev.connect(revIn); n.vol.connect(n.dly); n.dly.connect(n.dL); n.dL.connect(n.pL); n.pL.connect(n.sal); n.dL.connect(n.dR); n.dR.connect(n.pR); n.pR.connect(n.sal); n.dR.connect(n.dT); n.dT.connect(n.dF); n.dF.connect(n.dL);
    cadena(c); for (const k of ['vol', 'pan', 'eqL', 'eqM', 'eqH', 'dlyTime', 'dlyFb', 'dly', 'rev']) aplica(c, k); return n;
  }
  const FXS = { // cada efecto se crea solo si se usa
    drive(c) { const e = ctx.createWaveShaper(), s = G(); e.oversample = IOS ? 'none' : '2x'; e.connect(s); return { e, s, set: p => { e.curve = curva(p.drive); s.gain.value = 1 / (1 + p.drive * 6) ** .5; } }; },
    phaser() { const e = G(), s = G(), w = G(), l = osc(.35), q = G(), fb = G(.35); let x = e; for (const f of [350, 700, 1400, 2600]) { const a = ctx.createBiquadFilter(); a.type = 'allpass'; a.frequency.value = f; a.Q.value = .6; q.connect(a.detune); x.connect(a); x = a; } l.connect(q); q.gain.value = 1300; x.connect(w); w.connect(s); e.connect(s); return { e, s, osc: [l], set: p => { w.gain.value = p.phaser; s.gain.value = 1 / (1 + p.phaser * .4); } }; },
    chorus() { const e = G(), s = G(), d = G(), w = G(), l = osc(.65); e.connect(d); d.connect(s); w.connect(s); for (const k of [-1, 1]) { const r = ctx.createDelay(.05), g = G(.0035 * k), pn = ctx.createStereoPanner(); r.delayTime.value = .016; pn.pan.value = k * .85; l.connect(g); g.connect(r.delayTime); e.connect(r); r.connect(pn); pn.connect(w); } return { e, s, osc: [l], set: p => { w.gain.value = p.chorus * .85; d.gain.value = 1 - p.chorus * .3; } }; },
    trem() { const e = G(), pn = ctx.createStereoPanner(), l = osc(5), a = G(), b = G(); l.connect(a); a.connect(e.gain); l.connect(b); b.connect(pn.pan); e.connect(pn); return { e, s: pn, osc: [l], set: p => { l.frequency.value = p.tremRate; const k = p.trem * (p.tremPan ? .25 : .5); e.gain.value = 1 - k; a.gain.value = k; b.gain.value = p.tremPan ? p.trem * .8 : 0; } }; },
    rotary() { const e = G(), s = G(), l = osc(.8); for (const k of [-1, 1]) { const r = ctx.createDelay(.02), g = G(.00045 * k), am = G(.75), ag = G(.22 * k), pn = ctx.createStereoPanner(); r.delayTime.value = .003; pn.pan.value = k * .7; l.connect(g); g.connect(r.delayTime); l.connect(ag); ag.connect(am.gain); e.connect(r); r.connect(am); am.connect(pn); pn.connect(s); } return { e, s, osc: [l], set: p => l.frequency.setTargetAtTime(p.rotaryFast ? 6.6 : .8, ctx.currentTime, .5) }; },
  }, DE = { drive: 'drive', phaser: 'phaser', chorus: 'chorus', trem: 'trem', tremRate: 'trem', tremPan: 'trem', rotary: 'rotary', rotaryFast: 'rotary' };
  function cadena(c) { const n = c.n, usa = Object.keys(FXS).filter(k => c.p[k] > .004), r = usa.join(); for (const k of usa) { if (!n.fx[k]) n.fx[k] = FXS[k](c); n.fx[k].set(c.p); } if (r === n.ruta && n.lista) return; for (const x of [n.ent, ...Object.values(n.fx).map(f => f.s)]) x.disconnect(); let x = n.ent; for (const k of usa) { x.connect(n.fx[k].e); x = n.fx[k].s; } x.connect(n.eL); n.ruta = r; n.lista = 1; for (const k in n.fx) if (!usa.includes(k)) { (n.fx[k].osc || []).forEach(o => o.stop()); delete n.fx[k]; } }
  const mudos = () => { const s = C.some(c => c.p.solo && c.tipo !== 'none'); for (const c of C) if (c.n) pon(c.n.sal.gain, c.tipo !== 'none' && (!s || c.p.solo) ? 1 : 0); };
  function aplica(c, k) {
    const p = c.p, n = c.n; if (k === 'on' && !p.on) suelta(c); if (k === 'solo') return mudos(); if (!n) return;
    if (k === 'vol' || k === 'gain') pon(n.vol.gain, p.vol * p.vol * 1.35 * p.gain); else if (k === 'pan') pon(n.pan.pan, p.pan); else if (k === 'eqL') pon(n.eL.gain, p.eqL); else if (k === 'eqM') pon(n.eM.gain, p.eqM); else if (k === 'eqH') pon(n.eH.gain, p.eqH); else if (k === 'dly') pon(n.dly.gain, p.dly); else if (k === 'dlyFb') pon(n.dF.gain, p.dlyFb); else if (k === 'dlyTime') { n.dL.delayTime.setTargetAtTime(p.dlyTime, ctx.currentTime, .05); n.dR.delayTime.setTargetAtTime(p.dlyTime, ctx.currentTime, .05); } else if (k === 'rev') pon(n.rev.gain, p.rev * p.rev * 1.4 + p.rev * .25);
    else if (DE[k]) cadena(c); else if (/^d[1-9]$/.test(k)) { const w = tiradores(p); for (const v of c.v.values()) v.onda && v.onda.setPeriodicWave(w); } else if (k === 'cutoff' || k === 'res') for (const v of c.v.values()) v.vivo && v.vivo();
  }

  /* ---------- notas ---------- */
  const ARM = [1, 3, 2, 4, 6, 8, 10, 12, 16], tiradores = p => { const im = new Float32Array(17); ARM.forEach((h, i) => { const d = p['d' + (i + 1)]; if (d >= .5) im[h] = dB((d - 8) * 3) * .16; }); return ctx.createPeriodicWave(new Float32Array(17), im, { disableNormalization: true }); };
  const fuente = (b, loop) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = !!loop; return s; };
  class Voz { // src: fuentes; rel: ganancia de la soltura
    constructor(c, rel, src, fin) { this.c = c; this.rel = rel; this.src = src; this.t = ctx.currentTime; src[0].onended = () => { this.muerta = true; todas.delete(this); if (fin) fin(); try { rel.disconnect(); } catch (e) {} }; todas.add(this); }
    suelta(r) { if (this.ida) return; this.ida = true; const t = ctx.currentTime; r = Math.max(.012, r ?? this.c.p.release); this.rel.gain.cancelScheduledValues(t); this.rel.gain.setValueAtTime(this.rel.gain.value, t); this.rel.gain.setTargetAtTime(0, t, r / 4.6); const f = t + r * 2 + .05; for (const s of this.src) { if (s._f && s._f < f) continue; try { s.stop(f); } catch (e) {} } }
    corta() { if (this.fuera) return; this.fuera = this.ida = true; const t = ctx.currentTime, g = this.rel.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(0, t, .008); for (const x of this.src) try { x.stop(t + .05); } catch (e) {} }
    dobla(s) { const t = ctx.currentTime; for (const [q, b] of this.tono || []) q.setTargetAtTime(b * 2 ** (s / 12), t, .008); }
  }
  const todas = new Set(), TOPE = IOS ? 56 : 150; let tope_ = TOPE; // osciladores y muestras a la vez, contando las colas
  function reparte() { let n = 0; const viv = []; for (const x of todas) if (!x.fuera) { n += x.src.length; viv.push(x); } if (n <= tope_) return; for (const x of [...viv.filter(x => x.ida), ...viv.filter(x => !x.ida)]) { if (n <= tope_ || x === viv[viv.length - 1]) break; n -= x.src.length; if (x.c.v.get(x.k) === x) { x.c.v.delete(x.k); sucio = true; } x.corta(); } }
  let rC = 0, rP = 0; setInterval(() => { const c = ctx.currentTime, p = performance.now() / 1000; if (rP && ctx.state === 'running' && !document.hidden && p - rP < 1.5) { const k = (c - rC) / (p - rP); if (k < .95) { tope_ = Math.max(24, tope_ * .7); reparte(); } else if (tope_ < TOPE) tope_ = Math.min(TOPE, tope_ + 2); } rC = c; rP = p; }, 500); // si el equipo no puede, menos voces antes que cortes
  const M = {
    sampler(c, n, v) {
      const B = c.banco, p = c.p; if (!B || !B.ok) return null; const t = ctx.currentTime + LOOK, vi = Math.max(1, Math.round(v * 127)), rel = G(), env = G(0), src = [], tono = []; c.rr++; let cab = env;
      if (p.bright < .98) { cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.Q.value = -3; cab.frequency.value = clamp(300 * 60 ** p.bright * (.45 + .55 * v) + mtof(n) * 1.5, 200, 18000); cab.connect(env); }
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(dB(-(1 - v) * p.dyn), t + Math.max(.0015, p.attack)); env.connect(rel); rel.connect(c.n.ent);
      for (const g of B.gr) { const zs = B.z.filter(z => z[5] === g && n >= z[1] && n <= z[2] && vi >= z[3] && vi <= z[4]); if (!zs.length) continue; const z = zs[c.rr % zs.length], a = G(z[6]), r = 2 ** ((n - z[0] + z[7] / 100) / 12), st = z[8] / B.rate + B.off, s = fuente(B.buf, z[11]); s.playbackRate.value = r; s.connect(a); a.connect(cab); tono.push([s.playbackRate, r]); s.vida = 1e9; if (z[11]) { s.loopStart = st + z[10] / B.rate; s.loopEnd = st + z[11] / B.rate; s.start(t, st); } else { s.vida = z[9] / B.rate / r; s.start(t, st, z[9] / B.rate); } src.push(s); }
      if (!src.length) { rel.disconnect(); return null; } src.sort((a, b) => b.vida - a.vida); const x = new Voz(c, rel, src); x.tono = tono; return x;
    },
    synth(c, n, v, de) {
      const p = c.p, t = ctx.currentTime + LOOK, f = mtof(n), rel = G(), amp = G(0), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), U = clamp(Math.round(p.unison), 1, IOS ? 3 : 5), src = [], tono = [], pico = .34 * (.3 + .7 * v) / Math.sqrt(U), at = Math.max(.0015, p.attack);
      a.type = b.type = 'lowpass'; b.Q.value = -3; a.connect(b); b.connect(amp); amp.connect(rel); rel.connect(c.n.ent);
      const vivo = () => { const k = clamp(p.cutoff * 2 ** ((n - 60) / 12 * p.kt), 30, SR * .45); a.Q.value = -20 * Math.log10(2 - 1.85 * p.res); a.frequency.setTargetAtTime(k, ctx.currentTime, .01); b.frequency.setTargetAtTime(k, ctx.currentTime, .01); }; const k0 = clamp(p.cutoff * 2 ** ((n - 60) / 12 * p.kt), 30, SR * .45); a.frequency.value = b.frequency.value = k0; vivo();
      const top = 1200 * Math.min(p.env * 5 * (.35 + .65 * v), Math.log2(SR * .45 / k0)); for (const d of [a.detune, b.detune]) { d.setValueAtTime(0, t); d.linearRampToValueAtTime(top, t + at); d.setTargetAtTime(top * p.sustain, t + at, Math.max(.02, p.decay) / 4); }
      amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(pico, t + at); amp.gain.setTargetAtTime(pico * p.sustain, t + at, Math.max(.01, p.decay) / 3);
      const nota = (o, r) => { if (de && p.glide > .001) { o.frequency.setValueAtTime(mtof(de) * r, t); o.frequency.setTargetAtTime(f * r, t, p.glide / 5); } else o.frequency.value = f * r; src.push(o); tono.push([o.frequency, f * r]); };
      const gA = p.morph < .99 ? G(1 - p.morph) : null, gB = p.morph > .01 && p.tabA !== p.tabB ? G(p.morph) : null; if (gA && !gB) gA.gain.value = 1; gA && gA.connect(a); gB && gB.connect(a);
      const pans = {}; for (let u = 0; u < U; u++) { const s = U === 1 ? 0 : 2 * u / (U - 1) - 1, l = Math.round(s), pn = p.width > .02 && U > 1 ? [gA, gB].map((g, i) => { if (!g || !l) return g; const k = i + ':' + l; if (!pans[k]) { const q = pans[k] = ctx.createStereoPanner(); q.pan.value = l * p.width * .8; q.connect(g); } return pans[k]; }) : [gA, gB]; [p.tabA, p.tabB].forEach((w, i) => { if (!pn[i]) return; const o = ctx.createOscillator(); o.setPeriodicWave(TAB[clamp(Math.round(w), 0, 9)]); nota(o, 2 ** (s * p.detune / 1200)); o.connect(pn[i]); }); }
      if (p.sub > .01) { const o = ctx.createOscillator(), g = G(p.sub * 1.1); nota(o, .5); o.connect(g); g.connect(a); } if (p.noise > .01) { const s = fuente(ruido, 1), g = G(p.noise * .5); s.connect(g); g.connect(a); src.push(s); }
      if (p.motion > .01) { const l = ctx.createOscillator(), g = G(p.motion * 900); l.frequency.value = p.lfoRate; l.connect(g); g.connect(a.detune); g.connect(b.detune); if (gA && gB) { const m = G(p.motion * .3), q = G(-p.motion * .3); l.connect(m); m.connect(gB.gain); l.connect(q); q.connect(gA.gain); } src.push(l); }
      src.forEach(s => s.start(t)); if (p.sustain < .002) { src.forEach(s => { s._f = t + at + p.decay * 3; s.stop(s._f); }); } const x = new Voz(c, rel, src); x.tono = tono; x.vivo = vivo; return x;
    },
    fm(c, n, v) {
      const p = c.p, t = ctx.currentTime + LOOK, f = mtof(n), rel = G(), env = G(0), pn = ctx.createStereoPanner(), m = ctx.createOscillator(), mg = G(), src = [], tau = clamp(3.4 - (n - 36) / 22, .4, 3.6) * p.decay, lev = (.3 + .7 * v) * .55, fmod = f * p.ratio, base = (.25 + 2.2 * v * v) * (.25 + p.bright * 1.3) * p.index * fmod;
      pn.pan.value = clamp((n - 60) / 60 * .35, -.5, .5); env.connect(rel); rel.connect(pn); pn.connect(c.n.ent); m.frequency.value = fmod; m.connect(mg); mg.gain.setValueAtTime(base * (1 + p.bark * 3 * v), t); mg.gain.setTargetAtTime(base, t, .03); mg.gain.setTargetAtTime(base * .12, t + .15, .85);
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(lev, t + Math.max(.0015, p.attack)); env.gain.setTargetAtTime(0, t + Math.max(.0015, p.attack), tau); const tono = [[m.frequency, fmod]];
      for (const [r, g] of [[1, 1], [1.0009, .35]]) { const o = ctx.createOscillator(), q = G(g); o.frequency.value = f * r; mg.connect(o.frequency); o.connect(q); q.connect(env); src.push(o); tono.push([o.frequency, f * r]); } src.push(m);
      if (p.tine > .01 && f * p.tineRatio < SR * .42) { const o = ctx.createOscillator(), g = G(0); o.frequency.value = f * p.tineRatio; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09 * p.tine * v, t + .002); g.gain.setTargetAtTime(0, t + .002, .07); o.connect(g); g.connect(rel); src.push(o); o._f = t + .7; }
      src.forEach(s => { s.start(t); if (!s._f) s._f = t + tau * 8; s.stop(s._f); }); const x = new Voz(c, rel, src, () => { try { pn.disconnect(); } catch (e) {} }); x.tono = tono; return x;
    },
    organ(c, n) {
      const p = c.p, t = ctx.currentTime + LOOK, f = mtof(n), rel = G(), env = G(0), o = ctx.createOscillator(), src = [o], tono = [[o.frequency, f / 2]]; o.setPeriodicWave(tiradores(p)); o.frequency.value = f / 2; o.connect(env); env.connect(rel); rel.connect(c.n.ent); env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(.7, t + Math.max(.0015, p.attack)); o.start(t);
      if (p.perc > .01 && f * 3 < 12000) { const q = ctx.createOscillator(), g = G(0); q.frequency.value = f * 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p.perc * .21, t + .002); g.gain.setTargetAtTime(0, t + .002, .28); q.connect(g); g.connect(rel); q._f = t + 2; q.start(t); q.stop(q._f); src.push(q); tono.push([q.frequency, f * 3]); }
      if (p.click > .01) { const s = fuente(ruido), g = G(p.click * .17); g.gain.setTargetAtTime(0, t, .004); s.connect(g); g.connect(rel); s._f = t + .04; s.start(t, Math.random() * .9, .04); src.push(s); } const x = new Voz(c, rel, src); x.tono = tono; x.onda = o; return x;
    },
  };
  const fuentes = new Map(), F = s => { let f = fuentes.get(s); if (!f) fuentes.set(s, f = { ped: false, bend: 0, bajas: new Set() }); return f; }; let sucio = true;
  const oyeC = (c, s) => c.tipo !== 'none' && c.p.on && (s === '@' ? c.ent.includes('@') || c.ent.includes('*') : s === 'seq' || c.ent.includes('*') || c.ent.includes(s));
  function mata(c, k, r) { const x = c.v.get(k); if (x) { x.suelta(r); c.v.delete(k); sucio = true; } }
  function suelta(c) { for (const k of [...c.v.keys()]) mata(c, k); c.pila = []; }
  function arranca(c, s, n, vel, k) { const p = c.p, v = clamp(p.vsens >= .99 ? vel : 100 / 127 + (vel - 100 / 127) * p.vsens, .008, 1), q = clamp(n + p.trans, 0, 127), x = M[c.tipo](c, q, v, c.ult); c.ult = q; if (!x) return; x.s = s; x.k = k; x.nota = n; if (F(s).bend) x.dobla(F(s).bend); c.v.set(k, x); sucio = true; }
  function nota(c, s, n, vel) {
    if (n < c.p.lo || n > c.p.hi) return; nodos(c); const mono = c.tipo === 'synth' && c.p.mono, k = s + ':' + n;
    if (mono) { c.pila = c.pila.filter(x => x.k !== k); c.pila.push({ s, n, vel, k }); if (!c.v.size) c.ult = 0; for (const j of [...c.v.keys()]) mata(c, j, .02); } else mata(c, k, .03); arranca(c, s, n, vel, k);
    reparte();
  }
  function off(s, n) { const f = F(s), k = s + ':' + n; for (const c of C) { if (c.tipo === 'synth' && c.p.mono) { const era = c.v.has(k); c.pila = c.pila.filter(x => x.k !== k); if (era && c.pila.length) { mata(c, k, .02); const x = c.pila[c.pila.length - 1]; arranca(c, x.s, x.n, x.vel, x.k); continue; } } const x = c.v.get(k); if (x) { if (f.ped) x.ped = true; else mata(c, k); } } }
  function evento(s, st, a, b, deSeq) {
    const q = st & 0xF0; if (q === 0x90 && !b) return evento(s, 0x80, a, 0, deSeq);
    if (!deSeq && (q === 0x90 || q === 0x80 || (q === 0xB0 && a === 64))) { if (seq.e === 1 && q === 0x90) { seq.e = 2; seq.t0 = performance.now(); seq.ev = []; } if (seq.e === 2) seq.ev.push([(performance.now() - seq.t0) / 1000, q, a, b, C.map(c => oyeC(c, s))]); }
    const van = c => deSeq ? c.tipo !== 'none' && c.p.on && deSeq[c.i] : oyeC(c, s);
    if (q === 0x90) { if (ctx.state !== 'running') ctx.resume(); F(s).bajas.add(a); for (const c of C) if (van(c)) nota(c, s, a, b / 127); } else if (q === 0x80) { F(s).bajas.delete(a); off(s, a); }
    else if (q === 0xB0 && a === 64) { const f = F(s); f.ped = b >= 64; if (!f.ped) for (const c of C) for (const [k, x] of [...c.v]) if (x.ped && x.s === s && !f.bajas.has(x.nota)) mata(c, k); } else if (q === 0xB0 && (a === 120 || a === 123)) { F(s).ped = false; for (const c of C) for (const [k, x] of [...c.v]) if (x.s === s) mata(c, k); }
    else if (q === 0xE0) { const f = F(s); f.bend = ((b << 7 | a) - 8192) / 8192 * 2; for (const c of C) for (const x of c.v.values()) if (x.s === s) x.dobla(f.bend); }
  }
  const calla = () => { for (const f of fuentes.values()) { f.ped = false; f.bajas.clear(); } for (const c of C) { for (const k of [...c.v.keys()]) mata(c, k, .05); c.pila = []; } };

  /* ---------- grabar notas, MIDI, WAV y metrónomo ---------- */
  const seq = { e: 0, ev: [], len: 0, t0: 0, loop: 1, tt: [] };
  const paraSeq = () => { seq.tt.forEach(clearTimeout); seq.tt = []; if (seq.e === 3) evento('seq', 0xB0, 123, 0, []); if (seq.e === 2) { seq.len = (performance.now() - seq.t0) / 1000; } seq.e = 0; };
  function tocaSeq() { paraSeq(); if (!seq.ev.length) return; seq.e = 3; seq.t0 = performance.now(); const vuelta = () => { const b = performance.now(); seq.t0 = b; seq.tt = seq.ev.map(e => setTimeout(() => evento('seq', e[1], e[2], e[3], e[4]), e[0] * 1000)); seq.tt.push(setTimeout(() => { evento('seq', 0xB0, 123, 0, []); if (seq.loop) vuelta(); else paraSeq(); }, seq.len * 1000)); }; vuelta(); }
  const guardaF = (d, tipo, n) => { const u = URL.createObjectURL(new Blob(d, { type: tipo })), a = document.createElement('a'); a.href = u; a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const nombre = x => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `PLab ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}.${z(d.getMinutes())}.${z(d.getSeconds())}.${x}`; };
  function midi() { const vlq = v => { const b = [v & 127]; while (v >>= 7) b.unshift(v & 127 | 128); return b; }, us = Math.round(6e7 / glob.tempo), tr = [0, 255, 81, 3, us >> 16 & 255, us >> 8 & 255, us & 255]; let l = 0; for (const e of seq.ev) { const k = Math.round(e[0] * 480 * glob.tempo / 60); tr.push(...vlq(Math.max(0, k - l)), e[1], e[2], e[3]); l = Math.max(l, k); } tr.push(0, 255, 47, 0); const n = tr.length; guardaF([new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 1, 224, 77, 84, 114, 107, n >>> 24 & 255, n >> 16 & 255, n >> 8 & 255, n & 255, ...tr])], 'audio/midi', nombre('mid')); di({ t: 'mid', ok: true }); }
  let wav = null, modulo = null;
  async function wavOn() { if (wav) return; wav = { l: [], n: 0 }; const w = wav; try { modulo = modulo || ctx.audioWorklet.addModule(URL.createObjectURL(new Blob(["registerProcessor('plab-rec',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(8192);this.k=0}process(i){const a=i[0];if(a.length){const l=a[0],r=a[1]||l;for(let j=0;j<l.length;j++){this.b[this.k++]=l[j];this.b[this.k++]=r[j];if(this.k===8192){this.port.postMessage(this.b);this.b=new Float32Array(8192);this.k=0}}}return true}})"], { type: 'text/javascript' }))); await modulo; if (wav !== w) return; w.nodo = new AudioWorkletNode(ctx, 'plab-rec', { numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' }); w.nodo.port.onmessage = e => { w.l.push(e.data); w.n += e.data.length / 2; }; tope.connect(w.nodo); } catch (e) { wav = null; modulo = null; di({ t: 'error', msg: 'Este navegador no deja grabar el audio.' }); } }
  function wavOff() { const w = wav; if (!w || !w.nodo) return; tope.disconnect(w.nodo); setTimeout(() => { wav = null; const h = new DataView(new ArrayBuffer(44)), s = (o, t) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))), by = w.n * 4; s(0, 'RIFF'); h.setUint32(4, 36 + by, true); s(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, SR, true); h.setUint32(28, SR * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); s(36, 'data'); h.setUint32(40, by, true); guardaF([h, ...w.l.map(b => Int16Array.from(b, x => clamp(Math.round(x * 32767), -32768, 32767)))], 'audio/wav', nombre('wav')); di({ t: 'wav', secs: w.n / SR }); }, 150); }
  let mT = 0, mN = 0; setInterval(() => { if (!glob.metro || ctx.state !== 'running') { mT = 0; return; } if (!mT || mT < ctx.currentTime - .2) { mT = ctx.currentTime + .06; mN = 0; } while (mT < ctx.currentTime + .18) { const o = ctx.createOscillator(), g = G(0); o.frequency.value = mN++ % 4 ? 1100 : 1650; g.gain.setValueAtTime(.35 * glob.metroVol, mT); g.gain.setTargetAtTime(0, mT, .012); o.connect(g); g.connect(master); o.start(mT); o.stop(mT + .1); mT += 60 / glob.tempo; } }, 40);

  /* ---------- MIDI y salidas ---------- */
  let mi = [], sal = [], notaMidi = '', acceso = null; const act = new Set(), ocup = new Set();
  function listaMidi() { const vis = {}; mi = []; if (acceso) acceso.inputs.forEach(i => { if (i.state === 'disconnected') return; vis[i.name] = (vis[i.name] || 0) + 1; const name = vis[i.name] > 1 ? `${i.name} (${vis[i.name]})` : i.name, src = mi.length; mi.push({ name, src, busy: ocup.has(i.id) }); i.onmidimessage = e => { const [s, a, b] = e.data; if (s >= 0xF0) return; act.add(src); evento(name, s, a, b); window.PLabLuces?.llega(name, s, a, b); }; if (i.connection !== 'open') i.open().then(() => { if (ocup.delete(i.id)) listaMidi(); }).catch(() => { if (!ocup.has(i.id)) { ocup.add(i.id); listaMidi(); } }); }); devs(); }
  // Una sola conexión MIDI para las notas y las luces: «Web MIDI Browser» (iPad) solo atiende a la última que se pide, y si esa va sin sysex tira las luces sin avisar.
  const oyenMidi = []; let colaMidi = Promise.resolve();
  function instalaMidi(a) {
    const v = acceso; if (v && v !== a) { v.onstatechange = null; v.inputs.forEach(i => { i.onmidimessage = null; }); } acceso = a; ocup.clear();
    a.onstatechange = () => { listaMidi(); oyenMidi.forEach(f => f(a)); }; listaMidi(); oyenMidi.forEach(f => f(a)); return a;
  }
  const conMidi = (sysex, otra) => colaMidi = colaMidi.catch(() => {}).then(async () => {
    if (acceso && !otra && (!sysex || acceso.sysexEnabled)) return acceso;
    if (sysex) try { return instalaMidi(await navigator.requestMIDIAccess({ sysex: true })); } catch (e) {} // sin permiso para las luces: al menos, que entren las notas
    return instalaMidi(await navigator.requestMIDIAccess());
  });
  window.PLabMidi = { pide: conMidi, oye: f => oyenMidi.push(f) };
  async function pideMidi() { if (!navigator.requestMIDIAccess) { notaMidi = IOS ? 'Safari no admite teclados MIDI. En el iPad abre PLab con una app que tenga Web MIDI, como «Web MIDI Browser».' : 'Este navegador no admite teclados MIDI. Usa Chrome o Edge.'; return devs(); } try { await conMidi(window.PLabLuces?.quiere()); notaMidi = ''; listaMidi(); } catch (e) { notaMidi = 'El navegador no tiene permiso para usar teclados MIDI. Actívalo junto a la dirección de la página.'; devs(); } }
  const devs = () => di({ t: 'devs', outs: sal, midi: mi, nota: notaMidi });
  async function salidas() { if (!ctx.setSinkId || !navigator.mediaDevices) return; try { sal = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput' && d.label && !['default', 'communications'].includes(d.deviceId)).map(d => ({ id: d.deviceId, name: d.label })); } catch (e) {} devs(); }
  if (navigator.mediaDevices) navigator.mediaDevices.addEventListener?.('devicechange', salidas); let qS = Promise.resolve();
  const salida = id => qS = qS.then(async () => { if (!ctx.setSinkId) return dice(); try { await ctx.setSinkId(id === 'default' ? '' : id); } catch (e) {} dice(); });
  const dice = () => di({ t: 'audio', name: sal.find(s => s.id === ctx.sinkId)?.name || (ctx.state === 'running' ? 'Navegador' : 'Toca para activar'), id: ctx.sinkId || '', def: !ctx.sinkId, mode: 'navegador', rate: ctx.state === 'running' ? SR : 0 }); ctx.onstatechange = dice;

  /* ---------- órdenes ---------- */
  function carga(i, tipo, ruta) {
    const c = C[i]; for (const k of [...c.v.keys()]) mata(c, k, .08); c.pila = []; c.tipo = tipo; c.banco = null; c.pes++; if (tipo === 'none') { mudos(); limpia(); return; } nodos(c); mudos();
    if (tipo !== 'sampler') { limpia(); return di({ t: 'loaded', ch: i, ok: true }); } const n = ruta.split(/[\\/]/).pop().replace('.plab', ''), b = banco(n), pes = c.pes; c.banco = b; if (!b.ok) di({ t: 'cargando', ch: i, on: true }); b.p.then(() => { if (c.pes !== pes) return; limpia(); di({ t: 'cargando', ch: i, on: false }); di({ t: 'loaded', ch: i, ok: b.ok }); });
  }
  function orden(l) {
    const [o, ...r] = l.split(' '), resto = n => l.split(' ').slice(n).join(' ');
    if (o === 'p') { const c = C[r[0]]; c.p[r[1]] = +r[2]; aplica(c, r[1]); } else if (o === 'n') evento('@', +r[1] ? 0x90 : 0x80, +r[0], +r[1]); else if (o === 'ped') evento('@', 0xB0, 64, +r[0] ? 127 : 0); else if (o === 'midi') { act.add(+r[0]); evento(mi[r[0]]?.name || 'prueba' + r[0], +r[1], +r[2], +r[3]); }
    else if (o === 'g') { glob[r[0]] = +r[1]; if (r[0] === 'master' || r[0] === 'boost') pon(master.gain, glob.master ** 2 * 1.25 * dB(glob.boost)); if (r[0] === 'revSize') sala(); if (r[0] === 'revTone') tono.frequency.value = 1500 * 9 ** +r[1]; }
    else if (o === 'load') carga(+r[0], r[1], resto(3)); else if (o === 'in') { const c = C[r[0]], e = resto(2).split('|'); c.ent = e; } else if (o === 'panic') calla(); else if (o === 'devs') devs(); else if (o === 'out') salida(resto(1));
    else if (o === 'wav') r[0] === 'start' ? wavOn() : wavOff(); else if (o === 'seq') { if (r[0] === 'arm') { paraSeq(); seq.ev = []; seq.len = 0; seq.e = 1; } else if (r[0] === 'stop') paraSeq(); else if (r[0] === 'play') tocaSeq(); else if (r[0] === 'loop') seq.loop = +r[1]; else if (r[0] === 'export') midi(); }
  }
  const fb = new Uint8Array(an.frequencyBinCount), tb = new Float32Array(1024); let txt = '';
  const pico = a => { a.getFloatTimeDomainData(tb); let m = 0; for (let i = 0; i < a.fftSize && i < 1024; i++) m = Math.max(m, Math.abs(tb[i])); return Math.round(m * 1000); };
  function medidas() {
    an.getByteFrequencyData(fb); const sp = Array.from({ length: 40 }, (_, i) => { const a = 40 * 400 ** (i / 40), b = 40 * 400 ** ((i + 1) / 40), x = Math.floor(a / SR * an.fftSize), y = Math.max(x + 1, Math.ceil(b / SR * an.fftSize)); let m = 0; for (let j = x; j < y; j++) m = Math.max(m, fb[j]); return m / 255 * 99; }), g = pico(an), ch = []; for (const c of C) { const v = c.n && c.tipo !== 'none' ? pico(c.n.an) : 0; ch.push(v, v); }
    const m = { t: 'm', lat: ((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000, cpu: 0, xr: 0, v: todas.size, ms: [g, g], ch, seq: seq.e, pos: seq.e > 1 ? (performance.now() - seq.t0) / 1000 : 0, len: seq.len, nev: seq.e === 1 ? 0 : seq.ev.length, wav: wav ? wav.n / SR : -1, sp, act: [...act] }; act.clear();
    if (sucio) { sucio = false; const n = {}; C.forEach((c, i) => n[i] = [...new Set([...c.v.values()].filter(x => !x.ped).map(x => x.nota))]); const t = JSON.stringify(n); if (t !== txt) { txt = t; m.notes = n; } } di(m);
  }
  const anima = () => { requestAnimationFrame(anima); const t = performance.now(); if (t - (anima.t || 0) < 31) return; anima.t = t; medidas(); };

  window.plab = {
    cmd: l => l.forEach(orden), onMotor: f => oye.push(f), inicio: () => { let e = null; try { e = JSON.parse(localStorage.getItem(CLAVE)); } catch (x) {} return { estado: e, bancos: 'muestras', web: true, tactil: TACTIL }; },
    guardar: s => { try { localStorage.setItem(CLAVE, s); } catch (e) {} }, guardarYa: s => { try { localStorage.setItem(CLAVE, s); } catch (e) {} }, grabacion: async () => 'x', exportarMidi: async () => 'x', mostrar() {}, carpeta() {}, _: { ctx, C, todas, bancos, tope, evento, mi: x => mi = x },
  };
  const abre = async () => { ctx.resume(); if (IOS && !abre.h) { abre.h = 1; try { const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='); a.loop = true; a.play().catch(() => {}); } catch (e) {} } $('#entrada').hidden = true; pideMidi(); salidas(); };
  addEventListener('DOMContentLoaded', () => { sala(true); $('#entrada button').onclick = abre; addEventListener('pointerdown', () => { if (ctx.state !== 'running') ctx.resume(); }, true); document.addEventListener('visibilitychange', () => { if (document.hidden) plab.guardarYa(JSON.stringify(S)); else if (abre.h) ctx.resume(); }); di({ t: 'ready' }); dice(); anima(); });
})();
