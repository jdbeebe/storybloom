/* Storybloom — draw-and-tell storybooks for kids.
   No accounts, no server: everything is saved on this device in IndexedDB. */
(() => {
'use strict';

const W = 1600, H = 1000;             // logical page size (16:10)
const $ = (s) => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const TEXT_FONT = 'ui-rounded,"SF Pro Rounded","Nunito","Varela Round",system-ui,sans-serif';

/* ---------------- icons ---------------- */
const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5z"/><path d="M12 6v14"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  marker: '<path d="M15 3l6 6-9 9H6v-6z"/><path d="M6 18l-3 3"/><path d="M12 6l6 6"/>',
  crayon: '<path d="M4 20l2-6L16 4l4 4-10 10z"/><path d="M6 14l4 4"/><path d="M13 7l4 4"/>',
  eraser: '<path d="M8 21h12"/><path d="M3.5 15.5l10-10 6 6-7 7H7z"/><path d="M9 10l6 6"/>',
  fill: '<path d="M4.5 11.5L11 5l7 7-6.5 6.5a2 2 0 01-2.8 0l-4.2-4.2a2 2 0 010-2.8z"/><path d="M4.5 11.5h13.5"/><path d="M20 15s1.8 2.3 1.8 3.6a1.8 1.8 0 01-3.6 0C18.2 17.3 20 15 20 15z"/>',
  lasso: '<path d="M12 4c5 0 9 2.2 9 5s-4 5-9 5-9-2.2-9-5 4-5 9-5z" stroke-dasharray="3.2 2.6"/><path d="M6.5 12.6c-.8 1.6-.2 3.4 1.6 4.2L7 21"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.5"/>',
  move: '<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  text: '<path d="M5 7V5h14v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
  paper: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0"/><path d="M12 18v3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
  trash: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  flip: '<path d="M12 3v18"/><path d="M8 7L3 12l5 5V7z"/><path d="M16 7l5 5-5 5V7z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
  front: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V5a1 1 0 011-1h11"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
};
const icon = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
}

/* ---------------- content ---------------- */
const COLORS = ['#2b2d42', '#ffffff', '#8d99ae', '#8b5a2b', '#e63946', '#ff7f2a', '#ffc93c', '#9bd93c',
  '#2fbf71', '#1fb5a8', '#4cc9f0', '#3a6ff7', '#7b4fd6', '#ff70a6', '#ffb4a2', '#f1c27d', '#c68642', '#5c3a21'];
const SIZES = [6, 14, 28, 52];
const PAPERS = ['#ffffff', '#fff7e0', '#ffe9e3', '#ffe3f1', '#efe6ff', '#e3efff', '#dff7f1', '#e9f7d9',
  '#fff3b0', '#cfe8ff', '#bfe9d6', '#2b2d42'];
const STICKERS = {
  Animals: '🐶 🐱 🐭 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦉 🦄 🐴 🐝 🦋 🐞 🐢 🐍 🦖 🐙 🐠 🐬 🐳 🦈 🦒 🐘 🦔 🐿️ 🦜'.split(' '),
  Nature: '🌳 🌲 🌴 🌵 🌷 🌻 🌹 🌼 🍄 🍀 🍁 🌈 ☀️ 🌙 ⭐ ☁️ 🌧️ ❄️ ⛄ 🔥 🌊 ⛰️ 🌋 🏝️'.split(' '),
  People: '👧 👦 👩 👨 👵 👴 👶 🧒 👸 🤴 🧙 🧚 🧜 🦸 🦹 🧛 🤖 👽 👻 🧟 🧞 🎅'.split(' '),
  Places: '🏠 🏡 🏰 🏯 🏫 🏥 ⛺ 🎪 🗼 🌉 🚗 🚌 🚒 🚜 🚲 🚂 ✈️ 🚀 🛸 ⛵ 🚁 🛶'.split(' '),
  Things: '🎈 🎁 🎂 🍦 🍕 🍎 🍌 🍓 🍪 🧁 ⚽ 🏀 🎨 🎸 🥁 📚 ✏️ 🔑 💎 👑 🪄 🧸 🪁 💌'.split(' '),
  Feelings: '😀 😂 😍 🥰 😎 🤩 😴 😢 😭 😡 😱 🤔 😜 🥳 😇 🤗 ❤️ 💛 💚 💙 💜 ✨ 💥 💤'.split(' '),
};

/* ---------------- storage (IndexedDB) ---------------- */
let db;
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('storybloom', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('stories', { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const store = (mode) => db.transaction('stories', mode).objectStore('stories');
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const dbAll = () => req(store('readonly').getAll());
const dbPut = (s) => req(store('readwrite').put(s));
const dbDel = (id) => req(store('readwrite').delete(id));

/* ---------------- state ---------------- */
let story = null;
let pageIdx = 0;
let tool = 'pen';
let color = COLORS[0];
let size = SIZES[1];
let objects = [];      // stickers + words on the current page (above the drawing)
let selected = null;
let undoStack = [], redoStack = [];
let dirty = false;
let bgImage = null;     // photo background for the current page, if any
let animTime = null;    // seconds into an editor puppet-show preview, or null

const page = () => story.pages[pageIdx];
const newPage = () => ({ id: uid(), bg: '#ffffff', bgPhoto: null, drawing: null, objects: [], audio: null, thumb: null });

/* ---------------- canvases ---------------- */
const view = $('#canvas');
view.width = W; view.height = H;
// The editor canvas is bigger than the page: GX/GY of offstage room on each side, so
// stickers can wait off the page and enter in a puppet show. VW x VH is the whole canvas.
let GX = 0, GY = 0, VW = W, VH = H;
const OFFSTAGE_X = 170, OFFSTAGE_Y = 70;   // at least this much room (page units)
const vctx = view.getContext('2d');
const drawCanvas = mkCanvas(W, H);                       // the kid's drawing (raster)
const dctx = drawCanvas.getContext('2d', { willReadFrequently: true });
const strokeCanvas = mkCanvas(W, H);                     // in-progress marker/crayon stroke
const sctx = strokeCanvas.getContext('2d');
const scratch = mkCanvas(W, H);
const xctx = scratch.getContext('2d');

// grainy texture for the crayon
const noise = mkCanvas(128, 128);
{
  const n = noise.getContext('2d');
  const img = n.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const r = Math.random();
    img.data[i + 3] = r < 0.28 ? 0 : 140 + Math.floor(r * 115);
  }
  n.putImageData(img, 0, 0);
}
const noisePattern = xctx.createPattern(noise, 'repeat');

/* ---------------- objects (stickers / words) ---------------- */
function textLayout(ctx, o) {
  ctx.font = `800 ${o.size}px ${TEXT_FONT}`;
  const maxW = o.bubble ? 950 : 1250;
  const lines = [];
  for (const para of String(o.text).split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  const lh = o.size * 1.22;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width), o.size);
  return { lines, lh, w, h: lines.length * lh };
}

/* A "pic" is a grouped piece: part of the drawing plus any stickers or words, flattened
   into one image so it can be moved, resized and animated like a sticker.
   o.size is its width; o.ar its height/width; o.pid names its pixels (copies share them). */
const picCache = new Map();   // pid -> canvas or image
function loadPic(o) {
  if (picCache.has(o.pid)) return Promise.resolve();
  return loadImg(o.src).then((img) => { picCache.set(o.pid, img); }).catch((e) => console.error(e));
}
const preloadPics = (objs) => Promise.all((objs || []).filter((o) => o.type === 'pic').map(loadPic));
function sizeLimits(o) {
  if (o.type === 'sticker') return [40, 900];
  if (o.type === 'pic') return [40, 2400];
  return [28, 220];
}

function objBox(o) {
  if (o.type === 'sticker') return { x: o.x - o.size / 2, y: o.y - o.size / 2, w: o.size, h: o.size };
  if (o.type === 'pic') { const h = o.size * o.ar; return { x: o.x - o.size / 2, y: o.y - h / 2, w: o.size, h }; }
  const L = textLayout(vctx, o);
  const pad = o.bubble ? o.size * 0.55 : o.size * 0.15;
  const w = L.w + pad * 2, h = L.h + pad * 2;
  return { x: o.x - w / 2, y: o.y - h / 2, w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawObject(ctx, o) {
  ctx.save();
  if (o.type === 'sticker') {
    ctx.translate(o.x, o.y);
    if (o.flip) ctx.scale(-1, 1);
    ctx.font = `${o.size * 0.86}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.char, 0, o.size * 0.04);
  } else if (o.type === 'pic') {
    const img = picCache.get(o.pid);
    if (img) {
      const h = o.size * o.ar;
      ctx.translate(o.x, o.y);
      if (o.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -o.size / 2, -h / 2, o.size, h);
    } else loadPic(o).then(() => { if (story) requestRender(); });
  } else {
    const L = textLayout(ctx, o);
    const b = objBox(o);
    if (o.bubble) {
      const r = Math.min(60, b.h / 2);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      // tail
      const tx = o.flip ? b.x + b.w * 0.75 : b.x + b.w * 0.25;
      const dir = o.flip ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(tx - 30, b.y + b.h - 4);
      ctx.lineTo(tx + dir * 50, b.y + b.h + 70);
      ctx.lineTo(tx + 34, b.y + b.h - 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      roundRect(ctx, b.x, b.y, b.w, b.h, r);
      ctx.fill(); ctx.stroke();
      // hide tail seam
      ctx.beginPath();
      ctx.moveTo(tx - 26, b.y + b.h - 3.5);
      ctx.lineTo(tx + 30, b.y + b.h - 3.5);
      ctx.lineWidth = 8; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    }
    ctx.font = `800 ${o.size}px ${TEXT_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const top = o.y - L.h / 2 + L.lh / 2;
    L.lines.forEach((line, i) => {
      const y = top + i * L.lh;
      if (!o.bubble) {
        ctx.lineWidth = Math.max(6, o.size * 0.16);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = isDark(o.color) ? 'rgba(255,255,255,.92)' : 'rgba(43,45,66,.85)';
        ctx.strokeText(line, o.x, y);
      }
      ctx.fillStyle = o.color;
      ctx.fillText(line, o.x, y);
    });
  }
  ctx.restore();
}

function isDark(hex) {
  const [r, g, b] = hexToRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 < 150;
}
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const HANDLE_R = 30;
function handlePos(o) { const b = objBox(o); return { x: b.x + b.w, y: b.y + b.h }; }
function hitObject(pt) {
  for (let i = objects.length - 1; i >= 0; i--) {
    const b = objBox(objects[i]);
    if (pt.x >= b.x - 12 && pt.x <= b.x + b.w + 12 && pt.y >= b.y - 12 && pt.y <= b.y + b.h + 12) return objects[i];
  }
  return null;
}
function hitHandle(pt) {
  if (!selected) return false;
  const h = handlePos(selected);
  return Math.hypot(pt.x - h.x, pt.y - h.y) < HANDLE_R * 1.6;
}

/* ---------------- render ---------------- */
let stroke = null;
let rafQueued = false;
function requestRender() {
  if (rafQueued) return;
  rafQueued = true;
  requestAnimationFrame(() => { rafQueued = false; render(); });
}

function render(showSelection = true) {
  vctx.setTransform(1, 0, 0, 1, 0, 0);
  vctx.globalAlpha = 1;
  vctx.globalCompositeOperation = 'source-over';
  vctx.clearRect(0, 0, VW, VH);
  vctx.setTransform(1, 0, 0, 1, GX, GY);
  vctx.save();
  vctx.shadowColor = 'rgba(110,80,40,.16)';
  vctx.shadowBlur = 28;
  vctx.shadowOffsetY = 10;
  vctx.fillStyle = page().bg;
  vctx.fillRect(0, 0, W, H);
  vctx.restore();
  vctx.save();
  vctx.beginPath();
  vctx.rect(0, 0, W, H);
  vctx.clip();
  if (bgImage) drawCover(vctx, bgImage);
  vctx.drawImage(drawCanvas, 0, 0);
  if (stroke && stroke.layered) drawLiveStroke(vctx);
  vctx.restore();
  for (const o of objects) drawObject(vctx, atTime(o, animTime));
  // whatever waits offstage shows faded: it won't be in the book until it moves onto the page
  vctx.save();
  vctx.beginPath();
  vctx.rect(-GX, -GY, VW, VH);
  vctx.rect(0, 0, W, H);
  vctx.fillStyle = 'rgba(255,247,236,.62)';
  vctx.fill('evenodd');
  vctx.lineWidth = 3;
  vctx.strokeStyle = '#efe0c8';
  vctx.strokeRect(0, 0, W, H);
  vctx.restore();
  if (lasso && lasso.length > 1) {
    vctx.save();
    vctx.beginPath();
    lasso.forEach((q, i) => (i ? vctx.lineTo(q.x, q.y) : vctx.moveTo(q.x, q.y)));
    vctx.closePath();
    vctx.fillStyle = 'rgba(58,111,247,.12)';
    vctx.fill();
    vctx.lineWidth = 6;
    vctx.lineJoin = 'round';
    vctx.setLineDash([18, 12]);
    vctx.strokeStyle = '#3a6ff7';
    vctx.stroke();
    vctx.restore();
  }
  if (showSelection && selected && !stroke && animTime === null) {
    const b = objBox(selected);
    vctx.save();
    vctx.setLineDash([16, 12]);
    vctx.lineWidth = 5;
    vctx.strokeStyle = '#3a6ff7';
    roundRect(vctx, b.x - 10, b.y - 10, b.w + 20, b.h + 20, 18);
    vctx.stroke();
    vctx.setLineDash([]);
    const h = handlePos(selected);
    vctx.beginPath();
    vctx.arc(h.x + 10, h.y + 10, HANDLE_R, 0, Math.PI * 2);
    vctx.fillStyle = '#ffffff'; vctx.fill();
    vctx.lineWidth = 6; vctx.stroke();
    vctx.restore();
  }
  vctx.setTransform(1, 0, 0, 1, 0, 0);
  positionSelBar();
}

function drawLiveStroke(ctx) {
  if (stroke.tool === 'crayon') {
    xctx.globalCompositeOperation = 'copy';
    xctx.drawImage(strokeCanvas, 0, 0);
    xctx.globalCompositeOperation = 'destination-in';
    xctx.fillStyle = noisePattern;
    xctx.fillRect(0, 0, W, H);
    xctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.92;
    ctx.drawImage(scratch, 0, 0);
  } else {
    ctx.globalAlpha = 0.5;
    ctx.drawImage(strokeCanvas, 0, 0);
  }
  ctx.globalAlpha = 1;
}

/* ---------------- drawing tools ---------------- */
function widthFor(t, pt) {
  const mult = { pen: 1, marker: 2.2, crayon: 1.5, eraser: 2.6 }[t] || 1;
  const pressure = pt.pen ? 0.35 + pt.p * 1.3 : 1;
  return Math.max(2, size * mult * pressure);
}
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, p: (a.p + b.p) / 2, pen: a.pen });

/* The eraser also rubs out grouped pieces and stickers, which sit above the drawing.
   Repeats one bit of the stroke (draw) on every piece it touches near points pts. */
function erasePieces(pts, width, draw) {
  const r = width / 2 + 2;
  const x0 = Math.min(...pts.map((p) => p.x)) - r, x1 = Math.max(...pts.map((p) => p.x)) + r;
  const y0 = Math.min(...pts.map((p) => p.y)) - r, y1 = Math.max(...pts.map((p) => p.y)) + r;
  for (const o of objects) {
    if (o.type === 'text') continue;
    const b = objBox(o);
    if (x1 < b.x || x0 > b.x + b.w || y1 < b.y || y0 > b.y + b.h) continue;
    let ctx = stroke.erased.get(o);
    if (!ctx) {
      ctx = editablePiece(o);
      if (!ctx) continue;
      stroke.erased.set(o, ctx);
    }
    const c = ctx.canvas, k = c.width / o.size, f = o.flip ? -k : k;
    ctx.save();
    ctx.setTransform(f, 0, 0, k, c.width / 2 - f * o.x, c.height / 2 - k * o.y);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    draw(ctx);
    ctx.restore();
  }
}
/* Give o its own pixels to change (copies and undo keep the old ones). A sticker becomes a piece. */
function editablePiece(o) {
  let c;
  if (o.type === 'sticker') {
    const px = Math.max(400, Math.round(o.size));
    c = mkCanvas(px, px);
    drawObject(c.getContext('2d'), { type: 'sticker', char: o.char, x: px / 2, y: px / 2, size: px, flip: false });
    o.type = 'pic';
    o.ar = 1;
    delete o.char;
  } else {
    const img = picCache.get(o.pid);
    if (!img) return null;
    c = mkCanvas(img.naturalWidth || img.width, img.naturalHeight || img.height);
    c.getContext('2d').drawImage(img, 0, 0);
  }
  o.pid = uid();
  o.src = c.toDataURL('image/png');
  picCache.set(o.pid, c);
  return c.getContext('2d');
}
function finishErasing(erased) {
  for (const [o, ctx] of erased) {
    const d = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
    let left = false;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 8) { left = true; break; }
    if (left) o.src = ctx.canvas.toDataURL('image/png');
    else objects.splice(objects.indexOf(o), 1);   // all rubbed out
  }
}

function beginStroke(pt) {
  pushUndo();
  const layered = tool === 'marker' || tool === 'crayon';
  const ctx = layered ? sctx : dctx;
  if (layered) sctx.clearRect(0, 0, W, H);
  stroke = { tool, ctx, layered, pts: [pt], erased: new Map() };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
  const dot = (c) => { c.beginPath(); c.arc(pt.x, pt.y, widthFor(tool, pt) / 2, 0, Math.PI * 2); c.fill(); };
  dot(ctx);
  if (tool === 'eraser') {
    erasePieces([pt], widthFor(tool, pt), dot);
    if (hitObject(pt)?.type === 'text') toast('To take words away, tap Move, then the words, then the trash can.');
  }
  requestRender();
}

function extendStroke(pt) {
  const pts = stroke.pts;
  const last = pts[pts.length - 1];
  if (Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return;
  pts.push(pt);
  const ctx = stroke.ctx;
  const n = pts.length;
  const p1 = pts[n - 2], m2 = mid(p1, pt);
  const m1 = n === 2 ? p1 : mid(pts[n - 3], p1);
  const width = widthFor(stroke.tool, p1);
  const line = (c) => { c.beginPath(); c.moveTo(m1.x, m1.y); c.quadraticCurveTo(p1.x, p1.y, m2.x, m2.y); c.stroke(); };
  ctx.lineWidth = width;
  line(ctx);
  if (stroke.tool === 'eraser') erasePieces([m1, p1, m2], width, line);
  requestRender();
}

function endStroke() {
  const pts = stroke.pts;
  if (pts.length > 1) {
    const a = mid(pts[pts.length - 2], pts[pts.length - 1]), b = pts[pts.length - 1];
    const width = widthFor(stroke.tool, b);
    const line = (c) => { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
    stroke.ctx.lineWidth = width;
    line(stroke.ctx);
    if (stroke.tool === 'eraser') erasePieces([a, b], width, line);
  }
  finishErasing(stroke.erased);
  if (stroke.layered) {
    drawLiveStroke(dctx);
    sctx.clearRect(0, 0, W, H);
  }
  dctx.globalCompositeOperation = 'source-over';
  stroke = null;
  render();
  markDirty();
}

/* Fill the area around (x0, y0) on ctx (w x h). With keepInside, an area that runs out to
   the edge is not filled (it's outside a grouped piece's lines): returns false. */
function floodFill(ctx, W, H, x0, y0, hex, keepInside = false) {
  x0 = Math.floor(x0); y0 = Math.floor(y0);
  if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return false;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const s = (y0 * W + x0) * 4;
  const tr = d[s], tg = d[s + 1], tb = d[s + 2], ta = d[s + 3];
  const clear = ta < 40;
  const match = (i) => {
    const a = d[i + 3];
    if (clear) return a < 120;
    return a > 40 && Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) + Math.abs(a - ta) < 120;
  };
  const mask = new Uint8Array(W * H);
  const stack = [x0, y0];
  let edge = false;
  while (stack.length) {
    const y = stack.pop();
    let x = stack.pop();
    let i = y * W + x;
    while (x >= 0 && !mask[i] && match(i * 4)) { x--; i--; }
    x++; i++;
    let up = false, down = false;
    while (x < W && !mask[i] && match(i * 4)) {
      mask[i] = 1;
      if (x === 0 || x === W - 1 || y === 0 || y === H - 1) edge = true;
      if (y > 0) {
        const j = i - W;
        if (!mask[j] && match(j * 4)) { if (!up) { stack.push(x, y - 1); up = true; } } else up = false;
      }
      if (y < H - 1) {
        const j = i + W;
        if (!mask[j] && match(j * 4)) { if (!down) { stack.push(x, y + 1); down = true; } } else down = false;
      }
      x++; i++;
    }
  }
  if (keepInside && edge) return false;
  // grow the fill by 2px so it tucks under soft outline edges
  let grown = mask;
  for (let pass = 0; pass < 2; pass++) {
    const next = grown.slice();
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
        if (grown[i]) continue;
        if (grown[i - 1] || grown[i + 1] || grown[i - W] || grown[i + W]) next[i] = 1;
      }
    }
    grown = next;
  }
  const [r, g, b] = hexToRgb(hex);
  for (let i = 0; i < grown.length; i++) {
    if (!grown[i]) continue;
    const k = i * 4, a = d[k + 3] / 255;
    if (clear) {
      // painting an empty area: existing ink sits on top of the new paint
      d[k] = d[k] * a + r * (1 - a);
      d[k + 1] = d[k + 1] * a + g * (1 - a);
      d[k + 2] = d[k + 2] * a + b * (1 - a);
    } else if (mask[i]) {
      // repainting an area that already has a color: swap it for the new one
      d[k] = r; d[k + 1] = g; d[k + 2] = b;
    } else {
      // the soft edge where the old color meets a line: shift just the old color's share
      const diff = Math.abs(d[k] - tr) + Math.abs(d[k + 1] - tg) + Math.abs(d[k + 2] - tb);
      const w = Math.max(0, 1 - diff / 360);
      d[k] = Math.max(0, Math.min(255, d[k] + (r - tr) * w));
      d[k + 1] = Math.max(0, Math.min(255, d[k + 1] + (g - tg) * w));
      d[k + 2] = Math.max(0, Math.min(255, d[k + 2] + (b - tb) * w));
      continue;   // leave its see-through-ness alone
    }
    d[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return true;
}

/* Fill inside a grouped piece: its lines live in the piece, not in the drawing. */
function fillPiece(pt) {
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (o.type !== 'pic') continue;
    const b = objBox(o);
    if (pt.x < b.x || pt.x >= b.x + b.w || pt.y < b.y || pt.y >= b.y + b.h) continue;
    const img = picCache.get(o.pid);
    if (!img) continue;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    let lx = (pt.x - b.x) * iw / b.w;
    if (o.flip) lx = iw - 1 - lx;
    const ly = (pt.y - b.y) * ih / b.h;
    const c = mkCanvas(iw, ih);
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    if (!floodFill(cx, iw, ih, lx, ly, color, true)) continue;
    pushUndo();
    o.pid = uid();   // new pixels get a new name, so undo can bring back the old ones
    picCache.set(o.pid, c);
    o.src = c.toDataURL('image/png');
    render();
    markDirty();
    return true;
  }
  return false;
}

/* ---------------- group (lasso) ---------------- */
let lasso = null;
function finishLasso() {
  const poly = lasso;
  lasso = null;
  const xs = poly.map((q) => q.x), ys = poly.map((q) => q.y);
  const area = Math.abs(poly.reduce((a, q, i) => { const r = poly[(i + 1) % poly.length]; return a + q.x * r.y - r.x * q.y; }, 0)) / 2;
  if (poly.length < 3 || area < 900) { render(); return; }
  const path = new Path2D();
  poly.forEach((q, i) => (i ? path.lineTo(q.x, q.y) : path.moveTo(q.x, q.y)));
  path.closePath();
  // stickers and words whose middle is inside the loop come along
  const inside = objects.filter((o) => { const b = objBox(o); return vctx.isPointInPath(path, b.x + b.w / 2, b.y + b.h / 2); });
  let x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  for (const o of inside) { const b = objBox(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
  x0 = Math.floor(x0) - 4; y0 = Math.floor(y0) - 4; x1 = Math.ceil(x1) + 4; y1 = Math.ceil(y1) + 4;
  const piece = mkCanvas(x1 - x0, y1 - y0);
  const pc = piece.getContext('2d', { willReadFrequently: true });
  pc.translate(-x0, -y0);
  pc.save();
  pc.clip(path);
  pc.drawImage(drawCanvas, 0, 0);
  pc.restore();
  for (const o of inside) drawObject(pc, o);
  // trim to what was actually drawn
  const data = pc.getImageData(0, 0, piece.width, piece.height).data;
  let tx0 = piece.width, ty0 = piece.height, tx1 = -1, ty1 = -1;
  for (let y = 0, i = 3; y < piece.height; y++) {
    for (let x = 0; x < piece.width; x++, i += 4) {
      if (data[i] > 8) { if (x < tx0) tx0 = x; if (x > tx1) tx1 = x; if (y < ty0) ty0 = y; if (y > ty1) ty1 = y; }
    }
  }
  if (tx1 < 0) { render(); toast('Draw a loop around something you drew.'); return; }
  const tw = tx1 - tx0 + 1, th = ty1 - ty0 + 1;
  const out = mkCanvas(tw, th);
  out.getContext('2d').drawImage(piece, tx0, ty0, tw, th, 0, 0, tw, th);
  pushUndo();
  dctx.save();
  dctx.globalCompositeOperation = 'destination-out';
  dctx.fill(path);
  dctx.restore();
  objects = objects.filter((o) => !inside.includes(o));
  page().objects = objects;
  const pid = uid();
  picCache.set(pid, out);
  const o = { id: uid(), type: 'pic', pid, src: out.toDataURL('image/png'), ar: th / tw,
    x: x0 + tx0 + tw / 2, y: y0 + ty0 + th / 2, size: tw, flip: false };
  objects.push(o);
  setTool('select');
  selected = o;
  render();
  markDirty();
  toast(page().audio || recorder ? 'It’s one piece now! Drag it around.' : 'It’s one piece now! Drag it, or tap Record and make it move.');
}

/* ---------------- undo / redo ---------------- */
function snapshot() {
  const c = mkCanvas(W, H);
  c.getContext('2d').drawImage(drawCanvas, 0, 0);
  return { c, objects: JSON.stringify(objects), bg: page().bg, bgPhoto: page().bgPhoto || null };
}
function pushUndo() {
  undoStack.push(snapshot());
  if (undoStack.length > 15) undoStack.shift();
  redoStack = [];
  updateUndoButtons();
}
function restore(s) {
  dctx.globalCompositeOperation = 'source-over';
  dctx.clearRect(0, 0, W, H);
  dctx.drawImage(s.c, 0, 0);
  objects = JSON.parse(s.objects);
  page().objects = objects;
  page().bg = s.bg;
  page().bgPhoto = s.bgPhoto;
  bgImage = null;
  if (s.bgPhoto) getPhoto(s.bgPhoto.src).then((img) => { if (page().bgPhoto === s.bgPhoto) { bgImage = img; render(); } });
  selected = null;
  render();
  markDirty();
  updateUndoButtons();
}
function undo() { if (!undoStack.length || stroke) return; redoStack.push(snapshot()); restore(undoStack.pop()); }
function redo() { if (!redoStack.length || stroke) return; undoStack.push(snapshot()); restore(redoStack.pop()); }
function updateUndoButtons() {
  $('#undo').disabled = !undoStack.length;
  $('#redo').disabled = !redoStack.length;
}

/* ---------------- saving ---------------- */
let saveTimer = null;
function markDirty() {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 700);
}
async function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!story || !dirty) return;
  dirty = false;
  const p = page();
  p.drawing = drawCanvas.toDataURL('image/png');
  p.objects = objects;
  p.thumb = makeThumb();
  story.updated = Date.now();
  try {
    await dbPut(story);
  } catch (err) {
    console.error(err);
    toast('Could not save. Is this device out of space?');
  }
  refreshThumb(pageIdx);
}
const thumbCanvas = mkCanvas(320, 200);
function makeThumb() {
  render(false);
  const t = thumbCanvas.getContext('2d');
  t.drawImage(view, GX, GY, W, H, 0, 0, 320, 200);
  render();
  return thumbCanvas.toDataURL('image/jpeg', 0.75);
}

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const photoCache = new Map();
function getPhoto(src) {
  if (!photoCache.has(src)) photoCache.set(src, loadImg(src).catch(() => { photoCache.delete(src); return null; }));
  return photoCache.get(src);
}
function drawCover(ctx, img) {
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

/* ---------------- pages ---------------- */
async function loadPage(i) {
  stopPerformance();
  stopAudio();
  pageIdx = i;
  const p = page();
  objects = p.objects || [];
  p.objects = objects;
  selected = null;
  undoStack = []; redoStack = [];
  dctx.globalCompositeOperation = 'source-over';
  dctx.clearRect(0, 0, W, H);
  bgImage = p.bgPhoto ? await getPhoto(p.bgPhoto.src) : null;
  await preloadPics(objects);
  if (p.drawing) {
    try { dctx.drawImage(await loadImg(p.drawing), 0, 0); } catch (e) { console.error(e); }
  }
  render();
  renderPages();
  renderVoice();
  updateUndoButtons();
  if (!p.thumb) { p.thumb = makeThumb(); refreshThumb(i); }
}

async function goPage(i) {
  if (i === pageIdx || recorder) return;
  await saveNow();
  await loadPage(i);
}

function renderPages() {
  const el = $('#pages');
  el.innerHTML = '';
  story.pages.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'thumb' + (i === pageIdx ? ' active' : '');
    b.setAttribute('aria-label', `Page ${i + 1}`);
    b.style.background = p.bg;
    b.innerHTML = (p.thumb ? `<img alt="" src="${p.thumb}">` : '') +
      `<span class="num">${i + 1}</span>` + (p.audio ? `<span class="has-voice">${icon('mic')}</span>` : '');
    b.onclick = () => goPage(i);
    el.append(b);
  });
  el.children[pageIdx]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('#pageLeft').disabled = pageIdx === 0;
  $('#pageRight').disabled = pageIdx === story.pages.length - 1;
}
function refreshThumb(i) {
  const b = $('#pages').children[i];
  const p = story && story.pages[i];
  if (!b || !p) return;
  let img = b.querySelector('img');
  if (!img) { img = document.createElement('img'); img.alt = ''; b.prepend(img); }
  img.src = p.thumb;
}

async function addPage() {
  if (recorder) return;
  await saveNow();
  const p = newPage();
  p.bg = page().bg;
  story.pages.splice(pageIdx + 1, 0, p);
  if (tool === 'select') setTool('pen');
  await loadPage(pageIdx + 1);
  dirty = true;
  await saveNow();
}
/* Copy this page right after it: drawing, scene, stickers and words, but not the voice
   or puppet moves, so the copy can tell the next part of the story. */
async function duplicatePage() {
  if (recorder) return;
  dirty = true;
  await saveNow();
  const p = page();
  const copy = {
    ...newPage(), bg: p.bg, bgPhoto: p.bgPhoto ? { ...p.bgPhoto } : null, drawing: p.drawing, thumb: p.thumb,
    objects: (p.objects || []).map((o) => { const c = { ...o, id: uid() }; delete c.path; return c; }),
  };
  story.pages.splice(pageIdx + 1, 0, copy);
  await loadPage(pageIdx + 1);
  dirty = true;
  await saveNow();
  toast('Page copied! Now change what happens next.');
}
async function deletePage() {
  if (recorder) return;
  if (story.pages.length === 1) {
    if (!confirm('Clear this page?')) return;
    pushUndo();
    dctx.clearRect(0, 0, W, H);
    objects.length = 0;
    selected = null;
    render();
    markDirty();
    return;
  }
  if (!confirm(`Delete page ${pageIdx + 1}?`)) return;
  story.pages.splice(pageIdx, 1);
  dirty = false;
  await loadPage(Math.min(pageIdx, story.pages.length - 1));
  await dbPut(story);
}
async function movePage(dir) {
  const j = pageIdx + dir;
  if (j < 0 || j >= story.pages.length) return;
  await saveNow();
  const pages = story.pages;
  [pages[pageIdx], pages[j]] = [pages[j], pages[pageIdx]];
  pageIdx = j;
  renderPages();
  await dbPut(story);
}

/* ---------------- voice ---------------- */
let recorder = null, recTimer = null;
async function toggleRecord() {
  if (recorder) { recorder.stop(); return; }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    toast('This browser can’t record sound.');
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    toast('Please allow the microphone to record your voice.');
    return;
  }
  const mime = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported(m));
  const target = page();
  const chunks = [];
  recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    clearInterval(recTimer);
    target.audio = new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' });
    recorder = null;
    const moved = finishPerformance();
    renderVoice();
    renderPages();
    dirty = true;
    saveNow();
    toast(moved ? 'Saved! Tap play to watch your puppet show.' : 'Voice saved on this page!');
  };
  recorder.onstart = () => { if (perf) perf.t0 = performance.now(); };
  stopPerformance();
  startPerformance(target);
  recorder.start();
  const started = Date.now();
  const btn = $('#recBtn');
  btn.classList.add('recording');
  btn.querySelector('svg').outerHTML = icon('stop');
  const tick = () => {
    const s = Math.floor((Date.now() - started) / 1000);
    $('#recLabel').textContent = `Stop  0:${String(s).padStart(2, '0')}`;
    if (s >= 59) recorder?.stop();
  };
  tick();
  recTimer = setInterval(tick, 250);
}
/* ---------------- puppet show: movement recorded with the voice ----------------
   While the voice records, every drag of a sticker or words is sampled as
   [seconds, x, y, size] into o.path. Playback moves the object along its path
   in time with the recording. */
let perf = null;
function startPerformance(target) {
  for (const o of target.objects || []) delete o.path;   // a new take replaces the old show
  perf = { t0: performance.now(), paths: new Map(), prevTool: tool };
  if (target === page()) {
    if (objects.length) {
      setTool('select');
      toast('Drag your stickers while you talk. They’ll move in your book!');
    } else {
      toast('Tip: add a sticker first, then drag it while you record.');
    }
  }
}
function recordSample(o) {
  if (!perf) return;
  const t = (performance.now() - perf.t0) / 1000;
  let p = perf.paths.get(o);
  if (!p) { p = [[0, o.x, o.y, o.size]]; perf.paths.set(o, p); }
  const last = p[p.length - 1];
  if (t - last[0] < 0.025) { last[1] = o.x; last[2] = o.y; last[3] = o.size; return; }
  p.push([t, o.x, o.y, o.size]);
}
function finishPerformance() {
  if (!perf) return false;
  let moved = false;
  for (const [o, p] of perf.paths) {
    if (p.length < 2) continue;
    o.path = p.map(([t, x, y, sz]) => [Math.round(t * 1000) / 1000, Math.round(x), Math.round(y), Math.round(sz)]);
    moved = true;
  }
  if (perf.prevTool !== 'select') setTool(perf.prevTool);
  perf = null;
  return moved;
}
function atTime(o, t) {
  const p = o.path;
  if (!p || p.length < 2 || t === null) return o;
  if (t <= p[0][0]) return { ...o, x: p[0][1], y: p[0][2], size: p[0][3] };
  const last = p[p.length - 1];
  if (t >= last[0]) return { ...o, x: last[1], y: last[2], size: last[3] };
  let i = 1;
  while (p[i][0] < t) i++;
  const a = p[i - 1], b = p[i], k = (t - a[0]) / (b[0] - a[0] || 1);
  return { ...o, x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, size: a[3] + (b[3] - a[3]) * k };
}
const isAnimated = (p) => !!p && (p.objects || []).some((o) => o.path && o.path.length > 1);

/* Play a page's voice and drive draw(t) with the audio clock; draw(null) at the end. */
let perfRun = 0;
async function performPage(p, draw) {
  const run = ++perfRun;
  const started = p.audio ? await playBlob(p.audio) : null;
  if (run !== perfRun || !isAnimated(p)) return;
  const end = Math.max(...p.objects.filter((o) => o.path).map((o) => o.path[o.path.length - 1][0]));
  const t0 = performance.now();
  const clock = started ? () => audioCtx.currentTime - started.start : () => (performance.now() - t0) / 1000;
  const step = () => {
    if (run !== perfRun) return;
    const t = clock();
    if (t > end + 0.05) { draw(null); return; }
    draw(Math.max(0, t));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function stopPerformance() {
  if (perfRun && animTime !== null) { animTime = null; if (story) render(); }
  perfRun++;
}

function renderVoice() {
  const has = !!page().audio;
  const btn = $('#recBtn');
  btn.classList.remove('recording');
  btn.querySelector('svg').outerHTML = icon('mic');
  $('#recLabel').textContent = has ? 'Record again' : 'Record voice';
  $('#playVoice').hidden = !has;
  $('#delVoice').hidden = !has;
}
/* Recordings play through Web Audio, not <audio src="blob:...">: some hosts send a
   Content-Security-Policy whose media-src blocks blob: URLs, and an AudioContext
   unlocked by a tap can keep playing later (iPad autoplay rules). */
let audioCtx = null, voiceSrc = null, playToken = 0;
const decodedAudio = new WeakMap();
function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}
async function playBlob(blob) {
  stopAudio();
  const ctx = unlockAudio();
  if (!ctx || !blob) return;
  const token = playToken;
  try {
    let buf = decodedAudio.get(blob);
    if (!buf) {
      const data = await blob.arrayBuffer();
      buf = await new Promise((res, rej) => ctx.decodeAudioData(data, res, rej));
      decodedAudio.set(blob, buf);
    }
    if (token !== playToken) return;   // something else started or stopped meanwhile
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start();
    voiceSrc = src;
    return { start: ctx.currentTime, duration: buf.duration };
  } catch (err) {
    console.error(err);
    toast('That recording can’t play on this device. Try recording it again.');
  }
}
function stopAudio() {
  playToken++;
  if (voiceSrc) { try { voiceSrc.stop(); } catch {} voiceSrc = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

/* ---------------- tools UI ---------------- */
function setTool(t) {
  tool = t;
  document.querySelectorAll('.tool[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
  view.className = 'tool-' + t;
  if (t !== 'select') { selected = null; render(); }
}
function setColor(c) {
  color = c;
  document.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s.dataset.color === c));
  if (selected && selected.type === 'text') {
    pushUndo();
    selected.color = c;
    render();
    markDirty();
  } else if (tool === 'select' || tool === 'eraser') {
    setTool('pen');
  }
}
function setSize(s) {
  size = s;
  document.querySelectorAll('.size-btn').forEach((b) => b.classList.toggle('active', +b.dataset.size === s));
  if (tool === 'select') setTool('pen');
}

function buildPalette() {
  const colors = $('#colors');
  for (const c of COLORS) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.color = c;
    b.style.background = c;
    b.setAttribute('aria-label', 'Color ' + c);
    b.onclick = () => setColor(c);
    colors.append(b);
  }
  const sizes = $('#sizes');
  for (const s of SIZES) {
    const b = document.createElement('button');
    b.className = 'size-btn';
    b.dataset.size = s;
    b.setAttribute('aria-label', 'Brush size ' + s);
    const dot = Math.min(30, 4 + s * 0.5);
    b.innerHTML = `<i style="width:${dot}px;height:${dot}px"></i>`;
    b.onclick = () => setSize(s);
    sizes.append(b);
  }
}

/* stickers */
let stickerTab = 'Animals';
function buildStickers() {
  const tabs = $('#stickerTabs');
  tabs.innerHTML = '';
  for (const name of Object.keys(STICKERS)) {
    const b = document.createElement('button');
    b.textContent = name;
    b.className = name === stickerTab ? 'active' : '';
    b.onclick = () => { stickerTab = name; buildStickers(); };
    tabs.append(b);
  }
  const grid = $('#stickerGrid');
  grid.innerHTML = '';
  for (const ch of STICKERS[stickerTab]) {
    const b = document.createElement('button');
    b.textContent = ch;
    b.onclick = () => addSticker(ch);
    grid.append(b);
  }
}
function addSticker(ch) {
  pushUndo();
  const jitter = () => (Math.random() - 0.5) * 240;
  const o = { id: uid(), type: 'sticker', char: ch, x: W / 2 + jitter(), y: H / 2 + jitter(), size: 240, flip: false };
  objects.push(o);
  closePanels();
  setTool('select');
  selected = o;
  render();
  markDirty();
}

/* scenes: colors, photo library, own photos */
let bgTab = 'Colors';
const LIBRARY = window.PHOTO_BACKGROUNDS || [];
function photoCredit(ph) {
  const artist = (ph.artist || 'Unknown').replace(/\s*\(.*$/, '').slice(0, 60);
  return `“${ph.name}” by ${artist}, ${ph.license || 'see source'}, via Wikimedia Commons`;
}
function buildBackgrounds() {
  const p = page();
  const tabs = $('#bgTabs');
  tabs.innerHTML = '';
  for (const name of ['Colors', 'Nature', 'Animals', 'My photos']) {
    const b = document.createElement('button');
    b.textContent = name;
    b.className = name === bgTab ? 'active' : '';
    b.onclick = () => { bgTab = name; buildBackgrounds(); };
    tabs.append(b);
  }
  const grid = $('#bgGrid');
  grid.innerHTML = '';
  grid.className = 'bg-grid' + (bgTab === 'Colors' ? '' : ' photos');
  const photoBtn = (src, name, active, onclick) => {
    const b = document.createElement('button');
    b.className = active ? 'active' : '';
    b.setAttribute('aria-label', name);
    b.innerHTML = `<img alt="" loading="lazy" src="${src}"><span class="ph-name"></span>`;
    b.querySelector('.ph-name').textContent = name;
    b.onclick = onclick;
    grid.append(b);
  };
  if (bgTab === 'Colors') {
    for (const c of PAPERS) {
      const b = document.createElement('button');
      b.style.background = c;
      b.className = !p.bgPhoto && p.bg === c ? 'active' : '';
      b.setAttribute('aria-label', 'Paper ' + c);
      b.onclick = () => setBackground({ color: c });
      grid.append(b);
    }
  } else if (bgTab === 'My photos') {
    // a camera button for every device that has one (desktop file pickers can't take pictures)
    if (navigator.mediaDevices?.getUserMedia) {
      const snap = document.createElement('button');
      snap.className = 'btn primary photo-pick';
      snap.innerHTML = icon('camera') + 'Take a picture';
      snap.onclick = () => { closePanels(); openCamera(); };
      grid.append(snap);
    }
    const pick = document.createElement('button');
    pick.className = 'btn ' + (navigator.mediaDevices?.getUserMedia ? 'ghost' : 'primary') + ' photo-pick';
    pick.innerHTML = icon('paper') + (navigator.mediaDevices?.getUserMedia ? 'Pick a photo' : 'Take or pick a photo');
    pick.onclick = () => $('#photoInput').click();
    grid.append(pick);
    const seen = new Set();
    const mine = story.pages.map((pg) => pg.bgPhoto).filter((ph) => ph && ph.kind === 'own' && !seen.has(ph.id) && seen.add(ph.id));
    if (!mine.length) {
      const hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = 'Use a picture of your room, your pet, or your backyard as the scene!';
      grid.append(hint);
    }
    for (const ph of mine) photoBtn(ph.src, 'My photo', p.bgPhoto?.id === ph.id, () => setBackground({ photo: ph }));
  } else {
    for (const ph of LIBRARY.filter((x) => x.group === bgTab)) {
      photoBtn(ph.thumb, ph.name, p.bgPhoto?.id === ph.id, () => setBackground({
        photo: { kind: 'library', id: ph.id, src: ph.file, name: ph.name, credit: photoCredit(ph), source: ph.source },
      }));
    }
  }
  $('#bgCredit').textContent = p.bgPhoto?.credit ? 'Photo: ' + p.bgPhoto.credit : '';
}
async function setBackground({ color, photo }) {
  const p = page();
  if (photo) {
    const img = await getPhoto(photo.src);
    if (!img) { toast('That picture didn’t load. Try another!'); return; }
    pushUndo();
    p.bgPhoto = photo;
    bgImage = img;
  } else {
    pushUndo();
    p.bg = color;
    p.bgPhoto = null;
    bgImage = null;
  }
  buildBackgrounds();
  render();
  markDirty();
}
async function onPhotoPicked(file) {
  if (!file) return;
  try {
    // read as a data: URL (blob: URLs can be blocked by the host's img-src policy)
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.readAsDataURL(file);
    });
    const img = await loadImg(dataUrl);
    const c = mkCanvas(W, H);
    drawCover(c.getContext('2d'), img);
    const src = c.toDataURL('image/jpeg', 0.85);
    await setBackground({ photo: { kind: 'own', id: uid(), src, name: 'My photo' } });
  } catch {
    toast('I couldn’t open that picture.');
  }
}

/* ---------------- camera ---------------- */
let camStream = null, camFacing = 'user';
async function openCamera() {
  const dlg = $('#cameraDialog');
  if (!dlg.open) dlg.showModal();
  showCamState('live');
  stopCamera();
  const msg = $('#camMsg');
  msg.hidden = false;
  msg.textContent = 'Starting the camera…';
  try {
    camStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: camFacing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false,
    });
    if (!dlg.open) { stopCamera(); return; }
    const v = $('#camVideo');
    v.srcObject = camStream;
    const settings = camStream.getVideoTracks()[0]?.getSettings?.() || {};
    v.classList.toggle('mirror', settings.facingMode !== 'environment');
    await v.play().catch(() => {});
    msg.hidden = true;
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    $('#camSwitch').hidden = cams.length < 2;
  } catch (err) {
    console.error(err);
    msg.textContent = err && err.name === 'NotAllowedError'
      ? 'The camera is blocked. Ask a grown-up to allow the camera for this site, then try again.'
      : 'I couldn’t find a camera. You can pick a photo instead.';
    $('#camSnap').hidden = true;
  }
}
function showCamState(state) {
  const live = state === 'live';
  $('#camVideo').hidden = !live;
  $('#camShot').hidden = live;
  $('#camSnap').hidden = !live;
  $('#camSwitch').hidden = !live || $('#camSwitch').hidden;
  $('#camRetake').hidden = live;
  $('#camUse').hidden = live;
}
function stopCamera() {
  if (camStream) camStream.getTracks().forEach((t) => t.stop());
  camStream = null;
  $('#camVideo').srcObject = null;
}
function snapCamera() {
  const v = $('#camVideo');
  if (!v.videoWidth) return;
  const c = $('#camShot');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const s = Math.max(W / v.videoWidth, H / v.videoHeight);
  const w = v.videoWidth * s, h = v.videoHeight * s;
  ctx.save();
  if (v.classList.contains('mirror')) { ctx.translate(W, 0); ctx.scale(-1, 1); }   // keep it the way it looked
  ctx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
  ctx.restore();
  stopCamera();
  showCamState('shot');
}
async function useSnapshot() {
  const src = $('#camShot').toDataURL('image/jpeg', 0.85);
  closeCamera();
  await setBackground({ photo: { kind: 'own', id: uid(), src, name: 'My photo' } });
}
function closeCamera() {
  stopCamera();
  const dlg = $('#cameraDialog');
  if (dlg.open) dlg.close();
}

function openPanel(id) {
  const el = $(id);
  const wasOpen = !el.hidden;
  closePanels();
  if (!wasOpen) el.hidden = false;
}
function closePanels() { document.querySelectorAll('.panel').forEach((p) => { p.hidden = true; }); }

/* words */
let editingText = null;
let recognizer = null;
function openTextDialog(existing = null) {
  closePanels();
  editingText = existing;
  const dlg = $('#textDialog');
  $('#textTitle').textContent = existing ? 'Change words' : 'Add words';
  $('#textOk').textContent = existing ? 'Done' : 'Add';
  $('#textInput').value = existing ? existing.text : '';
  $('#bubble').checked = existing ? !!existing.bubble : false;
  const sz = existing ? existing.size : 84;
  const radios = [...document.querySelectorAll('input[name="tsize"]')];
  (radios.find((r) => +r.value === sz) || radios[1]).checked = true;
  dlg.returnValue = '';
  dlg.showModal();
  setTimeout(() => $('#textInput').focus(), 50);
}
function onTextDialogClose() {
  stopDictation();
  const dlg = $('#textDialog');
  if (dlg.returnValue !== 'ok') return;
  const text = $('#textInput').value.trim();
  if (!text) return;
  const tsize = +document.querySelector('input[name="tsize"]:checked').value;
  const bubble = $('#bubble').checked;
  pushUndo();
  if (editingText) {
    Object.assign(editingText, { text, size: tsize, bubble });
    selected = editingText;
  } else {
    const o = { id: uid(), type: 'text', text, x: W / 2, y: bubble ? H * 0.3 : H * 0.82, size: tsize, color: color === '#ffffff' && !bubble ? '#2b2d42' : color, bubble, flip: false };
    if (bubble && isLight(o.color)) o.color = '#2b2d42';
    objects.push(o);
    selected = o;
  }
  setTool('select');
  selected = selected || null;
  render();
  markDirty();
}
function isLight(hex) { return !isDark(hex); }

function startDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  if (recognizer) { stopDictation(); return; }
  recognizer = new SR();
  recognizer.lang = navigator.language || 'en-US';
  recognizer.interimResults = false;
  recognizer.continuous = false;
  const input = $('#textInput');
  recognizer.onresult = (e) => {
    const said = Array.from(e.results).map((r) => r[0].transcript).join(' ').trim();
    if (!said) return;
    const cur = input.value.trim();
    const sentence = said.charAt(0).toUpperCase() + said.slice(1);
    input.value = (cur ? cur + ' ' : '') + sentence + (/[.!?]$/.test(sentence) ? '' : '.');
  };
  recognizer.onend = () => { recognizer = null; $('#dictate').classList.remove('listening'); };
  recognizer.onerror = () => { toast('I couldn’t hear that. Try again!'); };
  $('#dictate').classList.add('listening');
  recognizer.start();
}
function stopDictation() { if (recognizer) { try { recognizer.stop(); } catch {} } }

/* selection toolbar */
function positionSelBar() {
  const bar = $('#selBar');
  if (!selected || stroke || drag?.moving) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.querySelector('[data-act="edit"]').hidden = selected.type !== 'text';
  const scale = view.clientWidth / VW;
  const b = objBox(selected);
  const stageRect = $('#stage').getBoundingClientRect();
  const canvasRect = view.getBoundingClientRect();
  const ox = canvasRect.left - stageRect.left + GX * scale, oy = canvasRect.top - stageRect.top + GY * scale;
  const barW = bar.offsetWidth, barH = bar.offsetHeight;
  let cx = ox + (b.x + b.w / 2) * scale;
  cx = Math.max(barW / 2 + 4, Math.min(stageRect.width - barW / 2 - 4, cx));
  let top = oy + (b.y - 14) * scale - barH - 6;
  if (top < 4) top = oy + (b.y + b.h + 24) * scale + 18;
  top = Math.min(top, stageRect.height - barH - 4);
  bar.style.left = cx + 'px';
  bar.style.top = Math.max(4, top) + 'px';
}
function selAction(act) {
  const o = selected;
  if (!o) return;
  if (act === 'edit') { openTextDialog(o); return; }
  pushUndo();
  const [min, max] = sizeLimits(o);
  if (act === 'bigger') o.size = Math.min(max, Math.round(o.size * 1.2));
  if (act === 'smaller') o.size = Math.max(min, Math.round(o.size / 1.2));
  if (act === 'flip') o.flip = !o.flip;
  if (act === 'front') { objects.splice(objects.indexOf(o), 1); objects.push(o); }
  if (act === 'copy') {
    const c = { ...o, id: uid(), x: Math.min(W - 60, o.x + 60), y: Math.min(H - 60, o.y + 60) };
    delete c.path;
    objects.push(c);
    selected = c;
  }
  if (act === 'delete') { objects.splice(objects.indexOf(o), 1); selected = null; }
  render();
  markDirty();
}

/* ---------------- pointer input ---------------- */
let activePointer = null;
let drag = null;
function toPoint(e) {
  const r = view.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (VW / r.width) - GX,
    y: (e.clientY - r.top) * (VH / r.height) - GY,
    p: e.pressure || 0.5,
    pen: e.pointerType === 'pen',
  };
}
view.addEventListener('pointerdown', (e) => {
  if (activePointer !== null) return;
  if (e.button > 0) return;
  closePanels();
  stopPerformance();
  activePointer = e.pointerId;
  try { view.setPointerCapture(e.pointerId); } catch {}
  const pt = toPoint(e);

  if (tool === 'select') {
    if (hitHandle(pt)) {
      const b = objBox(selected);
      const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      drag = { mode: 'resize', obj: selected, c, d0: Math.max(10, Math.hypot(pt.x - c.x, pt.y - c.y)), s0: selected.size, pushed: false };
      recordSample(selected);
    } else {
      const o = hitObject(pt);
      selected = o;
      drag = o ? { mode: 'move', obj: o, dx: pt.x - o.x, dy: pt.y - o.y, pushed: false, start: pt } : null;
      if (o) recordSample(o);
      render();
    }
    return;
  }
  if (tool === 'lasso') {
    lasso = [pt];
    render();
    return;
  }
  if (tool === 'fill') {
    if (fillPiece(pt)) return;
    pushUndo();
    floodFill(dctx, W, H, pt.x, pt.y, color);
    render();
    markDirty();
    return;
  }
  beginStroke(pt);
});
view.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer) return;
  if (stroke) {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) extendStroke(toPoint(ev));
    return;
  }
  if (lasso) {
    const pt = toPoint(e), last = lasso[lasso.length - 1];
    if (Math.hypot(pt.x - last.x, pt.y - last.y) > 4) { lasso.push(pt); requestRender(); }
    return;
  }
  if (!drag) return;
  const pt = toPoint(e);
  if (!drag.pushed) {
    if (drag.mode === 'move' && Math.hypot(pt.x - drag.start.x, pt.y - drag.start.y) < 6) return;
    pushUndo();
    drag.pushed = true;
  }
  drag.moving = true;
  const o = drag.obj;
  if (drag.mode === 'move') {
    // it can go fully off the page, but a bit always stays in view to grab again
    const b = objBox(o), keep = 50;
    const nx = Math.max(-GX - b.w / 2 + keep, Math.min(W + GX + b.w / 2 - keep, pt.x - drag.dx));
    const ny = Math.max(-GY - b.h / 2 + keep, Math.min(H + GY + b.h / 2 - keep, pt.y - drag.dy));
    if (!perf && o.path) for (const s of o.path) { s[1] += nx - o.x; s[2] += ny - o.y; }   // moving a puppet later moves its whole show
    o.x = nx;
    o.y = ny;
  } else {
    const [min, max] = sizeLimits(o);
    const d = Math.hypot(pt.x - drag.c.x, pt.y - drag.c.y);
    o.size = Math.max(min, Math.min(max, Math.round(drag.s0 * d / drag.d0)));
  }
  recordSample(o);
  requestRender();
});
function endPointer(e) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  if (stroke) endStroke();
  if (lasso) finishLasso();
  if (drag) {
    if (drag.pushed) markDirty();
    drag = null;
    render();
  }
}
view.addEventListener('pointerup', endPointer);
view.addEventListener('pointercancel', endPointer);
view.addEventListener('dblclick', (e) => {
  if (tool !== 'select') return;
  const o = hitObject(toPoint(e));
  if (o && o.type === 'text') openTextDialog(o);
});

/* ---------------- layout ---------------- */
function fitCanvas() {
  const stage = $('#stage');
  const sw = stage.clientWidth, sh = stage.clientHeight;
  if (!sw || !sh) return;
  const scale = Math.min(sw / (W + 2 * OFFSTAGE_X), sh / (H + 2 * OFFSTAGE_Y));
  VW = Math.round(sw / scale); VH = Math.round(sh / scale);
  GX = Math.round((VW - W) / 2); GY = Math.round((VH - H) / 2);
  if (view.width !== VW || view.height !== VH) { view.width = VW; view.height = VH; }
  view.style.width = sw + 'px';
  view.style.height = sh + 'px';
  if (story && page()) render();
}
new ResizeObserver(fitCanvas).observe($('#stage'));

/* ---------------- bookshelf ---------------- */
async function showHome() {
  stopAudio();
  if (recorder) recorder.stop();
  if (story) await saveNow();
  story = null;
  closePanels();
  $('#editor').hidden = true;
  $('#home').hidden = false;
  const all = (await dbAll()).sort((a, b) => b.updated - a.updated);
  const shelf = $('#shelf');
  shelf.innerHTML = '';
  $('#emptyShelf').hidden = all.length > 0;
  for (const s of all) {
    const wrap = document.createElement('div');
    wrap.className = 'book-wrap';
    const b = document.createElement('button');
    b.className = 'book';
    const cover = s.pages[0]?.thumb;
    b.innerHTML = `<span class="book-cover" style="background:${s.pages[0]?.bg || '#fff'}">${cover ? `<img alt="" src="${cover}">` : ''}</span>
      <span class="book-title"></span>
      <span class="book-meta">${s.pages.length} page${s.pages.length === 1 ? '' : 's'} · ${timeAgo(s.updated)}</span>`;
    b.querySelector('.book-title').textContent = s.title || 'Untitled';
    b.onclick = () => openStory(s);
    const del = document.createElement('button');
    del.className = 'book-del';
    del.setAttribute('aria-label', 'Delete ' + (s.title || 'book'));
    del.innerHTML = icon('trash');
    del.onclick = async () => {
      if (!confirm(`Delete “${s.title || 'Untitled'}” forever?`)) return;
      await dbDel(s.id);
      showHome();
    };
    wrap.append(b, del);
    shelf.append(wrap);
  }
}
function timeAgo(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
async function newStory() {
  const s = { id: uid(), title: 'My Story', created: Date.now(), updated: Date.now(), pages: [newPage()] };
  await dbPut(s);
  await openStory(s);
  const t = $('#title');
  t.focus();
  t.select();
}
async function openStory(s) {
  story = s;
  dirty = false;
  $('#home').hidden = true;
  $('#editor').hidden = false;
  $('#title').value = s.title;
  fitCanvas();
  setTool(tool);
  await loadPage(0);
}

/* ---------------- read-my-book player ---------------- */
let playerFrames = [], playerIdx = 0;
async function renderPageBase(p) {
  const c = mkCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  if (p.bgPhoto) { const img = await getPhoto(p.bgPhoto.src); if (img) drawCover(ctx, img); }
  if (p.drawing) { try { ctx.drawImage(await loadImg(p.drawing), 0, 0); } catch {} }
  await preloadPics(p.objects);
  return c;
}
function drawPageAt(c, base, p, t) {
  const ctx = c.getContext('2d');
  ctx.drawImage(base, 0, 0);
  for (const o of p.objects || []) drawObject(ctx, atTime(o, t));
}
async function renderPageCanvas(p) {
  const base = await renderPageBase(p);
  const c = mkCanvas(W, H);
  drawPageAt(c, base, p, null);
  return c;
}
function titleCard(text, sub) {
  const c = mkCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff7ec';
  ctx.fillRect(0, 0, W, H);
  const dots = ['#ff8a5c', '#ffc94d', '#5cc8a8', '#6fa8ff', '#ff7eb6'];
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.fillStyle = dots[i % dots.length];
    ctx.globalAlpha = 0.5;
    const a = (i / 26) * Math.PI * 2;
    ctx.arc(W / 2 + Math.cos(a) * 680, H / 2 + Math.sin(a) * 420, 18 + (i % 3) * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawObject(ctx, { type: 'text', text, x: W / 2, y: H / 2 - 30, size: text.length > 24 ? 110 : 150, color: '#2b2d42', bubble: false });
  if (sub) {
    ctx.font = `700 54px ${TEXT_FONT}`;
    ctx.fillStyle = '#6b6f85';
    ctx.textAlign = 'center';
    ctx.fillText(sub, W / 2, H - 170);
  }
  return c;
}
async function openPlayer() {
  if (recorder) recorder.stop();
  await saveNow();
  selected = null;
  render();
  const title = (story.title || 'My Story').trim();
  playerFrames = [{ canvas: titleCard(title, 'a Storybloom book'), page: null }];
  for (const p of story.pages) {
    const base = await renderPageBase(p);
    const canvas = mkCanvas(W, H);
    drawPageAt(canvas, base, p, null);
    playerFrames.push({ canvas, base, page: p });
  }
  playerFrames.push({ canvas: titleCard('The End', ''), page: null });
  $('#player').hidden = false;
  $('#playerStage').innerHTML = '';
  playerIdx = 0;
  showFrame(0, 0);
}
function frameDraw(frame) { return (t) => drawPageAt(frame.canvas, frame.base, frame.page, t); }
function showFrame(i, dir) {
  stopAudio();
  stopPerformance();
  const stage = $('#playerStage');
  const old = stage.querySelector('.player-page:not(.leaving)');
  if (old) {
    old.classList.add('leaving', dir >= 0 ? 'leave-next' : 'leave-prev');
    setTimeout(() => old.remove(), 460);
  }
  const wrap = document.createElement('div');
  wrap.className = 'player-page ' + (dir >= 0 ? 'enter-next' : 'enter-prev');
  wrap.append(playerFrames[i].canvas);
  stage.append(wrap);
  playerIdx = i;
  const total = playerFrames.length;
  $('#playerCount').textContent = i === 0 ? 'Cover' : i === total - 1 ? 'The End' : `Page ${i} of ${total - 2}`;
  $('#prevPage').disabled = i === 0;
  $('#nextPage').disabled = i === total - 1;
  const p = playerFrames[i].page;
  const hasWords = !!p && (p.objects || []).some((o) => o.type === 'text');
  $('#readAloud').hidden = !(p && (p.audio || hasWords));
  $('#playerCredit').textContent = p?.bgPhoto?.credit ? 'Photo: ' + p.bgPhoto.credit : '';
  if (i === 0) speak(story.title || 'My Story');
  else if (p) {
    const frame = playerFrames[i];
    if (isAnimated(p)) drawPageAt(frame.canvas, frame.base, p, 0);   // puppets wait at their starting spots
    if (p.audio) setTimeout(() => playerIdx === i && performPage(p, frameDraw(frame)), 450);
  }
}
function readCurrent() {
  const p = playerFrames[playerIdx]?.page;
  if (!p) return;
  if (p.audio) {
    const frame = playerFrames[playerIdx];
    if (isAnimated(p)) drawPageAt(frame.canvas, frame.base, p, 0);
    performPage(p, frameDraw(frame));
    return;
  }
  const words = (p.objects || []).filter((o) => o.type === 'text').sort((a, b) => a.y - b.y || a.x - b.x).map((o) => o.text).join('. ');
  speak(words);
}
function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}
function turn(dir) {
  const j = playerIdx + dir;
  if (j < 0 || j >= playerFrames.length) return;
  showFrame(j, dir);
}
function closePlayer() {
  stopAudio();
  stopPerformance();
  $('#player').hidden = true;
  $('#playerStage').innerHTML = '';
  playerFrames = [];
}
let swipeX = null;
$('#playerStage').addEventListener('pointerdown', (e) => { swipeX = e.clientX; });
$('#playerStage').addEventListener('pointerup', (e) => {
  if (swipeX === null) return;
  const dx = e.clientX - swipeX;
  swipeX = null;
  if (Math.abs(dx) > 50) turn(dx < 0 ? 1 : -1);
  else turn(e.clientX > window.innerWidth / 2 ? 1 : -1);
});

/* ---------------- print / save as PDF ---------------- */
async function printBook() {
  await saveNow();
  const area = $('#printArea');
  area.innerHTML = '';
  const cover = document.createElement('div');
  cover.className = 'print-page';
  const h = document.createElement('h1');
  h.textContent = story.title || 'My Story';
  cover.append(h);
  area.append(cover);
  for (let i = 0; i < story.pages.length; i++) {
    const c = await renderPageCanvas(story.pages[i]);
    const div = document.createElement('div');
    div.className = 'print-page';
    const img = new Image();
    img.src = c.toDataURL('image/jpeg', 0.92);
    await img.decode().catch(() => {});
    const n = document.createElement('div');
    n.className = 'pnum';
    n.textContent = String(i + 1);
    div.append(img, n);
    if (story.pages[i].bgPhoto?.credit) {
      const cr = document.createElement('div');
      cr.className = 'pcredit';
      cr.textContent = 'Photo: ' + story.pages[i].bgPhoto.credit;
      div.append(cr);
    }
    area.append(div);
  }
  window.print();
}

/* ---------------- toast ---------------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------------- wire up ---------------- */
function wire() {
  $('#newStory').onclick = newStory;
  $('#toHome').onclick = showHome;
  $('#title').addEventListener('input', (e) => { story.title = e.target.value; markDirty(); });
  $('#title').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  $('#undo').onclick = undo;
  $('#redo').onclick = redo;
  $('#playBtn').onclick = openPlayer;
  $('#printBtn').onclick = printBook;
  document.querySelectorAll('.tool[data-tool]').forEach((b) => { b.onclick = () => { closePanels(); setTool(b.dataset.tool); }; });
  $('#stickerBtn').onclick = () => { buildStickers(); openPanel('#stickerPanel'); };
  $('#bgBtn').onclick = () => { buildBackgrounds(); openPanel('#bgPanel'); };
  $('#camCancel').onclick = closeCamera;
  $('#camSnap').onclick = snapCamera;
  $('#camRetake').onclick = openCamera;
  $('#camUse').onclick = useSnapshot;
  $('#camSwitch').onclick = () => { camFacing = camFacing === 'user' ? 'environment' : 'user'; openCamera(); };
  $('#cameraDialog').addEventListener('close', stopCamera);   // Esc closes it too
  $('#photoInput').addEventListener('change', (e) => { onPhotoPicked(e.target.files[0]); e.target.value = ''; });
  $('#textBtn').onclick = () => openTextDialog();
  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = closePanels; });
  $('#selBar').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (b) selAction(b.dataset.act);
  });
  $('#textDialog').addEventListener('close', onTextDialogClose);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#dictate').hidden = !SR;
  $('#dictate').onclick = startDictation;

  $('#recBtn').onclick = toggleRecord;
  $('#playVoice').onclick = () => {
    if (!page().audio) return;
    selected = null;
    if (isAnimated(page())) { animTime = 0; render(); }
    performPage(page(), (t) => { animTime = t; render(); });
  };
  $('#delVoice').onclick = () => {
    if (!confirm('Delete the voice on this page?')) return;
    stopAudio();
    stopPerformance();
    page().audio = null;
    for (const o of objects) delete o.path;
    renderVoice();
    renderPages();
    dirty = true;
    saveNow();
  };
  $('#addPage').onclick = addPage;
  $('#pageDel').onclick = deletePage;
  $('#pageDup').onclick = duplicatePage;
  $('#pageLeft').onclick = () => movePage(-1);
  $('#pageRight').onclick = () => movePage(1);

  $('#closePlayer').onclick = closePlayer;
  $('#prevPage').onclick = () => turn(-1);
  $('#nextPage').onclick = () => turn(1);
  $('#readAloud').onclick = readCurrent;

  document.addEventListener('keydown', (e) => {
    if (!$('#player').hidden) {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); turn(1); }
      if (e.key === 'ArrowLeft') turn(-1);
      if (e.key === 'Escape') closePlayer();
      return;
    }
    if (!story || e.target.matches('input, textarea') || $('#textDialog').open || $('#cameraDialog').open) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) { e.preventDefault(); selAction('delete'); }
    else if (e.key === 'Escape') { closePanels(); selected = null; render(); }
  });

  // the first tap anywhere unlocks sound for the whole session
  document.addEventListener('pointerdown', unlockAudio, { capture: true });
  document.addEventListener('keydown', unlockAudio, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  window.addEventListener('pagehide', () => saveNow());
}

async function init() {
  paintIcons();
  buildPalette();
  wire();
  setColor(COLORS[0]);
  setSize(SIZES[1]);
  try {
    db = await openDB();
  } catch (e) {
    console.error(e);
    document.body.innerHTML = '<p style="padding:40px;font:20px sans-serif">This browser can’t save books here. Try Safari or Chrome.</p>';
    return;
  }
  navigator.storage?.persist?.().catch(() => {});
  await showHome();
}
init();
})();
