import * as THREE from '../vendor/three.module.min.js';
import { makeFacade, makePodiumFacade, makeLattice, makeHelipad } from './textures.js';
import { makeTree, makePlanter, makeHedge, makePalm } from './props.js';

/* ---------------------------------------------------------------- materials */
export const M = {
  stone: new THREE.MeshStandardMaterial({ color: 0xc2b596, roughness: 0.82, metalness: 0.04 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x9a9384, roughness: 0.88 }),
  soffit: new THREE.MeshStandardMaterial({ color: 0x5f5c54, roughness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: 0xe9e5db, roughness: 0.6 }),
  bronze: new THREE.MeshStandardMaterial({ color: 0x9c8b6f, roughness: 0.55, metalness: 0.45 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x2c3033, roughness: 0.5, metalness: 0.7 }),
  roofDeck: new THREE.MeshStandardMaterial({ color: 0x9d9686, roughness: 0.95 }),
  glassRail: new THREE.MeshStandardMaterial({ color: 0x9db9be, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.5 }),
};

const FIN_GEO = new THREE.BoxGeometry(1, 1, 1);

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function tube(a, b, r, mat, radial = 10) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, radial), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* --------------------------------------------------------------- massing */
export const BLOCKS = [
  { y0: 40, y1: 61, w: 44, d: 36, x: 0, z: 0, cols: 20, rows: 5, seed: 12, tint: '#22434c' },
  { y0: 61, y1: 83, w: 36, d: 31, x: 6, z: -4, cols: 16, rows: 6, seed: 27, tint: '#1e3d46' },
  { y0: 83, y1: 105, w: 46, d: 33, x: -8, z: 1, cols: 21, rows: 6, seed: 41, tint: '#254851' },
  { y0: 105, y1: 125, w: 34, d: 27, x: 7, z: 2, cols: 15, rows: 5, seed: 58, tint: '#1b3941' },
  { y0: 125, y1: 147, w: 44, d: 30, x: -7, z: -2, cols: 20, rows: 6, seed: 63, tint: '#23454e' },
  { y0: 147, y1: 168, w: 32, d: 26, x: 4, z: 3, cols: 14, rows: 5, seed: 77, tint: '#1f4049' },
];

const PODIUM = { w: 58, d: 48, top: 27 };

function rect(b) {
  return { x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 };
}

function segments(a0, a1, b0, b1) {
  if (b1 <= a0 || b0 >= a1) return [[a0, a1]];
  const out = [];
  if (b0 > a0) out.push([a0, Math.min(b0, a1)]);
  if (b1 < a1) out.push([Math.max(b1, a0), a1]);
  return out.filter(([s, e]) => e - s > 1.2);
}

/* --------------------------------------------------------------- the tower */
export function createAntilia() {
  const group = new THREE.Group();
  group.name = 'antilia';
  const facadeMats = [];
  const nightMats = [];
  const anchors = {};

  /* ---- podium (six parking levels + lobby) ---- */
  const podiumTex = makePodiumFacade({ cols: 20, rows: 5, seed: 21 });
  podiumTex.map.repeat.set(2, 1);
  podiumTex.emissiveMap.repeat.set(2, 1);
  const podiumMat = new THREE.MeshStandardMaterial({
    map: podiumTex.map, emissiveMap: podiumTex.emissiveMap, emissive: new THREE.Color(0xffc98a),
    emissiveIntensity: 0, roughness: 0.85, metalness: 0.06,
  });
  nightMats.push(podiumMat);
  facadeMats.push(podiumMat);

  const podium = box(PODIUM.w, PODIUM.top, PODIUM.d, podiumMat, 0, PODIUM.top / 2, 0);
  group.add(podium);

  // corner piers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    group.add(box(2.4, PODIUM.top, 2.4, M.stoneDark, sx * (PODIUM.w / 2 - 1.2), PODIUM.top / 2, sz * (PODIUM.d / 2 - 1.2)));
  }

  // ground-floor lobby, recessed and glazed
  const lobbyMat = new THREE.MeshStandardMaterial({
    color: 0x22303a, metalness: 0.9, roughness: 0.1, envMapIntensity: 1.4,
    emissive: new THREE.Color(0xffc98a), emissiveIntensity: 0,
  });
  nightMats.push(lobbyMat);
  facadeMats.push(lobbyMat);
  group.add(box(PODIUM.w - 6, 7.2, PODIUM.d - 6, lobbyMat, 0, 3.6, 0));
  // lobby mullions
  for (let i = -7; i <= 7; i++) {
    const x = i * 3.4;
    if (Math.abs(x) < PODIUM.w / 2 - 2) group.add(box(0.26, 7.2, 0.26, M.steel, x, 3.6, -(PODIUM.d - 6) / 2));
  }
  // entrance canopy
  const canopy = box(20, 0.7, 9, M.stone, 0, 8.1, -(PODIUM.d / 2) + 1.5);
  group.add(canopy);
  for (const sx of [-1, 1]) group.add(tube(new THREE.Vector3(sx * 8.6, 0, -(PODIUM.d / 2) - 3.6), new THREE.Vector3(sx * 8.6, 8, -(PODIUM.d / 2) - 3.6), 0.24, M.steel));
  anchors.entrance = new THREE.Vector3(0, 5, -(PODIUM.d / 2) - 4);

  // jaali screens on the flanks
  const lattice = makeLattice({ density: 6 });
  lattice.repeat.set(6, 3);
  const jaliMat = new THREE.MeshStandardMaterial({
    color: 0xd6cdb8, alphaMap: lattice, transparent: true, alphaTest: 0.35,
    roughness: 0.8, side: THREE.DoubleSide, metalness: 0.05,
  });
  for (const sx of [-1, 1]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(PODIUM.d - 6, PODIUM.top - 9), jaliMat);
    plane.rotation.y = Math.PI / 2;
    plane.position.set(sx * (PODIUM.w / 2 + 0.15), 9 + (PODIUM.top - 9) / 2, 0);
    plane.castShadow = true;
    group.add(plane);
  }
  // vertical fins on the podium front
  {
    const n = 24;
    const inst = new THREE.InstancedMesh(FIN_GEO, M.bronze, n);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const x = -PODIUM.w / 2 + 1.4 + i * ((PODIUM.w - 2.8) / (n - 1));
      mtx.makeScale(0.18, PODIUM.top - 8.4, 0.55);
      mtx.setPosition(x, 8.4 + (PODIUM.top - 8.4) / 2, -(PODIUM.d / 2) - 0.3);
      inst.setMatrixAt(i, mtx);
    }
    inst.castShadow = true;
    group.add(inst);
  }

  // podium roof deck + garden
  const deck = box(PODIUM.w + 1.6, 1.1, PODIUM.d + 1.6, M.roofDeck, 0, PODIUM.top + 0.55, 0);
  group.add(deck);
  anchors.podium = new THREE.Vector3(PODIUM.w / 2 + 2, 16, -PODIUM.d / 4);

  for (const sz of [-1, 1]) {
    const p = makePlanter(PODIUM.w - 12, 2.4);
    p.position.set(0, PODIUM.top + 1.1, sz * (PODIUM.d / 2 - 3));
    group.add(p);
  }
  for (const sx of [-1, 1]) {
    const p = makePlanter(PODIUM.d - 14, 2.4);
    p.rotation.y = Math.PI / 2;
    p.position.set(sx * (PODIUM.w / 2 - 3), PODIUM.top + 1.1, 0);
    group.add(p);
  }
  for (const [x, z, h] of [[-24, -18, 8], [-22, 17, 9], [23, -16, 7.5], [24, 15, 8.5]]) {
    const t = makeTree(h, h * 0.3, Math.abs(x));
    t.position.set(x, PODIUM.top + 1.1, z);
    group.add(t);
  }

  /* ---- splayed struts lifting the tower ---- */
  const strutTop = BLOCKS[0].y0;
  const A = (x, z, spread, dir) => {
    const foot1 = new THREE.Vector3(x - spread, PODIUM.top + 1.1, z);
    const foot2 = new THREE.Vector3(x + spread, PODIUM.top + 1.1, z);
    const apex = new THREE.Vector3(x, strutTop, z + dir * 0.6);
    group.add(tube(foot1, apex, 0.95, M.white, 12));
    group.add(tube(foot2, apex, 0.95, M.white, 12));
    const mid = new THREE.Vector3(x, PODIUM.top + (strutTop - PODIUM.top) * 0.55, z);
    group.add(tube(new THREE.Vector3(x - spread * 0.55, PODIUM.top + (strutTop - PODIUM.top) * 0.5, z), new THREE.Vector3(x + spread * 0.55, PODIUM.top + (strutTop - PODIUM.top) * 0.5, z), 0.5, M.white, 8));
  };
  for (const x of [-16, 0, 16]) { A(x, -15, 6.4, -1); A(x, 15, 6.4, 1); }
  for (const z of [-9, 9]) {
    const foot1 = new THREE.Vector3(-18, PODIUM.top + 1.1, z);
    const foot2 = new THREE.Vector3(18, PODIUM.top + 1.1, z);
    const apex = new THREE.Vector3(0, strutTop, z);
    group.add(tube(foot1, apex, 0.8, M.white, 10));
    group.add(tube(foot2, apex, 0.8, M.white, 10));
  }
  anchors.struts = new THREE.Vector3(-26, 34, -18);

  /* ---- stacked blocks ---- */
  const blockGroups = [];
  BLOCKS.forEach((b, idx) => {
    const g = new THREE.Group();
    const glassH = (b.y1 - b.y0) - 2.6;
    const facade = makeFacade({ cols: b.cols, rows: b.rows, seed: b.seed, glass: b.tint, lit: 0.32 });
    const glassMat = new THREE.MeshStandardMaterial({
      map: facade.map, emissiveMap: facade.emissiveMap, emissive: new THREE.Color(0xffc98a),
      emissiveIntensity: 0, metalness: 0.25, roughness: 0.22, envMapIntensity: 0.85,
    });
    facadeMats.push(glassMat);
    nightMats.push(glassMat);

    const glass = box(b.w, glassH, b.d, glassMat, b.x, b.y0 + 1.3 + glassH / 2, b.z);
    g.add(glass);

    // deep fascia slabs
    g.add(box(b.w + 2.6, 1.2, b.d + 2.6, M.stone, b.x, b.y0 + 0.6, b.z));
    g.add(box(b.w + 2.6, 0.9, b.d + 2.6, M.soffit, b.x, b.y0 + 0.05, b.z));
    g.add(box(b.w + 4.4, 1.6, b.d + 4.4, M.stone, b.x, b.y1 - 0.8, b.z));
    g.add(box(b.w + 4.0, 0.5, b.d + 4.0, M.stoneDark, b.x, b.y1 + 0.02, b.z));

    // corner pilasters
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      g.add(box(1.3, glassH + 2.4, 1.3, M.stone, b.x + sx * (b.w / 2 - 0.5), b.y0 + 1.3 + glassH / 2, b.z + sz * (b.d / 2 - 0.5)));
    }

    // bronze vertical fins on the long faces
    const finCount = Math.max(5, Math.floor(b.w / 4.4));
    for (const sz of [-1, 1]) {
      const inst = new THREE.InstancedMesh(FIN_GEO, M.bronze, finCount);
      const mtx = new THREE.Matrix4();
      for (let i = 0; i < finCount; i++) {
        const x = b.x - b.w / 2 + 1.1 + i * ((b.w - 2.2) / (finCount - 1));
        mtx.makeScale(0.13, glassH, 0.42);
        mtx.setPosition(x, b.y0 + 1.3 + glassH / 2, b.z + sz * (b.d / 2 + 0.3));
        inst.setMatrixAt(i, mtx);
      }
      inst.castShadow = true;
      g.add(inst);
    }

    // floor-line shadow gaps read as double-height bays
    g.userData = { cfg: b };
    blockGroups.push(g);
    group.add(g);
  });
  anchors.terrace = new THREE.Vector3(26, 66, -22);

  /* ---- terraces between the blocks ---- */
  for (let i = 0; i < BLOCKS.length; i++) {
    const cur = BLOCKS[i];
    const R = rect(cur);
    const next = BLOCKS[i + 1];
    const floorY = cur.y1 + 0.3;
    if (!next) continue;
    const N = rect(next);

    const addStrip = (len, x, z, rotY) => {
      if (len < 2.4) return;
      const p = makePlanter(Math.min(len, 26), 1.7);
      p.rotation.y = rotY;
      p.position.set(x, floorY, z);
      group.add(p);
      if (len > 9) {
        const t = makeTree(4.5 + (i % 3), 1.6, i * 5 + Math.round(len));
        t.position.set(x + (rotY ? 0 : (i % 2 ? 3 : -3)), floorY + 0.9, z + (rotY ? (i % 2 ? 3 : -3) : 0));
        group.add(t);
      }
    };

    // south / north edges
    if (N.z0 > R.z0 + 0.5) {
      for (const [s, e] of segments(R.x0, R.x1, N.x0, N.x1)) {
        addStrip(e - s, (s + e) / 2, R.z0 + 1.1, 0);
      }
    }
    if (N.z1 < R.z1 - 0.5) {
      for (const [s, e] of segments(R.x0, R.x1, N.x0, N.x1)) addStrip(e - s, (s + e) / 2, R.z1 - 1.1, 0);
    }
    // east / west edges
    if (N.x0 > R.x0 + 0.5) {
      for (const [s, e] of segments(R.z0, R.z1, N.z0, N.z1)) addStrip(e - s, R.x0 + 1.1, (s + e) / 2, Math.PI / 2);
    }
    if (N.x1 < R.x1 - 0.5) {
      for (const [s, e] of segments(R.z0, R.z1, N.z0, N.z1)) addStrip(e - s, R.x1 - 1.1, (s + e) / 2, Math.PI / 2);
    }

    // slender white columns under the overhangs of the block above
    const colFrom = floorY;
    const colTo = next.y0;
    const placeCols = (x0, x1, z0, z1) => {
      for (let x = x0; x <= x1 + 0.01; x += 6.2) {
        for (let z = z0; z <= z1 + 0.01; z += 6.2) {
          if (x > R.x0 + 0.5 && x < R.x1 - 0.5 && z > R.z0 + 0.5 && z < R.z1 - 0.5) {
            group.add(tube(new THREE.Vector3(x, colFrom, z), new THREE.Vector3(x, colTo, z), 0.34, M.white, 8));
          }
        }
      }
    };
    if (N.x0 < R.x0 - 0.5) placeCols(N.x0 + 1, N.x0 + 1, Math.max(N.z0, R.z0) + 1, Math.min(N.z1, R.z1) - 1);
    if (N.x1 > R.x1 + 0.5) placeCols(N.x1 - 1, N.x1 - 1, Math.max(N.z0, R.z0) + 1, Math.min(N.z1, R.z1) - 1);
    if (N.z0 < R.z0 - 0.5) placeCols(Math.max(N.x0, R.x0) + 1, Math.min(N.x1, R.x1) - 1, N.z0 + 1, N.z0 + 1);
    if (N.z1 > R.z1 + 0.5) placeCols(Math.max(N.x0, R.x0) + 1, Math.min(N.x1, R.x1) - 1, N.z1 - 1, N.z1 - 1);

    // terrace rail
    const railMat = M.glassRail;
    if (N.z0 > R.z0 + 0.5) {
      const r = box(R.x1 - R.x0 - 1, 0.9, 0.08, railMat, (R.x0 + R.x1) / 2, floorY + 0.9, R.z0 + 0.35);
      r.castShadow = false; group.add(r);
    }
  }

  /* ---- roof: deep overhang, pergola, helipads ---- */
  const top = BLOCKS[BLOCKS.length - 1];
  const roofY = top.y1;
  const roofW = top.w + 8, roofD = top.d + 8;
  group.add(box(roofW, 1.8, roofD, M.stone, top.x, roofY + 0.9, top.z));
  group.add(box(roofW - 0.4, 0.6, roofD - 0.4, M.soffit, top.x, roofY - 0.1, top.z));

  // shade pavilion at one corner of the roof
  const pergY = roofY + 1.8;
  const pvW = 18, pvD = 12;
  const pvX = top.x - 9, pvZ = top.z + 8;
  const pvH = 5.0;
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    group.add(tube(new THREE.Vector3(pvX + sx * (pvW / 2 - 0.8), pergY, pvZ + sz * (pvD / 2 - 0.8)),
      new THREE.Vector3(pvX + sx * (pvW / 2 - 0.8), pergY + pvH, pvZ + sz * (pvD / 2 - 0.8)), 0.24, M.white, 8));
  }
  group.add(box(pvW, 0.34, 0.34, M.white, pvX, pergY + pvH, pvZ - (pvD / 2 - 0.8)));
  group.add(box(pvW, 0.34, 0.34, M.white, pvX, pergY + pvH, pvZ + (pvD / 2 - 0.8)));
  group.add(box(0.34, 0.34, pvD, M.white, pvX - (pvW / 2 - 0.8), pergY + pvH, pvZ));
  group.add(box(0.34, 0.34, pvD, M.white, pvX + (pvW / 2 - 0.8), pergY + pvH, pvZ));
  {
    const n = 15;
    const inst = new THREE.InstancedMesh(FIN_GEO, M.bronze, n);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const z = pvZ - pvD / 2 + 0.8 + i * ((pvD - 1.6) / (n - 1));
      mtx.makeScale(pvW - 1.4, 0.1, 0.2);
      mtx.setPosition(pvX, pergY + pvH + 0.26, z);
      inst.setMatrixAt(i, mtx);
    }
    inst.castShadow = true;
    group.add(inst);
  }
  // roof planting along the south edge
  {
    const p = makePlanter(roofW - 12, 2.2);
    p.position.set(top.x, pergY + 0.1, top.z - roofD / 2 + 2.2);
    group.add(p);
  }

  // helipads
  const padTex = makeHelipad();
  const padMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.85, metalness: 0.1 });
  const pads = [[top.x - 10, top.z + 6], [top.x + 2, top.z - 7], [top.x + 12, top.z + 5]];
  for (const [x, z] of pads) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.35, 32), padMat);
    pad.position.set(x, pergY + 0.15, z);
    pad.receiveShadow = true;
    group.add(pad);
  }

  // parapet
  for (const sz of [-1, 1]) group.add(box(roofW, 1.2, 0.35, M.stone, top.x, pergY + 0.6, top.z + sz * (roofD / 2 - 0.2)));
  for (const sx of [-1, 1]) group.add(box(0.35, 1.2, roofD, M.stone, top.x + sx * (roofW / 2 - 0.2), pergY + 0.6, top.z));

  anchors.roof = new THREE.Vector3(top.x, pergY + 4, top.z);
  anchors.helipads = new THREE.Vector3(top.x + 12, pergY + 2, top.z + 5);
  anchors.residence = new THREE.Vector3(top.x + top.w / 2 + 2, 157, top.z - 6);
  anchors.crown = new THREE.Vector3(top.x - top.w / 2 - 2, 150, top.z + 4);

  group.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  return { group, facadeMats, nightMats, anchors, blockGroups };
}
