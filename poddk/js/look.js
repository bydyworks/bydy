// 애니메이션 영화 같은 그림: 부드러운 빛과 그림자, 캐릭터 가장자리의 빛(림 라이트), 벨벳 같은 옷감.
// - 톤 매핑: 밝은 곳이 하얗게 날아가지 않고 부드럽게 눌린다 (색은 그대로)
// - 그림자: 덜 까맣게, 경계는 흐리게 (하늘빛이 그림자 속까지 스민다)
// - 림 라이트: 카메라 맞은편 위에서 비추는 두 번째 빛. 펭귄·여우의 윤곽이 빛나 배경에서 동글동글 떠오른다
// - 옷감: 펭귄과 동물의 재질에 '쉰(sheen)'을 더해 비스듬한 가장자리가 보송보송하게 빛난다
// 주소에 ?grade=0 을 붙이면 예전 그림 그대로 (비교용).
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
export const GRADE = Q.get('grade') !== '0';
const TRY = { tm: Q.get('tm') || 'aces', ex: Number(Q.get('ex')) || 1.2, fz: Q.has('fz') ? Number(Q.get('fz')) : 0.9, sh: Number(Q.get('sh')) || 0.85, rim: Q.has('rim') ? Number(Q.get('rim')) : 1 };      // (시안 비교용)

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
