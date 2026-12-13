import * as THREE from '../vendor/three.module.min.js';
import { Controls } from './controls.js';
import { createSky } from './sky.js';
import { createAntilia } from './building.js';
import { createSite } from './site.js';
import { createInterior } from './interior.js';

/* ------------------------------------------------------------------ setup */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.environmentIntensity = 0.42;
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 9000);
camera.position.set(520, 320, 520);

const controls = new Controls(camera, canvas);
controls.target.set(0, 82, 0);
controls.spherical.set(340, Math.PI * 0.44, Math.PI * 0.25);
controls.wantSpherical.copy(controls.spherical);
controls.wantTarget.copy(controls.target);
controls.apply();

const sky = createSky(renderer, scene);
const site = createSite();
scene.add(site.group);

const tower = createAntilia();
scene.add(tower.group);

const interior = createInterior();
scene.add(interior.group);

/* ------------------------------------------------------------------ state */
const state = {
  hour: 16.5,
  xray: false,
  labels: true,
  walk: false,
  autoRotate: true,
  windowGlow: 0,
};

let dayMix = null;

function applyTime(hour) {
  state.hour = hour;
  dayMix = sky.apply(hour);
  state.windowGlow = dayMix.win;
  for (const m of tower.nightMats) {
    m.emissiveIntensity = dayMix.win * 1.5;
  }
  for (const m of site.nightMats) m.emissiveIntensity = dayMix.win * 0.55;
  site.lampHeadMat.emissiveIntensity = dayMix.win * 2.2;
  const hh = Math.floor(hour) % 24;
  const mm = Math.floor((hour % 1) * 60);
  document.getElementById('clockLabel').textContent =
    `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  let phase = 'night';
  if (hour >= 5.2 && hour < 7.2) phase = 'dawn';
  else if (hour >= 7.2 && hour < 11) phase = 'morning';
  else if (hour >= 11 && hour < 15.5) phase = 'midday';
  else if (hour >= 15.5 && hour < 18) phase = 'afternoon';
  else if (hour >= 18 && hour < 19.6) phase = 'sunset';
  else if (hour >= 19.6 && hour < 21.5) phase = 'dusk';
  document.getElementById('clockPhase').textContent = phase;
}

applyTime(state.hour);

/* ------------------------------------------------------------------ views */
const VIEWS = {
  orbit: { pos: new THREE.Vector3(178, 148, 196), target: new THREE.Vector3(0, 86, 0) },
  street: { pos: new THREE.Vector3(16, 11, -232), target: new THREE.Vector3(0, 90, 0) },
  terrace: { pos: new THREE.Vector3(58, 96, -58), target: new THREE.Vector3(-4, 96, 0) },
  roof: { pos: new THREE.Vector3(66, 205, 74), target: new THREE.Vector3(2, 168, 0) },
  sea: { pos: new THREE.Vector3(-240, 110, -96), target: new THREE.Vector3(0, 92, 0) },
  cutaway: { pos: new THREE.Vector3(168, 112, -205), target: new THREE.Vector3(0, 100, 0) },
};

function setView(name) {
  const v = VIEWS[name];
  if (!v) return;
  controls.flyTo(v.pos, v.target, 1.6);
  document.querySelectorAll('#toolbar .views button').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === name);
  });
}

/* ------------------------------------------------------------------ labels */
const labelDefs = [
  { pos: tower.anchors.helipads, title: 'Helipads', sub: 'three, on the roof' },
  { pos: tower.anchors.roof, title: 'Roof terrace', sub: 'pergola and garden' },
  { pos: tower.anchors.residence, title: 'Private residence', sub: 'top six floors' },
  { pos: tower.anchors.terrace, title: 'Terrace gardens', sub: 'vertical gardens' },
  { pos: tower.anchors.struts, title: 'Splayed struts', sub: 'the tower lifts off the podium' },
  { pos: tower.anchors.podium, title: 'Six parking levels', sub: 'about 168 cars' },
  { pos: tower.anchors.entrance, title: 'Entrance', sub: 'Altamount Road' },
  ...interior.labels.map((l) => ({ ...l, interior: true })),
];

const labelLayer = document.getElementById('labels');
const labelItems = labelDefs.map((d) => {
  const el = document.createElement('div');
  el.className = 'label';
  el.innerHTML = `<span class="dot"></span><span class="txt">${d.title}${d.sub ? `<small>${d.sub}</small>` : ''}</span>`;
  labelLayer.appendChild(el);
  return { def: d, el, shown: false };
});

const tmp = new THREE.Vector3();
const placed = [];
function updateLabels() {
  const w = window.innerWidth, h = window.innerHeight;
  placed.length = 0;
  for (const item of labelItems) {
    const d = item.def;
    const want = state.labels && (!d.interior || state.xray);
    if (!want) { if (item.shown) { item.el.classList.remove('on'); item.shown = false; } continue; }
    tmp.copy(d.pos).project(camera);
    const behind = tmp.z > 1;
    const x = (tmp.x * 0.5 + 0.5) * w;
    const y = (-tmp.y * 0.5 + 0.5) * h;
    const outside = x < 40 || x > w - 60 || y < 30 || y > h - 50;
    let clash = false;
    for (const p of placed) {
      if (Math.abs(p[0] - x) < 190 && Math.abs(p[1] - y) < 42) { clash = true; break; }
    }
    if (behind || outside || clash) {
      if (item.shown) { item.el.classList.remove('on'); item.shown = false; }
      continue;
    }
    placed.push([x, y]);
    item.el.style.left = `${x}px`;
    item.el.style.top = `${y}px`;
    if (!item.shown) { item.el.classList.add('on'); item.shown = true; }
  }
}

/* ------------------------------------------------------------------ UI */
document.querySelectorAll('#toolbar .views button').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});

const btnXray = document.getElementById('btnXray');
const btnLabels = document.getElementById('btnLabels');
const btnWalk = document.getElementById('btnWalk');

const interiorLight = new THREE.AmbientLight(0xffeedd, 0);
scene.add(interiorLight);

function setXray(on) {
  state.xray = on;
  btnXray.classList.toggle('active', on);
  interior.group.visible = on;
  interiorLight.intensity = on ? 0.85 : 0;
  for (const m of tower.facadeMats) {
    m.transparent = on;
    m.opacity = on ? 0.1 : 1;
    m.depthWrite = !on;
    m.needsUpdate = true;
  }
  if (on) setView('cutaway');
  updateLabels();
}

btnXray.addEventListener('click', () => setXray(!state.xray));

btnLabels.addEventListener('click', () => {
  state.labels = !state.labels;
  btnLabels.classList.toggle('active', state.labels);
  if (!state.labels) for (const it of labelItems) { it.el.classList.remove('on'); it.shown = false; }
});

btnWalk.addEventListener('click', () => {
  state.walk = !state.walk;
  btnWalk.classList.toggle('active', state.walk);
  controls.setMode(state.walk ? 'walk' : 'orbit');
  document.getElementById('hintWalk').hidden = !state.walk;
  if (state.walk) {
    camera.position.set(0, 6, -70);
    controls.yaw = Math.PI;
    controls.pitch = 0.32;
  } else {
    setView('orbit');
  }
});

const slider = document.getElementById('timeSlider');
slider.addEventListener('input', () => applyTime(parseFloat(slider.value)));

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'x') setXray(!state.xray);
  else if (k === 'l') btnLabels.click();
  else if (k === 'w') btnWalk.click();
  else if (k === '1') setView('orbit');
  else if (k === '2') setView('street');
  else if (k === '3') setView('terrace');
  else if (k === '4') setView('roof');
});

document.getElementById('factsToggle').addEventListener('click', (e) => {
  const panel = document.getElementById('facts');
  panel.classList.toggle('collapsed');
  e.currentTarget.setAttribute('aria-expanded', String(!panel.classList.contains('collapsed')));
});

['pointerdown', 'wheel'].forEach((ev) => canvas.addEventListener(ev, () => { state.autoRotate = false; }, { passive: true }));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ------------------------------------------------------------------ loop */
const clock = new THREE.Clock();
let first = true;

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state.autoRotate && !state.walk && !controls.tween) {
    controls.wantSpherical.theta += dt * 0.035;
  }
  controls.update(dt);
  updateLabels();
  renderer.render(scene, camera);

  if (first) {
    first = false;
    document.getElementById('loaderBar').style.width = '100%';
    setTimeout(() => {
      document.getElementById('loader').classList.add('done');
      controls.flyTo(VIEWS.orbit.pos, VIEWS.orbit.target, 2.6);
    }, 420);
  }
  requestAnimationFrame(tick);
}

document.getElementById('loaderBar').style.width = '35%';
requestAnimationFrame(() => {
  document.getElementById('loaderBar').style.width = '72%';
  document.getElementById('loaderNote').textContent = 'lighting the terraces';
  setTimeout(() => {
    document.getElementById('loaderBar').style.width = '92%';
    tick();
  }, 60);
});

/* jump straight to a view without animating (used by the build screenshots) */
function jump(name) {
  const v = VIEWS[name];
  if (!v) return;
  controls.tween = null;
  state.autoRotate = false;
  camera.position.copy(v.pos);
  controls.target.copy(v.target);
  controls.spherical.setFromVector3(v.pos.clone().sub(v.target));
  controls.wantSpherical.copy(controls.spherical);
  controls.wantTarget.copy(controls.target);
  camera.lookAt(v.target);
}

// expose for debugging / screenshots
window.__antilia = { scene, camera, controls, setView, setXray, applyTime, state, jump };
