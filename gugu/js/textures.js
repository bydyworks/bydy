// 벽·바닥 그림. assets/tex.js 에 그림이 있으면 그걸 쓰고, 없으면 여기서 그려 쓴다.
(() => {
  'use strict';
  const G = window.GUGU = window.GUGU || {};
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  function cv(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h); return c;
  }
  // 바탕색 위에 얼룩과 자글자글한 점을 뿌린다
  function grit(g, w, h, base, amt = 26) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const d = g.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (rnd() - 0.5) * amt;
      d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
    }
    g.putImageData(d, 0, 0);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(20,15,10,${0.03 + rnd() * 0.06})`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 26, 4 + rnd() * 16, rnd() * 3, 0, 7); g.fill();
    }
  }
  const DRAW = {
    metal: (g, w, h) => { grit(g, w, h, '#7b7f86', 20); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 5, w, 5); g.fillRect(w - 3, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 3); },
    kerb: (g, w, h) => { grit(g, w, h, '#a9a7a0', 22); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w - 3, 0, 3, h); },
    tactile: (g, w, h) => { grit(g, w, h, '#c99a22', 18); for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 3, y - 2, 8, 8); g.fillStyle = '#e8bb3c'; g.fillRect(x - 4, y - 4, 7, 7); } },
    red: (g, w, h) => grit(g, w, h, '#a5281f', 24),
    white: (g, w, h) => { grit(g, w, h, '#cfd0cb', 16); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 4, w, 4); },
    dark: (g, w, h) => grit(g, w, h, '#23252b', 14),
    tarp: (g, w, h) => { grit(g, w, h, '#285a9c', 16); g.strokeStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, rnd() * h); g.lineTo(w, rnd() * h); g.stroke(); } },
    crate: (g, w, h) => { grit(g, w, h, '#8d6a3c', 24); g.fillStyle = 'rgba(30,18,6,.55)'; for (let y = 0; y < h; y += h / 4) g.fillRect(0, y, w, 3); g.fillStyle = '#6d4f2a'; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h); g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); },
    leaf: (g, w, h) => { grit(g, w, h, '#3f5a26', 44); for (let i = 0; i < 160; i++) { g.fillStyle = ['#2a4018', '#587a31', '#6f8f3c', '#33501f'][i & 3]; g.fillRect(rnd() * w, rnd() * h, 7, 5); } },
    bark: (g, w, h) => { grit(g, w, h, '#5b4a38', 26); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 14; i++) g.fillRect(rnd() * w, rnd() * h, 3, 26); },
    bag: (g, w, h) => { grit(g, w, h, '#b9b7a4', 18); g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(rnd() * w, 0); g.lineTo(rnd() * w, h); g.stroke(); } },
    vend: (g, w, h) => {
      grit(g, w, h, '#b5322a', 14); g.fillStyle = '#e9efe8'; g.fillRect(10, 12, w - 20, h * 0.5);
      const c = ['#d33', '#2a7', '#36c', '#ea3', '#a4c', '#3bc'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { g.fillStyle = c[(r * 3 + i) % 6]; g.fillRect(15 + i * 15, 18 + r * 20, 8, 14); }
      g.fillStyle = '#1a1a1e'; g.fillRect(22, h * 0.78, w - 44, 16); g.fillStyle = '#333'; g.fillRect(w - 28, h * 0.6, 12, 14);
    },
    glass: (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(150,215,205,.22)'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(20, h); g.lineTo(70, 0); g.lineTo(92, 0); g.lineTo(42, h); g.fill();
      g.fillStyle = '#5c6a68'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
    },
    hydrantpad: (g, w, h) => {
      grit(g, w, h, '#5a5a5c', 20); g.strokeStyle = '#d2362c'; g.lineWidth = 13; g.strokeRect(9, 9, w - 18, h - 18);
      g.fillStyle = '#e9e4d8'; g.font = '700 25px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText('소화전', w / 2, h / 2 + 9);
    },
    cross: (g, w, h) => { grit(g, w, h, '#4a4b4f', 18); g.fillStyle = 'rgba(226,226,218,.82)'; for (let x = 6; x < w; x += 32) g.fillRect(x, 4, 17, h - 8); },
    // 지하철역
    tile: (g, w, h) => { grit(g, w, h, '#7d8784', 10); for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const v = 205 + rnd() * 26 | 0; g.fillStyle = r === 3 ? '#2d7f78' : `rgb(${v - 8},${v},${v - 10})`; g.fillRect(i * 32 + (r & 1) * 16 + 1, r * 16 + 1, 30, 14); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(i * 32 + (r & 1) * 16 + 2, r * 16 + 2, 28, 2); } g.fillStyle = 'rgba(70,55,30,.16)'; for (let i = 0; i < 9; i++) g.fillRect(rnd() * w, rnd() * h, 3, 30 + rnd() * 40); },
    floor: (g, w, h) => { grit(g, w, h, '#8f918b', 20); for (let i = 0; i < 260; i++) { g.fillStyle = ['#6f726c', '#b2b3aa', '#5c5f5b'][i % 3]; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.fillStyle = 'rgba(0,0,0,.35)'; for (const q of [0, 64]) { g.fillRect(q, 0, 2, h); g.fillRect(0, q, w, 2); } },
    ballast: (g, w, h) => { grit(g, w, h, '#3b3835', 40); for (let i = 0; i < 330; i++) { const v = 45 + rnd() * 60 | 0; g.fillStyle = `rgb(${v + 6},${v},${v - 4})`; g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 4, 3 + rnd() * 3); } g.fillStyle = '#4a3726'; g.fillRect(8, 0, 22, h); g.fillRect(72, 0, 22, h); },
    black: (g, w, h) => { g.fillStyle = '#030304'; g.fillRect(0, 0, w, h); },
    train: (g, w, h) => { grit(g, w, h, '#b9bfc0', 12); g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 6; y < h; y += 12) g.fillRect(0, y, w, 2); g.fillStyle = '#d9772b'; g.fillRect(0, h * 0.3, w, 20); g.fillStyle = '#2d7f78'; g.fillRect(0, h * 0.3 + 22, w, 6); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, 2, h); },
    gate: (g, w, h) => { grit(g, w, h, '#c9cdca', 12); g.fillStyle = '#20262b'; g.fillRect(14, 12, w - 28, 34); g.fillStyle = '#54e08a'; g.fillRect(48, 18, 32, 8); g.fillRect(56, 26, 16, 8); g.fillStyle = '#d9772b'; g.fillRect(0, h - 22, w, 14); },
    poster: (g, w, h) => { grit(g, w, h, '#f0e3b8', 10); g.fillStyle = '#2d7f78'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#f4efdc'; g.beginPath(); g.arc(64, 52, 30, 0, 7); g.fill(); g.fillStyle = '#5b6470'; g.beginPath(); g.ellipse(60, 56, 15, 19, 0, 0, 7); g.fill(); g.beginPath(); g.arc(66, 36, 10, 0, 7); g.fill(); g.fillStyle = '#e8892c'; g.fillRect(74, 34, 9, 5); g.fillStyle = '#111'; g.fillRect(67, 32, 3, 3); g.strokeStyle = '#d2362c'; g.lineWidth = 7; g.beginPath(); g.arc(64, 52, 32, 0, 7); g.moveTo(42, 74); g.lineTo(86, 30); g.stroke(); g.fillStyle = '#ffe9a8'; g.font = '700 17px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText('맑은 공기', w / 2, 108); },
    // 아래는 AI 그림이 없을 때만 쓰는 대체 그림
    facade: (g, w, h) => { grit(g, w, h, '#a39683', 22); for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) { g.fillStyle = '#1c2530'; g.fillRect(12 + i * 62, 12 + r * 62, 44, 34); g.fillStyle = 'rgba(160,190,210,.25)'; g.fillRect(12 + i * 62, 12 + r * 62, 44, 8); } },
    brick: (g, w, h) => { grit(g, w, h, '#4e3a33', 20); for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) { g.fillStyle = ['#8a4234', '#7a3a2e', '#94503e'][(r * 7 + i * 5 + 9) % 3]; g.fillRect(i * 16 + (r & 1) * 8 + 1, r * 8 + 1, 14, 6); } },
    asphalt: (g, w, h) => grit(g, w, h, '#4a4b4f', 34),
    paving: (g, w, h) => { grit(g, w, h, '#56524e', 16); for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { g.fillStyle = (r + i) & 1 ? '#8b8780' : '#8a5a50'; g.fillRect(i * 32 + (r & 1) * 16 + 1, r * 16 + 1, 30, 14); } },
    shutter: (g, w, h) => { grit(g, w, h, '#4b7f80', 14); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, y + 3, w, 2); } },
    concrete: (g, w, h) => { grit(g, w, h, '#8e8d88', 22); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); for (const x of [20, w - 20]) for (const y of [20, h - 20]) g.fillRect(x - 3, y - 3, 6, 6); },
    deck: (g, w, h) => { grit(g, w, h, '#7a5636', 26); g.fillStyle = 'rgba(20,10,4,.6)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); },
    store: (g, w, h) => { grit(g, w, h, '#c8cdc8', 12); g.fillStyle = '#dfe9d8'; g.fillRect(6, 10, w - 12, h - 22); for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { g.fillStyle = ['#c43', '#3a8', '#37c', '#db4', '#b5c'][(r * 5 + i * 3) % 5]; g.fillRect(10 + i * 9, 18 + r * 23, 7, 15); } g.fillStyle = '#8b9290'; g.fillRect(w / 2 - 3, 6, 6, h - 12); },
  };
  // 1m당 몇 번 반복하는지
  const SIZE = { facade: 8, brick: 4, asphalt: 6, paving: 3, shutter: 3.2, concrete: 3, deck: 3, store: 3.2, tactile: 1, crate: 0, vend: 0, glass: 0, hydrantpad: 0, cross: 4, leaf: 1.6, red: 2, white: 2, metal: 2, dark: 2, kerb: 1.5, tarp: 2, bark: 1.4, bag: 1, tile: 2.4, floor: 2.4, ballast: 2, black: 2, train: 0, gate: 0, poster: 0 };   // 0 = 면에 꽉 채움

  // 간판: 우리 가게 이름만 쓴다
  const SIGNS = {
    pc: ['구구PC방', '#ff3fa0', '#1c0716'], store: ['24시 모이마트', '#fff27a', '#0c5a3a'], sing: ['둥지노래방', '#58e6ff', '#0a1530'],
    hof: ['깃털호프', '#ffb13b', '#3a0f06'], cafe: ['카페 부리', '#ffe9c4', '#4a2a16'], park: ['주차장', '#ffffff', '#1c4fa8'],
    nosmoke: ['금연구역', '#ffffff', '#c8231c'], booth: ['흡연부스', '#d8ffe0', '#0d7a35'], office: ['날개상사', '#dfe7ff', '#1c2230'], sub: ['구구역', '#ffffff', '#2d7f78'], plat: ['타는 곳', '#ffe14f', '#1a1d22'], exit: ['나가는 곳', '#ffe14f', '#1a1d22'], den: ['너구리굴', '#ffb45a', '#2a0f08'], gimbap: ['콩콩김밥', '#fff', '#d2501c'],
  };
  function sign(key) {
    const [t, fg, bg] = SIGNS[key];
    return cv(256, 64, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg; g.globalAlpha = 0.55; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = 1;
      g.font = '700 38px Galmuri11, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (key === 'nosmoke' || key === 'booth') {
        g.strokeStyle = fg; g.lineWidth = 5; g.beginPath(); g.arc(38, 32, 19, 0, 7); g.stroke();
        g.fillStyle = fg; g.fillRect(27, 29, 22, 6);
        if (key === 'nosmoke') { g.beginPath(); g.moveTo(25, 45); g.lineTo(51, 19); g.stroke(); }
        g.fillText(t, 152, 34);
      } else { g.fillStyle = fg; g.fillText(t, w / 2, 34); }
    });
  }

  // 하늘: 낮 / 노을 / 밤, 먼 건물 실루엣 포함
  G.SKY = {
    day: ['#5f93c4', '#a9c8dc', '#d8dcd2', '#6d7f8e', 0.05], dusk: ['#35305e', '#b0506a', '#f0a05a', '#3a2c40', 0.35], night: ['#070a1c', '#141a3a', '#3a2a55', '#0a0c18', 0.6],
    smog: ['#4d5347', '#6f7565', '#9a9a80', '#4a4f45', 0.12], ember: ['#120709', '#4a1512', '#c2481a', '#140808', 0.5],
  };
  G.skyCanvas = name => cv(1024, 256, (g, w, h) => {
    const [a, b, c, sil, lit] = G.SKY[name];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(0.55, b); gr.addColorStop(0.85, c); gr.addColorStop(1, c);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (name === 'night') for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.7})`; g.fillRect(rnd() * w, rnd() * h * 0.6, 1, 1); }
    else for (let i = 0; i < 26; i++) { const x = rnd() * w, y = 30 + rnd() * 110; for (let k = 0; k < 6; k++) { g.fillStyle = name === 'day' ? 'rgba(255,255,255,.16)' : name === 'smog' ? 'rgba(40,44,36,.22)' : name === 'ember' ? 'rgba(20,6,6,.35)' : 'rgba(255,190,150,.14)'; const l = 40 + rnd() * 80; g.fillRect(x - l / 2 + rnd() * 30, y + k * 3, l, 4); } }
    for (let layer = 0; layer < 2; layer++) {
      let x = 0;
      while (x < w) {
        const bw = 18 + rnd() * 44, bh = (layer ? 26 : 48) + rnd() * 46;
        g.globalAlpha = layer ? 1 : 0.55; g.fillStyle = sil; g.fillRect(x, h - bh, bw, bh); g.globalAlpha = 1;
        for (let yy = h - bh + 5; yy < h - 6; yy += 7) for (let xx = x + 4; xx < x + bw - 5; xx += 7) if (rnd() < lit) { g.fillStyle = rnd() < 0.7 ? 'rgba(255,214,130,.75)' : 'rgba(150,210,255,.7)'; g.fillRect(xx, yy, 3, 3); }
        x += bw + rnd() * 8;
      }
    }
  });

  G.loadTextures = async () => {
    const src = window.GUGU_TEX || {}, out = {};
    const mk = (img, repeat) => {
      const t = new THREE.CanvasTexture(img);
      t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
      t.colorSpace = THREE.NoColorSpace; t.flipY = true; return t;
    };
    for (const k in DRAW) if (!src[k]) out[k] = mk(cv(128, 128, DRAW[k]), true);
    await Promise.all(Object.keys(src).map(k => new Promise((ok, no) => {
      const im = new Image(); im.onload = () => { out[k] = mk(im, true); ok(); }; im.onerror = () => no(new Error('그림 오류: ' + k)); im.src = src[k];
    })));
    for (const k in SIGNS) { out['sign_' + k] = mk(sign(k), false); SIZE['sign_' + k] = 0; }
    G.TEX = out; G.TEXSIZE = SIZE;
  };
})();
