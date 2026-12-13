import * as THREE from '../vendor/three.module.min.js';

const C = (h) => new THREE.Color(h);

const KEYS = [
  { h: 0.0, top: C('#04060d'), bot: C('#0c1220'), sun: C('#41557d'), sunI: 0.10, amb: 0.16, fog: C('#080d18'), win: 1.0 },
  { h: 5.0, top: C('#0b1428'), bot: C('#33314a'), sun: C('#7a6a8a'), sunI: 0.16, amb: 0.26, fog: C('#242536'), win: 0.75 },
  { h: 6.6, top: C('#3a5a8c'), bot: C('#b98a72'), sun: C('#ff9a56'), sunI: 1.30, amb: 0.50, fog: C('#c2a08c'), win: 0.25 },
  { h: 9.0, top: C('#5b8fc9'), bot: C('#b9c3c6'), sun: C('#ffe6c4'), sunI: 2.50, amb: 0.78, fog: C('#c3cbd0'), win: 0.05 },
  { h: 13.0, top: C('#3f7fc4'), bot: C('#c2cbcf'), sun: C('#fff7e6'), sunI: 3.00, amb: 0.92, fog: C('#cbd4d8'), win: 0.0 },
  { h: 16.5, top: C('#4a86c0'), bot: C('#c9c3af'), sun: C('#ffdfae'), sunI: 2.60, amb: 0.80, fog: C('#d9ccb7'), win: 0.06 },
  { h: 18.3, top: C('#2f4470'), bot: C('#c47a4e'), sun: C('#ff8a44'), sunI: 1.55, amb: 0.55, fog: C('#c88e6b'), win: 0.42 },
  { h: 19.7, top: C('#131c36'), bot: C('#4a3350'), sun: C('#8a6a8a'), sunI: 0.30, amb: 0.30, fog: C('#382e3e'), win: 0.82 },
  { h: 21.0, top: C('#060b16'), bot: C('#131a2c'), sun: C('#41557d'), sunI: 0.12, amb: 0.19, fog: C('#0f1626'), win: 1.0 },
  { h: 24.0, top: C('#04060d'), bot: C('#0c1220'), sun: C('#41557d'), sunI: 0.10, amb: 0.16, fog: C('#080d18'), win: 1.0 },
];

function sample(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = THREE.MathUtils.clamp((h - a.h) / (b.h - a.h), 0, 1);
  const e = t * t * (3 - 2 * t);
  const out = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color() };
  out.top.copy(a.top).lerp(b.top, e);
  out.bot.copy(a.bot).lerp(b.bot, e);
  out.sun.copy(a.sun).lerp(b.sun, e);
  out.fog.copy(a.fog).lerp(b.fog, e);
  out.sunI = THREE.MathUtils.lerp(a.sunI, b.sunI, e);
  out.amb = THREE.MathUtils.lerp(a.amb, b.amb, e);
  out.win = THREE.MathUtils.lerp(a.win, b.win, e);
  return out;
}

export function createSky(renderer, scene) {
  const uniforms = {
    topColor: { value: new THREE.Color('#4a86c0') },
    bottomColor: { value: new THREE.Color('#e7d5b6') },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color('#ffdfae') },
    sunStrength: { value: 1.0 },
    haze: { value: 0.5 },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float sunStrength;
      uniform float haze;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, pow(h, 0.62));
        float sd = max(dot(dir, normalize(sunDir)), 0.0);
        col += sunColor * pow(sd, 900.0) * 6.0 * sunStrength;
        col += sunColor * pow(sd, 8.0) * 0.30 * sunStrength;
        col = mix(col, bottomColor, pow(1.0 - h, 6.0) * haze * 0.35);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffdfae, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -190;
  sun.shadow.camera.right = 190;
  sun.shadow.camera.top = 240;
  sun.shadow.camera.bottom = -120;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 900;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  sun.target.position.set(0, 80, 0);
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xbcd2e8, 0x5a5348, 0.8);
  scene.add(hemi);

  const fill = new THREE.DirectionalLight(0xa9c3e0, 0.25);
  fill.position.set(-120, 90, 160);
  scene.add(fill);

  scene.fog = new THREE.Fog(0x9aa090, 800, 5200);

  // environment for glass reflections
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), skyMat);
  envScene.add(envSky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envRT = null;
  let lastEnvHour = -99;

  function updateEnv() {
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
  }

  function apply(hour) {
    const s = sample(hour);
    uniforms.topColor.value.copy(s.top);
    uniforms.bottomColor.value.copy(s.bot);
    uniforms.sunColor.value.copy(s.sun);
    uniforms.sunStrength.value = THREE.MathUtils.clamp(s.sunI / 2.2, 0, 1.6);
    uniforms.haze.value = 0.6;

    const t = (hour - 6) / 12;
    const elev = Math.sin(THREE.MathUtils.clamp(t, -0.5, 1.5) * Math.PI) * (Math.PI * 0.44);
    const az = (0.5 - t) * Math.PI * 1.15;
    const dir = new THREE.Vector3(
      Math.cos(elev) * Math.sin(az),
      Math.max(Math.sin(elev), -0.25),
      Math.cos(elev) * Math.cos(az)
    ).normalize();
    uniforms.sunDir.value.copy(dir);

    sun.position.copy(dir).multiplyScalar(420).add(new THREE.Vector3(0, 80, 0));
    sun.color.copy(s.sun);
    sun.intensity = s.sunI;
    sun.visible = s.sunI > 0.05;

    hemi.color.copy(s.top).lerp(new THREE.Color('#ffffff'), 0.55);
    hemi.groundColor.copy(s.fog).lerp(new THREE.Color('#4a4436'), 0.5);
    hemi.intensity = s.amb;
    fill.intensity = s.amb * 0.25;

    scene.fog.color.copy(s.bot).lerp(s.fog, 0.35).lerp(new THREE.Color('#7d8478'), 0.42);

    if (Math.abs(hour - lastEnvHour) > 0.75) {
      updateEnv();
      lastEnvHour = hour;
    }
    return s;
  }

  return { apply, sun, hemi, uniforms, updateEnv };
}
