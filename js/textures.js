import * as THREE from '../vendor/three.module.min.js';

function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/* Facade: glass curtain wall with mullions + spandrels, plus an emissive twin
   holding the same grid so night windows line up with the frames. */
export function makeFacade({ cols = 12, rows = 8, seed = 7, glass = '#2d525c', frame = '#b6ad9a', spandrel = '#9d9382', lit = 0.35, paneW = 26, paneH = 30 }) {
  const W = Math.min(2048, cols * paneW);
  const H = Math.min(2048, rows * paneH);
  const c = cv(W, H), x = c.getContext('2d');
  const e = cv(W, H), ex = e.getContext('2d');
  const rand = rng(seed);

  x.fillStyle = frame; x.fillRect(0, 0, W, H);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);

  const cw = W / cols, ch = H / rows;
  const g = new THREE.Color(glass);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const px = i * cw + 1.6, py = j * ch + 2.4;
      const pw = cw - 3.2, ph = ch - 4.8;
      // pane tint varies a touch, some panes catch more sky
      const t = 0.96 + rand() * 0.09;
      const col = g.clone().multiplyScalar(t);
      if (rand() < 0.12) col.lerp(new THREE.Color('#b9cdd3'), 0.25 + rand() * 0.18);
      const grad = x.createLinearGradient(px, py, px + pw * 0.4, py + ph);
      grad.addColorStop(0, `#${col.clone().offsetHSL(0, 0, 0.07).getHexString()}`);
      grad.addColorStop(0.55, `#${col.getHexString()}`);
      grad.addColorStop(1, `#${col.clone().offsetHSL(0, 0, -0.05).getHexString()}`);
      x.fillStyle = grad; x.fillRect(px, py, pw, ph);

      // occasional blind / interior
      if (rand() < 0.025) {
        x.fillStyle = 'rgba(226,218,200,.10)'; x.fillRect(px, py, pw, ph * (0.35 + rand() * 0.5));
      }
      if (rand() < lit) {
        const a = 0.35 + rand() * 0.65;
        const wg = ex.createLinearGradient(px, py, px, py + ph);
        wg.addColorStop(0, `rgba(255,226,178,${a})`);
        wg.addColorStop(1, `rgba(255,190,120,${a * 0.65})`);
        ex.fillStyle = wg; ex.fillRect(px, py, pw, ph);
        if (rand() < 0.3) { ex.fillStyle = `rgba(255,235,200,${a})`; ex.fillRect(px, py, pw, ph * 0.4); }
      }
    }
    // spandrel band at each floor line
    x.fillStyle = spandrel;
    x.fillRect(0, j * ch, W, 3.4);
  }
  // vertical mullions
  x.fillStyle = frame;
  for (let i = 0; i <= cols; i++) x.fillRect(i * cw - 1, 0, 2.2, H);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;
  return { map, emissiveMap };
}

/* Parking podium: stone piers with deep horizontal slot openings. */
export function makePodiumFacade({ cols = 16, rows = 5, seed = 21 }) {
  const W = 1024, H = 512;
  const c = cv(W, H), x = c.getContext('2d');
  const e = cv(W, H), ex = e.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  x.fillStyle = '#b9b2a2'; x.fillRect(0, 0, W, H);
  const ch = H / rows, cw = W / cols;
  for (let j = 0; j < rows; j++) {
    // slot band
    const bandH = ch * 0.52;
    const y0 = j * ch + ch * 0.2;
    const grad = x.createLinearGradient(0, y0, 0, y0 + bandH);
    grad.addColorStop(0, '#171a1c'); grad.addColorStop(1, '#2a2c2b');
    x.fillStyle = grad; x.fillRect(0, y0, W, bandH);
    for (let i = 0; i < cols; i++) {
      if ((i + j) % 3 === 0) { x.fillStyle = 'rgba(210,203,188,.55)'; x.fillRect(i * cw, y0, 3, bandH); }
      if (Math.random() < 0.05) { ex.fillStyle = 'rgba(255,214,160,.5)'; ex.fillRect(i * cw + 2, y0 + 2, cw - 4, bandH - 4); }
    }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emissiveMap = new THREE.CanvasTexture(e); emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/* Diagonal jaali lattice, used as an alpha map on screens. */
export function makeLattice({ density = 7, color = '#cfc7b4' } = {}) {
  const S = 512;
  const c = cv(S, S), x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  x.strokeStyle = color; x.lineWidth = S / density * 0.22; x.lineCap = 'square';
  const step = S / density;
  for (let i = -density; i < density * 2; i++) {
    x.beginPath(); x.moveTo(i * step, 0); x.lineTo(i * step + S, S); x.stroke();
    x.beginPath(); x.moveTo(i * step, S); x.lineTo(i * step + S, 0); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function makePaving({ size = 512, base = '#8d8779', line = '#6f6a5f', tiles = 8 } = {}) {
  const c = cv(size, size), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  const s = size / tiles;
  const rand = rng(5);
  for (let j = 0; j < tiles; j++) {
    for (let i = 0; i < tiles; i++) {
      const v = 0.92 + rand() * 0.16;
      const col = new THREE.Color(base).multiplyScalar(v);
      x.fillStyle = `#${col.getHexString()}`;
      x.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
    }
  }
  x.strokeStyle = line; x.lineWidth = 1.4;
  for (let i = 0; i <= tiles; i++) {
    x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, size); x.stroke();
    x.beginPath(); x.moveTo(0, i * s); x.lineTo(size, i * s); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function makeGround({ size = 1024, base = '#4a5240' } = {}) {
  const c = cv(size, size), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  const rand = rng(11);
  for (let i = 0; i < 9000; i++) {
    const v = rand();
    x.fillStyle = v > 0.55 ? `rgba(120,134,96,${0.05 + rand() * 0.16})` : `rgba(38,44,34,${0.05 + rand() * 0.2})`;
    const r = 1 + rand() * 5;
    x.beginPath(); x.arc(rand() * size, rand() * size, r, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function makeHelipad() {
  const S = 512;
  const c = cv(S, S), x = c.getContext('2d');
  x.fillStyle = '#3f4243'; x.fillRect(0, 0, S, S);
  x.strokeStyle = '#e8e2d2'; x.lineWidth = 14;
  x.beginPath(); x.arc(S / 2, S / 2, S * 0.42, 0, 7); x.stroke();
  x.lineWidth = 4; x.beginPath(); x.arc(S / 2, S / 2, S * 0.34, 0, 7); x.stroke();
  x.fillStyle = '#e8e2d2';
  x.font = `bold ${S * 0.42}px Helvetica, Arial, sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('H', S / 2, S / 2 + S * 0.02);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function makeFoliage() {
  const S = 256;
  const c = cv(S, S), x = c.getContext('2d');
  x.fillStyle = '#2f4227'; x.fillRect(0, 0, S, S);
  const rand = rng(3);
  for (let i = 0; i < 900; i++) {
    const col = new THREE.Color('#4d6b38').offsetHSL((rand() - 0.5) * 0.06, 0, (rand() - 0.5) * 0.22);
    x.fillStyle = `#${col.getHexString()}`;
    x.beginPath(); x.arc(rand() * S, rand() * S, 1 + rand() * 6, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* City blocks: simple window grid for the surrounding skyline. */
export function makeCityFacade(seed = 2) {
  const W = 256, H = 512;
  const c = cv(W, H), x = c.getContext('2d');
  const e = cv(W, H), ex = e.getContext('2d');
  const rand = rng(seed);
  x.fillStyle = '#8e8a80'; x.fillRect(0, 0, W, H);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  const cols = 8, rows = 22;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      x.fillStyle = rand() < 0.5 ? 'rgba(40,46,50,.75)' : 'rgba(60,66,66,.6)';
      x.fillRect(i * (W / cols) + 3, j * (H / rows) + 4, W / cols - 6, H / rows - 8);
      if (rand() < 0.3) {
        ex.fillStyle = `rgba(255,205,140,${0.35 + rand() * 0.6})`;
        ex.fillRect(i * (W / cols) + 3, j * (H / rows) + 4, W / cols - 6, H / rows - 8);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const em = new THREE.CanvasTexture(e);
  em.colorSpace = THREE.SRGBColorSpace;
  em.wrapS = em.wrapT = THREE.RepeatWrapping;
  return { map: t, emissiveMap: em };
}
