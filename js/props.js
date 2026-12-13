import * as THREE from '../vendor/three.module.min.js';
import { makeFoliage } from './textures.js';

const foliageTex = makeFoliage();

export const MAT = {
  trunk: new THREE.MeshStandardMaterial({ color: 0x6b5745, roughness: 0.95 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x4c6b3a, roughness: 0.9, flatShading: true }),
  leafDark: new THREE.MeshStandardMaterial({ color: 0x38512c, roughness: 0.9, flatShading: true }),
  hedge: new THREE.MeshStandardMaterial({ color: 0x415c33, roughness: 0.95 }),
  planter: new THREE.MeshStandardMaterial({ color: 0x9c9483, roughness: 0.9 }),
  soil: new THREE.MeshStandardMaterial({ color: 0x3a332a, roughness: 1 }),
  glassRail: new THREE.MeshStandardMaterial({ color: 0x8fb0b8, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.4 }),
  car: null,
};

function sphere(r, mat, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

export function makeTree(height = 7, spread = 2.4, seed = 1) {
  const g = new THREE.Group();
  const trunkH = height * 0.42;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.022, height * 0.036, trunkH, 7), MAT.trunk);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const n = 3;
  for (let i = 0; i < n; i++) {
    const r = spread * (0.72 + ((i * 37 + seed * 13) % 10) / 28);
    const c = sphere(r, i % 2 ? MAT.leaf : MAT.leafDark, 1);
    c.position.set(
      Math.cos(i * 2.1 + seed) * spread * 0.42,
      trunkH + r * 0.55 + i * spread * 0.28,
      Math.sin(i * 2.1 + seed) * spread * 0.42
    );
    c.scale.y = 0.82;
    g.add(c);
  }
  return g;
}

export function makePalm(height = 12, seed = 1) {
  const g = new THREE.Group();
  const segs = 7;
  let prev = new THREE.Vector3(0, 0, 0);
  const lean = 0.16 + (seed % 5) * 0.03;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const p = new THREE.Vector3(Math.sin(t * 1.4) * height * lean, t * height, Math.cos(t * 1.1) * height * lean * 0.5);
    const dir = new THREE.Vector3().subVectors(p, prev);
    const len = dir.length();
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.012 * (1 - t * 0.35), height * 0.017 * (1 - t * 0.3), len, 6), MAT.trunk);
    seg.position.copy(prev).add(p).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    seg.castShadow = true;
    g.add(seg);
    prev = p;
  }
  const crown = new THREE.Group();
  crown.position.copy(prev);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x53703c, roughness: 0.85, side: THREE.DoubleSide, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(height * 0.075, height * 0.42, 4, 1, true), frondMat);
    frond.position.set(Math.cos(a) * height * 0.14, -height * 0.06, Math.sin(a) * height * 0.14);
    frond.rotation.z = Math.PI / 2 - 0.45;
    frond.rotation.y = -a;
    frond.scale.z = 0.28;
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

export function makeHedge(len, h = 1.1, w = 1.2, seed = 2) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), MAT.hedge);
  body.position.y = h / 2;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const n = Math.max(2, Math.floor(len / 1.6));
  for (let i = 0; i < n; i++) {
    const b = sphere(0.62 + ((i * 7 + seed) % 5) * 0.07, MAT.leaf, 1);
    b.position.set(-len / 2 + (i + 0.5) * (len / n), h * 0.95, 0);
    b.scale.set(1, 0.7, 1);
    g.add(b);
  }
  return g;
}

export function makePlanter(len, w = 1.4) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, w), MAT.planter);
  box.position.y = 0.45;
  box.castShadow = true; box.receiveShadow = true;
  g.add(box);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(len - 0.16, 0.08, w - 0.16), MAT.soil);
  soil.position.y = 0.92;
  g.add(soil);
  const n = Math.max(2, Math.round(len / 2.2));
  for (let i = 0; i < n; i++) {
    const b = sphere(0.55 + (i % 3) * 0.12, MAT.leaf, 1);
    b.position.set(-len / 2 + (i + 0.5) * (len / n), 1.1, 0);
    b.scale.y = 0.8;
    g.add(b);
  }
  return g;
}

export function makeCar(color = 0x2a2f36) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, metalness: 0.75, roughness: 0.32 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.5), bodyMat);
  body.position.y = 0.62; body.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.52, 2.3), new THREE.MeshStandardMaterial({ color: 0x11161a, metalness: 0.6, roughness: 0.2 }));
  cabin.position.set(0, 1.14, -0.15); cabin.castShadow = true;
  g.add(body, cabin);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.9 });
  for (const [x, z] of [[-0.95, 1.45], [0.95, 1.45], [-0.95, -1.45], [0.95, -1.45]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.34, z);
    g.add(w);
  }
  return g;
}

export const lampHeadMat = new THREE.MeshStandardMaterial({ color: 0x1d2022, emissive: 0xffc98a, emissiveIntensity: 0 });

export function makeStreetLamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 8, 8), new THREE.MeshStandardMaterial({ color: 0x2b2e30, roughness: 0.7, metalness: 0.5 }));
  pole.position.y = 4; pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.14), pole.material);
  arm.position.set(0.8, 8, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.4), lampHeadMat);
  head.position.set(1.5, 7.9, 0);
  head.name = 'lampHead';
  g.add(pole, arm, head);
  return g;
}

export { foliageTex };
