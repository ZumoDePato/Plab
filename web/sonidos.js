/* Catálogo de PLab. Lo usan la interfaz y la herramienta que calibra el volumen (herramientas/calibrar.mjs). */
(function (root) {
  const DEF = {
    sampler: { bright: 1, dyn: 22, attack: .002, release: .3 },
    synth: { tabA: 0, tabB: 3, morph: 0, cutoff: 2000, res: .2, env: .3, detune: 12, unison: 3, sub: 0, noise: 0, motion: .1, lfoRate: 1, width: .6, kt: .3, glide: 0, mono: 0, attack: .01, decay: .8, sustain: .7, release: .4 },
    fm: { bright: .5, decay: 1, attack: .002, release: .35, ratio: 1, index: 1, bark: .3, tine: .5, tineRatio: 14 },
    organ: { d1: 8, d2: 8, d3: 8, d4: 0, d5: 0, d6: 0, d7: 0, d8: 0, d9: 0, click: .3, perc: 0, attack: .004, release: .05, rotary: .9, rotaryFast: 0 },
  };
  const FX = { eqL: 0, eqM: 0, eqH: 0, drive: 0, trem: 0, tremRate: 5, tremPan: 1, chorus: 0, phaser: 0, rotary: 0, rotaryFast: 0, dly: 0, dlyTime: .375, dlyFb: .35, rev: .2 };
  const L = [], NIV = root.NIVELES || (typeof require !== 'undefined' ? require('./niveles.js') : {}); // volumen calibrado de cada sonido
  const add = (cat, name, desc, eng, pack, p = {}) => { L.push({ id: (cat + '-' + name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'), cat, name, desc, eng, pack, p: { ...FX, ...DEF[eng], ...p } }); L[L.length - 1].gain = NIV[L[L.length - 1].id] ?? 1; };
  const smp = (cat, name, desc, pack, p) => add(cat, name, desc, 'sampler', pack, p), syn = (cat, name, desc, p) => add(cat, name, desc, 'synth', null, p), fm = (cat, name, desc, p) => add(cat, name, desc, 'fm', null, p), org = (name, desc, p) => add('Órganos', name, desc, 'organ', null, p);

  // Pianos
  smp('Pianos', 'Cola de concierto', 'Yamaha C5, tal como se grabó', 'piano', { rev: .16 });
  smp('Pianos', 'Cola suave', 'Yamaha C5 con los agudos recogidos', 'piano', { bright: .66, eqH: -2, rev: .22 });
  smp('Pianos', 'Fieltro', 'Íntimo y cercano, como con sordina', 'piano', { bright: .4, attack: .008, eqL: 2, eqH: -5, dyn: 18, rev: .3 });
  smp('Pianos', 'Pop brillante', 'Sale adelante en una mezcla', 'piano', { eqL: -2, eqM: 1, eqH: 4.5, drive: .06, dyn: 16, rev: .12 });
  smp('Pianos', 'Cine', 'Sala grande y cola larga', 'piano', { bright: .74, release: 1.1, eqL: 2, rev: .5 });
  smp('Pianos', 'Lo-fi', 'Cinta gastada', 'piano', { bright: .52, eqL: -5, eqM: 3, eqH: -9, drive: .28, chorus: .22, dyn: 14, rev: .14 });
  smp('Pianos', 'Yamaha CP80', 'Piano de cola eléctrico de los 70', 'cp80', { rev: .14 });
  smp('Pianos', 'CP80 con coro', 'Balada de los 80', 'cp80', { chorus: .6, eqH: 2, rev: .3 });
  // Eléctricos
  smp('Eléctricos', 'Rhodes Mark I', 'Rhodes Stage 73 de 1977', 'rhodes', { rev: .12 });
  smp('Eléctricos', 'Rhodes Suitcase', 'Trémolo estéreo clásico', 'rhodes', { trem: .55, tremRate: 4.6, eqL: 1.5, drive: .1, rev: .14 });
  smp('Eléctricos', 'Rhodes neo soul', 'Cálido, con phaser lento', 'rhodes', { bright: .72, phaser: .55, eqL: 2.5, eqH: -1.5, drive: .16, rev: .18 });
  smp('Eléctricos', 'Rhodes con mordiente', 'Previo saturado', 'rhodes', { drive: .5, eqM: 2.5, eqH: 2, rev: .1 });
  smp('Eléctricos', 'Rhodes ensoñado', 'Coro, eco y mucha sala', 'rhodes', { bright: .62, chorus: .5, dly: .24, dlyTime: .42, rev: .48, release: .7 });
  smp('Eléctricos', 'Wurlitzer', 'Wurlitzer EP200', 'wurli', { rev: .1 });
  smp('Eléctricos', 'Wurlitzer trémolo', 'Con el trémolo del mueble', 'wurli', { trem: .5, tremRate: 5.6, tremPan: 0, drive: .22, rev: .12 });
  smp('Eléctricos', 'Pianet T', 'Hohner Pianet, redondo', 'pianet', { rev: .12 });
  smp('Eléctricos', 'Pianet phaser', 'Psicodélico', 'pianet', { phaser: .8, drive: .12, rev: .2 });
  fm('Eléctricos', 'Piano FM', 'Brillo digital de los 80', { bright: .6, bark: .2, tine: .85, decay: 1.2, chorus: .45, rev: .26 });
  // Órganos
  org('Jazz', 'Tres tiradores y percusión', { perc: .7, click: .35, rev: .12 });
  org('Góspel', 'Lleno, con giratorio rápido', { d4: 6, d5: 4, d8: 4, d9: 8, rotaryFast: 1, drive: .14, rev: .22 });
  org('Rock', 'Todos los tiradores y saturación', { d4: 8, d5: 7, d6: 6, d7: 5, d8: 6, d9: 7, click: .5, drive: .5, rev: .14 });
  org('Balada', 'Suave, giratorio lento', { d1: 6, d2: 3, d3: 8, d4: 4, d5: 0, d6: 0, d7: 0, d8: 0, d9: 2, click: .08, rev: .34 });
  org('Flautado', 'Capilla, sin giratorio', { d1: 5, d2: 0, d3: 8, d4: 6, d5: 0, d6: 4, d7: 0, d8: 0, d9: 3, click: 0, rotary: 0, attack: .04, release: .22, rev: .65 });
  // Cuerdas
  smp('Cuerdas', 'Orquesta de cuerdas', 'Chelos, violas y violines por secciones', 'cuerdas', { attack: .03, release: .55, dyn: 15, rev: .34 });
  smp('Cuerdas', 'Cuerdas de cine', 'Entran despacio, sala grande', 'cuerdas', { attack: .4, release: 1.3, bright: .8, eqL: 2, dyn: 12, rev: .6 });
  smp('Cuerdas', 'Trémolo', 'Tensión', 'tremolo', { attack: .04, release: .5, dyn: 16, rev: .38 });
  smp('Cuerdas', 'Pizzicato', 'Sección completa pellizcada', 'pizzicato', { release: .6, rev: .3 });
  smp('Cuerdas', 'Spiccato', 'Notas cortas con arco', 'spiccato', { release: .4, rev: .3 });
  smp('Cuerdas', 'Chelos', 'Sección de chelos', 'chelos', { attack: .03, release: .5, dyn: 15, rev: .32 });
  smp('Cuerdas', 'Violín solista', 'Arco con vibrato', 'violin', { attack: .02, release: .35, dyn: 15, rev: .36 });
  smp('Cuerdas', 'Arpa', 'Arpa de concierto', 'arpa', { release: 1.6, rev: .34 });
  // Vientos
  smp('Vientos', 'Metales', 'Trombón, trompa y trompeta', 'metales', { attack: .008, release: .25, dyn: 16, rev: .28 });
  smp('Vientos', 'Trompa', 'Trompa en fa', 'trompa', { attack: .01, release: .3, dyn: 16, rev: .36 });
  smp('Vientos', 'Trompeta', 'Con vibrato', 'trompeta', { attack: .004, release: .2, dyn: 16, rev: .26 });
  smp('Vientos', 'Flauta', 'Flauta travesera', 'flauta', { attack: .008, release: .25, dyn: 12, rev: .32 });
  smp('Vientos', 'Clarinete', 'Notas largas', 'clarinete', { attack: .008, release: .22, dyn: 14, rev: .28 });
  // Bajos
  smp('Bajos', 'Bajo eléctrico', 'Con los dedos', 'bajo', { release: .12, dyn: 18, rev: 0 });
  smp('Bajos', 'Bajo eléctrico gordo', 'Previo caliente', 'bajo', { release: .12, dyn: 12, eqL: 3, drive: .28, rev: 0 });
  smp('Bajos', 'Contrabajo', 'Pizzicato de jazz', 'contrabajo', { release: .22, dyn: 18, rev: .08 });
  syn('Bajos', 'Subgrave', 'Seno puro, para sentirlo', { tabA: 3, tabB: 3, cutoff: 260, env: .2, unison: 1, sub: 1, motion: 0, attack: .004, decay: .4, sustain: .85, release: .14, mono: 1, rev: 0 });
  syn('Bajos', 'Bajo analógico', 'Sierra con filtro', { tabA: 0, tabB: 1, morph: .25, cutoff: 260, res: .42, env: .55, unison: 1, sub: .5, motion: 0, attack: .002, decay: .35, sustain: .35, release: .12, mono: 1, glide: .02, drive: .18, rev: 0 });
  syn('Bajos', 'Reese', 'Dos sierras que se pelean', { tabA: 0, tabB: 0, cutoff: 620, res: .2, env: .15, unison: 3, detune: 26, sub: .5, width: .35, motion: .25, lfoRate: .4, attack: .008, sustain: .9, release: .2, mono: 1, drive: .25, rev: 0 });
  // Pads
  syn('Pads', 'Pad cálido', 'Cama para casi todo', { cutoff: 900, res: .1, env: .15, unison: 5, detune: 14, attack: .7, decay: 1.6, sustain: .85, release: 1.6, motion: .12, lfoRate: .16, width: .9, chorus: .4, rev: .45 });
  syn('Pads', 'Cristal', 'Aéreo y limpio', { tabA: 5, tabB: 7, morph: .4, cutoff: 2000, env: .2, unison: 3, detune: 10, attack: .5, decay: 1.4, sustain: .8, release: 1.8, motion: .3, lfoRate: .22, width: .9, chorus: .4, rev: .55 });
  syn('Pads', 'Voces', 'Coro sintético', { tabA: 7, tabB: 4, morph: .15, cutoff: 1900, res: .1, env: .06, unison: 5, detune: 9, attack: .35, decay: 1, sustain: .92, release: 1.1, motion: .1, lfoRate: 4.6, width: .85, chorus: .35, rev: .5 });
  syn('Pads', 'En movimiento', 'Cambia mientras lo sostienes', { tabA: 9, tabB: 5, morph: .5, cutoff: 1500, res: .3, env: .2, unison: 5, detune: 15, attack: 1, decay: 2, sustain: .85, release: 2.4, motion: .9, lfoRate: .12, width: 1, dly: .2, dlyTime: .5, rev: .6 });
  syn('Pads', 'Oscuro', 'Grave y lento', { tabA: 0, tabB: 1, morph: .25, cutoff: 340, res: .22, env: .14, unison: 5, detune: 17, sub: .3, attack: 1, decay: 2, sustain: .9, release: 2.2, motion: .3, lfoRate: .1, width: .9, rev: .55 });
  syn('Pads', 'Aire', 'Con soplo', { tabA: 3, tabB: 7, morph: .35, cutoff: 1700, res: .15, env: .1, unison: 3, detune: 8, noise: .16, attack: .6, decay: 1.5, sustain: .85, release: 1.8, motion: .2, lfoRate: .2, width: 1, rev: .65 });
  // Sintes
  syn('Sintes', 'Supersierra', 'Acordes grandes', { cutoff: 5200, res: .08, env: .12, unison: 7, detune: 22, attack: .006, decay: .8, sustain: .85, release: .35, width: 1, motion: 0, rev: .3 });
  syn('Sintes', 'Metales analógicos', 'Los de siempre de los 80', { cutoff: 620, res: .12, env: .5, unison: 3, detune: 9, attack: .035, decay: .7, sustain: .6, release: .25, motion: .03, chorus: .3, rev: .26 });
  syn('Sintes', 'Solo de sierra', 'Una nota, con portamento', { tabA: 0, tabB: 2, morph: .2, cutoff: 3000, res: .25, env: .25, unison: 2, detune: 7, attack: .005, sustain: .85, release: .16, mono: 1, glide: .05, motion: .02, dly: .22, dlyTime: .36, drive: .12, rev: .2 });
  syn('Sintes', 'Solo suave', 'Triángulo dulce', { tabA: 3, tabB: 5, morph: .15, cutoff: 2400, res: .1, env: .1, unison: 1, attack: .02, sustain: .9, release: .22, mono: 1, glide: .07, motion: .02, dly: .24, dlyTime: .42, rev: .3 });
  syn('Sintes', 'Pulsado', 'Corto y seco', { tabA: 0, tabB: 2, morph: .2, cutoff: 900, res: .3, env: .75, unison: 3, detune: 7, attack: .001, decay: .5, sustain: 0, release: .4, motion: 0, dly: .22, dlyTime: .3, rev: .24 });
  syn('Sintes', 'Kalimba', 'Madera y metal', { tabA: 8, tabB: 3, morph: .35, cutoff: 2600, res: .05, env: .2, unison: 1, attack: .001, decay: .75, sustain: 0, release: .5, motion: 0, rev: .34 });
  // Percusión afinada
  smp('Percusión', 'Marimba', 'Láminas de madera', 'marimba', { release: .8, dyn: 18, rev: .24 });
  smp('Percusión', 'Xilófono', 'Seco y brillante', 'xilofono', { release: .6, dyn: 18, rev: .24 });
  fm('Percusión', 'Vibráfono', 'Con motor lento', { ratio: 4, index: .22, bright: .4, bark: .2, tine: .2, tineRatio: 10, decay: 1.5, release: 1.2, trem: .4, tremRate: 4.2, tremPan: 0, rev: .32 });
  fm('Percusión', 'Campanas', 'Metálicas y largas', { ratio: 3.5, bright: .5, index: .6, bark: 0, tine: .6, decay: 1.9, release: 1.4, rev: .5 });
  fm('Percusión', 'Caja de música', 'Pequeña y delicada', { ratio: 5, bright: .4, index: .3, bark: 0, tine: .6, tineRatio: 11, decay: .7, release: .9, rev: .4 });

  const byId = Object.fromEntries(L.map(s => [s.id, s]));
  const id = (cat, name) => { const s = L.find(x => x.cat === cat && x.name === name); if (!s) throw Error('No existe ' + cat + '/' + name); return s.id; };
  const SETS = [
    { name: 'Piano solo', ch: [{ s: id('Pianos', 'Cola de concierto') }] },
    { name: 'Piano y cuerdas', ch: [{ s: id('Pianos', 'Cola suave') }, { s: id('Cuerdas', 'Cuerdas de cine'), vol: .55 }] },
    { name: 'Bajo y Rhodes, a dos manos', ch: [{ s: id('Bajos', 'Contrabajo'), hi: 52 }, { s: id('Eléctricos', 'Rhodes Mark I'), lo: 53 }] },
    { name: 'Órgano y bajo', ch: [{ s: id('Bajos', 'Bajo eléctrico'), hi: 52 }, { s: id('Órganos', 'Góspel'), lo: 53 }] },
    { name: 'Rhodes con pad', ch: [{ s: id('Eléctricos', 'Rhodes Suitcase') }, { s: id('Pads', 'Pad cálido'), vol: .5 }] },
    { name: 'Orquesta', ch: [{ s: id('Cuerdas', 'Orquesta de cuerdas') }, { s: id('Vientos', 'Trompa'), vol: .6, on: 0 }, { s: id('Cuerdas', 'Pizzicato'), on: 0 }, { s: id('Vientos', 'Flauta'), vol: .6, on: 0 }, { s: id('Cuerdas', 'Arpa'), on: 0 }] },
  ];
  const api = { L, byId, FX, DEF, SETS, CATS: [...new Set(L.map(s => s.cat))] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SONIDOS = api;
})(typeof window === 'undefined' ? globalThis : window);
