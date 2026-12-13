import * as THREE from '../vendor/three.module.min.js';

const damp = (cur, target, lambda, dt) => THREE.MathUtils.damp(cur, target, lambda, dt);

export class Controls {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.target = new THREE.Vector3(0, 78, 0);
    this.spherical = new THREE.Spherical(320, Math.PI * 0.42, Math.PI * 0.24);
    this.wantSpherical = this.spherical.clone();
    this.wantTarget = this.target.clone();
    this.minR = 6; this.maxR = 1100;
    this.mode = 'orbit';               // 'orbit' | 'walk'
    this.enabled = true;
    this.tween = null;
    this.keys = new Set();
    this.yaw = 0; this.pitch = 0;
    this.velocity = new THREE.Vector3();
    this._bind();
    this.apply(1);
  }

  _bind() {
    const d = this.dom;
    let drag = null;
    d.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      d.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, button: e.button };
      d.classList.add('dragging');
      this.tween = null;
    });
    d.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      if (this.mode === 'walk') {
        this.yaw -= dx * 0.0032;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0028, -1.45, 1.45);
        return;
      }
      if (drag.button === 2 || e.shiftKey) {
        this.pan(dx, dy);
      } else {
        this.wantSpherical.theta -= dx * 0.0042;
        this.wantSpherical.phi = THREE.MathUtils.clamp(this.wantSpherical.phi - dy * 0.0035, 0.06, Math.PI * 0.495);
      }
    });
    const up = (e) => {
      if (drag && drag.id === e.pointerId) { drag = null; d.classList.remove('dragging'); }
    };
    d.addEventListener('pointerup', up);
    d.addEventListener('pointercancel', up);
    d.addEventListener('contextmenu', (e) => e.preventDefault());
    d.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.tween = null;
      if (this.mode === 'walk') {
        this.velocity.z = 0;
        this.walkZoom(e.deltaY);
        return;
      }
      const f = Math.exp(e.deltaY * 0.0011);
      this.wantSpherical.radius = THREE.MathUtils.clamp(this.wantSpherical.radius * f, this.minR, this.maxR);
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (this.mode === 'walk' && ['w', 'a', 's', 'd', 'q', 'e', ' '].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
  }

  walkZoom(delta) {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    this.camera.position.addScaledVector(dir, -delta * 0.06);
  }

  pan(dx, dy) {
    const el = this.dom.clientHeight || 800;
    const scale = (this.spherical.radius * 0.0016) * (dy ? 1 : 1);
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    const upv = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
    this.wantTarget.addScaledVector(right, -dx * scale);
    this.wantTarget.addScaledVector(upv, dy * scale);
    this.wantTarget.y = THREE.MathUtils.clamp(this.wantTarget.y, 4, 210);
  }

  setMode(mode) {
    if (mode === this.mode) return;
    if (mode === 'walk') {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.yaw = Math.atan2(-dir.x, -dir.z);
      this.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
      this.wantTarget.copy(this.camera.position).addScaledVector(dir, 40);
    } else {
      const offset = this.camera.position.clone().sub(this.target);
      this.wantSpherical.setFromVector3(offset);
      this.wantSpherical.radius = THREE.MathUtils.clamp(this.wantSpherical.radius, this.minR, this.maxR);
      this.wantTarget.copy(this.target);
    }
    this.mode = mode;
  }

  flyTo(position, target, duration = 1.5) {
    if (this.mode === 'walk') this.setMode('orbit');
    this.tween = {
      t: 0, duration,
      fromPos: this.camera.position.clone(),
      toPos: position.clone(),
      fromTarget: this.target.clone(),
      toTarget: target.clone(),
    };
  }

  update(dt) {
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / tw.duration);
      const e = tw.t < 0.5 ? 2 * tw.t * tw.t : 1 - Math.pow(-2 * tw.t + 2, 2) / 2;
      this.camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
      this.target.lerpVectors(tw.fromTarget, tw.toTarget, e);
      this.camera.lookAt(this.target);
      if (tw.t >= 1) { this.tween = null; this.syncFromCamera(); }
      return;
    }

    if (this.mode === 'walk') {
      this.updateWalk(dt);
      return;
    }

    this.spherical.radius = damp(this.spherical.radius, this.wantSpherical.radius, 9, dt);
    this.spherical.theta = damp(this.spherical.theta, this.wantSpherical.theta, 9, dt);
    this.spherical.phi = damp(this.spherical.phi, this.wantSpherical.phi, 9, dt);
    this.target.x = damp(this.target.x, this.wantTarget.x, 9, dt);
    this.target.y = damp(this.target.y, this.wantTarget.y, 9, dt);
    this.target.z = damp(this.target.z, this.wantTarget.z, 9, dt);
    this.apply(dt);
  }

  updateWalk(dt) {
    const speed = (this.keys.has('shift') ? 46 : 14) * dt;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3();
    if (this.keys.has('w') || this.keys.has('arrowup')) move.add(fwd);
    if (this.keys.has('s') || this.keys.has('arrowdown')) move.sub(fwd);
    if (this.keys.has('d') || this.keys.has('arrowright')) move.add(right);
    if (this.keys.has('a') || this.keys.has('arrowleft')) move.sub(right);
    if (this.keys.has('e') || this.keys.has(' ')) move.y += 1;
    if (this.keys.has('q')) move.y -= 1;
    if (move.lengthSq() > 0) move.normalize().multiplyScalar(speed);
    this.camera.position.add(move);
    this.camera.position.y = THREE.MathUtils.clamp(this.camera.position.y, 1.7, 260);
    const r = Math.hypot(this.camera.position.x, this.camera.position.z);
    if (r > 420) {
      this.camera.position.x *= 420 / r;
      this.camera.position.z *= 420 / r;
    }
    const look = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch)
    );
    this.camera.lookAt(this.camera.position.clone().add(look));
    this.target.copy(this.camera.position).add(look.multiplyScalar(30));
  }

  syncFromCamera() {
    this.target.copy(this.tween ? this.tween.toTarget : this.target);
    const off = this.camera.position.clone().sub(this.target);
    this.spherical.setFromVector3(off);
    this.wantSpherical.copy(this.spherical);
    this.wantTarget.copy(this.target);
  }

  apply() {
    const p = new THREE.Vector3().setFromSpherical(this.spherical).add(this.target);
    this.camera.position.copy(p);
    this.camera.lookAt(this.target);
  }
}
