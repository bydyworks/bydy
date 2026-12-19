// 길잡이 화살표: 도장판의 다음 놀이가 멀리 있으면, 펭귄 앞 눈밭에 그쪽을 가리키는 커다란 노란 화살표가 뜬다.
//   · 등 뒤에서 보는 카메라에 펭귄 몸이 가리지 않도록 조금 떨어진 앞에 그리고, 그쪽으로 톡톡 밀려 나가듯 움직인다.
//   · 가야 할 자리에는 은은한 빛기둥이 서서 멀리서도 보인다.
//   · 그 자리에 가까이 가면 둘 다 사라진다.
import * as THREE from 'three';

const AHEAD = 3.3;           // 펭귄에서 이만큼 앞에 (가까우면 펭귄 몸에 가린다)
const SIZE = 1.5;
const COL_H = 7;             // 빛기둥 높이

function arrowShape() {
  const s = new THREE.Shape();      // 끝이 +y 인 갈매기 모양 화살표 (나중에 눕혀서 +z 를 가리키게 한다)
  s.moveTo(0, 0.62);
  s.lineTo(0.5, 0.06); s.lineTo(0.2, 0.06); s.lineTo(0.2, -0.5); s.lineTo(-0.2, -0.5); s.lineTo(-0.2, 0.06); s.lineTo(-0.5, 0.06);
  s.closePath();
  return s;
}

export function createGuide(scene, { heightAt = () => 0 } = {}) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const flat = (geo) => { geo.rotateX(-Math.PI / 2); return geo; };      // 눈밭에 눕힌다 (그림의 위쪽(+y)이 -z 쪽이 된다)
  // 테두리(흰색) 위에 노란 화살표
  const edge = new THREE.Mesh(flat(new THREE.ShapeGeometry(arrowShape())), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  edge.scale.setScalar(1.18); edge.position.y = 0.04;
  const face = new THREE.Mesh(flat(new THREE.ShapeGeometry(arrowShape())), new THREE.MeshBasicMaterial({ color: '#ffa81a', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
  face.position.y = 0.05; face.position.z = -0.02;
  const arrow = new THREE.Group(); arrow.add(edge, face);
  arrow.rotation.y = Math.PI;                                          // (눕히면 끝이 -z 쪽이라 뒤집어 +z 를 가리키게)
  const holder = new THREE.Group(); holder.add(arrow); root.add(holder);
  // 앞에 작은 화살표 둘이 더 (>>> 처럼 흘러가는 느낌)
  const minis = [0, 1].map((i) => {
    const m = new THREE.Mesh(flat(new THREE.ShapeGeometry(arrowShape())), new THREE.MeshBasicMaterial({ color: '#ffc34d', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }));
    m.scale.setScalar(0.5); m.rotation.y = Math.PI; m.position.set(0, 0.045, 0.75 + i * 0.5);
    holder.add(m); return m;
  });
  edge.renderOrder = 3; face.renderOrder = 4; for (const m of minis) m.renderOrder = 4;      // (테두리 → 노란 면 → 작은 화살표 차례로: 같은 값이면 겹친 순서가 흔들린다)
  holder.rotation.order = 'YXZ';                                       // (가리키는 쪽으로 돌린 뒤, 언덕 비탈을 따라 앞뒤로 기울인다)

  // 가야 할 자리의 빛기둥 (아래가 진하고 위로 갈수록 흐려진다) + 바닥의 빛 고리
  const tex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'); const r = g.createLinearGradient(0, 64, 0, 0); r.addColorStop(0, 'rgba(255,226,140,0.85)'); r.addColorStop(0.5, 'rgba(255,226,140,0.3)'); r.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, COL_H, 24, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.y = COL_H / 2;
  const ring = new THREE.Mesh(flat(new THREE.RingGeometry(0.9, 1.15, 40)), new THREE.MeshBasicMaterial({ color: '#ffd46b', transparent: true, opacity: 0.7, depthWrite: false }));
  ring.position.y = 0.05;
  const mark = new THREE.Group(); mark.add(beam, ring); mark.visible = false; scene.add(mark);

  return {
    root, mark,
    get shown() { return root.visible; },
    /**
     * @param {{x:number, z:number}|null} me 펭귄 자리 (null 이면 숨긴다)
     * @param {{x:number, z:number}|null} to 가야 할 자리 (null 이면 숨긴다)
     */
    update(time, me, to) {
      const on = !!(me && to);
      root.visible = mark.visible = on;
      if (!on) return;
      const dx = to.x - me.x, dz = to.z - me.z, d = Math.hypot(dx, dz) || 1;
      const yaw = Math.atan2(dx, dz), push = (time * 1.3) % 1;
      const ahead = Math.min(AHEAD, d * 0.6) + push * 0.35;      // (다 와 갈 때는 지나치지 않게)
      const ax = me.x + dx / d * ahead, az = me.z + dz / d * ahead;
      const ux = dx / d, uz = dz / d, h0 = heightAt(ax - ux * 0.8, az - uz * 0.8), h1 = heightAt(ax + ux * 1.6, az + uz * 1.6);
      root.position.set(ax, Math.max(heightAt(ax, az), (h0 + h1) / 2) + 0.03, az);
      holder.rotation.x = -Math.atan2(h1 - h0, 2.4);              // 비탈에서는 비탈을 따라 기울인다 (묻히거나 뜨지 않게)
      root.scale.setScalar(SIZE);
      holder.rotation.y = yaw;
      const fade = push < 0.75 ? 1 : 1 - (push - 0.75) / 0.25 * 0.5;
      face.material.opacity = 0.95 * fade; edge.material.opacity = 0.9 * fade;
      minis.forEach((m, i) => { m.material.opacity = 0.65 * Math.max(0, Math.sin((time * 2.6 - i * 0.5) * Math.PI)) ; });
      mark.position.set(to.x, heightAt(to.x, to.z), to.z);
      const p = (time * 0.8) % 1;
      ring.scale.setScalar(0.7 + p * 0.8); ring.material.opacity = 0.75 * (1 - p);
      beam.visible = d > 9;                                                // (가까우면 빛기둥은 없이 바닥 고리만)
      beam.material.opacity = 0.55 + 0.2 * Math.sin(time * 2);
    },
  };
}
