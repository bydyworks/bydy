// 길잡이의 "선물 상자 열기" 칸: 산타 할아버지가 순록 썰매를 타고 펭귄 머리 위로 낮게 날아와, 바로 앞 눈밭에 선물 상자를 떨어뜨려 준다.
//   · 펭귄이 바라보는 쪽 먼 하늘에서 나타나 점점 내려오고, 선물 자리 위를 낮고 천천히 지나며 선물을 놓은 뒤,
//     펭귄 머리 위를 넘어 뒤쪽 하늘로 솟아 사라진다 (6초쯤). 다가오는 내내 화면 안에 보인다.
//   · 썰매 방울 소리가 딸랑딸랑, 선물을 떨어뜨릴 때 "허허허".
//   · 지나간 자리에 반짝이 가루가 잠깐 남는다.
import * as THREE from 'three';
import { santaMesh } from './xmas.js';

const HALF = 46;             // 선물 자리 앞뒤로 이만큼씩 날아간다
const SEC = 6.6;             // 걸리는 시간
const LOW = 2.7;             // 떨어뜨릴 자리 위를 지날 때의 높이 (펭귄 머리보다 높게, 위쪽 카드에 가리지 않게 낮게)
const RISE = 110, CLIMB = 22;      // 다가올 때는 거리²/RISE 만큼, 선물을 놓고 지나간 뒤에는 거리²/CLIMB 만큼 높아진다 (펭귄과 카메라 위로 가파르게 솟는다)
const lift = (d) => d * d / (d < 0 ? RISE : CLIMB);
const DROP_AT = 0.46;        // 이만큼 왔을 때 선물을 놓는다 (조금 앞에서 놓으면 날아가던 쪽으로 밀려가며 떨어진다)
/** 0..1 → 선물 자리에서 떨어진 거리: 가운데(선물 자리 위)에서는 천천히, 멀리서는 빠르게 */
const along = (u) => { const t = u * 2 - 1; return HALF * (0.5 * t + 0.5 * t * t * t); };
const TRAIL = 26;

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });

/** 순록 한 마리 (앞이 +z). 다리 넷은 userData.legs 로 뛰는 모습을 움직인다 */
function reindeer(lead) {
  const g = new THREE.Group();
  const fur = mat('#9a6a45'), dark = mat('#5d3c26'), cream = mat('#e9d6b8'), antler = mat('#d8c3a0', { roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.75, 6, 12), fur); body.rotation.x = Math.PI / 2; body.position.y = 0.95; g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), cream); belly.scale.set(1, 0.7, 1.9); belly.position.set(0, 0.8, 0); g.add(belly);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.35, 4, 10), fur); neck.position.set(0, 1.25, 0.5); neck.rotation.x = 0.7; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), fur); head.scale.set(0.9, 0.85, 1.3); head.position.set(0, 1.5, 0.72); g.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), cream); snout.position.set(0, 1.44, 0.95); g.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(lead ? 0.07 : 0.05, 12, 10), lead ? new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff2a1f', emissiveIntensity: 1.6 }) : dark);
  nose.position.set(0, 1.47, 1.05); g.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat('#1f1712')); eye.position.set(s * 0.12, 1.57, 0.86); g.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), fur); ear.position.set(s * 0.16, 1.66, 0.62); ear.rotation.z = -s * 1.0; g.add(ear);
    const a = new THREE.Group(); a.position.set(s * 0.09, 1.68, 0.66); a.rotation.z = -s * 0.35; g.add(a);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 6), antler); beam.position.y = 0.2; a.add(beam);
    for (const [y, l, r] of [[0.16, 0.18, 0.9], [0.3, 0.15, -0.8]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, l, 6), antler); t.position.set(s * 0.06, y, 0); t.rotation.z = -s * r; a.add(t); }
  }
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), cream); tail.position.set(0, 1.05, -0.6); g.add(tail);
  const legs = [];
  for (const [x, z] of [[-0.15, 0.38], [0.15, 0.38], [-0.15, -0.38], [0.15, -0.38]]) {
    const leg = new THREE.Group(); leg.position.set(x, 0.85, z); g.add(leg);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.62, 6), fur); m.position.y = -0.31; leg.add(m);
    const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dark); hoof.position.y = -0.62; leg.add(hoof);
    legs.push(leg);
  }
  // 목에 방울 하나
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#f3c443', { metalness: 0.6, roughness: 0.3 })); bell.position.set(0, 1.14, 0.62); g.add(bell);
  g.userData.legs = legs;
  return g;
}

/** 빨간 썰매 + 앉은 산타 + 선물 보따리 (앞이 +z) */
function sled() {
  const g = new THREE.Group();
  const red = mat('#c9302c', { roughness: 0.45 }), gold = mat('#e7b23c', { metalness: 0.55, roughness: 0.3 }), wood = mat('#7a4a2a');
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.7), red); base.position.y = 0.55; g.add(base);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.22), red); back.position.set(0, 0.92, -0.78); back.rotation.x = -0.18; g.add(back);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1.1, 16, 1, false, 0, Math.PI), red); nose.rotation.z = Math.PI / 2; nose.position.set(0, 0.55, 0.85); g.add(nose);
  for (const s of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.75), gold); trim.position.set(s * 0.56, 0.77, 0); g.add(trim);
    const run = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.0), gold); run.position.set(s * 0.42, 0.06, 0.05); g.add(run);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 16, Math.PI * 1.3), gold); curl.rotation.y = Math.PI / 2; curl.position.set(s * 0.42, 0.26, 1.04); curl.rotation.x = -0.6; g.add(curl);
    for (const z of [-0.5, 0.45]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), gold); post.position.set(s * 0.42, 0.2, z); g.add(post); }
  }
  const santa = santaMesh(); santa.scale.setScalar(0.5); santa.position.set(0, 0.55, -0.25); g.add(santa);
  santa.userData.arms[1].rotation.z = 2.3;                               // 오른손을 번쩍 들어 흔든다
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat('#8c5a33', { roughness: 0.9 })); sack.scale.set(1, 1.15, 0.9); sack.position.set(0.05, 1.05, -0.6); g.add(sack);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), wood); tie.rotation.x = Math.PI / 2; tie.position.set(0.05, 1.42, -0.6); g.add(tie);
  for (const [x, c] of [[-0.3, '#4f7fd0'], [0.33, '#3f8f6a']]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.26), mat(c)); b.position.set(x, 0.92, -0.55); b.rotation.y = x * 2; g.add(b); }
  g.userData.santa = santa;
  return g;
}

/**
 * @param {THREE.Scene} scene
 * @param {{ bells?: () => void, laugh?: () => void }} sound
 */
export function createSleigh(scene, sound = {}) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const model = new THREE.Group(); root.add(model);
  const s = sled(); model.add(s);
  const deer = [reindeer(false), reindeer(false), reindeer(true), reindeer(false)];
  deer.forEach((d, i) => { d.position.set(i % 2 ? 0.45 : -0.45, 0.1, 2.4 + Math.floor(i / 2) * 1.8); model.add(d); });
  // 고삐: 썰매 앞에서 순록들 목까지 가는 가는 금빛 줄
  const reinMat = new THREE.LineBasicMaterial({ color: '#e7b23c' });
  for (const d of deer) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(d.position.x * 0.5, 0.95, 0.6), new THREE.Vector3(d.position.x, 1.2, d.position.z + 0.5)]);
    model.add(new THREE.Line(geo, reinMat));
  }
  model.scale.setScalar(0.9);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  // 지나간 자리의 반짝이 가루
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(0.35, 'rgba(255,225,150,0.7)'); r.addColorStop(1, 'rgba(255,225,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sparks = [];
  for (let i = 0; i < TRAIL; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    sp.visible = false; scene.add(sp); sparks.push({ sp, life: 0 });
  }
  let nextSpark = 0, sparkI = 0;

  let fly = null;            // { t, to: {x,z}, dir: {x,z}, dropped, onDrop, bell }
  const at = (u, out) => {
    const d = along(u);
    return out.set(fly.to.x + fly.dir.x * d, LOW + lift(d), fly.to.z + fly.dir.z * d);
  };
  const tmp = new THREE.Vector3();

  return {
    get busy() { return !!fly; },
    /** 산타가 (x, z) 위를 dir 쪽으로 날아가며 선물을 떨어뜨린다 (dir 의 반대쪽 하늘에서 나타난다). onDrop(놓는 자리 {x, y, z}) */
    fly(x, z, dir, onDrop) {
      const n = Math.hypot(dir.x, dir.z) || 1;
      fly = { t: 0, to: { x, z }, dir: { x: dir.x / n, z: dir.z / n }, dropped: false, onDrop, bell: 0 };
      root.visible = true;
      root.rotation.set(0, Math.atan2(fly.dir.x, fly.dir.z), 0, 'YXZ');
    },
    /** 날아가는 중인 썰매의 자리 (점검용) */
    get pos() { return fly ? root.position.clone() : null; },
    update(dt, time) {
      for (const p of sparks) {
        if (p.life <= 0) continue;
        p.life -= dt; p.sp.position.y -= dt * 0.6;
        p.sp.material.opacity = Math.max(0, p.life / 1.4) * 0.9;
        if (p.life <= 0) p.sp.visible = false;
      }
      if (!fly) return;
      fly.t += dt;
      const u = Math.min(1, fly.t / SEC);
      at(u, root.position);
      const d = along(u);
      root.rotation.x = -Math.atan(2 * d / (d < 0 ? RISE : CLIMB)) * 0.7;                     // 오를 때는 고개를 들고, 내려올 때는 숙인다
      root.rotation.z = Math.sin(time * 1.7) * 0.05;
      for (const [i, r] of deer.entries()) {                                 // 순록들이 하늘을 달린다
        const k = time * 9 + i * 0.8;
        r.userData.legs.forEach((leg, j) => { leg.rotation.x = Math.sin(k + (j < 2 ? 0 : Math.PI)) * 0.6; });
        r.position.y = 0.1 + Math.sin(k) * 0.06;
      }
      s.userData.santa.userData.arms[1].rotation.z = 2.3 + Math.sin(time * 8) * 0.3;
      fly.bell -= dt;
      if (fly.bell <= 0 && u < 0.85) { fly.bell = 0.9; if (sound.bells) sound.bells(); }
      if (time > nextSpark) {
        nextSpark = time + 0.07;
        const p = sparks[sparkI++ % TRAIL];
        tmp.set((Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.5, -0.9 - Math.random() * 0.4).applyEuler(root.rotation);
        p.sp.position.copy(root.position).add(tmp); p.sp.scale.setScalar(0.25 + Math.random() * 0.25); p.life = 1.4; p.sp.visible = true;
      }
      if (!fly.dropped && u >= DROP_AT) {
        fly.dropped = true;
        if (sound.laugh) sound.laugh();
        tmp.set(0, 0.9, -0.4).applyEuler(root.rotation).add(root.position);
        if (fly.onDrop) fly.onDrop({ x: tmp.x, y: tmp.y, z: tmp.z });
      }
      if (u >= 1) { fly = null; root.visible = false; }
    },
  };
}
