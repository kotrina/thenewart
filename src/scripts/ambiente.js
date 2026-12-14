// Ambiente sonoro de la portada.
// Un botón de sonido (cualquiera de los .btn-sound) enciende o apaga una banda
// sonora continua: cada sala tiene su escena y, al pasar de una a otra con el
// scroll, se funden. Parte de los sonidos se generan aquí con Web Audio (viento,
// mar, campana, tono grave); el resto son
// grabaciones de /public/audio (Wikimedia Commons), cuyo origen y licencia están en
// src/data/creditos-audio.json.

const FADE = 2.5; // segundos de fundido entre escenas
const MASTER = 0.9;

// Escenas por sala (id de la sección de la portada).
// Capas: { gen: 'nombre', gain }             sonido generado aquí
//        { file: '/audio/x.mp3', gain }        grabación en bucle
//        { shots: [urls], every: [min, max], gain }  grabación suelta cada cierto tiempo
const A = (name) => '/audio/' + name + '.mp3';
const ESCENAS = {
  antecedentes: [{ file: A('reloj'), gain: 0.55 }, { shots: [A('calle-coche-caballos')], every: [8, 18], gain: 0.4 }],
  academicismo: [{ file: A('murmullo'), gain: 0.45 }, { file: A('salon-pasos'), gain: 0.5 }],
  realismo: [{ file: A('campo-pajaros'), gain: 0.6 }, { gen: 'viento', gain: 0.12 }, { gen: 'campana', gain: 0.25 }],
  manet: [{ file: A('murmullo'), gain: 0.55 }, { shots: [A('risas')], every: [7, 18], gain: 0.55 }],
  impresionismo: [{ file: A('olas'), gain: 0.6 }, { gen: 'mar', gain: 0.15 }, { shots: [A('gaviota-1'), A('gaviota-2')], every: [5, 14], gain: 0.4 }],
  postimpresionismo: [{ file: A('cigarras'), gain: 0.45 }, { gen: 'viento', gain: 0.2 }],
  simbolismo: [{ gen: 'viento', gain: 0.6 }, { gen: 'mar', gain: 0.25 }],
  fauvismo: [{ file: A('olas'), gain: 0.55 }, { gen: 'mar', gain: 0.2 }, { file: A('cigarras'), gain: 0.1 }],
  expresionismo: [{ file: A('murmullo'), gain: 0.4 }, { file: A('salon-pasos'), gain: 0.3 }, { shots: [A('calle-coche-caballos')], every: [10, 22], gain: 0.6 }],
  cubismo: [{ file: A('lluvia'), gain: 0.55 }, { file: A('reloj'), gain: 0.15 }],
  futurismo: [{ file: A('maquina-vapor'), gain: 0.5 }, { file: A('obras'), gain: 0.5 }],
  abstraccion: [{ gen: 'tono', gain: 0.5 }],
  dada: [{ file: A('ragtime'), gain: 0.45 }, { file: A('murmullo'), gain: 0.35 }],
};

let ctx = null;
let master = null;
let on = false;
let current = null; // id de la escena que suena
const scenes = {}; // id -> { out: GainNode, stops: [fn] }
const fileCache = {}; // url -> Promise<AudioBuffer|null>

// ---------- utilidades ----------

function noiseBuffer(kind, seconds = 4) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else if (kind === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    } else {
      d[i] = w;
    }
  }
  return buf;
}

function noiseSource(kind) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(kind);
  src.loop = true;
  return src;
}

function lfo(freq, depth, target, offset) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.value = freq;
  g.gain.value = depth;
  osc.connect(g);
  g.connect(target);
  if (offset !== undefined) target.value = offset;
  osc.start();
  return osc;
}

// Llama a fn a intervalos aleatorios mientras la escena esté viva.
function every(minS, maxS, fn) {
  let alive = true;
  let timer = null;
  const tick = () => {
    if (!alive) return;
    fn();
    timer = setTimeout(tick, (minS + Math.random() * (maxS - minS)) * 1000);
  };
  timer = setTimeout(tick, Math.random() * maxS * 1000);
  return () => { alive = false; clearTimeout(timer); };
}

// ---------- sonidos generados ----------

const GEN = {
  viento(out) {
    const src = noiseSource('brown');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    src.connect(bp).connect(g).connect(out);
    const a = lfo(0.07, 250, bp.frequency, 450);
    const b = lfo(0.11, 0.35, g.gain, 0.65);
    src.start();
    return () => { src.stop(); a.stop(); b.stop(); };
  },

  mar(out) {
    const src = noiseSource('brown');
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    const g = ctx.createGain();
    src.connect(lp).connect(g).connect(out);
    const a = lfo(0.09, 0.45, g.gain, 0.55);
    const b = lfo(0.09, 350, lp.frequency, 750);
    src.start();
    return () => { src.stop(); a.stop(); b.stop(); };
  },

  campana(out) {
    return every(14, 26, () => { if (ctx.state === 'running') bell(out); });
  },

  tono(out) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 400;
    lp.connect(out);
    const oscs = [55, 55.35, 110.2, 82.4].map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 3 ? 'triangle' : 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = [0.35, 0.35, 0.12, 0.05][i];
      o.connect(g).connect(lp);
      o.start();
      return o;
    });
    const a = lfo(0.03, 150, lp.frequency, 380);
    return () => { oscs.forEach((o) => o.stop()); a.stop(); };
  },
};

// Campana lejana: parciales inarmónicos con caída larga.
function bell(out) {
  const t = ctx.currentTime;
  const base = 196 + Math.random() * 20;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1800;
  lp.connect(out);
  [[0.5, 0.3, 7], [1, 0.5, 5], [1.19, 0.25, 4], [1.5, 0.2, 3.5], [2, 0.18, 3], [2.74, 0.1, 2], [3.76, 0.06, 1.5]].forEach(([r, a, d]) => {
    const o = ctx.createOscillator();
    o.frequency.value = base * r;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(a * 0.4, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(lp);
    o.start(t);
    o.stop(t + d + 0.1);
  });
}

// ---------- grabaciones ----------

function loadFile(url) {
  if (!fileCache[url]) {
    fileCache[url] = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((ab) => ctx.decodeAudioData(ab))
      .catch(() => null); // si falta, la escena suena sin esa capa
  }
  return fileCache[url];
}

function playFile(out, url) {
  let src = null;
  let stopped = false;
  loadFile(url).then((buf) => {
    if (!buf || stopped) return;
    src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(out);
    // Empieza en un punto al azar para que no suene siempre igual
    src.start(0, Math.random() * buf.duration);
  });
  return () => { stopped = true; if (src) src.stop(); };
}

// Grabaciones sueltas a intervalos aleatorios (gaviotas, risas...)
function playShots(out, urls, [minS, maxS]) {
  urls.forEach(loadFile);
  return every(minS, maxS, () => {
    if (ctx.state !== 'running') return; // si no, se acumularían y sonarían de golpe
    const url = urls[Math.floor(Math.random() * urls.length)];
    loadFile(url).then((buf) => {
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.94 + Math.random() * 0.12; // que no suene siempre igual
      src.connect(out);
      src.start();
    });
  });
}

// ---------- escenas ----------

function startScene(id) {
  const layers = ESCENAS[id];
  if (!layers) return;
  if (scenes[id]) stopScene(id); // nunca dos copias de la misma escena
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(master);
  const stops = layers.map((layer) => {
    const g = ctx.createGain();
    g.gain.value = layer.gain;
    g.connect(out);
    if (layer.gen) return GEN[layer.gen](g);
    if (layer.shots) return playShots(g, layer.shots, layer.every);
    return playFile(g, layer.file);
  });
  out.gain.setTargetAtTime(1, ctx.currentTime, FADE / 3);
  scenes[id] = { out, stops };
}

function stopScene(id) {
  const s = scenes[id];
  if (!s) return;
  delete scenes[id];
  s.out.gain.cancelScheduledValues(ctx.currentTime);
  s.out.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
  setTimeout(() => {
    s.stops.forEach((stop) => { try { stop(); } catch (e) { /* ya parado */ } });
    s.out.disconnect();
  }, FADE * 1000 + 300);
}

function goTo(id) {
  if (id === current) return;
  if (current) stopScene(current);
  current = id;
  if (on && id) startScene(id);
}

// ---------- sala activa según el scroll ----------

const sections = Array.from(document.querySelectorAll('.essay-section[id]'));

function activeSala() {
  const line = window.innerHeight * 0.6;
  let id = sections.length ? sections[0].id : null;
  for (const s of sections) {
    if (s.getBoundingClientRect().top < line) id = s.id;
  }
  return id;
}

let pending = false;
window.addEventListener('scroll', () => {
  if (!on || pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    goTo(activeSala());
  });
}, { passive: true });

// ---------- botón fijo y arranque ----------
// El sonido está activado por defecto. Los navegadores no dejan sonar nada
// hasta que el usuario interactúa (clic, toque o tecla; el scroll no cuenta),
// así que si al cargar está bloqueado, arranca con la primera interacción.
// Si el usuario lo silencia, se recuerda para las próximas visitas.

const KEY = '1863-sonido';
const button = document.querySelector('.sound-toggle');
const ICON = {
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line></svg>',
};

let wanted = true;
try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* sin almacenamiento */ }

function audible() {
  return on && ctx && ctx.state === 'running';
}

function render() {
  if (!button) return;
  const sounding = audible();
  button.innerHTML = sounding ? ICON.on : ICON.off;
  button.classList.toggle('is-muted', !sounding);
  button.setAttribute('aria-pressed', sounding ? 'true' : 'false');
  button.setAttribute('aria-label', sounding ? 'Silenciar el sonido' : 'Activar el sonido');
}

function ensureContext() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = MASTER;
  master.connect(ctx.destination);
  ctx.addEventListener('statechange', render);
  return true;
}

function start() {
  if (!ensureContext()) return;
  ctx.resume().then(render, render);
  if (on) { render(); return; } // ya estaba en marcha (p. ej., esperando a que el navegador lo permita)
  on = true;
  current = null;
  goTo(activeSala());
  render();
}

function stop() {
  on = false;
  current = null;
  Object.keys(scenes).forEach(stopScene); // todas, también las que se están fundiendo
  render();
}

function remember(value) {
  try { localStorage.setItem(KEY, value); } catch (e) { /* sin almacenamiento */ }
}

if (button) {
  button.hidden = !(window.AudioContext || window.webkitAudioContext);
  button.addEventListener('click', () => {
    if (audible()) {
      wanted = false;
      remember('off');
      stop();
    } else {
      wanted = true;
      remember('on');
      start();
    }
  });
}

// Primera interacción en cualquier parte de la página (menos el propio botón)
const GESTURES = ['pointerdown', 'keydown', 'touchend'];
function onFirstGesture(e) {
  if (button && button.contains(e.target)) return;
  if (wanted && !audible()) start();
  if (audible() || !wanted) GESTURES.forEach((t) => window.removeEventListener(t, onFirstGesture, true));
}

if (wanted && ensureContext()) {
  start(); // suena ya si el navegador lo permite
  GESTURES.forEach((t) => window.addEventListener(t, onFirstGesture, true));
}
render();

// Pausa si la pestaña queda en segundo plano
document.addEventListener('visibilitychange', () => {
  if (!ctx || !on) return;
  if (document.hidden) ctx.suspend();
  else ctx.resume();
});
