import * as THREE from '../lib/three.module.js';

function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PALETTE = [0xffc107, 0xff5252, 0x29b6f6, 0xab47bc, 0x66bb6a, 0xff9800];

// Burst of glowing sparkles (used when 3 goods match, and for confetti).
export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.texture = makeDotTexture();
  }

  burst(position, { count = 28, speed = 4.2, size = 0.26, life = 0.9, gravity = 7 } = {}) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      positions[i * 3] = position.x;
      positions[i * 3 + 1] = position.y;
      positions[i * 3 + 2] = position.z;
      const a = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.9;
      const s = speed * (0.4 + Math.random() * 0.8);
      vel[i * 3] = Math.cos(a) * s;
      vel[i * 3 + 1] = up * s;
      vel[i * 3 + 2] = Math.sin(a) * s;
      col.setHex(PALETTE[(Math.random() * PALETTE.length) | 0]);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size,
      map: this.texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);
    this.bursts.push({ points, vel, age: 0, life, gravity, count });
  }

  update(dt) {
    for (let b = this.bursts.length - 1; b >= 0; b--) {
      const burst = this.bursts[b];
      burst.age += dt;
      const pos = burst.points.geometry.attributes.position.array;
      for (let i = 0; i < burst.count; i++) {
        burst.vel[i * 3 + 1] -= burst.gravity * dt;
        pos[i * 3] += burst.vel[i * 3] * dt;
        pos[i * 3 + 1] += burst.vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += burst.vel[i * 3 + 2] * dt;
      }
      burst.points.geometry.attributes.position.needsUpdate = true;
      const k = burst.age / burst.life;
      burst.points.material.opacity = Math.max(0, 1 - k * k);
      if (burst.age >= burst.life) {
        this.scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        this.bursts.splice(b, 1);
      }
    }
  }
}
