import * as THREE from '../vendor/three.module.min.js';
import { makePaving, makeGround, makeCityFacade } from './textures.js';
import { makeTree, makePalm, makeHedge, makeCar, makeStreetLamp, lampHeadMat } from './props.js';
import { M } from './building.js';

const PLOT = { w: 100, d: 80 };

export function createSite() {
  const g = new THREE.Group();

  /* ---- ground ---- */
  const groundTex = makeGround({ size: 1024, base: '#49513f' });
  groundTex.repeat.set(900, 900);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 40000),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.06;
  ground.receiveShadow = true;
  g.add(ground);

  /* ---- plot platform ---- */
  const paving = makePaving({ base: '#938c7d', line: '#7b7568', tiles: 10 });
  paving.repeat.set(10, 8);
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(PLOT.w, 0.6, PLOT.d),
    new THREE.MeshStandardMaterial({ map: paving, roughness: 0.9 })
  );
  platform.position.y = 0.3;
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  /* ---- boundary wall with a gate on the south side ---- */
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xc4bca9, roughness: 0.9 });
  const wallH = 3.4, wallT = 0.7;
  const gateW = 14;
  const addWall = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    m.position.set(x, wallH / 2 + 0.6, z);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    // coping
    const c = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.22, d + 0.3), M.stoneDark);
    c.position.set(x, wallH + 0.7, z);
    c.castShadow = true;
    g.add(c);
  };
  const south = -PLOT.d / 2, north = PLOT.d / 2, west = -PLOT.w / 2, east = PLOT.w / 2;
  addWall((PLOT.w - gateW) / 2, wallT, west + (PLOT.w - gateW) / 4, south);
  addWall((PLOT.w - gateW) / 2, wallT, east - (PLOT.w - gateW) / 4, south);
  addWall(PLOT.w, wallT, 0, north);
  addWall(wallT, PLOT.d, west, 0);
  addWall(wallT, PLOT.d, east, 0);

  // gate piers + bars
  for (const sx of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.6, 2.2), M.stone);
    pier.position.set(sx * (gateW / 2 + 0.4), 2.9, south);
    pier.castShadow = true;
    g.add(pier);
  }
  {
    const n = 26;
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 3.2, 0.12), M.steel, n);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      mtx.setPosition(-gateW / 2 + 0.5 + i * ((gateW - 1) / (n - 1)), 2.2, south);
      inst.setMatrixAt(i, mtx);
    }
    inst.castShadow = true;
    g.add(inst);
  }

  /* ---- driveway + lawn ---- */
  const driveTex = makePaving({ base: '#6e6a62', line: '#5b5850', tiles: 6 });
  driveTex.repeat.set(4, 10);
  const drive = new THREE.Mesh(new THREE.BoxGeometry(16, 0.1, 44), new THREE.MeshStandardMaterial({ map: driveTex, roughness: 0.85 }));
  drive.position.set(0, 0.62, south + 22);
  drive.receiveShadow = true;
  g.add(drive);

  const lawnTex = makeGround({ size: 512, base: '#3f5230' });
  lawnTex.repeat.set(6, 6);
  const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 1 });
  for (const [x, z, w, d] of [[-30, 8, 26, 48], [30, 8, 26, 48], [0, 30, 40, 12]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), lawnMat);
    l.position.set(x, 0.64, z);
    l.receiveShadow = true;
    g.add(l);
  }

  /* ---- planting ---- */
  const hedgeSpots = [
    [-40, -30, 18, 0], [40, -30, 18, 0], [-40, 30, 18, 0], [40, 30, 18, 0],
  ];
  for (const [x, z, len, rot] of hedgeSpots) {
    const h = makeHedge(len, 1.2, 1.4, Math.abs(x));
    h.position.set(x, 0.66, z);
    h.rotation.y = rot;
    g.add(h);
  }
  const palms = [[-42, -34], [-36, -34], [42, -34], [36, -34], [-44, 20], [44, 20], [-20, 36], [20, 36]];
  palms.forEach(([x, z], i) => {
    const p = makePalm(13 + (i % 3) * 2.5, i + 2);
    p.position.set(x, 0.66, z);
    g.add(p);
  });
  for (const [x, z, h] of [[-34, 26, 8], [34, 26, 8], [-26, -30, 7], [26, -30, 7]]) {
    const t = makeTree(h, 2.6, Math.abs(x));
    t.position.set(x, 0.66, z);
    g.add(t);
  }

  /* ---- street, sidewalk, lamps, parked cars ---- */
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x33353a, roughness: 0.95 });
  const road = new THREE.Mesh(new THREE.BoxGeometry(320, 0.16, 14), asphalt);
  road.position.set(0, 0.08, south - 8);
  road.receiveShadow = true;
  g.add(road);

  const walkMat = new THREE.MeshStandardMaterial({ color: 0x8b8779, roughness: 0.95 });
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(320, 0.3, 4), walkMat);
  sidewalk.position.set(0, 0.15, south - 0.9);
  sidewalk.receiveShadow = true;
  g.add(sidewalk);

  for (let i = -6; i <= 6; i++) {
    const lamp = makeStreetLamp();
    lamp.position.set(i * 26, 0.3, south - 13.6);
    g.add(lamp);
    const t = makeTree(6, 2, i + 9);
    t.position.set(i * 26 + 12, 0.3, south - 1.2);
    g.add(t);
  }
  const carColors = [0x1b2026, 0x8f9299, 0x2f3a45, 0x6b6f74, 0x22303a];
  [[-58, -52], [-34, -52], [40, -52], [66, -52]].forEach(([x, z], i) => {
    const c = makeCar(carColors[i % carColors.length]);
    c.position.set(x, 0.1, z);
    c.rotation.y = Math.PI / 2;
    g.add(c);
  });

  /* ---- surrounding city ---- */
  const cityTex = [makeCityFacade(3), makeCityFacade(9), makeCityFacade(17)];
  const cityTints = [0x9a978f, 0x8b8f92, 0xa5a096, 0x7f8480];
  const cityMats = cityTex.map((t, i) => {
    const tex = t.map.clone();
    const em = t.emissiveMap.clone();
    tex.needsUpdate = true; em.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: em, emissive: new THREE.Color(0xffc98a), emissiveIntensity: 0,
      roughness: 0.92, metalness: 0.05, color: cityTints[i % cityTints.length],
    });
  });
  const cityCap = new THREE.MeshStandardMaterial({ color: 0x6b6a63, roughness: 0.95 });

  const rand = (() => { let s = 99; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const placed = [];
  const tryPlace = (x, z, w, d) => {
    for (const p of placed) {
      if (Math.abs(p.x - x) < (p.w + w) / 2 + 3 && Math.abs(p.z - z) < (p.d + d) / 2 + 3) return false;
    }
    placed.push({ x, z, w, d });
    return true;
  };

  for (let i = 0; i < 60; i++) {
    const ring = i < 30 ? 1 : 2;
    const ang = rand() * Math.PI * 2;
    const dist = ring === 1 ? 165 + rand() * 150 : 360 + rand() * 420;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    const w = 16 + rand() * 26;
    const d = 16 + rand() * 26;
    if (Math.abs(x) < 80 && z < 0 && z > -330) continue; // keep the street view clear
    if (!tryPlace(x, z, w, d)) continue;
    const h = 12 + Math.pow(rand(), 1.7) * (ring === 1 ? 34 : 62);
    const mat = cityMats[i % cityMats.length];
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
    // rooftop water tanks / parapets
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.8, d * 0.9), cityCap);
    cap.position.set(x, h + 0.4, z);
    g.add(cap);
  }

  // low-rise fill around the plot, so the hill reads as a dense neighbourhood
  for (let i = 0; i < 44; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 62 + rand() * 105;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (Math.abs(x) < 56 && Math.abs(z) < 50) continue;
    if (Math.abs(x) < 44 && z < -40 && z > -330) continue;
    const w = 10 + rand() * 16;
    const d = 10 + rand() * 16;
    if (!tryPlace(x, z, w, d)) continue;
    const h = 8 + Math.pow(rand(), 1.3) * 24;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cityMats[i % cityMats.length]);
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.7, d * 0.9), cityCap);
    cap.position.set(x, h + 0.35, z);
    g.add(cap);
  }

  // cross streets so the grid outside the wall reads as a city, not a lawn
  for (const [x, z, w, d] of [[-96, 0, 14, 520], [96, 0, 14, 520], [0, 120, 520, 14], [-180, -60, 300, 12]]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), asphalt);
    st.position.set(x, 0.07, z);
    st.receiveShadow = true;
    g.add(st);
  }

  return { group: g, nightMats: cityMats, lampHeadMat };
}
