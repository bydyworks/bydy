// 모델: 정점 위치를 프레임마다 저장해 두고 두 프레임 사이를 섞어 움직인다.
// assets/models.js 에 구운 모델이 있으면 그걸 쓰고, 없으면 상자로 조립한 대체 모델을 쓴다.
(() => {
  'use strict';
  const G = window.GUGU, V = THREE.Vector3, M4 = THREE.Matrix4;
  const PAL = ['#6d7480', '#565c68', '#e9e6dc', '#8c1f24', '#5b6170', '#3f7a5a', '#6a4a86', '#e88a2c', '#3a2a20', '#2a62b0', '#f2f2ee', '#ff6a1f', '#d8b21f', '#17181c', '#2f6f78', '#b9793f', '#c4302a', '#8fd8ee', '#9aa0a8', '#0c0c0e'];
  let palTex;
  function palette() {
    if (palTex) return palTex;
    const c = document.createElement('canvas'); c.width = 160; c.height = 8; const g = c.getContext('2d');
    PAL.forEach((p, i) => { g.fillStyle = p; g.fillRect(i * 8, 0, 8, 8); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`; g.fillRect(i * 8 + (Math.random() * 8 | 0), Math.random() * 8 | 0, 1, 1); } });
    palTex = new THREE.CanvasTexture(c); palTex.magFilter = palTex.minFilter = THREE.NearestFilter; palTex.colorSpace = THREE.NoColorSpace; return palTex;
  }
  // 부품 {g: 도형, c: 색 번호, at: 위치, piv: 회전축 자리, k: 이름}
  function assemble(parts, clips, mouth) {
    const uv = [], idx = [], geos = [];
    let nv = 0;
    for (const p of parts) {
      const g = p.g.index ? p.g.toNonIndexed() : p.g; geos.push(g); const n = g.attributes.position.count, q = g.attributes.uv;
      for (let i = 0; i < n; i++) { uv.push((p.c + 0.1 + 0.8 * (q ? q.getX(i) : 0.5)) / PAL.length, 0.1 + 0.8 * (q ? q.getY(i) : 0.5)); idx.push(nv + i); }
      nv += n;
    }
    const frames = [], out = {}, v = new V(), m = new M4(), e = new THREE.Euler();
    for (const name in clips) {
      const [count, fps, pose, once] = clips[name]; out[name] = [frames.length, count, fps, !!once];
      for (let f = 0; f < count; f++) {
        const t = f / (once ? count - 1 : count), P = pose(t), root = P.root || {}, a = new Float32Array(nv * 3); let o = 0;
        const rm = new M4().makeRotationFromEuler(new THREE.Euler(root.x || 0, root.y || 0, root.z || 0)).setPosition(root.px || 0, root.py || 0, root.pz || 0);
        parts.forEach((p, i) => {
          const r = P[p.k] || [0, 0, 0], pv = p.piv || [0, 0, 0];
          m.makeRotationFromEuler(e.set(r[0], r[1], r[2])).setPosition(pv[0], pv[1], pv[2]).premultiply(rm);
          const pa = geos[i].attributes.position;
          for (let j = 0; j < pa.count; j++) { v.fromBufferAttribute(pa, j); if (p.rot) v.applyEuler(p.rot); v.x += p.at[0] - pv[0]; v.y += p.at[1] - pv[1]; v.z += p.at[2] - pv[2]; v.applyMatrix4(m); a[o++] = v.x; a[o++] = v.y; a[o++] = v.z; }
        });
        frames.push(a);
      }
    }
    return wrap({ nv, frames, uv: new Float32Array(uv), idx: new Uint16Array(idx), clips: out, map: palette(), mouth });
  }
  function wrap(m) {
    m.attr = m.frames.map(f => new THREE.BufferAttribute(f, 3)); m.uvA = new THREE.BufferAttribute(m.uv, 2); m.idxA = new THREE.BufferAttribute(m.idx, 1); return m;
  }
  const bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const taper = (g, k) => { const p = g.attributes.position; g.computeBoundingBox(); const h = g.boundingBox.max.y; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return g; };
  const cyl = (r0, r1, l, n = 8) => new THREE.CylinderGeometry(r0, r1, l, n);
  const S = Math.sin, PI = Math.PI;

  function procPigeon() {
    const parts = [
      { g: taper(bx(0.52, 0.66, 0.32), 1.12), c: 0, at: [0, 1.06, 0], k: 'body', piv: [0, 0.8, 0] }, { g: bx(0.16, 0.42, 0.02), c: 2, at: [0, 1.16, 0.175], k: 'body', piv: [0, 0.8, 0] }, { g: bx(0.07, 0.4, 0.02), c: 3, at: [0, 1.14, 0.19], k: 'body', piv: [0, 0.8, 0] },
      { g: bx(0.12, 0.09, 0.02), c: 10, at: [0.1, 0.98, 0.19], k: 'body', piv: [0, 0.8, 0] },
      { g: cyl(0.14, 0.22, 0.24), c: 5, at: [0, 1.46, 0.02], k: 'head', piv: [0, 1.4, 0] }, { g: new THREE.IcosahedronGeometry(0.2, 1), c: 4, at: [0, 1.65, 0.05], k: 'head', piv: [0, 1.4, 0] },
      { g: cyl(0, 0.07, 0.2, 5), c: 13, at: [0, 1.63, 0.3], rot: new THREE.Euler(PI / 2 + 0.2, 0, 0), k: 'head', piv: [0, 1.4, 0] },
      { g: new THREE.IcosahedronGeometry(0.055, 0), c: 7, at: [0.15, 1.7, 0.14], k: 'head', piv: [0, 1.4, 0] }, { g: new THREE.IcosahedronGeometry(0.055, 0), c: 7, at: [-0.15, 1.7, 0.14], k: 'head', piv: [0, 1.4, 0] },
    ];
    for (const s of [1, -1]) {
      parts.push({ g: bx(0.2, 0.74, 0.24), c: 1, at: [0.14 * s, 0.4, 0], k: s > 0 ? 'legL' : 'legR', piv: [0.14 * s, 0.76, 0] }, { g: bx(0.19, 0.1, 0.34), c: 8, at: [0.14 * s, 0.05, 0.05], k: s > 0 ? 'legL' : 'legR', piv: [0.14 * s, 0.76, 0] });
      parts.push({ g: bx(0.15, 0.6, 0.18), c: 0, at: [0.36 * s, 1.08, 0], k: s > 0 ? 'armL' : 'armR', piv: [0.34 * s, 1.36, 0] }, { g: bx(0.11, 0.13, 0.13), c: 7, at: [0.36 * s, 0.74, 0], k: s > 0 ? 'armL' : 'armR', piv: [0.34 * s, 1.36, 0] });
    }
    const T = 2 * PI, walk = (t, a) => ({ legL: [S(t * T) * a, 0, 0], legR: [-S(t * T) * a, 0, 0], armL: [-S(t * T) * a * 0.8, 0, 0.08], armR: [S(t * T) * a * 0.8, 0, -0.08], head: [S(t * T * 2) * 0.12, 0, 0], root: { py: Math.abs(S(t * T)) * 0.05 } });
    return assemble(parts, {
      idle: [8, 6, t => ({ armR: [-1.9 + S(t * T) * 0.12, 0, -0.35], armL: [0, 0, 0.1], head: [S(t * T) * 0.08, S(t * T) * 0.12, 0] })],
      walk: [8, 9, t => walk(t, 0.55)], run: [8, 14, t => walk(t, 0.95)],
      blow: [5, 9, t => ({ head: [-0.5 + t * 0.9, 0, 0], body: [-0.2 + t * 0.35, 0, 0], armL: [0.4, 0, 0.5], armR: [0.4, 0, -0.5] }), true],
      hit: [4, 16, t => ({ body: [-0.55 * S(t * PI), 0.4 * S(t * PI), 0], head: [-0.8 * S(t * PI), 0, 0], armL: [-0.9, 0, 0.9], armR: [-0.7, 0, -1.1] }), true],
      die: [8, 14, t => ({ root: { x: -1.5 * t, py: 0.3 * S(t * PI) }, armL: [-1.4, 0, 1.5], armR: [-1.4, 0, -1.5], legL: [-0.6 * t, 0, 0.2], legR: [-0.3 * t, 0, -0.2], head: [-0.5, 0, 0] }), true],
    }, [0, 1.62, 0.4]);
  }
  function procBird() {
    const parts = [{ g: new THREE.IcosahedronGeometry(0.16, 0), c: 4, at: [0, 0, 0], k: 'b' }, { g: new THREE.IcosahedronGeometry(0.09, 0), c: 5, at: [0, 0.12, 0.16], k: 'b' }, { g: cyl(0, 0.03, 0.09, 4), c: 7, at: [0, 0.11, 0.28], rot: new THREE.Euler(PI / 2, 0, 0), k: 'b' }, { g: bx(0.14, 0.02, 0.2), c: 1, at: [0, 0.02, -0.22], k: 'b' },
      { g: bx(0.42, 0.02, 0.2), c: 18, at: [0.28, 0.05, 0], k: 'wl', piv: [0.08, 0.05, 0] }, { g: bx(0.42, 0.02, 0.2), c: 18, at: [-0.28, 0.05, 0], k: 'wr', piv: [-0.08, 0.05, 0] }];
    return assemble(parts, { fly: [6, 20, t => ({ wl: [0, 0, S(t * 2 * PI)], wr: [0, 0, -S(t * 2 * PI)] })] }, [0, 0, 0]);
  }
  const still = { still: [1, 1, () => ({})] }, Zr = new THREE.Euler(PI / 2, 0, 0);
  const procGun = {
    pump: () => assemble([{ g: cyl(0.05, 0.05, 0.6), c: 13, at: [0, 0, -0.42], rot: Zr, k: 'a' }, { g: cyl(0.07, 0.055, 0.12), c: 12, at: [0, 0, -0.74], rot: Zr, k: 'a' }, { g: cyl(0.06, 0.06, 0.26), c: 12, at: [0, -0.07, -0.42], rot: Zr, k: 'a' }, { g: bx(0.12, 0.17, 0.42), c: 1, at: [0, -0.03, 0], k: 'a' }, { g: bx(0.07, 0.2, 0.09), c: 13, at: [0, -0.19, 0.12], k: 'a' }, { g: bx(0.08, 0.14, 0.3), c: 13, at: [0, -0.06, 0.34], k: 'a' }], still, [0, 0, -0.8]),
    rifle: () => assemble([{ g: cyl(0.018, 0.018, 0.5), c: 15, at: [0, 0, -0.42], rot: Zr, k: 'a' }, { g: cyl(0.03, 0.03, 0.06), c: 5, at: [0, 0, -0.64], rot: Zr, k: 'a' }, { g: bx(0.064, 0.075, 0.22), c: 12, at: [0, 0, -0.23], k: 'a' }, { g: bx(0.07, 0.095, 0.26), c: 1, at: [0, 0, 0], k: 'a' }, { g: bx(0.04, 0.15, 0.06), c: 14, at: [0, -0.11, -0.07], k: 'a' }, { g: bx(0.04, 0.1, 0.045), c: 13, at: [0, -0.08, 0.1], k: 'a' }, { g: bx(0.046, 0.09, 0.2), c: 1, at: [0, -0.02, 0.23], k: 'a' }], still, [0, 0, -0.66]),
    ext: () => assemble([{ g: cyl(0.1, 0.1, 0.52), c: 16, at: [0, 0, 0], rot: Zr, k: 'a' }, { g: cyl(0.045, 0.1, 0.24), c: 13, at: [0, 0.02, -0.46], rot: Zr, k: 'a' }, { g: bx(0.05, 0.1, 0.2), c: 13, at: [0, 0.13, -0.22], k: 'a' }, { g: bx(0.205, 0.205, 0.05), c: 18, at: [0, 0, 0.1], k: 'a' }], still, [0, 0.02, -0.6]),
  };
  const procCandy = () => assemble([{ g: bx(0.3, 0.09, 0.2), c: 5, at: [0, 0, 0], k: 'a' }, { g: bx(0.31, 0.03, 0.21), c: 12, at: [0, 0.055, 0], k: 'a' }, ...[-0.08, 0, 0.08].map((x, i) => ({ g: new THREE.IcosahedronGeometry(0.045, 0), c: 17, at: [x, 0.13 + i % 2 * 0.03, 0], k: 'a' }))], still, [0, 0, 0]);
  const procMop = () => assemble([{ g: cyl(0.025, 0.025, 0.9), c: 15, at: [0, 0, 0.1], rot: Zr, k: 'a' }, { g: bx(0.24, 0.1, 0.09), c: 18, at: [0, 0, -0.36], k: 'a' }, { g: cyl(0.09, 0.17, 0.3), c: 2, at: [0, 0, -0.52], rot: Zr, k: 'a' }], still, [0, 0, 0]);
  const procHydrant = () => assemble([{ g: cyl(0.17, 0.2, 0.62), c: 16, at: [0, 0.36, 0], k: 'a' }, { g: new THREE.SphereGeometry(0.19, 8, 5, 0, 7, 0, PI / 2), c: 16, at: [0, 0.66, 0], k: 'a' }, { g: cyl(0.26, 0.26, 0.07), c: 16, at: [0, 0.035, 0], k: 'a' }, { g: cyl(0.09, 0.09, 0.52), c: 12, at: [0, 0.48, 0], rot: new THREE.Euler(0, 0, PI / 2), k: 'a' }, { g: cyl(0.11, 0.11, 0.16), c: 12, at: [0, 0.45, 0.2], rot: Zr, k: 'a' }, { g: cyl(0.05, 0.06, 0.1, 5), c: 12, at: [0, 0.88, 0], k: 'a' }], still, [0, 0, 0]);

  const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  // 눌러 담은 자료(deflate) 풀기. 오래된 아이폰에는 브라우저가 풀어 주는 기능이 없어서 직접 푼다
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const huff = L => { const n = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(L.length); for (const l of L) n[l]++; n[0] = 0; for (let i = 1; i < 15; i++) at[i + 1] = at[i] + n[i]; L.forEach((l, i) => { if (l) sym[at[l]++] = i; }); return { n, sym }; };
  function inflate(s, size) {
    const o = new Uint8Array(size); let p = 0, hold = 0, cnt = 0, w = 0, last = 0;
    const bits = n => { while (cnt < n) { hold |= s[p++] << cnt; cnt += 8; } const v = hold & (1 << n) - 1; hold >>>= n; cnt -= n; return v; };
    const dec = h => { let code = 0, a = 0, i = 0; for (let l = 1; l < 16; l++) { if (!cnt) { hold = s[p++]; cnt = 8; } code |= hold & 1; hold >>>= 1; cnt--; const n = h.n[l]; if (code - n < a) return h.sym[i + code - a]; i += n; a = a + n << 1; code <<= 1; } throw new Error('bad data'); };
    while (!last) {
      last = bits(1); const kind = bits(2); let lit, dist;
      if (kind === 0) { hold = cnt = 0; const n = s[p] | s[p + 1] << 8; p += 4; o.set(s.subarray(p, p + n), w); p += n; w += n; continue; }
      if (kind === 1) { lit = huff([...Array(288)].map((_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); dist = huff(Array(30).fill(5)); }
      else if (kind === 2) {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, L = Array(19).fill(0); for (let i = 0; i < nc; i++) L[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
        const h = huff(L), all = []; while (all.length < nl + nd) { const q = dec(h); if (q < 16) all.push(q); else { const v = q === 16 ? all[all.length - 1] : 0; for (let n = q === 16 ? 3 + bits(2) : q === 17 ? 3 + bits(3) : 11 + bits(7); n--;) all.push(v); } } lit = huff(all.slice(0, nl)); dist = huff(all.slice(nl));
      } else throw new Error('bad data');
      for (;;) { const q = dec(lit); if (q < 256) o[w++] = q; else if (q === 256) break; else { const i = q - 257, n = LB[i] + bits(i < 8 || i > 27 ? 0 : (i >> 2) - 1), j = dec(dist), d = DB[j] + bits(j < 4 ? 0 : (j >> 1) - 1); for (let k = 0; k < n; k++, w++) o[w] = o[w - d]; } }
    }
    return o;
  }
  // tools/slim.py가 줄인 모델을 푼다. 차례: 면, 겹치는 점 번호, 점마다 섞는 양(C), 대표 움직임(V), 평균 자세, 그림 자리
  function slim(d) {
    const { nv, count: nf, nu, k: K, ni } = d, T = nf * 3, N = ni + nv + K * nu + K * T + T + nv * 2, b = inflate(b64(d.z, Uint8Array), N * 2); let p = 0; const next = () => { const v = b[p] | b[p + N] << 8; p++; return v & 1 ? -(v + 1 >> 1) : v >> 1; };
    const high = n => { const a = new Uint16Array(n); for (let i = 0, top = 0; i < n; i++) { const v = a[i] = top - next(); if (v === top) top++; } return a; }, idx = high(ni), at = high(nv), C = new Float32Array(K * nu), B = new Float32Array(K * T), mu = new Float32Array(T), uv = new Float32Array(nv * 2);
    for (let k = 0; k < K; k++) for (let i = 0, v = 0; i < nu; i++) C[i * K + k] = (v += next()) * d.tc;
    for (let k = 0; k < K; k++) for (let c = 0; c < 3; c++) for (let f = 0, v = 0; f < nf; f++) B[(f * 3 + c) * K + k] = (v += next()) * d.sb[k];
    for (let c = 0; c < 3; c++) for (let f = 0, v = 0; f < nf; f++) mu[f * 3 + c] = (v += next()) * 1e-4; for (let c = 0; c < 2; c++) for (let i = 0, v = 0; i < nv; i++) uv[i * 2 + c] = (v += next()) / d.ub;
    const frames = [], q = new Float32Array(nu * 3); for (let f = 0; f < nf; f++) {
      const x = f * 3 * K, y = x + K, z = y + K; for (let i = 0, c = 0; i < nu * 3; i += 3) { let a = mu[f * 3], e = mu[f * 3 + 1], g = mu[f * 3 + 2]; for (let k = 0; k < K; k++, c++) { const w = C[c]; a += w * B[x + k]; e += w * B[y + k]; g += w * B[z + k]; } q[i] = a; q[i + 1] = e; q[i + 2] = g; }
      const a = new Float32Array(nv * 3); for (let i = 0, o = 0; i < nv; i++) { const m = at[i] * 3; a[o++] = q[m]; a[o++] = q[m + 1]; a[o++] = q[m + 2]; } frames.push(a);
    }
    return { frames, uv, idx };
  }
  // 줄이기 전의 모델(정점 위치를 프레임마다 그대로 적은 것)
  function plain(d) {
    const q = b64(d.pos, Int16Array), frames = [], u = b64(d.uv, Uint16Array), uv = new Float32Array(u.length); for (let i = 0; i < u.length; i++) uv[i] = u[i] / 65535;
    for (let f = 0; f < d.count; f++) { const a = new Float32Array(d.nv * 3); for (let i = 0; i < a.length; i++) a[i] = q[f * a.length + i] * d.scale; frames.push(a); } return { frames, uv, idx: b64(d.idx, Uint16Array) };
  }
  async function unpack(d) {
    const pic = async url => { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }), map = new THREE.CanvasTexture(im); map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapLinearFilter; map.colorSpace = THREE.NoColorSpace; map.flipY = false; return map; };
    const map = await pic(d.tex), q = d.v === 2 ? slim(d) : plain(d), m = wrap({ nv: d.nv, ...q, clips: d.clips, map, mouth: d.mouth, mouths: d.mouths });
    if (d.heads) Object.assign(m, { heads: d.heads, hr: d.hr, pack: d.pack, cut: d.cut, hands: d.hands }); if (d.skins) { m.skins = { [d.skin0]: map }; for (const n in d.skins) m.skins[n] = await pic(d.skins[n]); }   // 저격 단계의 비둘기(tools/poses.py): 프레임마다의 머리 자리, 갈아입을 옷
    return m;
  }
  // 모델은 하나씩 따로 받는다(assets/m/이름.js). 처음에는 1단계에 나오는 것만 받고, 나머지는 첫 화면이 뜬 뒤에 받아 둔다.
  // 멈추거나 실패하면 한 번 더 받아 보고, 그래도 안 되면 대신 쓸 모양으로 게임을 이어 간다
  const D = window.GUGU_MODELS = window.GUGU_MODELS || {}, got = {}, WAIT = 40000;
  const tag = n => { const p = G.pre && G.pre[n]; if (p) { delete G.pre[n]; return Promise.race([p, new Promise(ok => setTimeout(() => ok(false), WAIT))]); } return new Promise(ok => { const s = document.createElement('script'), end = v => { clearTimeout(t); ok(v); }, t = setTimeout(() => end(false), WAIT); s.onload = () => end(true); s.onerror = () => end(false); s.src = 'assets/m/' + n + '.js' + (/^(sn|hd)_/.test(n) ? G.tag : ''); document.head.append(s); }); };   // pre: index.html이 먼저 받기 시작한 것. sn_과 hd_는 함께 구운 짝이라, 전에 받아 둔 옛 파일과 섞이지 않게 꼬리표를 단다
  // 새 물총과 스프링클러는 한 파일에 총과 따로 움직이는 부품이 함께 들어 있다 [대신 쓸 모양]
  const GUNS = { cooker: ['weight'], tub: ['duck'], sprink: ['sprinkh'], bubble: ['wand', 'fan'], gat: ['gatb'] }, FILE = {}; for (const g in GUNS) for (const q of GUNS[g]) FILE[q] = g;
  const fetchF = n => got[n] = got[n] || (async () => { for (let i = 0; i < 2 && !D[n]; i++) { if (i) await new Promise(r => setTimeout(r, 600)); await tag(n); } got[n] = null; })(), fetchM = async n => { if (!D[n]) await fetchF(FILE[n] || n); return !!D[n]; };
  const has = n => G.MODELS[n] && !G.MODELS[n].sub, open = {};
  // 받아서 푼다. 푼 뒤에는 받은 글자를 버린다
  const load = n => open[n] = open[n] || (async () => { try { if (!has(n) && await fetchM(n)) { G.MODELS[n] = await unpack(D[n]); D[n] = 0; } } catch (e) { console.error(n, e); } open[n] = null; })();
  // 단계에 나오는 캐릭터와 흡연구역 사람들
  const booth = i => { const b = (G.MAPS[G.STAGES[i].map] || {}).BOOTH; return b ? b.who || ['p1', 'p2', 'p3', 'p4'] : []; }, cast = i => { const s = G.STAGES[i], w = [...s.waves.flat().map(q => q[1].replace('!', '')), ...(s.den ? [...(s.mobs || ['d1', 'd2', 'd3', 'd4']), s.boss] : [])], k = [...w, ...w.flatMap(q => (G.TYPES[q].calls || []).flatMap(c => c[2])), ...booth(i)]; return [...new Set(k.map(q => G.TYPES[q].model))]; };
  async function need(names, step) {
    await Promise.all(names.map(async n => { await load(n); if (step) step(); }));
    for (const n of names) if (!G.MODELS[n]) { const s = n.startsWith('man') && Object.keys(G.MODELS).find(k => k.startsWith('man')) || 'pigeon'; G.MODELS[n] = { ...G.MODELS[s], sub: true }; }
  }
  // 첫 화면과 오프닝 뒤(few)에는 흡연구역 사람만 있으면 된다
  G.stageModels = (i, step, few) => { const L = (few ? [...new Set(booth(i).map(q => G.TYPES[q].model))] : cast(i)).filter(n => !has(n)); let k = 0; return L.length ? need(L, () => step && step(++k / L.length)) : null; };
  G.allModels = async () => { for (const i of G.ORDER) await G.stageModels(i); };
  // 새 물총: 나오는 단계에서 처음 연다
  G.gunModel = async id => { let ok = true; for (const n of [id, ...GUNS[id] || []]) if (!has(n)) { if (ok) await load(n); ok = ok && has(n); if (!G.MODELS[n]) G.MODELS[n] = { ...G.MODELS[n === 'duck' ? 'bird' : n === id && id !== 'sprink' ? 'pump' : 'candy'], sub: true }; } };
  // 나머지는 차례로 하나씩 받아만 둔다. 푸는 일은 그 단계를 열 때 한다(노는 중에 끊기지 않게)
  G.restModels = async () => { for (const i of G.ORDER) for (const n of cast(i)) if (!has(n) && !D[n]) await fetchM(n); for (const n of Object.keys(GUNS)) if (!has(n) && !D[n]) await fetchM(n); };
  // 첫 화면에 꼭 필요한 것만 기다린다. 소총과 소화기는 G.laterModels로 그다음에, 트럭은 예전 동네 지도(#town)를 쓸 때만 받는다
  const mk = { pigeon: procPigeon, bird: procBird, hydrant: procHydrant, candy: procCandy, mop: procMop, truck: () => assemble([{ g: bx(2, 2.2, 5.2), c: 9, at: [0, 1.2, 0], k: 'a' }], still, [0, 0, 0]), ...procGun }, LATER = ['rifle', 'ext'];
  const open1 = async L => { await Promise.all(L.map(load)); for (const n of L) if (!G.MODELS[n]) G.MODELS[n] = mk[n](); };
  G.loadModels = async () => { G.MODELS = {}; await open1(['pigeon', 'pump', 'hydrant', 'mop', ...(G.STAGES.some(s => s.map === 'town') ? ['truck'] : [])]); for (const n in mk) if (!G.MODELS[n] && !LATER.includes(n)) G.MODELS[n] = mk[n](); };
  // 이름으로 여는 모델(저격 단계의 비둘기). 못 받으면 김 대리로 대신한다
  G.openModels = (names, step) => { const L = names.filter(n => !has(n)); let k = 0; return L.length ? need(L, () => step && step(++k / L.length)) : null; };
  let later = null; G.laterModels = () => later ||= open1(LATER);

  const VERT = `attribute vec3 posB; uniform float k; uniform vec2 shp; varying vec2 vU; varying vec3 vW,vP; varying float vD; void main(){ vU=uv; vec3 p=mix(position,posB,k); vP=p; float cx=1.-smoothstep(.22,.34,abs(p.x)); p=mix(p,vec3(0.,1.4,0.)+(p-vec3(0.,1.4,0.))*shp.x,smoothstep(1.36,1.44,p.y)*cx); p.xz*=1.+shp.y*exp(-pow((p.y-.95)/.2,2.))*cx; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
  // 감전될 때 비치는 뼈
  const BONE = `float bone(vec3 n){ vec3 p=vP; float x=abs(p.x), f=abs(dot(n,normalize(cameraPosition-vW))), b=0.;
            if(p.y>1.4){ b=step(length(vec2(x,p.y-1.56)),.17); b*=step(.045,length(vec2(x-.06,p.y-1.58))); b*=1.-step(p.y,1.46)*step(.4,fract(p.x*28.)); }
            else if(x<.21&&p.y>.8){ b=max(step(x,.028),step(.35,sin(p.y*88.))*step(.98,p.y)*step(x,.19-(1.35-p.y)*.12)); b=max(b,step(abs(p.y-.88),.045)*step(x,.15)); }
            else b=step(.9,f); return b; }`;
  // 한 개체. play(이름), step(dt)
  const ALL = G.actors = new Set();
  G.Actor = class {
    constructor(model, o = {}) {
      this.m = G.MODELS[model] || G.MODELS.pigeon; const g = new THREE.BufferGeometry(), m = this.m;
      g.setAttribute('position', m.attr[0]); g.setAttribute('posB', m.attr[0]); g.setAttribute('uv', m.uvA); g.setIndex(m.idxA); g.boundingSphere = new THREE.Sphere(new V(0, 0.9, 0), 2.5);
      this.u = { map: { value: m.skins && m.skins[o.skin] || m.map }, k: { value: 0 }, lit: { value: new V(1, 1, 1) }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, tint: { value: new V(1, 1, 1) }, wet: { value: 0 }, shp: { value: new THREE.Vector2(1, 0) }, zap: { value: 0 }, gho: { value: 0 }, sunK: { value: 0 }, ...G.shared };
      this.view = !!o.view; this.lo = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: `uniform sampler2D map; uniform vec3 lit,tint; uniform vec4 flash; uniform float wet,zap,gho,time; varying vec2 vU; varying vec3 vP; ${G.GLSL_FOG}
          ${BONE}
          void main(){ if(gho>0.&&fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.99,78.23))+floor(time*12.))*43758.5)<gho) discard; vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); if(!gl_FrontFacing&&false) n=-n; float s=.62+.3*n.y+.22*dot(n,normalize(vec3(.6,.2,.7)));
          vec3 t=texture2D(map,vU).rgb*tint; float sp=pow(max(0.,dot(n,normalize(cameraPosition-vW+vec3(0.,3.,0.)))),18.)*wet;
          vec3 c=t*(lit*s*(1.-.35*wet)+dyn()*1.2)+sp*.5; c=mix(c,flash.rgb,flash.a); if(zap>.5) c=mix(vec3(.02,.05,.2),vec3(.88,.98,1.),bone(n)); else if(zap>0.) c=c*.6+vec3(.15,.4,.75); gl_FragColor=vec4(${o.view ? 'c' : 'fogged(c)'},1.); }` });
      this.mesh = new THREE.Mesh(g, this.lo); this.hi = null; this.dep = null; if (!o.view) this.mesh.userData.act = this; ALL.add(this);
      this.clip = null; this.t = 0; this.done = false; this.play(Object.keys(m.clips)[0]);
    }
    play(name, restart) { if (this.clip === name && !restart) return; this.clip = this.m.clips[name] ? name : Object.keys(this.m.clips)[0]; this.t = 0; this.done = false; this.step(0); }
    step(dt) {
      const [s, n, fps, once] = this.m.clips[this.clip]; this.t += dt * fps;
      let a = Math.floor(this.t), b = a + 1; const k = this.t - a;
      if (once) { if (a >= n - 1) { a = n - 1; this.done = true; } b = Math.min(n - 1, b); } else { a %= n; b %= n; }
      this.fa = s + a; this.fb = s + b; const at = this.mesh.geometry.attributes; at.position = this.m.attr[s + a]; at.posB = this.m.attr[s + b]; this.u.k.value = k;
      if (G.gfx.on) { if (!this.hi) this.hi = G.gfx.actorMat(this.u, VERT, BONE, this.view); at.nA = G.gfx.normals(this.m, s + a); at.nB = G.gfx.normals(this.m, s + b); } this.skin();
    }
    // 고운 화면이 켜졌는지에 따라 옷을 갈아입는다
    skin() { const on = G.gfx.on, w = on && this.hi || this.lo; if (on && !this.hi) this.step(0); else if (this.mesh.material !== w) this.mesh.material = w; }
    dmat() { return this.dep ||= G.gfx.depthMat(this.u, VERT); }
    mouth(out) { const m = this.m, k = this.u.k.value, q = m.mouths && m.mouths[this.fb], p = q ? m.mouths[this.fa].map((v, i) => v + (q[i] - v) * k) : m.mouth; const h = p[1] > 1.4 ? this.u.shp.value.x : 1; return out.set(p[0] * h, 1.4 + (p[1] - 1.4) * h, p[2] * h).applyMatrix4(this.mesh.matrixWorld); }
    free() { ALL.delete(this); this.mesh.removeFromParent(); for (const m of [this.lo, this.hi, this.dep]) if (m) m.dispose(); const g = this.mesh.geometry; g.attributes = {}; g.index = null; g.dispose(); }   // 점 자료는 같은 모양끼리 나눠 쓰니 떼어 놓고 껍데기만 버린다
  };
})();
