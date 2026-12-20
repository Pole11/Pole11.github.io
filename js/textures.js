import * as THREE from '../vendor/three.module.js';
import { CFG, fullName } from './util.js';

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.canvas = c;
  return t;
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrap(g, text, maxW) {
  const words = String(text).split(/\s+/); const lines = []; let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// Floating text label (always faces the camera)
export function textSprite(text, { size = 0.35, bg = 'rgba(20,10,25,0.8)', color = '#fff', font = 600, sub = '' } = {}) {
  const fs = 48;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `${font} ${fs}px system-ui, sans-serif`;
  let w = meas.measureText(text).width;
  if (sub) { meas.font = `400 ${fs * 0.6}px system-ui, sans-serif`; w = Math.max(w, meas.measureText(sub).width); }
  const W = Math.ceil(w + 40), H = sub ? 110 : 70;
  const tex = canvasTex(W, H, g => {
    g.fillStyle = bg; roundRect(g, 0, 0, W, H, 22); g.fill();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${font} ${fs}px system-ui, sans-serif`;
    g.fillText(text, W / 2, sub ? 38 : H / 2 + 2);
    if (sub) { g.globalAlpha = 0.8; g.font = `400 ${fs * 0.6}px system-ui, sans-serif`; g.fillText(sub, W / 2, 84); }
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(size * W / H, size, 1);
  return sp;
}

export function thoughtSprite(text) {
  const fs = 40;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `italic 500 ${fs}px Georgia, serif`;
  const W = Math.ceil(meas.measureText(text).width + 70), H = 110;
  const tex = canvasTex(W, H, g => {
    g.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(g, 4, 4, W - 8, 78, 39); g.fill();
    g.beginPath(); g.arc(30, 92, 9, 0, 7); g.fill();
    g.beginPath(); g.arc(14, 104, 5, 0, 7); g.fill();
    g.fillStyle = '#7a2c52'; g.font = `italic 500 ${fs}px Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, 44);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(0.55 * W / H, 0.55, 1);
  return sp;
}

export function signTex(title, subtitle, bg = '#1d1d28', fg = '#fff') {
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = bg; roundRect(g, 0, 0, w, h, 24); g.fill();
    g.fillStyle = fg; g.textAlign = 'center';
    g.font = '700 64px system-ui, sans-serif'; g.fillText(title, w / 2, subtitle ? 78 : 100);
    if (subtitle) { g.font = '400 34px system-ui, sans-serif'; g.globalAlpha = .8; g.fillText(subtitle, w / 2, 128); }
  });
}

function star(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

// Back of the laptop lid, drawn after Riccardo's photo: silver lid, slanted-bar logo in the
// middle, 6 coloured stars top left, "I am a JESUS follower" sticker bottom right.
// config.laptop.backImage can replace it with a photo.
const STICKER_FONT = 'assets/fonts/shrikhand-latin-400-normal.woff2';
let stickerFont = null;
function loadStickerFont() {
  if (!stickerFont && window.FontFace) {
    stickerFont = new FontFace('Shrikhand', `url(${STICKER_FONT})`).load()
      .then(f => { document.fonts.add(f); return true; }).catch(() => false);
  }
  return stickerFont || Promise.resolve(false);
}

function drawSticker(g, x, y, s) {
  // the sticker's outline: narrow top row, wide middle row, medium bottom row (all rounded)
  const rows = [[0.36, 0.0, 0.64, 0.27], [0.0, 0.22, 1.0, 0.36], [0.12, 0.55, 0.62, 0.3]];
  const shape = () => {
    g.beginPath();
    for (const [rx, ry, rw, rh] of rows) {
      const X = x + rx * s, Y = y + ry * s * 0.6, W = rw * s, H = rh * s * 0.6, r = Math.min(H, W) * 0.45;
      g.moveTo(X + r, Y); g.arcTo(X + W, Y, X + W, Y + H, r); g.arcTo(X + W, Y + H, X, Y + H, r);
      g.arcTo(X, Y + H, X, Y, r); g.arcTo(X, Y, X + W, Y, r); g.closePath();
    }
  };
  g.lineJoin = 'round';
  const layer = (col, grow) => { shape(); g.fillStyle = col; g.fill(); if (grow) { g.strokeStyle = col; g.lineWidth = grow * 2; g.stroke(); } };
  layer('#3aa58f', s * 0.09);    // teal border
  layer('#f6ecd2', s * 0.05);    // cream
  layer('#f0a03c', s * 0.035);   // orange band
  layer('#f6ecd2', s * 0.012);   // cream inside
  const red = '#d7263d';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = red; g.font = `600 ${s * 0.12}px system-ui, "Segoe UI", sans-serif`;
  g.fillText('I am a', x + s * 0.66, y + s * 0.135);
  g.fillText('follower', x + s * 0.43, y + s * 0.47);
  // JESUS: retro italic, red with a white and orange outline
  g.save(); g.translate(x + s * 0.5, y + s * 0.33); g.rotate(-0.06);
  g.font = `${s * 0.2}px Shrikhand, "Arial Black", Georgia, serif`;
  g.lineWidth = s * 0.045; g.strokeStyle = '#f0a03c'; g.strokeText('JESUS', 0, 0);
  g.lineWidth = s * 0.025; g.strokeStyle = '#ffffff'; g.strokeText('JESUS', 0, 0);
  g.fillStyle = red; g.fillText('JESUS', 0, 0);
  g.restore();
  g.fillStyle = '#f6ecd2'; g.font = `600 ${s * 0.032}px system-ui, sans-serif`;
  g.fillText('Sostegno Chiesa Cattolica', x + s * 0.37, y + s * 0.585);
}

export function laptopBackTex() {
  const L = CFG.laptop || {};
  const draw = (g, w, h) => {
    // warm silver aluminium
    const grd = g.createLinearGradient(0, 0, w * 0.3, h);
    grd.addColorStop(0, '#d9d6cf'); grd.addColorStop(1, '#c3c0b9');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // slanted-bar logo in the centre
    g.strokeStyle = '#1b1b1d'; g.lineWidth = w * 0.011; g.lineCap = 'butt';
    const cx = w * 0.505, cy = h * 0.49, k = w / 1460;
    const bar = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(cx + x1 * k, cy + y1 * k); g.lineTo(cx + x2 * k, cy + y2 * k); g.stroke(); };
    bar(-25, -115, -88, 40);   // tall left
    bar(-10, -35, -40, 40);    // short
    bar(30, -35, -30, 120);    // tall descender
    bar(87, -35, 57, 40);      // short right
    // six coloured stars, top left (positions and colours from the photo)
    const cols = L.starColors || ['#c9a227', '#6a3fa0', '#2e9a5a', '#2b3a7a', '#d6333f', '#1f6b52'];
    const pos = [[0.085, 0.085], [0.155, 0.105], [0.21, 0.1], [0.1, 0.18], [0.18, 0.175], [0.145, 0.235]];
    cols.slice(0, 6).forEach((c, i) => { g.fillStyle = c; star(g, pos[i][0] * w, pos[i][1] * h, w * 0.026); });
    // sticker bottom right
    drawSticker(g, w * 0.765, h * 0.745, w * 0.185);
  };
  const tex = canvasTex(1536, 1024, draw);
  // redraw once the retro font has loaded
  loadStickerFont().then(ok => { if (ok && !L.backImage) { draw(tex.userData.canvas.getContext('2d'), 1536, 1024); tex.needsUpdate = true; } });
  if (L.backImage) {
    new THREE.ImageLoader().load(L.backImage, img => {
      const c = tex.userData.canvas, g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height); tex.needsUpdate = true;
    });
  }
  return tex;
}

// Laptop screen: shows the chat transcript, redrawn when the user chats
export function laptopScreenTex() {
  const tex = canvasTex(768, 480, () => {});
  tex.userData.draw = (messages) => {
    const c = tex.userData.canvas, g = c.getContext('2d'), w = c.width, h = c.height;
    const PAD = 34, BAR = 44, INPUT = 64;
    g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, w, h);
    // messages, clipped to the area between the top bar and the input box
    g.save();
    g.beginPath(); g.rect(0, BAR + 8, w, h - BAR - INPUT - 16); g.clip();
    g.font = '20px system-ui, sans-serif';
    let y = h - INPUT - 14;
    for (let i = messages.length - 1; i >= 0 && y > BAR + 8; i--) {
      const m = messages[i];
      const lines = wrap(g, m.text, w * 0.6).slice(0, 4);
      const bh = lines.length * 26 + 18;
      const bw = Math.max(...lines.map(l => g.measureText(l).width)) + 32;
      y -= bh;
      const x = m.from === 'user' ? w - bw - PAD : PAD;
      g.fillStyle = m.from === 'user' ? '#00ff80' : '#ffffff';
      roundRect(g, x, y, bw, bh, 14); g.fill();
      if (m.from !== 'user') { g.strokeStyle = '#dde'; g.lineWidth = 1; g.stroke(); }
      g.fillStyle = '#14201a';
      lines.forEach((l, j) => g.fillText(l, x + 16, y + 31 + j * 26));
      y -= 14;
    }
    g.restore();
    // top bar drawn last so nothing can cover it
    g.fillStyle = '#2b2d33'; g.fillRect(0, 0, w, BAR);
    g.fillStyle = '#00ff80'; roundRect(g, 14, 9, 96, 26, 8); g.fill();
    g.font = '600 18px system-ui, sans-serif';
    g.fillStyle = '#062b18'; g.fillText('Chat', 40, 29);
    g.fillStyle = '#9aa'; g.fillText('Mail', 130, 29);
    // input box
    g.fillStyle = '#fff'; g.strokeStyle = '#ccd'; g.lineWidth = 1;
    roundRect(g, PAD, h - INPUT + 8, w - PAD * 2, 40, 10); g.fill(); g.stroke();
    g.fillStyle = '#999'; g.font = '18px system-ui, sans-serif'; g.fillText('Ask something…', PAD + 16, h - INPUT + 34);
    tex.needsUpdate = true;
  };
  return tex;
}

export function certificateTex() {
  const G = CFG.graduation || {};
  return canvasTex(800, 580, (g, w, h) => {
    g.fillStyle = '#f7efd8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a07c2c'; g.lineWidth = 14; g.strokeRect(20, 20, w - 40, h - 40);
    g.lineWidth = 3; g.strokeRect(42, 42, w - 84, h - 84);
    g.fillStyle = '#5a3d10'; g.textAlign = 'center';
    g.font = 'italic 700 56px Georgia, serif'; g.fillText(G.title || 'Diploma', w / 2, 140);
    g.font = '28px Georgia, serif'; g.fillText('awarded to', w / 2, 200);
    g.font = '700 50px Georgia, serif'; g.fillText(fullName(), w / 2, 265);
    g.font = '30px Georgia, serif';
    wrap(g, G.degree || '', w - 160).forEach((l, i) => g.fillText(l, w / 2, 330 + i * 38));
    g.font = '26px Georgia, serif'; g.fillText(`${G.institution || ''}  ·  ${G.date || ''}`, w / 2, 430);
  });
}

const PHOTO_BG = ['#7fb3d5', '#f5b041', '#82e0aa', '#f1948a', '#bb8fce', '#76d7c4'];
// Drawn placeholder photo (sky, hills and little people) or the real image from config
export function photoTex(photo, i) {
  const tex = canvasTex(400, 300, (g, w, h) => {
    g.fillStyle = PHOTO_BG[i % PHOTO_BG.length]; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(320, 70, 36, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(0, 230); g.quadraticCurveTo(120, 140, 230, 220); g.quadraticCurveTo(320, 170, 400, 210); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    const n = 3 + (i % 3);
    for (let k = 0; k < n; k++) {
      const x = 80 + k * (240 / (n - 1 || 1)), c = ['#264653', '#e76f51', '#2a9d8f', '#e9c46a', '#6d597a'][(k + i) % 5];
      g.fillStyle = c; roundRect(g, x - 18, 180, 36, 70, 12); g.fill();
      g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(x, 162, 18, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, h - 40, w, 40);
    g.fillStyle = '#fff'; g.font = '20px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText(String(photo.caption || '').slice(0, 34), w / 2, h - 13);
  });
  if (photo.src) {
    new THREE.ImageLoader().load(photo.src, img => {
      const c = tex.userData.canvas, g = c.getContext('2d');
      const s = Math.max(c.width / img.width, c.height / img.height);
      g.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
      tex.needsUpdate = true;
    });
  }
  return tex;
}

export function paperTex() {
  return canvasTex(256, 360, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d1d28'; g.font = '700 30px system-ui, sans-serif'; g.fillText('CV', 22, 46);
    g.font = '15px system-ui, sans-serif'; g.fillText(fullName(), 22, 72);
    g.fillStyle = '#00ff80'; g.fillRect(22, 84, 70, 5);
    g.fillStyle = '#c8c8d0';
    for (let y = 110; y < h - 20; y += 16) g.fillRect(22, y, (y / 16) % 5 === 0 ? 120 : 200 - (y % 40), 6);
  });
}

// Team shirt: yellow with blue accents and the team name on it
export function shirtTex(main, accent, team) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = main; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 24, w, 24);
    g.fillRect(0, 110, w, 14);
    g.fillStyle = accent; g.font = '800 28px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText((team || '').toUpperCase(), w / 2, 90);
  });
}

// Rectangular rug with a crisp geometric (kilim-style) pattern, drawn at high resolution
export function rugTex() {
  const tex = canvasTex(1024, 1024 * 2.6 / 3.6 | 0, (g, w, h) => {
    const red = '#c0563f', cream = '#f3e1b6', teal = '#2f6f73', ochre = '#e0a33a';
    g.fillStyle = red; g.fillRect(0, 0, w, h);
    // borders
    g.fillStyle = cream; g.fillRect(24, 24, w - 48, h - 48);
    g.fillStyle = teal; g.fillRect(40, 40, w - 80, h - 80);
    g.fillStyle = red; g.fillRect(70, 70, w - 140, h - 140);
    // zig-zag band inside the border
    g.fillStyle = ochre;
    const zig = (y, dir) => {
      g.beginPath(); g.moveTo(70, y);
      for (let x = 70; x <= w - 70; x += 32) g.lineTo(x, y + ((x / 32) % 2 ? 14 * dir : 0));
      g.lineTo(w - 70, y); g.closePath(); g.fill();
    };
    zig(70, 1); zig(h - 70, -1);
    // three big diamonds
    const diamond = (cx, cy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy - ry); g.lineTo(cx + rx, cy); g.lineTo(cx, cy + ry); g.lineTo(cx - rx, cy); g.closePath(); g.fill(); };
    for (let k = 0; k < 3; k++) {
      const cx = w * (0.25 + k * 0.25), cy = h / 2;
      diamond(cx, cy, 120, 200, cream);
      diamond(cx, cy, 90, 150, teal);
      diamond(cx, cy, 55, 92, ochre);
      diamond(cx, cy, 22, 36, red);
    }
    // small diamonds between
    for (let k = 0; k < 4; k++) diamond(w * (0.125 + k * 0.25), h / 2, 26, 42, cream);
  });
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  return tex;
}

// ---- Mixer textures, laid out like a Behringer X32 (generic drawing, no logos) ----
function ledKnob(g, x, y, r, col, fill) {
  g.strokeStyle = '#0b0b0d'; g.lineWidth = r * 0.45; g.beginPath(); g.arc(x, y, r * 1.55, 0.75 * Math.PI, 2.25 * Math.PI); g.stroke();
  g.strokeStyle = col; g.lineWidth = r * 0.3; g.beginPath(); g.arc(x, y, r * 1.55, 0.75 * Math.PI, (0.75 + fill * 1.5) * Math.PI); g.stroke();
  g.fillStyle = '#1b1c20'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
function btn(g, x, y, w, h, col, lit) {
  g.fillStyle = lit ? col : '#4a4d53'; roundRect(g, x - w / 2, y - h / 2, w, h, 4); g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke();
}

// Lower bay: meters, scribble strips, select/solo/mute buttons and long fader slots
export function x32FaderBayTex() {
  const W = 2048, H = 708;
  const faderU = [];
  for (let i = 0; i < 16; i++) faderU.push(0.035 + i * 0.0355);
  for (let i = 0; i < 8; i++) faderU.push(0.655 + i * 0.0355);
  faderU.push(0.965);
  const slotTop = 0.38, slotBot = 0.95;
  const tex = canvasTex(W, H, (g, w, h) => {
    g.fillStyle = '#34363b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2b2f'; g.fillRect(w * 0.615, 0, 6, h); g.fillRect(w * 0.935, 0, 4, h);
    const LCD = ['#ff5c5c', '#ffd21f', '#2ee66b', '#4fc3ff', '#d07bff', '#ffffff', '#3cf0e0', '#ff9f43'];
    faderU.forEach((u, i) => {
      const x = u * w, main = i === faderU.length - 1, bus = i >= 16 && !main;
      // little meter
      for (let j = 0; j < 6; j++) { g.fillStyle = j < 2 + ((i * 7) % 4) ? (j > 4 ? '#ff3b30' : '#2ee66b') : '#1d1e22'; g.fillRect(x + 20, 82 - j * 11, 10, 8); }
      // scribble strip LCD
      g.fillStyle = main ? '#ffffff' : LCD[i % LCD.length]; roundRect(g, x - 30, 96, 60, 40, 4); g.fill();
      g.fillStyle = '#111'; g.font = '700 15px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(main ? 'LR' : bus ? 'MB' + (i - 15) : 'CH' + String(i + 1).padStart(2, '0'), x, 122);
      // select / solo / mute
      btn(g, x - 12, 30, 22, 16, '#ffffff', false);
      btn(g, x, 160, 44, 18, '#ffffff', i === 3);
      btn(g, x, 190, 44, 18, '#ffd21f', i === 7);
      btn(g, x, 220, 44, 18, '#ff3b30', i === 12 || i === 13);
      // fader slot + scale
      g.fillStyle = '#0a0a0c'; roundRect(g, x - 5, h * slotTop - 10, 10, h * (slotBot - slotTop) + 20, 5); g.fill();
      g.fillStyle = '#8a8e96';
      for (let k = 0; k <= 10; k++) { const y = h * slotTop + k * h * (slotBot - slotTop) / 10; g.fillRect(x + 12, y, k === 2 ? 14 : 8, 2); }
    });
    // layer buttons between the two sections
    for (let k = 0; k < 6; k++) btn(g, w * 0.625, 160 + k * 34, 26, 22, '#4fc3ff', k === 0);
    g.fillStyle = '#c8ccd2'; g.font = '600 14px system-ui, sans-serif'; g.textAlign = 'left';
    g.fillText('INPUT CHANNELS', 24, h - 8); g.fillText('BUS / MAIN', w * 0.64, h - 8);
  });
  tex.userData.faderU = faderU; tex.userData.slotTop = slotTop; tex.userData.slotBot = slotBot;
  return tex;
}

// Upper bay: channel strip knobs (left), screen + its knobs (centre), meters and more knobs (right)
export function x32UpperTex() {
  const W = 2048, H = 442;
  const knobs = [];
  const tex = canvasTex(W, H, (g, w, h) => {
    g.fillStyle = '#3b3e44'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2b2f'; g.fillRect(w * 0.365, 0, 6, h); g.fillRect(w * 0.635, 0, 6, h);
    const K = (u, v, col, r = 17) => { ledKnob(g, u * w, v * h, r, col, 0.2 + Math.random() * 0.7); knobs.push([u, v]); };
    // channel strip: config, gate, dynamics, EQ (4 rows)
    const cols = ['#ff8c1a', '#ff8c1a', '#ffd21f', '#4fc3ff'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) K(0.03 + c * 0.06, 0.16 + r * 0.22, cols[r]);
    for (let r = 0; r < 4; r++) btn(g, w * 0.335, h * (0.16 + r * 0.22), 40, 22, '#ff8c1a', r === 3);
    // under the screen: six rotary encoders
    for (let c = 0; c < 6; c++) K(0.405 + c * 0.038, 0.9, '#4fc3ff', 14);
    // right: main meters, monitor/talkback knobs, assign buttons
    for (let i = 0; i < 2; i++) for (let j = 0; j < 22; j++) {
      const on = j < 13 + i;
      g.fillStyle = !on ? '#1d1e22' : j > 18 ? '#ff3b30' : j > 14 ? '#ffd21f' : '#2ee66b';
      g.fillRect(w * 0.655 + i * 22, h * 0.95 - j * 18, 16, 12);
    }
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) K(0.72 + c * 0.05, 0.2 + r * 0.3, '#ff8c1a', 15);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) btn(g, w * (0.705 + c * 0.034), h * (0.8 + r * 0.12), 34, 20, '#2ee66b', (r + c) % 5 === 0);
  });
  tex.userData.knobs = knobs;
  return tex;
}

// The mixer's colour screen: animated channel meters
export function x32ScreenTex() {
  const tex = canvasTex(640, 380, () => {});
  tex.userData.draw = t => {
    const g = tex.userData.canvas.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = '#0b1a2e'; g.fillRect(0, 0, 320, 190);
    g.fillStyle = '#1d3b66'; g.fillRect(0, 0, 320, 22);
    g.fillStyle = '#cfe3ff'; g.font = '600 13px system-ui, sans-serif'; g.fillText('HOME   METERS   ROUTING   EFFECTS', 8, 15);
    for (let i = 0; i < 16; i++) {
      const lv = (Math.sin(t * 5 + i * 1.3) * 0.5 + 0.5) * (0.5 + 0.5 * Math.sin(t * 1.7 + i)) * 130;
      g.fillStyle = '#16263d'; g.fillRect(10 + i * 19, 40, 13, 130);
      g.fillStyle = lv > 110 ? '#ff3b30' : lv > 85 ? '#ffd21f' : '#2ee66b';
      g.fillRect(10 + i * 19, 170 - lv, 13, lv);
    }
    tex.needsUpdate = true;
  };
  tex.userData.draw(0);
  return tex;
}

// Front of a server rack: 1U/2U servers with drive bays and vents
export function rackFrontTex() {
  return canvasTex(296, 1004, (g, w, h) => {
    g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3d43'; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h);
    for (let y = 0; y < h; y += 4) { g.fillStyle = '#55585f'; g.fillRect(3, y, 4, 1); g.fillRect(w - 7, y, 4, 1); }
    const units = [2, 1, 1, 2, 1, 2, 2, 1, 1, 2, 1, 1, 2, 1, 2];
    let y = 20;
    units.forEach((u, i) => {
      const hh = u * 44 - 4;
      if (y + hh > h - 10) return;
      g.fillStyle = i % 3 ? '#c9ccd2' : '#2b2d33'; g.fillRect(14, y, w - 28, hh);
      // drive bays
      const bays = u === 2 ? 8 : 4;
      for (let b = 0; b < bays; b++) {
        g.fillStyle = i % 3 ? '#8d9098' : '#4a4d53';
        g.fillRect(24 + b * ((w - 120) / bays), y + 6, (w - 120) / bays - 4, hh - 12);
      }
      // vents
      g.fillStyle = '#111';
      for (let v = 0; v < 5; v++) g.fillRect(w - 88 + v * 10, y + 8, 5, hh - 16);
      y += hh + 4;
    });
  });
}

// Top of the Alveo U55C card shroud: black with metal fins and its name
export function alveoTex() {
  return canvasTex(512, 336, (g, w, h) => {
    g.fillStyle = '#141416'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d828a'; for (let x = 30; x < w - 30; x += 14) g.fillRect(x, 30, 6, h - 60);
    g.fillStyle = '#141416'; g.fillRect(w * 0.18, h * 0.36, w * 0.64, h * 0.28);
    g.fillStyle = '#e6e8eb'; g.font = '700 46px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('ALVEO U55C', w / 2, h / 2 + 16);
  });
}
