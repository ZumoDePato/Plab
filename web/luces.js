/* PLab web · luces de los PartyKeys. Mismos efectos y mensajes que PopuLink (Apps\MidiPuente: efectos.py y protocolo.py).
   Las notas entran por motor.js; aquí solo se decide el color de cada tecla y se manda al teclado. */
(() => {
  const N = 36, NEGRAS = [1, 3, 6, 8, 10], CAB = [0xF0, 5, 0x30, 0x7F, 0x7F, 0x20, 0], MODO = [...CAB, 15, 1, 0xF7], FABRICA = [...CAB, 15, 0, 0xF7], TOPE = 90;
  const CUADRO = 80, TANDA = 24; // ms entre envíos y teclas por envío: Web MIDI no avisa si el Bluetooth se atasca
  const FONDO = .12, SE_VA = .25, JUGADOR = ['#45d6e8', '#ff7a59', '#b6e34b', '#b28cff'];
  const mod = (a, b) => ((a % b) + b) % b, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const une = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), por = (c, k) => c.map(v => v * k), hexa = c => '#' + c.map(v => Math.round(lim(v) * 255).toString(16).padStart(2, '0')).join('');
  const recta = (cs, x) => { x = lim(x) * (cs.length - 1); const i = Math.min(Math.floor(x), Math.max(0, cs.length - 2)); return une(cs[i], cs[Math.min(i + 1, cs.length - 1)], x - i); };
  const rueda = (cs, x) => { x = mod(x, 1) * cs.length; const i = Math.floor(x) % cs.length; return une(cs[i], cs[(i + 1) % cs.length], mod(x, 1)); };
  const azar = (...n) => mod(Math.sin(n.reduce((s, v, i) => s + v * [127.1, 311.7, 74.7][i], 0)) * 43758.5453, 1), { sin, cos, exp, floor } = Math;
  const ESTILOS = { // cs: paleta, i: tecla, t: segundos ya multiplicados por la velocidad
    degradado: (cs, i) => recta(cs, i / (N - 1)), ola: (cs, i, t) => rueda(cs, i / N - t * .25), ciclo: (cs, i, t) => rueda(cs, t * .12),
    respirar: (cs, i, t) => por(recta(cs, i / (N - 1)), .08 + .92 * (.5 - .5 * cos(t * 1.6)) ** 1.3),
    aurora: (cs, i, t) => por(rueda(cs, (.5 + .5 * sin(i * .16 + t * .5) * cos(i * .07 - t * .31)) * .8 + t * .03), .35 + .65 * (.5 + .5 * sin(i * .23 - t * .8))),
    fuego: (cs, i, t) => { const v = .5 + .2 * sin(t * 5 + i * .9) + .18 * sin(t * 8.3 - i * 1.7) + .16 * sin(t * 13 + azar(i) * 9); return por(recta(cs, v), .25 + .75 * lim(v)); },
    cometas: (cs, i, t) => por(rueda(cs, i / N), (1 - mod(t * .5 - i / 12, 1)) ** 3),
    barrido: (cs, i, t) => { let p = mod(t * .45, 2); p = (p < 1 ? p : 2 - p) * (N - 1); return por(recta(cs, i / (N - 1)), exp(-((i - p) ** 2) / 9)); },
    destellos: (cs, i, t) => { const p = t * .7 + azar(i, 3), k = floor(p); return por(rueda(cs, azar(i, k)), (1 - mod(p, 1)) ** 2 * (azar(i, k, 7) > .45)); },
    discoteca: (cs, i, t) => { const p = t * 1.2, k = floor(p); return une(rueda(cs, azar(i, k)), rueda(cs, azar(i, k + 1)), Math.max(0, (mod(p, 1) - .6) / .4)); },
    latido: (cs, i, t) => { const p = mod(t * .9, 1); return por(recta(cs, i / (N - 1)), .12 + .88 * Math.max(exp(-((p - .1) ** 2) / .004), .7 * exp(-((p - .32) ** 2) / .005))); },
    notas: (cs, i) => rueda(cs, i % 12 / 12), octavas: (cs, i) => cs[floor(i / 12) % cs.length], piano: (cs, i) => cs[+(NEGRAS.includes(i % 12) && cs.length > 1)], apagado: () => [0, 0, 0], pintado: null,
  };
  const TEMAS = { 'Neón': ['#ff00c8', '#7a00ff', '#00e5ff'], 'Arcoíris': ['#ff0000', '#ffb000', '#30ff00', '#00ffd0', '#0050ff', '#b000ff'], 'Atardecer': ['#ffc400', '#ff5a00', '#ff0055', '#6a00d8'], 'Océano': ['#00ffc3', '#00a2ff', '#0022ff'],
    'Brasas': ['#ff0000', '#ff6a00', '#ffd000'], 'Bosque': ['#c8ff00', '#1fff3a', '#00a86b'], 'Hielo': ['#ffffff', '#8fe3ff', '#2a6bff'], 'Chicle': ['#ff5fa8', '#ffb3e6', '#5fd4ff'], 'Blanco': ['#ffffff'] };
  const NEGRO = '#000000', BASE = () => ({ estilo: 'ola', tema: 'Neón', vel: 50, brillo: 100, teclas: null, tocar: 'halo', color: '#ffffff', dura: 50 });
  const limpia = l => { const b = BASE(), x = { ...b, ...(l && typeof l === 'object' ? l : {}) }, n = (v, a, d) => Number.isFinite(v) ? lim(v, a, 100) : d, h = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
    return { estilo: x.estilo in ESTILOS ? x.estilo : b.estilo, tema: x.tema in TEMAS ? x.tema : b.tema, vel: n(x.vel, 0, 50), brillo: n(x.brillo, 20, 100), teclas: Array.isArray(x.teclas) && x.teclas.length === N ? x.teclas.map(c => h(c, NEGRO)) : null,
      tocar: ['nada', 'huella', 'halo', 'onda', 'octavas', 'chispas'].includes(x.tocar) ? x.tocar : b.tocar, color: h(x.color, '#ffffff'), dura: n(x.dura, 0, 50) }; };

  class Luz { // un teclado en marcha: su reloj y lo que se ha tocado hace poco
    constructor() { this.toques = []; this.ajenas = new Map(); this.reloj = 0; this.antes = null; this.base = 48; }
    nota(k, v, t, c) { if (v) this.toques = [...this.toques.slice(-15), { k, t, fin: null, c: rgb(c) }]; else for (const x of this.toques) if (x.k === k && x.fin === null) x.fin = t; }
    toca(l, x, i, t) {
      const d = Math.abs(i - x.k), dura = .25 * 16 ** (l.dura / 100), cae = x.fin === null ? 1 : Math.max(0, 1 - (t - x.fin) / dura) ** 1.5, edad = (t - x.t) / dura;
      if (l.tocar === 'huella') return cae * (d === 0); if (l.tocar === 'halo') return cae * exp(-d * d / 7); if (l.tocar === 'octavas') return cae * (d % 12 === 0); if (edad >= 1) return 0;
      return l.tocar === 'onda' ? Math.max(0, 1 - Math.abs(d - edad * 24) / 2.2) * (1 - edad) ** .6 : (1 - edad) ** 2 * (azar(i, x.t % 997, floor(edad * 5)) > .72) * (d < 11);
    }
    cuadro(l, t, espejo) {
      const dt = this.antes === null ? 0 : lim(t - this.antes, 0, .25), cs = TEMAS[l.tema].map(rgb), f = ESTILOS[l.estilo], dura = .25 * 16 ** (l.dura / 100); this.antes = t; this.reloj += dt * .15 * 20 ** (l.vel / 100);
      let r = Array.from({ length: N }, (_, i) => f ? f(cs, i, this.reloj) : rgb(l.teclas?.[i] || NEGRO)); this.toques = this.toques.filter(x => x.fin === null || t - Math.max(x.fin, x.t) < dura);
      if (l.tocar !== 'nada') for (const x of this.toques) r = r.map((c, i) => une(c, x.c, this.toca(l, x, i, t))); r = r.map(c => por(c, l.brillo / 100));
      if (!espejo) { this.ajenas.clear(); return r; }
      r = r.map(c => por(c, FONDO)); for (const [q, x] of this.ajenas) if (x.fin !== null && t - x.fin >= SE_VA) this.ajenas.delete(q);
      for (const x of [...this.ajenas.values()].sort((a, b) => (a.fin === null) - (b.fin === null))) r[x.k] = une(r[x.k], x.c, x.fin === null ? 1 : 1 - Math.max(0, t - x.fin) / SE_VA); return r;
    }
  }
  const led = c => c.map(v => Math.round(lim(v) ** 2 * 255));
  function mensajes(cs) { // [[tecla, [r, g, b]]] -> SysEx, juntando las teclas del mismo color
    const g = new Map(), out = []; for (const [k, c] of cs) { const q = c.join(); g.has(q) ? g.get(q).ts.push(k) : g.set(q, { c, ts: [k] }); } let a = [], n = 0; const fin = () => { if (n) out.push([...CAB, 0x15, n, ...a, 0xF7]); a = []; n = 0; };
    for (const { c, ts } of g.values()) { const b = [...c.flatMap(v => [v >> 7, v & 127]), ts.length, ...ts]; if (n && CAB.length + 3 + a.length + b.length > TOPE) fin(); a.push(...b); n++; } fin(); return out;
  }

  /* ---------- teclados ---------- */
  let cfg = null, avisa = () => {}, acceso = null, nota = '', reloj = 0, vista = null; const T = new Map(), prueba = new Luz();
  const esPK = n => /party\s*key|popu|^bluetooth/i.test(n), RED = /session|sesi[oó]n|network|^red\b/i; // el iPad llama «Bluetooth» a los teclados y «Session 1» a su MIDI por wifi
  const usa = n => cfg.usar[n] ?? esPK(n), vivos = () => [...T.values()].filter(x => usa(x.name)), luzDe = n => (!cfg.igual && cfg.por[n]) || cfg.luz, ahora = () => performance.now() / 1000;
  const manda = (x, m) => { try { x.out.send(m); return true; } catch (e) { x.puestos = null; return false; } };
  const repite = () => { for (const x of T.values()) { x.puestos = null; x.veces = 0; } }; // se manda todo de nuevo
  const fabrica = x => { if (x.puestos) manda(x, FABRICA); x.puestos = null; };
  function lista() {
    const vis = {}, hay = new Set(); acceso.outputs.forEach(o => { if (o.state === 'disconnected' || RED.test(o.name)) return; vis[o.name] = (vis[o.name] || 0) + 1; const name = vis[o.name] > 1 ? `${o.name} (${vis[o.name]})` : o.name, y = T.get(name); hay.add(name);
      if (y && y.out.id === o.id) y.out = o; else T.set(name, { name, out: o, luz: new Luz(), puestos: null, veces: 0, toca: 0, ref: 0 }); });
    for (const n of [...T.keys()]) if (!hay.has(n)) T.delete(n); avisa();
  }
  async function enchufa(otra) { // la conexión es la misma que usan las notas (motor.js)
    if (!cfg?.on) return; if (!navigator.requestMIDIAccess) { nota = 'Este navegador no deja manejar los teclados. En el iPad, abre PLab con la app «Web MIDI Browser».'; return avisa(); }
    try { const a = await PLabMidi.pide(true, otra); nota = a.sysexEnabled === false ? 'Falta el permiso para las luces (lo llaman «SysEx»). Pulsa «Volver a conectar las luces» y acéptalo.' : ''; } catch (e) { nota = 'Falta el permiso para manejar los teclados. Actívalo y pulsa «Volver a conectar las luces».'; } avisa();
  }
  function paso() {
    if (!cfg?.on) return; acceso?._outputs?.forEach((o, i) => { if ('_index' in o) o._index = i; }); const t = ahora(), v = vivos(), espejo = cfg.espejo && v.length > 1;
    for (const x of T.values()) {
      if (!usa(x.name)) { fabrica(x); continue; } const cs = x.luz.cuadro(luzDe(x.name), t, espejo); x.cs = cs;
      if (!x.puestos || (x.veces < 3 && t >= x.toca)) { if (manda(x, MODO)) { x.puestos = new Map(); x.toca = t + 1.5 * ++x.veces; } continue; } // recién conectado puede perderse: se insiste. El primer cuadro va al siguiente paso
      x.puestos.delete(x.ref = (x.ref + 1) % N); // repaso continuo, por si se pierde algún mensaje
      const dif = (a, b) => a ? a.reduce((s, q, i) => s + Math.abs(q - b[i]), 0) : 999, cam = cs.map((c, i) => [i, led(c)]).map(([i, c]) => [i, c, dif(x.puestos.get(i), c)]).filter(q => q[2]).sort((a, b) => b[2] - a[2]).slice(0, TANDA);
      for (const m of mensajes(cam)) if (!manda(x, m)) break; if (x.puestos) for (const [i, c] of cam) x.puestos.set(i, c);
    }
    if (vista?.isConnected) { const x = T.get(vista._de) || v[0], cs = x?.cs && usa(x.name) ? x.cs : prueba.cuadro(luzDe(vista._de), t, false); [...vista.children].forEach((e, i) => e.style.setProperty('--c', hexa(cs[i]))); }
  }
  function pon() { clearInterval(reloj); reloj = 0; if (cfg.on) { enchufa(); reloj = setInterval(paso, CUADRO); } else for (const x of T.values()) fabrica(x); }
  function llega(name, st, n, v) { // una nota de un teclado
    const q = st & 0xF0; if (!cfg?.on || (q !== 0x90 && q !== 0x80)) return; const v1 = vivos(), x = T.has(name) ? T.get(name) : v1.length === 1 ? v1[0] : null; if (!x || !usa(x.name)) return; const on = q === 0x90 && v > 0, t = ahora(), L = x.luz;
    while (n < L.base) L.base -= 12; while (n >= L.base + N) L.base += 12; const k = n - L.base; L.nota(k, on, t, luzDe(x.name).color); // la base cambia si pulsan OCT en el teclado
    if (!cfg.espejo) return; const v2 = vivos(), c = rgb(JUGADOR[v2.indexOf(x) % JUGADOR.length]); for (const y of v2) if (y !== x) { const id = name + n, a = y.luz.ajenas.get(id); if (on) y.luz.ajenas.set(id, { k, c, fin: null }); else if (a && a.fin === null) a.fin = t; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) repite(); });
  addEventListener('pagehide', () => { for (const x of T.values()) fabrica(x); });

  /* ---------- Ajustes ---------- */
  const N_EST = { degradado: 'Degradado', ola: 'Ola', ciclo: 'Todo a la vez', respirar: 'Respirar', aurora: 'Aurora', fuego: 'Fuego', cometas: 'Cometas', barrido: 'Vaivén', destellos: 'Destellos', discoteca: 'Discoteca', latido: 'Latido', notas: 'Por notas', octavas: 'Por octavas', piano: 'Blancas y negras', pintado: 'Pintado a mano', apagado: 'Apagado' };
  const N_TOC = { nada: 'Nada', huella: 'Huella', halo: 'Halo', onda: 'Onda', octavas: 'Octavas', chispas: 'Chispas' }, QUIETOS = ['degradado', 'notas', 'octavas', 'piano', 'pintado', 'apagado'];
  const PINTURAS = ['#ff0000', '#ff7a00', '#ffd000', '#30ff00', '#00ffd0', '#00a2ff', '#0022ff', '#8a00ff', '#ff00c8', '#ffffff', NEGRO]; let pintura = PINTURAS[0], para = '';
  const el = (t, p = {}, ...h) => { const e = document.createElement(t); for (const k in p) k === 'class' ? e.className = p[k] : k in e || k.startsWith('on') ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...h.filter(x => x != null)); return e; };
  function panel(guarda, repinta) {
    const ya = () => { guarda(); repinta(); }, campo = (t, ...h) => el('div', { class: 'campo' }, el('span', {}, t), ...h), lis = (o, v, f, n) => el('select', { 'aria-label': n, onchange: e => { f(e.target.value); ya(); } }, ...Object.entries(o).map(([k, t]) => el('option', { value: k, selected: k === v }, t)));
    const seg = (l, v, f) => el('div', { class: 'seg' }, ...l.map(([t, x]) => el('button', { 'aria-pressed': v === x, onclick: () => { f(x); ya(); } }, t))), v = cfg.on ? vivos() : [];
    const raiz = el('section', { class: 'luces' }, el('h3', {}, 'Luces de los PartyKeys'), seg([['De fábrica', false], ['Desde PLab', true]], cfg.on, x => { cfg.on = x; pon(); })); if (!cfg.on) return raiz;
    if (cfg.igual || !v.some(x => x.name === para)) para = v[0]?.name || ''; const L = luzDe(para), barra = (t, k, a) => campo(t, el('input', { type: 'range', min: a, max: 100, value: L[k], style: `--p:${(L[k] - a) / (100 - a) * 100}%`, 'aria-label': t, oninput: e => { L[k] = +e.target.value; e.target.style.setProperty('--p', (L[k] - a) / (100 - a) * 100 + '%'); guarda(); } }));
    raiz.append(el('p', { class: nota ? 'ojo' : '' }, nota || (v.length ? 'Encendidas en ' + v.map(x => x.name).join(' y ') + '.' : T.size ? 'No veo ningún PartyKeys. Si es uno de estos, márcalo.' : 'Conecta un teclado para ver las luces en él. Mientras, las ves aquí.')));
    raiz.append(el('button', { class: 'btn', onclick: () => { repite(); enchufa(true); } }, 'Volver a conectar las luces'));
    if (T.size) raiz.append(el('div', { class: 'marcas' }, ...[...T.keys()].map(n => el('label', {}, el('input', { type: 'checkbox', checked: usa(n), onchange: e => { cfg.usar[n] = e.target.checked; ya(); } }), n))));
    if (v.length > 1) { raiz.append(campo('Cada teclado', seg([['Iguales', true], ['Por separado', false]], cfg.igual, x => { cfg.igual = x; if (!x) for (const y of v) cfg.por[y.name] ||= JSON.parse(JSON.stringify(cfg.luz)); })), el('label', {}, el('input', { type: 'checkbox', checked: cfg.espejo, onchange: e => { cfg.espejo = e.target.checked; ya(); } }), 'Lo que tocas en uno se ilumina en el otro'));
      if (!cfg.igual) raiz.append(seg(v.map(x => [x.name, x.name]), para, x => para = x)); }
    vista = el('div', { class: 'teclas', role: 'img', 'aria-label': 'Así se ven las luces. Toca una tecla para pintarla' }, ...Array.from({ length: N }, (_, i) => el('i', { class: NEGRAS.includes(i % 12) ? 'n' : '' }))); vista._de = para;
    let b = 0; [...vista.children].forEach((e, i) => { const n = NEGRAS.includes(i % 12), w = 100 / 21; e.style.left = (n ? b - .3 : b) * w + '%'; e.style.width = w * (n ? .6 : 1) + '%'; if (!n) b++; });
    const pinta = e => { const q = document.elementFromPoint(e.clientX, e.clientY), i = [...vista.children].indexOf(q); if (i < 0) return; if (L.estilo !== 'pintado') { L.teclas ||= Array(N).fill(NEGRO); L.estilo = 'pintado'; raiz.querySelector('.efecto').value = 'pintado'; } L.teclas ||= Array(N).fill(NEGRO); L.teclas[i] = pintura; guarda(); };
    vista.onpointerdown = e => { vista.setPointerCapture(e.pointerId); pinta(e); }; vista.onpointermove = e => { if (vista.hasPointerCapture(e.pointerId)) pinta(e); }; vista.onpointerup = vista.onpointercancel = e => { vista.releasePointerCapture?.(e.pointerId); ya(); };
    const ef = lis(N_EST, L.estilo, x => L.estilo = x, 'Efecto'); ef.classList.add('efecto');
    raiz.append(vista, campo('Pintar tecla a tecla', el('div', { class: 'pinturas' }, ...PINTURAS.map(c => el('button', { style: 'background:' + c, class: c === NEGRO ? 'goma' : '', title: c === NEGRO ? 'Borrar' : 'Pintar con este color', 'aria-label': c === NEGRO ? 'Borrar' : 'Color ' + c, 'aria-pressed': c === pintura, onclick: () => { pintura = c; repinta(); } })))), campo('Efecto', ef));
    if (!['pintado', 'apagado'].includes(L.estilo)) raiz.append(campo('Colores', el('div', { class: 'temas' }, ...Object.entries(TEMAS).map(([n, cs]) => el('button', { 'aria-pressed': n === L.tema, onclick: () => { L.tema = n; ya(); } }, el('i', { style: `background:${cs.length > 1 ? `linear-gradient(90deg,${cs})` : cs[0]}` }), n)))));
    if (!QUIETOS.includes(L.estilo)) raiz.append(barra('Velocidad', 'vel', 0)); raiz.append(barra('Brillo', 'brillo', 20), campo('Al tocar', lis(N_TOC, L.tocar, x => L.tocar = x, 'Al tocar')));
    if (L.tocar !== 'nada') raiz.append(campo('Color al tocar', el('input', { type: 'color', value: L.color, 'aria-label': 'Color al tocar', onchange: e => { L.color = e.target.value; guarda(); } })), barra('Lo que dura', 'dura', 0)); return raiz;
  }
  function inicia(S, f) { const c = S.luces && typeof S.luces === 'object' ? S.luces : {}; cfg = S.luces = { on: !!c.on, igual: c.igual !== false, espejo: !!c.espejo, usar: { ...c.usar }, luz: limpia(c.luz), por: Object.fromEntries(Object.entries(c.por || {}).map(([k, l]) => [k, limpia(l)])) }; avisa = f; window.PLabMidi?.oye(a => { acceso = a; lista(); }); if (cfg.on) pon(); }
  window.PLabLuces = { inicia, llega, quiere: () => !!cfg?.on, panel, _: { Luz, ESTILOS, TEMAS, mensajes, led, BASE, T, paso } };
})();
