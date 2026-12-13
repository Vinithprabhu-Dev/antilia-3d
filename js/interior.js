import * as THREE from '../vendor/three.module.min.js';
import { BLOCKS } from './building.js';

/* Illustrative interior: the real plans have never been published. Each level
   gets a plate and a programme, so the cutaway reads as a lived-in tower. */

const MAT = {
  plate: new THREE.MeshStandardMaterial({ color: 0xc6bfae, roughness: 0.85 }),
  marble: new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.35, metalness: 0.05 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.7 }),
  fabric: new THREE.MeshStandardMaterial({ color: 0x8d7f6d, roughness: 0.95 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.7 }),
  water: new THREE.MeshStandardMaterial({ color: 0x2e7f96, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.9 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd8b26a, roughness: 0.3, metalness: 0.85 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7 }),
  glow: new THREE.MeshStandardMaterial({ color: 0xfff0d2, emissive: 0xffd9a0, emissiveIntensity: 1.4, roughness: 0.4 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x101418, emissive: 0x33506a, emissiveIntensity: 0.7 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x4a6b38, roughness: 0.9, flatShading: true }),
  ice: new THREE.MeshStandardMaterial({ color: 0xdff0f6, emissive: 0x8fc7e0, emissiveIntensity: 0.5, roughness: 0.6 }),
};

function b(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function room(g, w, d, x, z, y, mat = MAT.marble) {
  const floor = b(w, 0.16, d, mat, x, y + 0.08, z);
  g.add(floor);
}

export function createInterior() {
  const g = new THREE.Group();
  g.visible = false;
  const labels = [];

  const levels = [];
  BLOCKS.forEach((blk, bi) => {
    const n = Math.max(3, Math.round((blk.y1 - blk.y0) / 4.6));
    for (let i = 0; i < n; i++) {
      const y = blk.y0 + 1.4 + i * ((blk.y1 - blk.y0 - 3) / n);
      levels.push({ y, block: blk, i, bi });
    }
  });

  levels.forEach((lv, idx) => {
    const blk = lv.block;
    const inset = 1.6;
    const plate = b(blk.w - inset * 2, 0.3, blk.d - inset * 2, MAT.plate, blk.x, lv.y, blk.z);
    g.add(plate);
  });

  const put = (lvIndex, fn) => {
    const lv = levels[Math.min(lvIndex, levels.length - 1)];
    if (lv) fn(lv);
  };

  /* --- parking levels inside the podium --- */
  for (let p = 0; p < 5; p++) {
    const y = 8.6 + p * 3.9;
    const plate = b(52, 0.3, 42, MAT.dark, 0, y, 0);
    g.add(plate);
    const colors = [0x1b2026, 0x8f9299, 0x2f3a45, 0x6b6f74, 0x22303a, 0x5a2222];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const car = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 4.4),
          new THREE.MeshStandardMaterial({ color: colors[(r * 6 + c + p) % colors.length], metalness: 0.7, roughness: 0.35 }));
        car.position.set(-21 + c * 8.4, y + 0.95, -14 + r * 13);
        g.add(car);
      }
    }
  }

  /* --- ballroom --- */
  put(4, (lv) => {
    const blk = lv.block;
    room(g, blk.w - 6, blk.d - 6, blk.x, blk.z, lv.y);
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      g.add(b(1.4, 8, 1.4, MAT.marble, blk.x + dx * (blk.w / 2 - 5), lv.y + 4, blk.z + dz * (blk.d / 2 - 5)));
    }
    for (let i = 0; i < 3; i++) {
      const ch = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), MAT.gold);
      ch.position.set(blk.x - 8 + i * 8, lv.y + 7.5, blk.z);
      g.add(ch);
      const stem = b(0.1, 3, 0.1, MAT.gold, blk.x - 8 + i * 8, lv.y + 9.6, blk.z);
      g.add(stem);
    }
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 3, blk.z - blk.d / 2), title: 'Ballroom', sub: 'chandeliers of 25 tonnes' });
  });

  /* --- theatre --- */
  put(6, (lv) => {
    const blk = lv.block;
    room(g, blk.w - 6, blk.d - 6, blk.x, blk.z, lv.y, MAT.dark);
    g.add(b(blk.w - 12, 6, 0.4, MAT.screen, blk.x, lv.y + 4, blk.z - blk.d / 2 + 4));
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 10; c++) {
        g.add(b(1.0, 1.1, 1.0, MAT.fabric, blk.x - 9 + c * 2, lv.y + 0.6, blk.z - 6 + r * 2.4));
      }
    }
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 3, blk.z - blk.d / 2), title: 'Theatre', sub: '50 seats' });
  });

  /* --- pool + spa --- */
  put(9, (lv) => {
    const blk = lv.block;
    room(g, blk.w - 6, blk.d - 6, blk.x, blk.z, lv.y);
    const pool = b(blk.w - 14, 0.5, blk.d - 14, MAT.water, blk.x, lv.y + 0.5, blk.z);
    g.add(pool);
    for (let i = 0; i < 4; i++) {
      g.add(b(1.1, 0.5, 2.2, MAT.white, blk.x - 10 + i * 6.6, lv.y + 0.4, blk.z + blk.d / 2 - 6));
    }
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 2, blk.z - blk.d / 2), title: 'Pool & spa', sub: 'three pools in the house' });
  });

  /* --- snow room --- */
  put(11, (lv) => {
    const blk = lv.block;
    g.add(b(10, 6, 9, MAT.ice, blk.x - 8, lv.y + 3, blk.z));
    g.add(b(9.4, 5.4, 8.4, MAT.white, blk.x - 8, lv.y + 3, blk.z));
    labels.push({ pos: new THREE.Vector3(blk.x - 8, lv.y + 4, blk.z - 5), title: 'Snow room', sub: 'snowflakes from the walls' });
  });

  /* --- temple --- */
  put(13, (lv) => {
    const blk = lv.block;
    room(g, 16, 14, blk.x, blk.z, lv.y);
    g.add(b(8, 0.4, 8, MAT.marble, blk.x, lv.y + 0.3, blk.z));
    for (const [dx, dz] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) {
      g.add(b(0.5, 5, 0.5, MAT.marble, blk.x + dx, lv.y + 2.8, blk.z + dz));
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.gold);
    dome.position.set(blk.x, lv.y + 5.4, blk.z);
    g.add(dome);
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 4, blk.z - 8), title: 'Temple', sub: 'a private shrine' });
  });

  /* --- library --- */
  put(15, (lv) => {
    const blk = lv.block;
    room(g, blk.w - 10, blk.d - 10, blk.x, blk.z, lv.y, MAT.wood);
    for (let i = 0; i < 5; i++) {
      g.add(b(1.0, 4.4, blk.d - 16, MAT.wood, blk.x - 10 + i * 5, lv.y + 2.2, blk.z));
    }
    g.add(b(10, 0.8, 3, MAT.wood, blk.x, lv.y + 0.5, blk.z + 3));
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 3, blk.z - blk.d / 2), title: 'Library', sub: '' });
  });

  /* --- guest suites --- */
  for (const idx of [17, 20, 23]) {
    put(idx, (lv) => {
      const blk = lv.block;
      for (let i = 0; i < 4; i++) {
        const x = blk.x - 12 + i * 8;
        room(g, 7, 8, x, blk.z, lv.y, MAT.wood);
        g.add(b(2.2, 0.6, 3.2, MAT.white, x, lv.y + 0.5, blk.z));
        g.add(b(2.2, 1.2, 0.3, MAT.wood, x, lv.y + 1.1, blk.z - 1.6));
      }
    });
  }

  /* --- family floors near the top --- */
  put(levels.length - 4, (lv) => {
    const blk = lv.block;
    room(g, blk.w - 8, blk.d - 8, blk.x, blk.z, lv.y, MAT.marble);
    g.add(b(12, 1.2, 4, MAT.fabric, blk.x - 4, lv.y + 0.8, blk.z + 4));
    g.add(b(6, 1.0, 3, MAT.wood, blk.x + 8, lv.y + 0.7, blk.z - 2));
    g.add(b(5, 2.4, 5, MAT.leaf, blk.x + 10, lv.y + 1.4, blk.z + 8));
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 3, blk.z - blk.d / 2), title: 'Family floors', sub: 'the top six storeys' });
  });

  put(levels.length - 2, (lv) => {
    const blk = lv.block;
    room(g, blk.w - 8, blk.d - 8, blk.x, blk.z, lv.y, MAT.marble);
    for (let i = 0; i < 3; i++) {
      g.add(b(3, 2.6, 4, MAT.white, blk.x - 8 + i * 8, lv.y + 1.3, blk.z));
      g.add(b(2.6, 0.5, 3.4, MAT.fabric, blk.x - 8 + i * 8, lv.y + 2.7, blk.z));
    }
    labels.push({ pos: new THREE.Vector3(blk.x, lv.y + 3, blk.z + blk.d / 2), title: 'Private residence', sub: 'six full floors' });
  });

  /* --- light furnishing on the remaining levels --- */
  const decorated = new Set([4, 6, 9, 11, 13, 15, 17, 20, 23, levels.length - 4, levels.length - 2]);
  levels.forEach((lv, idx) => {
    if (decorated.has(idx)) return;
    const blk = lv.block;
    const w = blk.w - 8, d = blk.d - 8;
    const kind = idx % 4;
    if (kind === 0) {
      g.add(b(7, 0.9, 2.4, MAT.fabric, blk.x - 2, lv.y + 0.9, blk.z + d / 2 - 5));
      g.add(b(3.4, 0.5, 2, MAT.wood, blk.x - 2, lv.y + 0.55, blk.z + d / 2 - 9));
      g.add(b(1.4, 2.2, 1.4, MAT.leaf, blk.x + w / 2 - 4, lv.y + 1.4, blk.z - d / 2 + 4));
    } else if (kind === 1) {
      for (let i = 0; i < 3; i++) {
        g.add(b(2.4, 1.4, 3.2, MAT.white, blk.x - 6 + i * 6, lv.y + 0.9, blk.z + 2));
      }
      g.add(b(1.6, 0.6, 4, MAT.wood, blk.x - 6, lv.y + 0.6, blk.z - 6));
    } else if (kind === 2) {
      g.add(b(2.4, 1.2, 2.4, MAT.marble, blk.x + 4, lv.y + 0.8, blk.z - 2));
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
        g.add(b(1.0, 1.0, 1.0, MAT.fabric, blk.x + 4 + dx, lv.y + 0.7, blk.z - 2 + dz));
      }
    } else {
      g.add(b(w - 8, 3.6, 0.4, MAT.wood, blk.x, lv.y + 1.9, blk.z - d / 2 + 6));
      g.add(b(6, 0.9, 2.2, MAT.fabric, blk.x, lv.y + 0.9, blk.z + 4));
      g.add(b(1.2, 2.6, 1.2, MAT.leaf, blk.x - w / 2 + 4, lv.y + 1.6, blk.z + d / 2 - 4));
    }
  });

  /* --- lobby --- */
  room(g, 44, 34, 0, 0, 0.6, MAT.marble);
  g.add(b(9, 1.2, 2.4, MAT.marble, 0, 1.4, -12));
  for (const sx of [-1, 1]) g.add(b(3, 1.2, 3, MAT.fabric, sx * 12, 1.2, 4));
  labels.push({ pos: new THREE.Vector3(0, 4, -22), title: 'Entrance', sub: 'ground lobby' });

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  return { group: g, labels };
}
