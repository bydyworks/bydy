// 크리스마스 장식: 눈밭 둘레를 크리스마스답게 꾸민다 (크리스마스 철에만 보인다: xmas.on).
//   · 들판 가장자리 너머의 전나무 숲: 눈 모자를 쓴 전나무가 빙 둘러선다 (크리스마스 트리는 가운데 하나뿐).
//   · 들어오는 길의 지팡이 사탕: 처음 들어오는 자리에서 트리까지 빨강·하양 줄무늬 지팡이가 길을 따라 선다.
//   · 이글루 문 위의 리스와 문을 두른 꼬마전구.
//   · 빛 터널과 크리스마스 광장: 트리 건너편으로 전구 아치가 줄지어 서고, 끝의 광장에는 커다란 선물 상자들이 쌓여 있다.
//   · 산타 모자를 쓴 눈사람들이 들판 곳곳에 서 있다.
// 그리기 부름을 줄이려고 같은 모양은 하나로 합치고(꼭짓점 색), 여러 개는 InstancedMesh 로 한 번에 그린다.
// 전구는 낮에는 꺼진 알갱이, 해가 지면 제 색으로 깜빡인다 (트리 전구와 같은 방식, 빛을 따로 두지 않는다).
import * as THREE from 'three';
import { IGLOOS } from './igloo.js';

const BULB_COLORS = ['#ffd27a', '#ff8a7a', '#8fd0ff', '#b6f0a0', '#ffb3e6'];
/** 트리에서 본 방향(도)과 거리 → 자리 (다른 곳과 같은 약속: 들어오는 쪽이 0도) */
const at = (deg, far) => ({ x: Math.sin(deg * Math.PI / 180) * far, z: Math.cos(deg * Math.PI / 180) * far });

// ---------- 빛 터널과 광장 (예전 오타루 거리 자리, 트리에서 160도 쪽) ----------
const RAY = 160 * Math.PI / 180, DIR = { x: Math.sin(RAY), z: Math.cos(RAY) }, SIDE = { x: Math.cos(RAY), z: -Math.sin(RAY) };
const ARCH_HALF = 1.9, ARCH_AT = [38, 42, 46, 50, 54, 58];
export const ARCHES = ARCH_AT.map((r) => ({ x: DIR.x * r, z: DIR.z * r }));
export const PLAZA = { x: DIR.x * 65, z: DIR.z * 65, r: 9 };
const GIFTS = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = RAY + Math.PI + 0.55 + i * ((Math.PI * 2 - 1.1) / 5);      // 터널 쪽(입구)만 비워 두고 둥글게
  const size = [1.6, 1.2, 2.0, 1.4, 1.8, 1.3][i];
  return { x: PLAZA.x + Math.sin(a) * 5.4, z: PLAZA.z + Math.cos(a) * 5.4, size, yaw: a * 1.7 };
});
/** 눈사람 자리 (길과 놀이터를 비켜서) */
/** 들어오는 길의 지팡이 사탕 (지나갈 수 있다) */
export const CANES = [];
for (const z of [9.6, 11.6, 13.6]) for (const s of [-1, 1]) CANES.push({ x: s * 1.9, z, s });
for (const z of [17, 19]) for (const s of [-1, 1]) CANES.push({ x: s * 2.6, z, s });
export const SNOWMEN = [{ x: -38, z: 34 }, { x: 44, z: 24 }, { x: -44, z: -26 }, { x: -10, z: 52 }, { x: 54, z: -14 }, { x: -56, z: -4 }];
/** 걸어서 지나갈 수 없는 곳 (크리스마스 철에만 막힌다): 아치 기둥, 광장 트리, 선물 상자, 눈사람 */
export const DECOR_BLOCKS = [
  ...ARCHES.flatMap((a) => [-1, 1].map((s) => ({ x: a.x + SIDE.x * ARCH_HALF * s, z: a.z + SIDE.z * ARCH_HALF * s, r: 0.3 }))),
  { x: PLAZA.x, z: PLAZA.z, r: 1.9 },      // (가운데 선물 더미)
  ...GIFTS.map((g) => ({ x: g.x, z: g.z, r: g.size * 0.72 })),
  ...SNOWMEN.map((s) => ({ x: s.x, z: s.z, r: 0.75 })),
];

// ---------- 합친 모양 만들기 ----------
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
/** 모양 하나를 색과 함께 놓는다 */
function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(tmpM.compose(tmpV.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), tmpS.set(sx, sy, sz)));
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** 여러 모양을 하나로 (위치·법선·색) */
function merge(parts) {
  const total = parts.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
/** 줄무늬 색 칠하기: 높이와 옆으로 비스듬히 빨강·하양 */
function stripe(g, a = '#d0312d', b = '#fbf7f2', k = 11) {
  const p = g.attributes.position, c = g.attributes.color, A = new THREE.Color(a), B = new THREE.Color(b);
  for (let i = 0; i < p.count; i++) { const s = Math.floor((p.getY(i) + p.getX(i) * 0.8) * k); const C = s % 2 ? A : B; c.setXYZ(i, C.r, C.g, C.b); }
  return g;
}
function rand(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// 전나무 하나 (높이 약 7): 둥치와 네 단, 단마다 위쪽에 눈
const PINE_TIERS = [[2.2, 2.8, 2.3], [1.8, 2.5, 3.8], [1.3, 2.2, 5.1], [0.8, 1.8, 6.3]];
function pineGeo() {
  const parts = [part(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 7), '#5b4336', { y: 0.8 })];
  for (const [r, h, y] of PINE_TIERS) {
    parts.push(part(new THREE.ConeGeometry(r, h, 8), '#2f5d50', { y }));
    const hc = h * 0.5; parts.push(part(new THREE.ConeGeometry(r * 0.58, hc, 8), '#ffffff', { y: y + h / 2 - hc / 2 + 0.04 }));
  }
  return merge(parts);
}
/** 전나무 단 겉면의 한 점 (f: 단 아래 0 → 꼭대기 1) */
function onPine(tier, f, a, out = 0.06) { const [r, h, y] = PINE_TIERS[tier]; const rad = r * (1 - f) + out; return new THREE.Vector3(Math.cos(a) * rad, y - h / 2 + f * h, Math.sin(a) * rad); }

function caneGeo() {
  const stick = part(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 8, 10), '#ffffff', { y: 0.5 });
  const hook = part(new THREE.TorusGeometry(0.15, 0.055, 6, 12, Math.PI), '#ffffff', { x: 0.15, y: 1.0 });
  return merge([stripe(stick), stripe(hook)]);
}
function wreathGeo() {
  const parts = [part(new THREE.TorusGeometry(0.34, 0.11, 7, 18), '#2e6b47')];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3; parts.push(part(new THREE.SphereGeometry(0.05, 6, 4), '#d0312d', { x: Math.cos(a) * 0.36, y: Math.sin(a) * 0.36, z: 0.09 })); }
  parts.push(part(new THREE.SphereGeometry(0.09, 8, 6), '#d0312d', { x: -0.1, y: -0.34, z: 0.1, sx: 1.3, sy: 0.8, sz: 0.5 }));
  parts.push(part(new THREE.SphereGeometry(0.09, 8, 6), '#d0312d', { x: 0.1, y: -0.34, z: 0.1, sx: 1.3, sy: 0.8, sz: 0.5 }));
  parts.push(part(new THREE.SphereGeometry(0.05, 6, 4), '#b02622', { y: -0.34, z: 0.13 }));
  return merge(parts);
}
function snowmanGeo() {
  const W = '#ffffff';
  return merge([
    part(new THREE.SphereGeometry(0.62, 16, 12), W, { y: 0.5, sy: 0.9 }),
    part(new THREE.SphereGeometry(0.45, 16, 12), W, { y: 1.22 }),
    part(new THREE.SphereGeometry(0.32, 16, 12), W, { y: 1.78 }),
    part(new THREE.TorusGeometry(0.3, 0.07, 6, 16), '#d0312d', { y: 1.52, rx: Math.PI / 2 }),
    part(new THREE.BoxGeometry(0.12, 0.34, 0.05), '#d0312d', { x: 0.16, y: 1.36, z: 0.28, rz: 0.15 }),
    part(new THREE.ConeGeometry(0.05, 0.26, 6), '#e0913c', { y: 1.78, z: 0.4, rx: Math.PI / 2 }),
    part(new THREE.SphereGeometry(0.035, 6, 4), '#17181d', { x: -0.11, y: 1.87, z: 0.27 }),
    part(new THREE.SphereGeometry(0.035, 6, 4), '#17181d', { x: 0.11, y: 1.87, z: 0.27 }),
    ...[0.15, 0.0, -0.15].map((dy) => part(new THREE.SphereGeometry(0.04, 6, 4), '#17181d', { y: 1.27 + dy, z: 0.44 - Math.abs(dy) * 0.3 })),
    part(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 14), '#ffffff', { y: 2.02 }),                // 산타 모자: 흰 털 테두리
    part(new THREE.ConeGeometry(0.27, 0.55, 14), '#d0312d', { y: 2.3, x: 0.04, rz: -0.25 }),
    part(new THREE.SphereGeometry(0.08, 8, 6), '#ffffff', { x: 0.17, y: 2.55 }),
  ]);
}
function giftGeo(rnd) {
  const box = [['#d0312d', '#f2c94c'], ['#2f66c0', '#ffffff'], ['#2e8b57', '#d0312d'], ['#e0528f', '#ffffff'], ['#f2efe6', '#d0312d'], ['#7a4fc0', '#f2c94c']];
  const [c, rib] = box[Math.floor(rnd() * box.length)];
  return merge([
    part(new THREE.BoxGeometry(1, 1, 1), c, { y: 0.5 }),
    part(new THREE.BoxGeometry(1.02, 1.02, 0.16), rib, { y: 0.5 }),
    part(new THREE.BoxGeometry(0.16, 1.02, 1.02), rib, { y: 0.5 }),
    part(new THREE.TorusGeometry(0.16, 0.05, 6, 12), rib, { x: -0.13, y: 1.06, rz: 0.5, sy: 0.7 }),
    part(new THREE.TorusGeometry(0.16, 0.05, 6, 12), rib, { x: 0.13, y: 1.06, rz: -0.5, sy: 0.7 }),
  ]);
}

/**
 * @param {THREE.Scene} scene
 * @returns {{ group: THREE.Group, blocks: object[], bulbs: number, update(time: number, night: number, viewHeight: number, camera: THREE.Camera, on: boolean, snow?: number): void }}
 */
export function createDecor(scene) {
  const group = new THREE.Group(); group.name = 'decor'; scene.add(group);
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const bulbs = [];      // { p, color, phase, speed, s }
  const rnd = rand(1225);
  const addBulb = (p, i, s = 1) => bulbs.push({ p, color: new THREE.Color(BULB_COLORS[i % BULB_COLORS.length]), phase: rnd() * Math.PI * 2, speed: 0.6 + rnd() * 1.2, s });

  // 1) 가장자리 너머의 전나무 숲 (들판 밖이라 걸어서 닿지 않는다). 둘째 줄은 전구 없이 더 멀리
  const pines = [];
  for (let i = 0; i < 46; i++) pines.push({ deg: i * (360 / 46) + (rnd() - 0.5) * 5, far: 82 + rnd() * 9, s: 0.8 + rnd() * 0.7, lit: false });      // (크리스마스 트리는 가운데 하나뿐: 둘레의 전나무는 눈 덮인 숲)
  for (let i = 0; i < 40; i++) pines.push({ deg: i * 9 + 4.5 + (rnd() - 0.5) * 4, far: 97 + rnd() * 14, s: 1.0 + rnd() * 0.8, lit: false });
  const pineMesh = new THREE.InstancedMesh(pineGeo(), flat, pines.length);
  pines.forEach((t, i) => {
    const p = t.plaza ? t : at(t.deg, t.far), yaw = rnd() * Math.PI * 2;
    m.compose(tmpV.set(p.x, 0, p.z), q.setFromAxisAngle(up, yaw), tmpS.setScalar(t.s)); pineMesh.setMatrixAt(i, m);
    if (!t.lit) return;
    const n = t.plaza ? [12, 10, 8, 6] : [5, 4, 3, 2];
    n.forEach((count, ti) => { for (let k = 0; k < count; k++) { const b = onPine(ti, 0.06 + (k / count) * 0.5, (k / count) * Math.PI * 2.3 + ti * 1.3 + yaw); addBulb(b.multiplyScalar(t.s).add(tmpV.set(p.x, 0, p.z)), k + ti + i, t.plaza ? 1 : 2.2); } });
  });
  pineMesh.castShadow = false; pineMesh.receiveShadow = true;
  group.add(pineMesh);

  // 2) 들어오는 길의 지팡이 사탕 (지나갈 수 있다)
  const caneMesh = new THREE.InstancedMesh(caneGeo(), solid, CANES.length);
  CANES.forEach((c, i) => { m.compose(tmpV.set(c.x, 0, c.z), q.setFromAxisAngle(up, c.s > 0 ? Math.PI : 0), one); caneMesh.setMatrixAt(i, m); });
  caneMesh.castShadow = true; group.add(caneMesh);

  // 3) 이글루 문 위의 리스와 문을 두른 꼬마전구 (문은 트리를 본다: 이글루 자리에서 +Z 쪽이 문)
  const wreathMesh = new THREE.InstancedMesh(wreathGeo(), solid, IGLOOS.length);
  IGLOOS.forEach((g, i) => {
    q.setFromAxisAngle(up, g.yaw);
    const local = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q).add(tmpS.set(g.x, 0, g.z));
    const w = local(0, 1.66, 3.9);      // (문틀 위로 비켜서)
    m.compose(w, q, one); wreathMesh.setMatrixAt(i, m);
    for (let k = 0; k < 11; k++) { const a = 0.12 + (k / 10) * (Math.PI - 0.24); addBulb(local(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 3.98), k + i); }      // (문틀 바깥 둘레에)
  });
  wreathMesh.castShadow = false; group.add(wreathMesh);

  // 4) 빛 터널: 하얀 아치에 꼬마전구를 줄줄이
  const archGeo = merge([part(new THREE.TorusGeometry(ARCH_HALF, 0.07, 6, 24, Math.PI), '#f4efe2')]);
  const archMesh = new THREE.InstancedMesh(archGeo, solid, ARCHES.length);
  const archYaw = Math.atan2(-SIDE.z, SIDE.x);
  ARCHES.forEach((a, i) => {
    q.setFromAxisAngle(up, archYaw); m.compose(tmpV.set(a.x, 0, a.z), q, tmpS.set(1, 1.55, 1)); archMesh.setMatrixAt(i, m);
    for (let k = 0; k < 15; k++) {
      const t = 0.04 + (k / 14) * (Math.PI - 0.08), R = ARCH_HALF - 0.14, sx = Math.cos(t) * R, y = Math.sin(t) * R * 1.55;      // (아치 안쪽에 매달린다)
      addBulb(new THREE.Vector3(a.x + SIDE.x * sx, y + 0.02, a.z + SIDE.z * sx), k + i * 2, 1.15);
    }
  });
  archMesh.castShadow = true; group.add(archMesh);

  // 5) 광장의 커다란 선물 상자들: 가운데에 셋을 쌓고, 둘레에 여섯
  for (const g of [{ x: PLAZA.x, z: PLAZA.z, size: 2.2, yaw: 0.3, y: 0 }, { x: PLAZA.x, z: PLAZA.z, size: 1.5, yaw: 1.1, y: 2.2 }, { x: PLAZA.x, z: PLAZA.z, size: 0.95, yaw: 0.2, y: 3.7 }, ...GIFTS]) {
    const mesh = new THREE.Mesh(giftGeo(rnd), solid);
    mesh.position.set(g.x, g.y || 0, g.z); mesh.rotation.y = g.yaw; mesh.scale.setScalar(g.size);
    mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  }

  // 6) 산타 모자를 쓴 눈사람들 (트리 쪽을 본다)
  const snowMesh = new THREE.InstancedMesh(snowmanGeo(), solid, SNOWMEN.length);
  SNOWMEN.forEach((s, i) => { q.setFromAxisAngle(up, Math.atan2(-s.x, -s.z)); m.compose(tmpV.set(s.x, 0, s.z), q, one); snowMesh.setMatrixAt(i, m); });
  snowMesh.castShadow = true; snowMesh.receiveShadow = true; group.add(snowMesh);

  // 꼬마전구 전부: 알갱이 하나(InstancedMesh)와 번지는 빛 하나(Points)
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: true }), bulbs.length);
  bulbs.forEach((b, i) => { m.compose(b.p, q.identity(), tmpS.setScalar(b.s)); bulbMesh.setMatrixAt(i, m); bulbMesh.setColorAt(i, b.color); });
  group.add(bulbMesh);
  const glowPos = new Float32Array(bulbs.length * 3), glowCol = new Float32Array(bulbs.length * 3), glowAmp = new Float32Array(bulbs.length);
  bulbs.forEach((b, i) => { glowPos.set([b.p.x, b.p.y, b.p.z], i * 3); glowCol.set([b.color.r, b.color.g, b.color.b], i * 3); glowAmp[i] = b.s; });
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  glowGeo.setAttribute('aColor', new THREE.BufferAttribute(glowCol, 3));
  glowGeo.setAttribute('aAmp', new THREE.BufferAttribute(glowAmp, 1));
  const uniforms = { uScale: { value: 600 }, uNight: { value: 0 }, uFogNear: { value: 34 }, uFogFar: { value: 165 } };
  const glow = new THREE.Points(glowGeo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aColor; attribute float aAmp; uniform float uScale; uniform float uFogNear; uniform float uFogFar; varying vec3 vColor; varying float vAmp;
      void main(){ vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vAmp = aAmp * (1.0 - smoothstep(uFogNear, uFogFar, -mv.z)); gl_PointSize = clamp(1.2 * uScale * sqrt(aAmp) / max(0.3, -mv.z), 2.0, 70.0); }`,
    fragmentShader: `uniform float uNight; varying vec3 vColor; varying float vAmp;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.2) * uNight * min(1.0, vAmp);
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor * a, a);
        #include <colorspace_fragment>
      }`,
  }));
  glow.frustumCulled = false; glow.renderOrder = 4; group.add(glow);

  const blocks = DECOR_BLOCKS.map((b) => ({ ...b, r0: b.r }));
  const white = new THREE.Color('#ffffff'), dim = new THREE.Color();
  let shown = null;
  return {
    group, blocks, bulbs: bulbs.length,
    /** 선물 상자·눈송이가 장식에 겹쳐 놓이지 않게: 장식 곁이면 true */
    near(x, z) { return shown && (blocks.some((b) => b.r > 0 && Math.hypot(x - b.x, z - b.z) < b.r + 1.4) || CANES.some((c) => Math.hypot(x - c.x, z - c.z) < 1.1)); },
    /** night: 0 낮 .. 1 밤 (트리 전구와 같은 값), on: 크리스마스 철인가, snow: 눈보라(0..1, 불빛이 눈보라를 뚫고 번지지 않게) */
    update(time, night, viewHeight, camera, on, snow = 0) {
      if (on !== shown) { shown = on; group.visible = on; for (const b of blocks) b.r = on ? b.r0 : 0; }
      if (!on) return;
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i], tw = 0.72 + 0.28 * Math.sin(time * b.speed + b.phase);
        glowAmp[i] = tw * b.s;
        bulbMesh.setColorAt(i, dim.copy(white).lerp(b.color, 0.35 + 0.65 * night).multiplyScalar(0.75 + night * tw * 1.6));
      }
      bulbMesh.instanceColor.needsUpdate = true; glowGeo.attributes.aAmp.needsUpdate = true;
      uniforms.uNight.value = night * (1 - snow * 0.7);
      if (scene.fog) { uniforms.uFogNear.value = scene.fog.near; uniforms.uFogFar.value = scene.fog.far; }      // (눈보라 속에서는 먼 불빛이 안개에 묻힌다)
      uniforms.uScale.value = viewHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    },
  };
}
