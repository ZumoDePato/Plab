/* PLab · interfaz. Guarda el estado, dibuja y manda órdenes al motor. El sonido no pasa por aquí. */
const $ = s => document.querySelector(s), el = (t, p = {}, ...h) => { const e = document.createElement(t); for (const k in p) k === 'class' ? e.className = p[k] : k.startsWith('on') ? e[k] = p[k] : k in e && k !== 'list' ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...h.filter(x => x != null)); return e; };
const ic = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'i'); s.innerHTML = `<use href="#i-${n}"/>`; return s; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), NOMBRE = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], nota = n => NOMBRE[n % 12] + (Math.floor(n / 12) - 1);
const { L: FAB, FX, DEF, SETS, CATS } = SONIDOS, INI = plab.inicio(), CH = 8, KLO = 21, KHI = 108; let VLO = KLO, VHI = KHI; // VLO-VHI: teclas que se ven
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ---------- estado ---------- */
const MEZ = { on: 1, vol: .75, pan: 0, solo: 0, lo: 0, hi: 127, trans: 0, vsens: 1 };
let S = { v: 2, ch: [], sel: 0, g: { master: .8, boost: 12, revSize: 2.4, revTone: .5, tempo: 100, metro: 0, poly: 96 }, out: 'default', excl: 0, safety: 1, favs: [], mios: [], sets: [], set: '', loop: 1, oct: 60 };
const sonido = id => SONIDOS.byId[id] || S.mios.find(x => x.id === id), hueco = () => { for (let i = 0; i < CH; i++) if (!S.ch[i]) return i; return -1; };
const canal = (id, m = {}) => { const s = sonido(id); return { s: id, p: { ...s.p }, m: { ...MEZ, ...m }, in: '*' }; };
let devs = { outs: [], midi: [] }, audio = null, lat = 0, cpu = 0, cortes = 0, extra = 0, aprende = -1, filtro = { cat: CATS[0], q: '' }, listo = false;

const cola = []; let volcando = false;
const cmd = (...l) => { cola.push(...l); if (!volcando) { volcando = true; queueMicrotask(() => { volcando = false; plab.cmd(cola.splice(0)); }); } };
const num = v => (+v).toFixed(5).replace(/\.?0+$/, '') || '0';
const pm = (i, k, v) => cmd(`p ${i} ${k} ${num(v)}`);
const texto = () => JSON.stringify(S, (k, v) => k === 'cg' ? undefined : v); let tG = 0; const guarda = () => { clearTimeout(tG); tG = setTimeout(() => plab.guardar(texto()), 500); };
addEventListener('beforeunload', () => plab.guardarYa(texto()));

function mandaCanal(i, carga = true) {
  const c = S.ch[i]; if (!c) { cmd(`p ${i} on 0`, `load ${i} none`); return; }
  const s = sonido(c.s); if (carga) cmd(`load ${i} ${s.eng}${s.pack ? ' ' + INI.bancos + '\\' + s.pack + '.plab' : ''}`);
  for (const k in c.p) pm(i, k, c.p[k]); for (const k in c.m) pm(i, k, c.m[k]); pm(i, 'gain', s.gain ?? 1); entrada(i);
}
const entrada = i => { const c = S.ch[i]; if (c) cmd(`in ${i} ${c.in === '*' ? '*' : [c.in === '-' ? '' : c.in, i === S.sel || c.in === '-' ? '@' : ''].filter(Boolean).join('|') || '-'}`); };
function mandaTodo() {
  for (let i = 0; i < CH; i++) mandaCanal(i); for (const k in S.g) cmd(`g ${k} ${num(S.g[k])}`);
  cmd(`excl ${S.excl}`, `safety ${S.safety}`, `out ${S.out}`, `seq loop ${S.loop}`, 'devs');
}

/* ---------- acciones ---------- */
function elige(id) { // un clic en la lista: ese sonido pasa a la pista elegida
  const i = S.sel, viejo = S.ch[i]; if (viejo) { viejo.s = id; viejo.p = { ...sonido(id).p }; viejo.m.on = 1; } else { S.ch[i] = canal(id); }
  mandaCanal(i); S.set = ''; pinta(); guarda();
}
function anade() { const i = hueco(); if (i < 0) return aviso('Ya hay 8 sonidos. Quita uno para añadir otro.'); selecciona(i, true); $('#q').focus(); }
function selecciona(i, vacio) { if (!S.ch[i] && !vacio) return; const a = S.sel; S.sel = i; entrada(a); entrada(i); pinta(); guarda(); }
function quita(i) { const c = S.ch[i]; S.ch[i] = null; mandaCanal(i); const q = S.ch.findIndex(Boolean); if (S.sel === i && q >= 0) S.sel = q; S.set = ''; pinta(); guarda(); aviso('Sonido quitado', 'Deshacer', () => { S.ch[i] = c; S.sel = i; mandaCanal(i); pinta(); guarda(); }); }
function mezcla(i, k, v) { S.ch[i].m[k] = v; pm(i, k, v); guarda(); }
function ponConjunto(x) {
  S.ch = Array(CH).fill(null); (x.full || x.ch.map(c => { const { s, ...m } = c; return canal(s, m); })).forEach((c, i) => { if (c && sonido(c.s)) S.ch[i] = JSON.parse(JSON.stringify(c)); });
  S.sel = Math.max(0, S.ch.findIndex(Boolean)); S.set = x.name; for (let i = 0; i < CH; i++) mandaCanal(i); pinta(); guarda();
}
let tA = 0; function aviso(t, b, f) { const a = $('#aviso'); a.replaceChildren(t, ...(b ? [el('button', { onclick: () => { a.classList.remove('si'); f(); } }, b)] : [])); a.classList.add('si'); clearTimeout(tA); tA = setTimeout(() => a.classList.remove('si'), 5000); }

/* ---------- lista de sonidos ---------- */
function pintaCats() { const c = ['Favoritos', ...CATS, ...(S.mios.length ? ['Míos'] : [])]; $('#cats').replaceChildren(...c.map(n => el('button', { role: 'tab', 'aria-selected': !filtro.q && filtro.cat === n, onclick: () => { filtro.cat = n; filtro.q = $('#q').value = ''; pintaCats(); pintaLista(true); } }, n))); }
function pintaLista(arriba) {
  const q = norm(filtro.q).split(/\s+/).filter(Boolean), todos = [...S.mios, ...FAB], cur = S.ch[S.sel]?.s;
  const l = q.length ? todos.filter(s => q.every(w => norm(s.name + ' ' + s.desc + ' ' + s.cat).includes(w))) : filtro.cat === 'Favoritos' ? todos.filter(s => S.favs.includes(s.id)) : filtro.cat === 'Míos' ? S.mios : FAB.filter(s => s.cat === filtro.cat);
  const h = []; let g = ''; for (const s of l) { if (q.length || filtro.cat === 'Favoritos') if (s.cat !== g) h.push(el('h3', {}, g = s.cat)); const f = S.favs.includes(s.id);
    h.push(el('div', { class: 'son' + (s.id === cur ? ' si' : '') }, el('button', { onclick: () => elige(s.id) }, el('b', {}, s.name), el('small', {}, s.desc)),
      el('button', { class: 'fav' + (f ? ' si' : ''), title: f ? 'Quitar de favoritos' : 'Añadir a favoritos', onclick: () => { S.favs = f ? S.favs.filter(x => x !== s.id) : [...S.favs, s.id]; guarda(); pintaLista(); } }, ic('estrella')))); }
  if (!l.length) h.push(el('div', { class: 'vacio' }, q.length ? `No hay ningún sonido con «${filtro.q}».` : 'Marca la estrella de un sonido para tenerlo aquí.'));
  const r = $('#res'), y = r.scrollTop; r.replaceChildren(...h); r.scrollTop = arriba ? 0 : y;
}
$('#q').oninput = e => { filtro.q = e.target.value.trim(); pintaCats(); pintaLista(true); };
$('#q').onkeydown = e => { if (e.key === 'Escape') { filtro.q = e.target.value = ''; e.target.blur(); pintaCats(); pintaLista(true); } if (e.key === 'Enter') $('#res .son button')?.click(); };

/* ---------- mandos ---------- */
const arrastra = (n, ini, mueve, fin) => n.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); n.focus?.(); n.setPointerCapture(e.pointerId); const d = ini(e); const m = q => mueve(q, d, e); const f = () => { n.removeEventListener('pointermove', m); n.removeEventListener('pointerup', f); n.removeEventListener('pointercancel', f); fin?.(); }; n.addEventListener('pointermove', m); n.addEventListener('pointerup', f); n.addEventListener('pointercancel', f); });
const WEB = !!INI.web, pct = v => Math.round(v * 100) + ' %', seg = v => v < .995 ? Math.round(v * 1000) + ' ms' : v.toFixed(1).replace('.', ',') + ' s', hz = v => v < 1000 ? Math.round(v) + ' Hz' : (v / 1000).toFixed(1).replace('.', ',') + ' kHz', hzl = v => v.toFixed(v < 10 ? 1 : 0).replace('.', ',') + ' Hz';
const arco = (a, b) => { const p = t => { const r = (t * 270 - 225) * Math.PI / 180; return [26 + 22 * Math.cos(r), 26 + 22 * Math.sin(r)]; }, [x, y] = p(a), [z, w] = p(b); return `M${x.toFixed(2)} ${y.toFixed(2)}A22 22 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${z.toFixed(2)} ${w.toFixed(2)}`; };
function mando({ n, min = 0, max = 1, f = pct, log, ent }, get, set, def) {
  const aT = v => log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min), deT = t => { let v = log ? min * (max / min) ** t : min + (max - min) * t; return ent ? Math.round(v) : v; }, bi = min < 0;
  const k = el('div', { class: 'k', tabIndex: 0, role: 'slider', 'aria-label': n, title: 'Arrastra arriba o abajo. Doble clic: valor original' }); k.innerHTML = '<svg viewBox="0 0 52 52"><path class="pi"/><path class="va"/><circle cx="26" cy="26" r="15"/><line/></svg><b></b><i></i>'; k.querySelector('.pi').setAttribute('d', arco(0, 1)); k.querySelector('b').textContent = n;
  const dib = () => { const v = get(), t = clamp(aT(v), 0, 1), r = (t * 270 - 225) * Math.PI / 180, z = bi ? .5 : 0; k.querySelector('.va').setAttribute('d', arco(Math.min(t, z), Math.max(t, z + .0001))); k.classList.toggle('cero', Math.abs(t - z) < .004); const l = k.querySelector('line'); l.setAttribute('x1', 26 + 6 * Math.cos(r)); l.setAttribute('y1', 26 + 6 * Math.sin(r)); l.setAttribute('x2', 26 + 12 * Math.cos(r)); l.setAttribute('y2', 26 + 12 * Math.sin(r)); k.querySelector('i').textContent = f(v); k.setAttribute('aria-valuetext', f(v)); k.setAttribute('aria-valuenow', v); };
  const pon = t => { const v = deT(clamp(t, 0, 1)); set(v); dib(); };
  arrastra(k, e => { k.classList.add('mueve'); return { y: e.clientY, t: clamp(aT(get()), 0, 1) }; }, (e, d) => { const dy = (d.y - e.clientY) / (e.shiftKey ? 900 : 190); d.t = clamp(d.t + dy, 0, 1); d.y = e.clientY; pon(d.t); }, () => k.classList.remove('mueve'));
  k.ondblclick = () => { set(def); dib(); }; k.addEventListener('wheel', e => { if (document.activeElement !== k) return; e.preventDefault(); e.stopPropagation(); pon(aT(get()) - Math.sign(e.deltaY) * (ent ? 1 / (max - min) : .025)); }, { passive: false });
  k.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pon(aT(get()) + d * (ent ? 1 / (max - min) : .02)); } }; dib(); return k;
}
const ONDAS = ['Sierra', 'Cuadrada', 'Pulso', 'Triángulo', 'Órgano', 'Cristal', 'Lengüeta', 'Coro', 'Campana', 'Digital'];
const T = { // mandos por motor, de lo más útil a lo más fino
  sampler: [['bright', { n: 'Brillo' }], ['dyn', { n: 'Dinámica', min: 4, max: 40, f: v => Math.round(v) + ' dB' }], ['attack', { n: 'Ataque', min: .001, max: 3, log: 1, f: seg }], ['release', { n: 'Relajación', min: .03, max: 6, log: 1, f: seg }]],
  synth: [],
  fm: [['bright', { n: 'Brillo' }], ['index', { n: 'Metal', max: 2 }], ['bark', { n: 'Mordiente' }], ['tine', { n: 'Ataque met.' }], ['decay', { n: 'Duración', min: .2, max: 3, f: v => 'x' + v.toFixed(1).replace('.', ',') }], ['release', { n: 'Relajación', min: .03, max: 6, log: 1, f: seg }]],
  organ: [['click', { n: 'Clic' }], ['perc', { n: 'Percusión' }], ['attack', { n: 'Ataque', min: .001, max: 1, log: 1, f: seg }], ['release', { n: 'Relajación', min: .03, max: 3, log: 1, f: seg }]],
};
const SY = [ // el sinte va por secciones
  ['Filtro', [['cutoff', { n: 'Corte', min: 60, max: 16000, log: 1, f: hz }], ['res', { n: 'Resonancia' }], ['env', { n: 'Envolvente' }], ['motion', { n: 'Movimiento' }], ['lfoRate', { n: 'Velocidad', min: .05, max: 12, log: 1, f: hzl }]]],
  ['Volumen en el tiempo', [['attack', { n: 'Ataque', min: .001, max: 5, log: 1, f: seg }], ['decay', { n: 'Caída', min: .03, max: 6, log: 1, f: seg }], ['sustain', { n: 'Sostenido' }], ['release', { n: 'Relajación', min: .03, max: 6, log: 1, f: seg }]]],
  ['Ondas', [['tabA', { n: 'Onda A', max: 9, ent: 1, f: v => ONDAS[v] }], ['tabB', { n: 'Onda B', max: 9, ent: 1, f: v => ONDAS[v] }], ['morph', { n: 'Mezcla A-B' }], ['sub', { n: 'Subgrave' }], ['noise', { n: 'Soplo' }]]],
  ['Voces', [['unison', { n: 'Unísono', min: 1, max: 7, ent: 1, f: v => v + (v > 1 ? ' voces' : ' voz') }], ['detune', { n: 'Desafinar', max: 50, f: v => Math.round(v) + ' cents' }], ['width', { n: 'Anchura' }], ['glide', { n: 'Portamento', max: .5, f: seg }]]],
];
const EF = [['drive', { n: 'Saturación' }], ['chorus', { n: 'Coro' }], ['phaser', { n: 'Phaser' }], ['trem', { n: 'Trémolo' }], ['tremRate', { n: 'Vel. trémolo', min: .5, max: 12, log: 1, f: hzl }]], ES = [['rev', { n: 'Reverb' }], ['dly', { n: 'Eco' }], ['dlyTime', { n: 'Tiempo eco', min: .04, max: 1.5, log: 1, f: seg }], ['dlyFb', { n: 'Repeticiones', max: .85 }]];
const rango = (o, p, v, f) => { const r = el('input', { type: 'range', min: o[0], max: o[1], step: .005, ...p }); const q = () => r.style.setProperty('--p', (r.value - o[0]) / (o[1] - o[0]) * 100 + '%'); r.value = v; q(); r.oninput = () => { q(); f(+r.value); }; r.ondblclick = () => { r.value = p.def; q(); f(p.def); }; return r; };

/* ---------- detalle ---------- */
let eqDib = null;
function pintaDetalle() {
  const D = $('#detalle'), i = S.sel, c = S.ch[i]; eqDib = null; if (!c) { D.replaceChildren(el('div', { class: 'inicio' }, el('h1', {}, 'Elige un sonido de la lista'), 'Se carga en la pista nueva y ya puedes tocarlo. Puedes tener hasta 8 a la vez, cada uno con su teclado.')); return; }
  const s = sonido(c.s), y = D.scrollTop, set = k => v => { c.p[k] = v; pm(i, k, v); guarda(); }, kn = l => el('div', { class: 'kn' }, ...l.map(([k, o]) => mando(o, () => c.p[k], set(k), s.p[k])));
  const mio = S.mios.includes(s), nombres = devs.midi.map(d => d.name), op = (v, t) => el('option', { value: v, selected: c.in === v }, t);
  const sel = el('select', { onchange: e => { c.in = e.target.value; entrada(i); pintaPistas(); guarda(); } }, op('*', 'Todos los teclados'), ...nombres.map(n => op(n, n)), ...(!['*', '-'].includes(c.in) && !nombres.includes(c.in) ? [op(c.in, c.in + ' (desconectado)')] : []), op('-', 'Solo la pantalla'));
  const zv = c.m.lo <= KLO && c.m.hi >= KHI ? 'todo' : c.m.lo <= KLO ? 'izq' : c.m.hi >= KHI ? 'der' : 'med', zona = (lo, hi) => { mezcla(i, 'lo', lo); mezcla(i, 'hi', hi); pintaDetalle(); pintaPistas(); pintaZona(); };
  const zs = el('div', { class: 'seg' }, ...[['todo', 'Todo', 0, 127], ['izq', 'Mano izquierda', 0, 59], ['der', 'Mano derecha', 60, 127]].map(([k, t, a, b]) => el('button', { 'aria-pressed': zv === k, onclick: () => zona(a, b) }, t)));
  const paso = (k, d, f, a, b) => { const o = el('output', {}, f(c.m[k])); const g = n => { mezcla(i, k, clamp(c.m[k] + n, a, b)); o.textContent = f(c.m[k]); }; return el('div', { class: 'paso' }, el('button', { onclick: () => g(-d), 'aria-label': 'Bajar' }, '−'), o, el('button', { onclick: () => g(d), 'aria-label': 'Subir' }, '+')); };
  const sg = n => (n > 0 ? '+' : '') + n, campo = (t, ...h) => el('div', { class: 'campo' }, el('span', {}, t), el('div', { class: 'fila' }, ...h));
  const cv = el('canvas', { id: 'eq' }), bl = (t, cl, x, sub) => el('section', { class: 'blo ' + cl }, el('h2', {}, t, typeof sub === 'string' ? el('small', {}, sub) : sub), x);
  const org = s.eng === 'organ' && el('div', { class: 'tir' }, ...["16'", "5⅓'", "8'", "4'", "2⅔'", "2'", "1⅗'", "1⅓'", "1'"].map((t, n) => { const k = 'd' + (n + 1), b = el('i'), q = el('small', {}, String(c.p[k])), pon = v => { set(k)(v); q.textContent = v; b.style.setProperty('--n', v / 8 * .9); }, r = el('div', { class: 'ti', tabIndex: 0, role: 'slider', 'aria-label': 'Tirador ' + t, onkeydown: e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pon(clamp(c.p[k] + d, 0, 8)); } } }, el('div', { class: 'c' }, b), q, el('small', {}, t)); pon(c.p[k]); arrastra(r, e => ({ y: e.clientY, v: c.p[k] }), (e, d) => pon(clamp(Math.round(d.v + (e.clientY - d.y) / 12), 0, 8))); return r; }));
  const giro = s.eng === 'organ' && el('div', { class: 'seg' }, ...[['Parado', 0, 0], ['Lento', .9, 0], ['Rápido', .9, 1]].map(([t, a, b]) => el('button', { 'aria-pressed': a ? c.p.rotary > 0 && !!c.p.rotaryFast === !!b : !c.p.rotary, onclick: () => { set('rotary')(a); set('rotaryFast')(b); pintaDetalle(); } }, t)));
  const mono = s.eng === 'synth' && el('div', { class: 'seg' }, ...[['Acordes', 0], ['Una nota', 1]].map(([t, v]) => el('button', { 'aria-pressed': !!c.p.mono === !!v, onclick: () => { set('mono')(v); pintaDetalle(); } }, t)));
  D.replaceChildren(
    el('div', { class: 'cab' }, el('div', {}, el('h1', {}, s.name), el('p', {}, s.desc)), el('div', { class: 'acc' },
      el('button', { class: 'btn', onclick: e => menuGuardar(e.currentTarget, i) }, ic('guardar'), 'Guardar como mío'), mio ? el('button', { class: 'btn', onclick: () => borraMio(s) }, 'Borrar de Míos') : null, el('button', { class: 'btn', onclick: () => { c.p = { ...s.p }; mandaCanal(i, false); pintaDetalle(); guarda(); } }, 'Restablecer'))),
    el('div', { class: 'toca' }, campo('Se toca con', sel, el('button', { class: 'btn' + (aprende === i ? ' si' : ''), id: 'bApr', title: 'Pulsa aquí y luego una tecla del teclado que quieras usar', onclick: () => { aprende = aprende === i ? -1 : i; pintaDetalle(); } }, aprende === i ? 'Toca una tecla…' : 'Asignar tocando')),
      campo(`Zona: ${nota(Math.max(KLO, c.m.lo))} a ${nota(Math.min(KHI, c.m.hi))}`, zs), campo('Octava', paso('trans', 12, v => sg(Math.round(v / 12)), -36, 36)), campo('Respuesta a la fuerza', el('div', { class: 'seg' }, ...[['Fija', 0], ['Suave', .6], ['Normal', 1]].map(([t, v]) => el('button', { 'aria-pressed': c.m.vsens === v, onclick: () => { mezcla(i, 'vsens', v); pintaDetalle(); } }, t))))),
    el('div', { class: 'zonas' }, org ? bl('Tiradores', '', org) : null, org ? bl('Altavoz giratorio', '', giro) : null, ...(mono ? SY.map(([t, l]) => bl(t, '', kn(l), t === 'Voces' ? mono : null)) : [bl('Sonido', '', kn(T[s.eng]))]), bl('Ecualizador', '', cv, 'arrastra los puntos'), bl('Carácter', '', kn(EF)), bl('Espacio', '', el('div', { class: 'kn' }, ...kn(ES).childNodes, mando({ n: 'Sala', min: .4, max: 10, log: 1, f: seg }, () => S.g.revSize, v => gl('revSize', v), 2.4), mando({ n: 'Claridad' }, () => S.g.revTone, v => gl('revTone', v), .5)), 'la sala es común a todos')));
  D.scrollTop = y; montaEq(cv, c, s, set);
}
const gl = (k, v) => { S.g[k] = v; cmd(`g ${k} ${num(v)}`); guarda(); };
function borraMio(s) { const u = S.ch.map(c => c && c.s === s.id); S.mios = S.mios.filter(x => x !== s); S.favs = S.favs.filter(x => x !== s.id); const b = SONIDOS.byId[s.base] || FAB[0]; S.ch.forEach((c, i) => { if (u[i]) c.s = b.id; }); for (const x of S.sets) x.full = x.full.map(c => c && c.s === s.id ? { ...c, s: b.id } : c); pintaCats(); if (filtro.cat === 'Míos' && !S.mios.length) filtro.cat = CATS[0]; pinta(); guarda(); aviso('Sonido borrado de Míos'); }

/* ecualizador: curva real de los filtros del motor + espectro de lo que suena */
let esp = Array(40).fill(0);
function montaEq(cv, c, s, set) {
  const B = [['eqL', 120, 'Graves'], ['eqM', 1000, 'Medios'], ['eqH', 6000, 'Agudos']], g = cv.getContext('2d'), F0 = 40, F1 = 16000, xf = (f, w) => Math.log(f / F0) / Math.log(F1 / F0) * w, yd = (d, h) => h / 2 - d / 15 * (h / 2 - 22); let W = 0, H = 0, act = -1;
  const mag = (b, a, f) => { const w = 2 * Math.PI * f / 48000, r = (x, y, z) => { const re = x + y * Math.cos(w) + z * Math.cos(2 * w), im = y * Math.sin(w) + z * Math.sin(2 * w); return re * re + im * im; }; return 10 * Math.log10(r(...b) / r(...a)); };
  const fil = () => B.map(([k, f], n) => { const A = 10 ** (c.p[k] / 40), w = 2 * Math.PI * f / 48000, co = Math.cos(w); if (n === 1) { const al = Math.sin(w) / 1.4; return [[1 + al * A, -2 * co, 1 - al * A], [1 + al / A, -2 * co, 1 - al / A]]; } const q = 2 * Math.sqrt(A) * Math.sin(w) / 2 * Math.SQRT2, z = n ? -1 : 1; return [[A * (A + 1 - z * (A - 1) * co + q), z * 2 * A * (A - 1 - z * (A + 1) * co), A * (A + 1 - z * (A - 1) * co - q)], [A + 1 + z * (A - 1) * co + q, -z * 2 * (A - 1 + z * (A + 1) * co), A + 1 + z * (A - 1) * co - q]]; });
  eqDib = () => {
    const r = devicePixelRatio, w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } W = w; H = h; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = '#2a2e32'; g.lineWidth = 1; g.fillStyle = '#878f97'; g.font = '11px "Segoe UI Variable Text","Segoe UI"'; g.textAlign = 'center'; for (const f of [100, 1000, 10000]) { const x = Math.round(xf(f, w)) + .5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h - 18); g.stroke(); g.fillText(f < 1000 ? f + ' Hz' : f / 1000 + ' kHz', x, h - 5); } g.beginPath(); g.moveTo(0, h / 2 + .5); g.lineTo(w, h / 2 + .5); g.stroke();
    g.beginPath(); g.moveTo(0, h); esp.forEach((v, i) => g.lineTo((i + .5) / 40 * w, h - v / 99 * h * .85)); g.lineTo(w, h); g.closePath(); g.fillStyle = 'rgba(166,173,180,.16)'; g.fill();
    const fs = fil(); g.beginPath(); for (let x = 0; x <= w; x += 3) { const f = F0 * (F1 / F0) ** (x / w), y = yd(fs.reduce((a, [b, d]) => a + mag(b, d, f), 0), h); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#f0893b'; g.lineWidth = 2; g.stroke();
    B.forEach(([k, f, n], j) => { const x = xf(f, w), y = yd(c.p[k], h); g.beginPath(); g.arc(x, y, j === act ? 8 : 6.5, 0, 7); g.fillStyle = '#f0893b'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1a1c1e'; g.stroke(); g.fillStyle = '#eceef0'; g.fillText(`${n} ${c.p[k] > 0 ? '+' : ''}${c.p[k].toFixed(1).replace('.', ',')} dB`, x, y < 34 ? y + 24 : y - 14); });
  };
  const cerca = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left; return B.map(([, f], j) => [Math.abs(xf(f, r.width) - x), j]).sort((a, b) => a[0] - b[0])[0][1]; };
  arrastra(cv, e => { act = cerca(e); return { y: e.clientY, v: c.p[B[act][0]] }; }, (e, d) => { set(B[act][0])(clamp(d.v + (d.y - e.clientY) / (H / 2 - 22) * 15, -15, 15)); eqDib?.(); }, () => { act = -1; eqDib?.(); }); cv.ondblclick = e => { set(B[cerca(e)][0])(0); eqDib?.(); }; cv.title = 'Doble clic en un punto para dejarlo a cero'; eqDib();
}

/* ---------- pistas ---------- */
const P = [];
function pintaPistas() {
  P.length = 0; const h = []; S.ch.forEach((c, i) => { if (!c) return; const s = sonido(c.s), luz = el('i', { class: 'luz' }), vu = el('div', { class: 'vu' }, el('i'), el('i')), tec = c.in === '*' ? 'Todos los teclados' : c.in === '-' ? 'Solo la pantalla' : c.in, z = c.m.lo <= KLO && c.m.hi >= KHI ? '' : ` · ${nota(Math.max(KLO, c.m.lo))}–${nota(Math.min(KHI, c.m.hi))}`;
    const d = el('div', { class: 'pi' + (i === S.sel ? ' sel' : '') + (c.m.on ? '' : ' off') }, el('div', { class: 'n' }, el('button', { class: 'nom', title: s.name, onclick: () => selecciona(i) }, s.name), el('button', { class: 'ico on' + (c.m.on ? ' si' : ''), title: `${c.m.on ? 'Apagar' : 'Encender'} (tecla ${i + 1})`, 'aria-pressed': !!c.m.on, onclick: () => enciende(i) }, ic('encender')), el('button', { class: 'ico', title: 'Quitar', onclick: () => quita(i) }, ic('cerrar'))),
      el('div', { class: 'd' }, luz, c.cg ? 'Cargando muestras…' : tec + z), el('div', { class: 'v' }, rango([0, 1], { def: .75, 'aria-label': 'Volumen de ' + s.name, title: 'Volumen' }, c.m.vol, v => mezcla(i, 'vol', v)), vu, el('button', { class: 'mini' + (c.m.solo ? ' si' : ''), title: 'Escuchar solo este', 'aria-pressed': !!c.m.solo, onclick: () => { mezcla(i, 'solo', c.m.solo ? 0 : 1); pintaPistas(); } }, 'S')));
    P.push({ i, luz, vu: [...vu.children], n: [0, 0] }); h.push(d); });
  if (hueco() >= 0) h.push(!S.ch[S.sel] ? el('div', { class: 'pi sel' }, el('div', { class: 'n' }, el('button', { class: 'nom' }, 'Pista nueva')), el('div', { class: 'd' }, 'Elige un sonido de la lista')) : el('button', { class: 'pi add', onclick: anade }, ic('mas'), 'Añadir sonido')); $('#pistas').replaceChildren(...h);
}
function enciende(i) { const c = S.ch[i]; if (!c) return; mezcla(i, 'on', c.m.on ? 0 : 1); pintaPistas(); }

/* ---------- teclado ---------- */
const NEG = [1, 3, 6, 8, 10], TE = {}, sonando = {}; let blancas = 0; const BX = {};
function teclas() { const kb = $('#kb'); for (const k in TE) { delete TE[k]; delete BX[k]; } kb.replaceChildren(); blancas = 0; for (let n = VLO; n <= VHI; n++) if (!NEG.includes(n % 12)) blancas++; let w = 0; for (let n = VLO; n <= VHI; n++) { const b = NEG.includes(n % 12), t = TE[n] = el('div', { class: 'te ' + (b ? 'ne' : 'bl') }); t.dataset.n = n; if (b) { t.style.left = (w - .31) / blancas * 100 + '%'; t.style.width = .62 / blancas * 100 + '%'; BX[n] = [w - .31, w + .31]; } else { BX[n] = [w, w + 1]; w++; if (n % 12 === 0) t.textContent = 'Do' + (n / 12 - 1); } kb.append(t); } }
teclas(); (function () { const kb = $('#kb');
  const act = new Map(), en = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.te'), vel = (e, t) => { const r = t.getBoundingClientRect(); return Math.round(clamp(40 + (e.clientY - r.top) / r.height * 80, 30, 120)); };
  kb.onpointerdown = e => { const t = en(e); if (!t) return; e.preventDefault(); kb.setPointerCapture(e.pointerId); act.set(e.pointerId, +t.dataset.n); toca(+t.dataset.n, vel(e, t)); };
  kb.onpointermove = e => { if (!act.has(e.pointerId)) return; const t = en(e); if (!t) return; const n = +t.dataset.n, a = act.get(e.pointerId); if (n !== a) { toca(a, 0); act.set(e.pointerId, n); toca(n, vel(e, t)); } }; kb.onpointerup = kb.onpointercancel = e => { if (act.has(e.pointerId)) { toca(act.get(e.pointerId), 0); act.delete(e.pointerId); } }; })();
const toca = (n, v) => plab.cmd([`n ${n} ${v}`]);
function luces() { for (let n = VLO; n <= VHI; n++) { const a = sonando[S.sel]?.has(n), b = !a && Object.keys(sonando).some(k => +k !== S.sel && sonando[k].has(n)), c = S.ch[S.sel], t = TE[n].classList; t.toggle('on', !!a); t.toggle('otra', b); t.toggle('fu', !a && !b && !!c && (n < c.m.lo || n > c.m.hi)); } }
function pintaZona() { const c = S.ch[S.sel], z = $('#zBar'); z.hidden = !c; if (!c) return luces(); const a = BX[clamp(c.m.lo, VLO, VHI)][0], b = BX[clamp(c.m.hi, VLO, VHI)][1]; z.style.left = a / blancas * 100 + '%'; z.style.width = (b - a) / blancas * 100 + '%'; luces(); }
document.querySelectorAll('#zBar i').forEach(h => { h.title = 'Arrastra para elegir qué teclas tocan este sonido'; arrastra(h, () => 0, e => { const c = S.ch[S.sel], r = $('#kb').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * blancas; let n = VLO; for (let k = VLO; k <= VHI; k++) if (!NEG.includes(k % 12) && BX[k][0] <= x) n = k; if (h.dataset.l === 'lo') { n = Math.min(n, Math.min(127, c.m.hi) - 4); mezcla(S.sel, 'lo', n <= KLO ? 0 : n); } else { n = Math.max(n, c.m.lo + 4); mezcla(S.sel, 'hi', n >= KHI ? 127 : n); } pintaZona(); }, () => { pintaDetalle(); pintaPistas(); }); });
const TK = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15 }, bajo = new Map();
const escribe = t => t.closest?.('input:not([type=range]),select,textarea');
addEventListener('keydown', e => { if (e.key === 'Escape') return cierra(); if (escribe(e.target) || e.ctrlKey || e.altKey || e.metaKey) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) plab.cmd(['ped 1']); return; } if (e.repeat) return; if (e.code in TK) { const n = S.oct + TK[e.code]; if (!bajo.has(e.code)) { bajo.set(e.code, n); toca(n, 92); } } else if (e.code === 'KeyZ' || e.code === 'KeyX') { S.oct = clamp(S.oct + (e.code === 'KeyZ' ? -12 : 12), 24, 96); octava(); guarda(); } else if (/^Digit[1-8]$/.test(e.code)) enciende(+e.code[5] - 1); });
addEventListener('keyup', e => { if (e.code === 'Space') { if (!escribe(e.target)) e.preventDefault(); plab.cmd(['ped 0']); } else if (bajo.has(e.code)) { toca(bajo.get(e.code), 0); bajo.delete(e.code); } }, true);
addEventListener('blur', () => { for (const n of bajo.values()) toca(n, 0); bajo.clear(); plab.cmd(['ped 0']); });
const octava = () => $('#octava').textContent = `Teclas del ordenador desde ${nota(S.oct)}`;

/* ---------- menús ---------- */
function abre(m, b) { const r = b.getBoundingClientRect(); m.hidden = false; m.style.top = r.bottom + 6 + 'px'; m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 14) + 'px'; m._b = b; }
function cierra() { $('#menu').hidden = $('#panel').hidden = true; if (aprende >= 0) { aprende = -1; pintaDetalle(); } }
addEventListener('pointerdown', e => { for (const m of [$('#menu'), $('#panel')]) if (!m.hidden && !m.contains(e.target) && !m._b?.contains(e.target)) m.hidden = true; }, true);
const formu = (ph, val, f) => { const n = el('input', { placeholder: ph, value: val, maxLength: 40, 'aria-label': ph }); return el('form', { onsubmit: e => { e.preventDefault(); if (n.value.trim()) f(n.value.trim()); } }, n, el('button', { class: 'btn prin' }, 'Guardar')); };
$('#bConj').onclick = e => { const m = $('#menu'); if (!m.hidden) return m.hidden = true; const fila = (x, b) => el('div', { class: 'op' }, el('button', { onclick: () => { ponConjunto(x); cierra(); } }, x.name), b ? el('button', { class: 'ico', title: 'Borrar', onclick: () => { S.sets = S.sets.filter(y => y !== x); guarda(); cierra(); aviso(`Conjunto «${x.name}» borrado`, 'Deshacer', () => { S.sets.push(x); guarda(); }); } }, ic('cerrar')) : null);
  m.replaceChildren(...(S.sets.length ? [el('h4', {}, 'Tus conjuntos'), ...S.sets.map(x => fila(x, 1))] : []), el('h4', {}, 'Para empezar'), ...SETS.map(x => fila(x)), formu('Nombre para guardar esto', '', n => { S.sets = S.sets.filter(x => x.name !== n); S.sets.push({ name: n, full: JSON.parse(JSON.stringify(S.ch)) }); S.set = n; guarda(); cierra(); pintaCab(); aviso(`Conjunto «${n}» guardado`); })); abre(m, e.currentTarget); };
function menuGuardar(b, i) { const m = $('#menu'), c = S.ch[i], s = sonido(c.s); m.replaceChildren(el('h4', {}, 'Guarda este sonido con tus ajustes'), formu('Nombre del sonido', S.mios.includes(s) ? s.name : s.name + ' mío', n => { const x = { id: 'mio-' + Date.now(), base: s.base || s.id, cat: 'Míos', name: n, desc: 'A partir de ' + (SONIDOS.byId[s.base || s.id]?.name || s.name), eng: s.eng, pack: s.pack, gain: s.gain, p: { ...c.p } }; const o = S.mios.find(y => y.name === n); if (o) Object.assign(o, x, { id: o.id }); else S.mios.push(x); c.s = o ? o.id : x.id; filtro.cat = 'Míos'; filtro.q = $('#q').value = ''; cierra(); pinta(); guarda(); aviso(`«${n}» guardado en Míos`); })); abre(m, b); m.querySelector('input').select(); }

function pintaPanel() {
  const p = $('#panel'), bt = /airpods|bluetooth|buds|wh-|wf-|jbl|headset|manos libres|hands-free/i.test(audio?.name || ''), tv = /hdmi|high definition audio\)|samsung|tv/i.test(audio?.name || '') && !/realtek/i.test(audio?.name || '');
  const segm = (l, v, f) => el('div', { class: 'seg' }, ...l.map(([t, x]) => el('button', { 'aria-pressed': v === x, onclick: () => { f(x); guarda(); pintaPanel(); } }, t))), campo = (t, ...h) => el('div', { class: 'campo' }, el('span', {}, t), ...h);
  p.replaceChildren(...[el('h2', {}, 'Ajustes', el('button', { class: 'ico', title: 'Cerrar', onclick: cierra }, ic('cerrar'))),
    campo('Salida de audio', el('select', { onchange: e => { S.out = e.target.value; cmd('out ' + S.out); guarda(); } }, el('option', { value: 'default', selected: S.out === 'default' }, 'La que use Windows'), ...devs.outs.map(o => el('option', { value: o.id, selected: o.id === S.out }, o.name)), ...(S.out !== 'default' && !devs.outs.some(o => o.id === S.out) ? [el('option', { value: S.out, selected: true }, 'Salida desconectada')] : [])),
      bt ? el('p', { class: 'ojo' }, 'Por Bluetooth el sonido llega unos 200 ms tarde y PLab no puede evitarlo. Para tocar usa cascos con cable; por Bluetooth, escucha lo grabado.') : tv ? el('p', { class: 'ojo' }, 'Las teles suelen añadir retraso propio. Si lo notas, prueba con cascos con cable o pon la tele en modo juego.') : null),
    WEB ? null : campo('Uso de la salida', segm([['Compartida', 0], ['Solo para PLab', 1]], S.excl, v => { S.excl = v; cmd('excl ' + v); }), el('p', {}, S.excl ? 'El menor retraso posible. Mientras PLab esté abierto, los demás programas no suenan por esta salida.' : 'Puedes oír a la vez otros programas. «Solo para PLab» baja el retraso todavía más.')),
    WEB ? null : campo('Margen contra cortes', segm([['Mínimo', 1], ['Medio', 2], ['Amplio', 4]], S.safety, v => { S.safety = v; extra = 0; cmd('safety ' + v); }), el('p', {}, 'Si oyes chasquidos, sube un punto. PLab también lo hace solo cuando detecta cortes.')),
    WEB ? null : campo('Notas a la vez', segm([['48', 48], ['96', 96], ['128', 128]], S.g.poly, v => gl('poly', v))),
    window.PLabLuces ? PLabLuces.panel(guarda, pintaPanel) : null, // solo en la web
    el('dl', {}, el('dt', {}, 'Sonando por'), el('dd', {}, audio ? audio.name : 'Sin salida'), el('dt', {}, 'Retraso de PLab'), el('dd', { id: 'pLat' }), ...(WEB ? [] : [el('dt', {}, 'Carga del motor'), el('dd', { id: 'pCpu' }), el('dt', {}, 'Cortes'), el('dd', { id: 'pXr' })]), ...devs.midi.flatMap(d => [el('dt', {}, d.name), el('dd', {}, d.busy ? 'Lo tiene abierto otro programa' : 'Conectado')]), ...(devs.midi.length ? [] : [el('dt', {}, 'Teclados MIDI'), el('dd', {}, 'Ninguno conectado')])),
    el('div', { class: 'fila' }, el('button', { class: 'btn', onclick: () => cmd('panic') }, 'Callar todas las notas'), WEB ? el('a', { class: 'btn', href: 'plab-clasico.html' }, 'Abrir la versión anterior') : el('button', { class: 'btn', onclick: () => plab.carpeta() }, 'Abrir grabaciones')),
    el('details', {}, el('summary', {}, 'Créditos de las muestras'), el('p', {}, 'Piano: Salamander Grand Piano, de Alexander Holm (CC BY 3.0). Rhodes: jRhodes3d, de Jeff Learman (CC BY 4.0). Wurlitzer, CP80 y Pianet: Greg Sullivan (CC BY 3.0). Bajo eléctrico: Fashionbass, de Karoryfer (CC0). Contrabajo: D. Smolken (CC0). Orquesta y láminas: VSCO 2 Community Edition, de Versilian Studios (CC0). Las muestras se han recortado, afinado y nivelado para PLab.')), devs.nota ? el('p', { class: 'ojo' }, devs.nota) : null].filter(Boolean)); datosPanel();
}
function datosPanel() { if ($('#panel').hidden || !$('#pLat')) return; $('#pLat').textContent = lat ? lat.toFixed(1).replace('.', ',') + ' ms' + (audio ? ` (${audio.mode})` : '') : '—'; if (WEB) return; $('#pCpu').textContent = Math.round(cpu) + ' %'; $('#pXr').textContent = cortes; }
const panel = e => { const p = $('#panel'); p._b = e.currentTarget; p.hidden = !p.hidden; if (!p.hidden) pintaPanel(); }; $('#bAjustes').onclick = $('#bSalida').onclick = panel;

/* ---------- cabecera ---------- */
let seqE = 0, nev = 0, wav = -1;
$('#bArm').classList.add('rojo'); $('#bWav').classList.add('rojo');
$('#bArm').onclick = () => cmd(seqE === 1 || seqE === 2 ? 'seq stop' : 'seq arm'); $('#bPlay').onclick = () => cmd(seqE === 3 ? 'seq stop' : 'seq play');
$('#bLoop').onclick = () => { S.loop = S.loop ? 0 : 1; cmd('seq loop ' + S.loop); pintaCab(); guarda(); };
$('#bMid').onclick = async () => { const p = await plab.exportarMidi(); if (p) cmd('seq export ' + p); };
$('#bWav').onclick = async () => { if (wav >= 0) cmd('wav stop'); else cmd('wav start ' + await plab.grabacion()); };
$('#bMet').onclick = () => { gl('metro', S.g.metro ? 0 : 1); pintaCab(); }; $('#tempo').onchange = e => { const v = clamp(+e.target.value || 100, 30, 260); e.target.value = v; gl('tempo', v); }; $('#tempo').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
const pintaMaster = () => { for (const [v, o, x, m, t] of [['#vGen', '#oGen', S.g.master, 1, Math.round(S.g.master * 100) + ' %'], ['#vPot', '#oPot', S.g.boost, 24, '+' + S.g.boost + ' dB']]) { $(v).value = x; $(v).style.setProperty('--p', x / m * 100 + '%'); $(o).textContent = t; } };
for (const [v, k, d] of [['#vGen', 'master', .8], ['#vPot', 'boost', 12]]) { $(v).oninput = e => { gl(k, +e.target.value); pintaMaster(); }; $(v).ondblclick = () => { gl(k, d); pintaMaster(); }; }
function pintaCab() { $('#conjNom').textContent = S.set || 'Conjunto sin guardar'; $('#bLoop').classList.toggle('si', !!S.loop); $('#bMet').classList.toggle('si', !!S.g.metro); $('#tempo').value = S.g.tempo; pintaMaster(); }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function transporte(m) {
  seqE = m.seq; nev = m.nev; const g = m.seq === 1 || m.seq === 2; $('#bArm').classList.toggle('si', g); $('#bArm span').textContent = g ? 'Parar' : 'Grabar notas'; $('#bPlay').disabled = !m.nev || g; $('#bMid').disabled = !m.nev || g; const u = $('#bPlay use'), h = m.seq === 3 ? '#i-stop' : '#i-play'; if (u.getAttribute('href') !== h) u.setAttribute('href', h);
  $('#tiempo').textContent = m.seq === 1 ? 'Empieza a tocar' : m.seq === 2 ? 'Grabando ' + mmss(m.pos) : m.seq === 3 ? mmss(m.pos) + ' / ' + mmss(m.len) : m.nev ? 'Grabado ' + mmss(m.len) : 'Sin grabación'; if (wav !== m.wav) { wav = m.wav; $('#bWav').classList.toggle('si', wav >= 0); $('#bWav span').textContent = wav >= 0 ? 'Parar ' + mmss(wav) : 'Grabar audio'; }
}

/* ---------- mensajes del motor ---------- */
const nivel = (e, v, a) => { const n = v ? clamp((20 * Math.log10(v / 1000) + 54) / 54, 0, 1) : 0, x = Math.max(n, a * .88); e.style.setProperty('--n', x.toFixed(3)); return x; };
const G = [0, 0], vg = [...$('#vuGen').children]; let ult = 0;
plab.onMotor(m => {
  if (m.t === 'm') {
    lat = m.lat; cpu = m.cpu; cortes = m.xr; for (const p of P) for (const k of [0, 1]) p.n[k] = nivel(p.vu[k], m.ch[p.i * 2 + k], p.n[k]); for (const k of [0, 1]) G[k] = nivel(vg[k], m.ms[k], G[k]);
    if (m.notes) { for (const k in m.notes) sonando[k] = new Set(m.notes[k]); luces(); } if (m.act.length) { const n = m.act.map(s => devs.midi.find(d => d.src === s)?.name); for (const p of P) { const c = S.ch[p.i]; if (c && (c.in === '*' || n.includes(c.in))) { p.luz.classList.add('ya'); clearTimeout(p.t); p.t = setTimeout(() => p.luz.classList.remove('ya'), 160); } }
      if (aprende >= 0 && n[0]) { const i = aprende; aprende = -1; S.ch[i].in = n[0]; entrada(i); pintaDetalle(); pintaPistas(); guarda(); aviso(`${sonido(S.ch[i].s).name} se toca ahora con ${n[0]}`); } }
    m.sp.forEach((v, i) => { esp[i] = Math.max(v, esp[i] * .86); }); eqDib?.(); transporte(m); $('#voces').textContent = m.v === 1 ? '1 voz' : m.v + ' voces'; const t = performance.now(); if (t - ult > 400) { ult = t; $('#salLat').textContent = audio ? Math.round(lat) + ' ms' : ''; datosPanel(); }
  } else if (m.t === 'ready') { audio = null; mandaTodo(); }
  else if (m.t === 'devs') { devs = m; pintaDetalle(); pintaPistas(); if (!$('#panel').hidden) pintaPanel(); }
  else if (m.t === 'audio') { audio = m.rate ? m : null; extra = 0; $('#salNom').textContent = audio ? m.name.replace(/\s*\(.*\)$/, '') : 'Sin salida'; $('#bSalida .luz').className = 'luz' + (audio ? ' ok' : ' mal'); if (!$('#panel').hidden) pintaPanel(); }
  else if (m.t === 'loaded' && !m.ok) aviso(`No se ha podido cargar «${sonido(S.ch[m.ch]?.s)?.name}». ${WEB ? 'Mira la conexión y elígelo otra vez.' : 'Reinstala PLab si sigue pasando.'}`);
  else if (m.t === 'cargando') { if (S.ch[m.ch]) S.ch[m.ch].cg = m.on; pintaPistas(); } else if (WEB && (m.t === 'wav' || m.t === 'mid')) aviso('Archivo descargado');
  else if (m.t === 'wav') aviso('Audio guardado en Música, carpeta PLab', 'Ver archivo', () => plab.mostrar(m.path)); else if (m.t === 'mid') m.ok ? aviso('Archivo MIDI guardado', 'Ver archivo', () => plab.mostrar(m.path)) : aviso('No se ha podido guardar el MIDI. Prueba en otra carpeta.');
  else if (m.t === 'margen') { extra = m.extra; aviso('Había cortes: he subido un poco el margen'); } else if (m.t === 'error') { audio = null; $('#salNom').textContent = 'Sin audio'; $('#bSalida .luz').className = 'luz mal'; aviso(m.msg); } else if (m.t === 'aviso') aviso(m.msg);
});

/* en pantallas táctiles se ven menos teclas, de un tamaño que se pueda tocar */
let vista = 48; function ajusta() { if (!INI.tactil) return; const w = innerWidth, oct = w > 1500 ? 5 : w > 1000 ? 4 : w > 700 ? 3 : w > 480 ? 2 : 1; vista = clamp(vista, 24, 108 - oct * 12); if (VLO !== vista || VHI !== vista + oct * 12) { VLO = vista; VHI = vista + oct * 12; teclas(); pintaZona(); } $('#mueve').hidden = false; $('#mNota').textContent = nota(VLO) + ' a ' + nota(VHI); }
$('#mBaja').onclick = () => { vista -= 12; ajusta(); }; $('#mSube').onclick = () => { vista += 12; ajusta(); };

/* ---------- arranque ---------- */
function pinta() { pintaCab(); pintaCats(); pintaLista(); pintaDetalle(); pintaPistas(); pintaZona(); }
(function () {
  const e = INI.estado; if (e && e.v === 2) { S = { ...S, ...e, g: { ...S.g, ...e.g, metro: 0 } }; S.mios = (S.mios || []).filter(x => x && x.id && x.p && DEF[x.eng]); S.ch = Array.from({ length: CH }, (_, i) => { const c = S.ch[i]; if (!c || !sonido(c.s)) return null; return { s: c.s, in: c.in || '*', p: { ...sonido(c.s).p, ...c.p }, m: { ...MEZ, ...c.m } }; }); }
  if (!S.ch.some(Boolean)) { S.ch = Array(CH).fill(null); S.ch[0] = canal(SETS[0].ch[0].s); S.sel = 0; S.set = SETS[0].name; } if (!S.ch[S.sel]) S.sel = S.ch.findIndex(Boolean); filtro.cat = sonido(S.ch[S.sel].s).cat; pintaCats(); pinta(); octava(); ajusta(); window.PLabLuces?.inicia(S, () => { if (!$('#panel').hidden) pintaPanel(); }); addEventListener('resize', () => { ajusta(); eqDib?.(); });
})();
