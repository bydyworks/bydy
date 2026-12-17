// 애니메이션 영화 같은 그림: 부드러운 빛과 그림자, 캐릭터 가장자리의 빛(림 라이트), 벨벳 같은 옷감.
// - 톤 매핑: 밝은 곳이 하얗게 날아가지 않고 부드럽게 눌린다 (색은 그대로)
// - 그림자: 덜 까맣게, 경계는 흐리게 (하늘빛이 그림자 속까지 스민다)
// - 림 라이트: 카메라 맞은편 위에서 비추는 두 번째 빛. 펭귄·여우의 윤곽이 빛나 배경에서 동글동글 떠오른다
// - 옷감: 펭귄과 동물의 재질에 '쉰(sheen)'을 더해 비스듬한 가장자리가 보송보송하게 빛난다
// 주소에 ?grade=0 을 붙이면 예전 그림 그대로 (비교용).
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
export const GRADE = Q.get('grade') !== '0';
const TRY = { tm: Q.get('tm') || 'none', ex: Number(Q.get('ex')) || 1, fz: Q.has('fz') ? Number(Q.get('fz')) : 0.25, sh: Number(Q.get('sh')) || 1, rim: Q.has('rim') ? Number(Q.get('rim')) : 0.7 };      // (시안 비교용)

/** 그리는 틀 설정 */
export function setupRenderer(renderer) {
  if (!GRADE) return;
  renderer.toneMapping = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, neutral: THREE.NeutralToneMapping, none: THREE.NoToneMapping }[TRY.tm];
  renderer.toneMappingExposure = TRY.ex;
}

/** 해·달 빛의 그림자를 부드럽게 */
export function softenShadow(sun) {
  if (!GRADE) return;
  sun.shadow.intensity = TRY.sh;      // 그림자가 덜 까맣다 (하늘빛이 스민 푸른 그림자)
  sun.shadow.radius = 3;
}

/**
 * 재질을 보송보송하게: 비스듬히 보이는 가장자리일수록 제 색으로 살짝 밝아진다 (벨벳·털 같은 느낌).
 * 재질을 바꿔 끼우지 않고 그 재질의 그리는 법에 몇 줄을 더한다 (색을 바꾸는 코드가 그대로 듣도록).
 */
const done = new WeakSet();
export function velvet(root, k = TRY.fz) {
  if (!GRADE) return root;
  root.traverse((o) => {
    const m = o.isMesh && o.material;
    if (!m || !m.isMeshStandardMaterial || done.has(m)) return;
    done.add(m);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (shader, r) => {
      if (prev) prev.call(m, shader, r);
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          float fuzz = pow(1.0 - facing, 2.5) * ${k.toFixed(3)};
          reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * fuzz;      // (둘레 빛에 비례: 어두우면 덜 빛난다)
        }`);
    };
    const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
    m.customProgramCacheKey = () => key() + '|velvet' + k;
    m.needsUpdate = true;
  });
  return root;
}

/** 림 라이트: 카메라 맞은편 위에서 펭귄 쪽을 비춘다 (그림자 없이) */
export function createRim(scene) {
  const rim = new THREE.DirectionalLight('#ffffff', 0);
  scene.add(rim, rim.target);
  const back = new THREE.Vector3();
  return {
    rim,
    /** focus: 펭귄 자리, camera: 카메라, palette: 하늘 색, inside: 이글루 안 */
    update(focus, camera, palette, inside) {
      if (!GRADE) return;
      back.subVectors(focus, camera.position).setY(0);
      if (back.lengthSq() < 1e-6) back.set(0, 0, -1);
      back.normalize();
      rim.position.set(focus.x + back.x * 8, focus.y + 7, focus.z + back.z * 8);
      rim.target.position.copy(focus); rim.target.updateMatrixWorld();
      // 낮에는 하늘색, 해 질 녘에는 노을빛, 밤에는 달빛
      rim.color.copy(palette.glowI > 0.3 ? palette.glow : palette.hemi[0]);
      rim.intensity = (inside ? 0.6 : 0.7 + palette.glowI * 0.9) * TRY.rim;
    },
  };
}

// ---------- 애니메이션 캐릭터의 얼굴 (펭귄·여우·눈토끼·물개가 함께 쓴다) ----------
const EYE_INK = '#17181d';
/** 반짝이는 까만 눈 하나: 세로로 조금 긴 눈동자 + 위쪽의 하얀 빛 점. side: -1 왼쪽, 1 오른쪽 (얼굴 바깥으로 살짝 돌린다) */
export function makeEye(r, side, turn = 0.38) {
  const e = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshStandardMaterial({ color: EYE_INK, roughness: 0.25 }));
  e.scale.set(0.84, 1.14, 0.62); e.rotation.y = side * turn;
  const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  shine.position.set(r * 0.35, r * 0.43, r * 0.83); e.add(shine);
  e.userData.open = 1.14;
  return e;
}
/** 옅은 분홍 볼 하나 */
const blushMat = new THREE.MeshStandardMaterial({ color: '#ff9fa8', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
export function makeBlush(r, side, turn = 0.62) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), blushMat);
  b.scale.set(1, 0.55, 0.3); b.rotation.y = side * turn;
  return b;
}
/** 눈 깜빡임: 3~5초마다 한 번 (가끔 두 번). holder.blinkSeed 로 캐릭터마다 박자가 다르다 */
export function blinkEyes(eyes, sec, holder) {
  if (holder.blinkSeed === undefined) holder.blinkSeed = Math.random() * 100;
  const t = sec + holder.blinkSeed, n = Math.floor(t / 4.2), at = t - n * 4.2, twice = (n * 7919) % 5 === 0;
  const shut = (x) => (x >= 0 && x < 0.14 ? Math.sin(Math.PI * x / 0.14) : 0);
  const c = Math.max(shut(at), twice ? shut(at - 0.24) : 0);
  for (const e of eyes) e.scale.y = (e.userData.open || 1) * (1 - c * 0.9);
}
