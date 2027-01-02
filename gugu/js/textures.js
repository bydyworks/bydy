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
    // 빌딩숲
    tower: (g, w, h) => { grit(g, w, h, '#27424f', 8); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const v = 0.75 + rnd() * 0.5, c = rnd() < 0.18 ? [178, 205, 206] : [74 * v, 126 * v, 146 * v]; g.fillStyle = `rgb(${c.map(q => q | 0)})`; g.fillRect(i * 32 + 2, r * 32 + 3, 28, 22); g.fillStyle = 'rgba(225,245,250,.28)'; g.fillRect(i * 32 + 2, r * 32 + 3, 28, 4); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(i * 32 + 5, r * 32 + 7, 5, 18); } g.fillStyle = '#8fa3a8'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 1, h); },
    tower2: (g, w, h) => { grit(g, w, h, '#c4c2ba', 12); for (let i = 0; i < 8; i++) for (let r = 0; r < 4; r++) { g.fillStyle = rnd() < 0.15 ? '#6f8794' : '#26313a'; g.fillRect(i * 16 + 5, r * 32 + 4, 9, 24); g.fillStyle = 'rgba(170,200,215,.35)'; g.fillRect(i * 16 + 5, r * 32 + 4, 9, 5); } g.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 2, h); },
    tower3: (g, w, h) => { grit(g, w, h, '#3b352f', 12); for (let r = 0; r < 4; r++) { for (let i = 0; i < 6; i++) { const v = 60 + rnd() * 60 | 0; g.fillStyle = `rgb(${v},${v + 14},${v + 18})`; g.fillRect(i * 21.3 + 1, r * 32 + 9, 19, 19); } g.fillStyle = '#a58a5c'; g.fillRect(0, r * 32 + 3, w, 3); } },
    marble: (g, w, h) => { grit(g, w, h, '#b9b6ae', 8); g.strokeStyle = 'rgba(90,85,80,.28)'; for (let i = 0; i < 7; i++) { let x = rnd() * w, y = 0; g.beginPath(); g.moveTo(x, y); while (y < h) { x += (rnd() - 0.5) * 26; y += 12; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(0,0,0,.28)'; for (const q of [0, 64]) { g.fillRect(q, 0, 1, h); g.fillRect(0, q, w, 1); } },
    bus: (g, w, h) => { grit(g, w, h, '#2f62b5', 10); g.fillStyle = '#e8e8e2'; g.fillRect(0, h - 26, w, 8); g.fillStyle = '#182028'; g.fillRect(3, 14, w - 6, 48); g.fillStyle = 'rgba(170,205,225,.45)'; for (let i = 0; i < 7; i++) g.fillRect(6 + i * 17, 18, 14, 40); g.fillStyle = '#101418'; g.fillRect(28, 14, 9, h - 20); g.fillRect(78, 14, 9, h - 20); g.fillStyle = '#fff'; g.font = '700 17px Galmuri11, sans-serif'; g.textAlign = 'center'; g.fillText('구구', 57, 84); g.fillText('99', 107, 84); },
    taxi: (g, w, h) => { grit(g, w, h, '#d98a1f', 14); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, h - 5, w, 5); },
    // 먹자골목
    carpet: (g, w, h) => { grit(g, w, h, '#3a1a4a', 14); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { g.fillStyle = ['#c23c8c', '#2fa6b8', '#d8a02e'][(r + i * 2) % 3]; const x = i * 32 + 16 + (r & 1) * 16, y = r * 32 + 16; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y); g.fill(); } },
    room: (g, w, h) => { grit(g, w, h, '#4b2a6b', 10); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = ['#ff6fc1', '#6fe3ff', '#ffd95a'][i % 3]; g.fillRect(x - 4, y - 1, 9, 3); g.fillRect(x - 1, y - 4, 3, 9); } g.fillStyle = '#241236'; g.fillRect(0, h - 20, w, 20); g.fillStyle = '#ff5fb4'; g.fillRect(0, h - 23, w, 3); },
    tent: (g, w, h) => { grit(g, w, h, '#d4551c', 14); g.fillStyle = 'rgba(255,220,170,.85)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 6, w, 6); },
    grill: (g, w, h) => { grit(g, w, h, '#8a8d90', 12); g.fillStyle = '#1b1514'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); for (let i = 0; i < 46; i++) { const a = rnd() * 7, q = rnd() * 27; g.fillStyle = ['#ff7a1c', '#ffb43a', '#c93a12'][i % 3]; g.fillRect(62 + Math.cos(a) * q, 62 + Math.sin(a) * q, 5, 5); } g.fillStyle = '#4a4a4c'; for (let i = -28; i < 30; i += 9) { const l = Math.sqrt(33 * 33 - i * i); g.fillRect(64 - l, 63 + i, l * 2, 2); } g.fillStyle = '#d88472'; g.fillRect(48, 52, 20, 7); g.fillRect(56, 72, 22, 7); for (const [x, y, c] of [[16, 18, '#e9e6dc'], [108, 20, '#e9e6dc'], [18, 108, '#5a8f3a'], [108, 106, '#c7402c']]) { g.fillStyle = '#f4f2ea'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } },
    tv: (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#1b2f8f'); q.addColorStop(1, '#8f1b7a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.font = '700 22px Galmuri11, sans-serif'; g.fillStyle = '#ffe14f'; g.fillText('구구구구', 64, 50); g.fillStyle = '#fff'; g.fillText('담배는 싫어', 64, 82); g.font = '700 15px Galmuri11, sans-serif'; g.fillStyle = '#7fe8ff'; g.fillText('99점', 104, 22); },
    claw: (g, w, h) => { grit(g, w, h, '#d6336c', 12); g.fillStyle = '#ffe9f2'; g.fillRect(10, 10, w - 20, 66); g.fillStyle = '#4b5a68'; g.fillRect(62, 10, 4, 22); g.fillRect(52, 30, 24, 4); const c = ['#6b7787', '#f2b33d', '#5fb0e0', '#7ac46b', '#e87ba4']; for (let i = 0; i < 16; i++) { g.fillStyle = c[i % 5]; g.beginPath(); g.arc(18 + (i % 8) * 13, 70 - (i / 8 | 0) * 12, 8, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(19 + (i % 8) * 13, 66 - (i / 8 | 0) * 12, 2, 2); } g.fillStyle = '#2a1420'; g.fillRect(20, 92, 34, 26); g.fillStyle = '#ffd23e'; g.fillRect(78, 90, 12, 12); g.fillRect(96, 90, 12, 12); },
    speaker: (g, w, h) => { grit(g, w, h, '#1c1d22', 10); for (const [y, r] of [[36, 20], [86, 32]]) { g.fillStyle = '#3b3e47'; g.beginPath(); g.arc(64, y, r, 0, 7); g.fill(); g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(64, y, r * 0.75, 0, 7); g.fill(); g.fillStyle = '#5a5e6a'; g.beginPath(); g.arc(64, y, r * 0.25, 0, 7); g.fill(); } },
    // 옥상
    apt: (g, w, h) => { grit(g, w, h, '#b7ab94', 12); for (let r = 0; r < 4; r++) { for (let i = 0; i < 3; i++) { const x = i * 42.6 + 4, lit = rnd() < 0.2; g.fillStyle = lit ? '#e0b45c' : '#37434c'; g.fillRect(x, r * 32 + 5, 34, 15); g.fillStyle = 'rgba(210,225,230,.3)'; g.fillRect(x, r * 32 + 5, 34, 3); g.fillStyle = '#8f8674'; g.fillRect(x + 16, r * 32 + 5, 2, 15); g.fillStyle = '#d6ccb6'; g.fillRect(x - 1, r * 32 + 20, 36, 7); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 2; k < 34; k += 4) g.fillRect(x + k, r * 32 + 21, 1, 6); } g.fillStyle = 'rgba(60,50,40,.35)'; g.fillRect(0, r * 32, w, 2); } g.fillStyle = 'rgba(50,40,30,.14)'; for (let i = 0; i < 8; i++) g.fillRect(rnd() * w, rnd() * h, 3, 40); },
    roof: (g, w, h) => { grit(g, w, h, '#3f7a55', 18); g.fillStyle = 'rgba(20,40,28,.3)'; for (const q of [0, 64]) { g.fillRect(q, 0, 2, h); g.fillRect(0, q, w, 2); } for (let i = 0; i < 12; i++) { g.fillStyle = ['rgba(120,165,130,.3)', 'rgba(30,50,38,.28)', 'rgba(140,140,120,.22)'][i % 3]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 5 + rnd() * 18, 3 + rnd() * 9, rnd() * 3, 0, 7); g.fill(); } },
    // 공장
    plate: (g, w, h) => { grit(g, w, h, '#4a4643', 14); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(190,175,160,.35)'; const o = (x / 16 + y / 16) & 1; g.fillRect(x + (o ? 3 : 7), y + (o ? 7 : 3), o ? 10 : 3, o ? 3 : 10); } g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); },
    steel: (g, w, h) => { grit(g, w, h, '#5c5552', 14); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,240,220,.1)'; g.fillRect(x + 6, 0, 3, h); } g.fillStyle = 'rgba(150,70,25,.35)'; for (let i = 0; i < 12; i++) g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 5, 20 + rnd() * 50); g.fillStyle = '#302b29'; g.fillRect(0, 60, w, 6); g.fillStyle = '#8b827c'; for (let x = 8; x < w; x += 24) g.fillRect(x, 62, 3, 3); },
    hazard: (g, w, h) => { grit(g, w, h, '#d9a321', 14); g.fillStyle = '#1d1a18'; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 16 + h, 0); g.lineTo(i * 32 + h, 0); g.fill(); } g.fillStyle = 'rgba(40,20,10,.3)'; for (let i = 0; i < 8; i++) g.fillRect(rnd() * w, rnd() * h, 14, 5); },
    furnace: (g, w, h) => { grit(g, w, h, '#2e2522', 16); for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const v = 52 + rnd() * 26 | 0; g.fillStyle = `rgb(${v + 22},${v},${v - 8})`; g.fillRect(i * 32 + (r & 1) * 16 + 1, r * 16 + 1, 30, 14); } g.fillStyle = 'rgba(255,110,30,.5)'; for (let i = 0; i < 7; i++) g.fillRect(rnd() * w, rnd() * h, 12, 2); },
    chimney: (g, w, h) => { grit(g, w, h, '#d9d4c8', 12); g.fillStyle = '#c96f28'; g.fillRect(0, h - 30, w, 30); g.fillStyle = 'rgba(120,60,20,.5)'; for (let i = 0; i < 26; i++) g.fillRect(rnd() * w, h - 28 + rnd() * 26, 3, 3); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 40, w, 3); },
    ember: (g, w, h) => { const q = g.createRadialGradient(64, 90, 6, 64, 70, 80); q.addColorStop(0, '#fff3b0'); q.addColorStop(0.35, '#ff9a2a'); q.addColorStop(0.75, '#c4340c'); q.addColorStop(1, '#3a0c06'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1412'; for (let x = 12; x < w; x += 20) g.fillRect(x, 0, 6, h); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); },
    belt: (g, w, h) => { grit(g, w, h, '#2b2a2c', 12); g.fillStyle = 'rgba(255,255,255,.12)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 3, h); g.fillStyle = '#d9a321'; for (const x of [20, 84]) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 22, 64); g.lineTo(x, 88); g.lineTo(x + 8, 64); g.fill(); } },
    machine: (g, w, h) => { grit(g, w, h, '#54706a', 14); g.fillStyle = '#22302d'; g.fillRect(12, 14, 58, 38); g.fillStyle = '#7ef0a0'; g.fillRect(18, 22, 34, 4); g.fillRect(18, 31, 22, 4); g.fillStyle = '#ffb43a'; g.fillRect(18, 40, 28, 4); for (const [x, c] of [[80, '#e23b2c'], [96, '#ffc52e'], [112, '#4fce6c']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 24, 6, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 66; y < 110; y += 8) g.fillRect(14, y, w - 28, 4); g.fillRect(0, h - 5, w, 5); },
    bale: (g, w, h) => { grit(g, w, h, '#7a5a26', 40); for (let i = 0; i < 190; i++) { g.fillStyle = ['#5c4218', '#94702f', '#a98440', '#6d4f1f'][i & 3]; g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 12, 3); } g.fillStyle = '#d6c79a'; for (const x of [30, 92]) g.fillRect(x, 0, 4, h); },
    carton: (g, w, h) => { grit(g, w, h, '#b08a58', 14); g.fillStyle = 'rgba(60,40,20,.4)'; for (const q of [0, 64]) { g.fillRect(q, 0, 2, h); g.fillRect(0, q, w, 2); } g.textAlign = 'center'; g.font = '700 16px Galmuri11, sans-serif'; for (const x of [32, 96]) for (const y of [38, 102]) { g.fillStyle = '#a5281f'; g.fillRect(x - 24, y - 18, 48, 24); g.fillStyle = '#ffe9c4'; g.fillText('뻐끔', x, y); } },
    // 학교 뒤편
    sand: (g, w, h) => { grit(g, w, h, '#c19a63', 20); for (let i = 0; i < 26; i++) { g.fillStyle = ['rgba(150,112,64,.28)', 'rgba(222,190,138,.3)', 'rgba(120,90,54,.2)'][i % 3]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 5 + rnd() * 16, 2 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); } },
    school: (g, w, h) => { grit(g, w, h, '#e2d3ac', 8); for (let r = 0; r < 2; r++) { g.fillStyle = '#b5573c'; g.fillRect(0, r * 64 + 52, w, 12); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, r * 64 + 62, w, 2); for (let i = 0; i < 2; i++) { const x = i * 64 + 6; g.fillStyle = '#f4efe2'; g.fillRect(x, r * 64 + 10, 52, 34); for (let k = 0; k < 4; k++) { g.fillStyle = rnd() < 0.2 ? '#e8c98a' : ['#3d5a66', '#47697a', '#36505c'][k % 3]; g.fillRect(x + 2 + k * 12.5, r * 64 + 12, 10.5, 30); g.fillStyle = 'rgba(210,235,240,.35)'; g.fillRect(x + 2 + k * 12.5, r * 64 + 12, 10.5, 7); } } } },
    mat: (g, w, h) => { grit(g, w, h, '#2f8f6a', 10); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 4, w, 4); },
    stage: (g, w, h) => { grit(g, w, h, '#e9dfc4', 10); const c = ['#e2574a', '#f0b43a', '#4aa86a', '#3f86c8', '#8a62b8']; for (let i = 0; i < 5; i++) { g.strokeStyle = c[i]; g.lineWidth = 7; g.beginPath(); g.arc(64, 124, 100 - i * 9, Math.PI, 0); g.stroke(); } g.fillStyle = '#fff'; for (const [x, y] of [[24, 96], [104, 96]]) for (const [a, b, r] of [[-10, 2, 8], [0, -3, 11], [11, 2, 8]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); } g.fillStyle = '#4aa86a'; g.fillRect(0, h - 10, w, 10); },
    net: (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(245,245,245,.8)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } },
    // 아파트 단지와 사무실
    lawn: (g, w, h) => { grit(g, w, h, '#4f6b2c', 34); for (let i = 0; i < 420; i++) { g.fillStyle = ['#3d5722', '#658238', '#7d9846', '#48642a'][i & 3]; g.fillRect(rnd() * w, rnd() * h, 2, 4 + rnd() * 5); } },
    rubber: (g, w, h) => { grit(g, w, h, '#a4533a', 22); for (let i = 0; i < 420; i++) { g.fillStyle = ['#7e3d2a', '#c46e4e', '#8f4833'][i % 3]; g.fillRect(rnd() * w, rnd() * h, 2, 2); } },
    pile: (g, w, h) => { grit(g, w, h, '#4c535c', 24); g.fillStyle = 'rgba(0,0,0,.22)'; for (const q of [0, 64]) { g.fillRect(q, 0, 1, h); g.fillRect(0, q, w, 1); } g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); },
    ceil: (g, w, h) => { grit(g, w, h, '#c4c6c2', 12); for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(70,72,70,.35)'; g.fillRect(rnd() * w, rnd() * h, 1, 1); } g.fillStyle = 'rgba(90,92,90,.8)'; for (const q of [0, 64]) { g.fillRect(q, 0, 2, h); g.fillRect(0, q, w, 2); } },
    oak: (g, w, h) => { grit(g, w, h, '#9a6c40', 14); for (let i = 0; i < 40; i++) { g.fillStyle = ['rgba(70,42,18,.25)', 'rgba(210,160,105,.2)'][i & 1]; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); } g.fillStyle = 'rgba(40,22,8,.5)'; for (const q of [0, 64]) g.fillRect(q, 0, 2, h); },
    mon: (g, w, h) => { g.fillStyle = '#16324a'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef3f5'; g.fillRect(8, 14, 76, 104); g.fillStyle = '#2f7fb8'; g.fillRect(8, 14, 76, 12); g.fillStyle = '#9aa7b0'; for (let y = 36; y < 110; y += 10) g.fillRect(14, y, 30 + rnd() * 34, 4); g.fillStyle = '#d9e4ea'; g.fillRect(90, 14, 32, 48); ['#e2574a', '#f0b43a', '#4aa86a', '#3f86c8'].forEach((c, i) => { g.fillStyle = c; g.fillRect(94 + i * 7, 56 - i * 9, 5, 4 + i * 9); }); g.fillStyle = '#25475f'; g.fillRect(90, 70, 32, 48); },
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
  const SIZE = { sand: 5, school: 7, mat: 2, stage: 0, net: 2, facade: 8, brick: 4, asphalt: 6, paving: 3, shutter: 3.2, concrete: 3, deck: 3, store: 3.2, tactile: 1, crate: 0, vend: 0, glass: 0, hydrantpad: 0, cross: 4, leaf: 1.6, red: 2, white: 2, metal: 2, dark: 2, kerb: 1.5, tarp: 2, bark: 1.4, bag: 1, tile: 2.4, floor: 2.4, ballast: 2, black: 2, train: 0, gate: 0, poster: 0, tower: 14, tower2: 14, tower3: 14, marble: 3, bus: 0, taxi: 2, carpet: 3, room: 3, tent: 3, grill: 0, tv: 0, mon: 0, claw: 0, speaker: 0, apt: 9, roof: 3, plate: 3, steel: 4, hazard: 2.6, furnace: 4, chimney: 0, ember: 0, belt: 0, machine: 0, bale: 2.4, carton: 1.6, lawn: 3, rubber: 2.4, pile: 2, ceil: 2.4, oak: 3 };   // 0 = 면에 꽉 채움

  // 간판: 우리 가게 이름만 쓴다
  const SIGNS = {
    pc: ['구구PC방', '#ff3fa0', '#1c0716'], store: ['24시 모이마트', '#fff27a', '#0c5a3a'], sing: ['둥지노래방', '#58e6ff', '#0a1530'],
    hof: ['깃털호프', '#ffb13b', '#3a0f06'], cafe: ['카페 부리', '#ffe9c4', '#4a2a16'], park: ['주차장', '#ffffff', '#1c4fa8'],
    nosmoke: ['금연구역', '#ffffff', '#c8231c'], booth: ['흡연부스', '#d8ffe0', '#0d7a35'], office: ['날개상사', '#dfe7ff', '#1c2230'], sub: ['구구역', '#ffffff', '#2d7f78'], plat: ['타는 곳', '#ffe14f', '#1a1d22'], exit: ['나가는 곳', '#ffe14f', '#1a1d22'], den: ['구구 소굴', '#ffb45a', '#2a0f08'], gimbap: ['콩콩김밥', '#fff', '#d2501c'], grill: ['불타는 부리', '#ffd25a', '#8f1408'], pocha: ['모이포차', '#fff0c0', '#b03410'], chicken: ['콕콕치킨', '#3a1600', '#ffc52e'], roof: ['옥상 출입금지', '#ffe14f', '#7a1d14'], plant: ['뻐끔 공장', '#ffb45a', '#2a0f08'], second: ['이차가자', '#ff8fd0', '#2a0a2c'], menu: ['삼겹살 구천원', '#2a1a10', '#f0e2b8'], school: ['깃털학교', '#2b3f6b', '#f1ead6'], vacation: ['지금은 방학 중', '#ffffff', '#2c7a5a'], recycle: ['분리수거', '#ffffff', '#1f6aa8'], gym: ['체육창고', '#ffe9c4', '#5a3a22'],
    ns1: ['골목 전체 금연', '#ffffff', '#c8231c'], ns2: ['여기도 금연', '#ffffff', '#1f6a3a'], ns3: ['제발 금연', '#1d1a18', '#ffc52e'], ns4: ['진짜 금연', '#c8231c', '#f4efe2'], floor: ['금연', '#e9e4d2', '#26272b'],   // 뒷골목의 금연 안내. floor는 바닥에 칠한 큰 글씨
    home: ['우리집', '#5a2a16', '#f6e3b4'], market: ['둥지시장', '#fff6c8', '#b3271e'], dong: ['104동', '#ffffff', '#3b5a7a'], post: ['우편함', '#ffffff', '#5a6470'], laundry: ['하얀세탁소', '#ffffff', '#2b6fb0'], under: ['지하주차장', '#ffe14f', '#1d2126'], apt: ['구구아파트', '#fff2cf', '#5a3a22'], guardbox: ['경비실', '#ffffff', '#1f5a46'], gangnam: ['강남역', '#ffffff', '#2c7a3c'], last: ['막차', '#ffe14f', '#1a1d22'], busstop: ['버스정류장', '#ffffff', '#2a5fa8'], cab: ['택시 타는 곳', '#1d1a18', '#ffc52e'], meet: ['회의실', '#ffffff', '#3b4a5c'], chief: ['대표실', '#ffe9c4', '#4a2a16'], floor12: ['12층', '#ffffff', '#2b3442'], pantry: ['탕비실', '#ffffff', '#5a6a3a'], bridge: ['육교', '#ffffff', '#2a5fa8'], work: ['공사 중', '#1d1a18', '#ffc52e'],
  };
  function sign(key) {
    const [t, fg, bg] = SIGNS[key];
    if (key === 'floor') return cv(256, 256, (g, w, h) => { let k = 11; const q = () => (k = (k * 16807) % 2147483647) / 2147483647; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '700 112px Galmuri11, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.53); g.scale(1, 2.1); g.fillText(t, 0, 0); g.restore(); for (let i = 0; i < 1100; i++) { g.fillStyle = i % 3 ? bg : i % 2 ? '#2f3036' : '#1f2024'; g.fillRect(q() * w | 0, q() * h | 0, 1 + q() * 1.6 | 0, 1); } });   // 오래 밟혀 군데군데 벗겨졌다. 다른 그림의 무작위 순서를 안 바꾸게 따로 센다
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
    day: ['#5f93c4', '#a9c8dc', '#d8dcd2', '#6d7f8e', 0.05], dawn: ['#6f8fc8', '#c9b7cf', '#ffd9a8', '#8b7f94', 0.12], dusk: ['#35305e', '#b0506a', '#f0a05a', '#3a2c40', 0.35], night: ['#070a1c', '#141a3a', '#3a2a55', '#0a0c18', 0.6],
    smog: ['#4d5347', '#6f7565', '#9a9a80', '#4a4f45', 0.12], ember: ['#120709', '#4a1512', '#c2481a', '#140808', 0.5],
  };
  G.skyCanvas = name => cv(1024, 256, (g, w, h) => {
    const [a, b, c, sil, lit] = G.SKY[name];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(0.55, b); gr.addColorStop(0.85, c); gr.addColorStop(1, c);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (name === 'night') for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.7})`; g.fillRect(rnd() * w, rnd() * h * 0.6, 1, 1); }
    else for (let i = 0; i < 26; i++) { const x = rnd() * w, y = 30 + rnd() * 110; for (let k = 0; k < 6; k++) { g.fillStyle = name === 'day' || name === 'dawn' ? 'rgba(255,255,255,.16)' : name === 'smog' ? 'rgba(40,44,36,.22)' : name === 'ember' ? 'rgba(20,6,6,.35)' : 'rgba(255,190,150,.14)'; const l = 40 + rnd() * 80; g.fillRect(x - l / 2 + rnd() * 30, y + k * 3, l, 4); } }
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
    // 빌딩숲 전광판: 그림 두 장을 번갈아 보여 준다
    out.screen = mk(cv(512, 128, (g, w, h) => { let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0b6fb8'); q.addColorStop(1, '#7be0ea'); g.fillStyle = q; g.fillRect(0, 0, 256, h); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 34px Galmuri11, sans-serif'; g.fillText('맑은 공기', 165, 58); g.font = '700 18px Galmuri11, sans-serif'; g.fillStyle = '#eafcff'; g.fillText('한 모금 하실래요?', 165, 90); g.fillStyle = '#e8eef2'; g.fillRect(28, 44, 42, 62); g.fillStyle = '#3aa0d8'; g.fillRect(28, 62, 42, 22); g.fillStyle = '#fff'; g.fillRect(38, 32, 22, 12);
      g.fillStyle = '#c8231c'; g.fillRect(256, 0, 256, h); g.fillStyle = '#fff'; g.font = '700 38px Galmuri11, sans-serif'; g.fillText('금연구역', 418, 62); g.font = '700 18px Galmuri11, sans-serif'; g.fillStyle = '#ffe14f'; g.fillText('비둘기도 예외 없음', 418, 94); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(302, 64, 32, 0, 7); g.moveTo(280, 86); g.lineTo(324, 42); g.stroke(); g.fillStyle = '#fff'; g.fillRect(282, 60, 40, 8); }), true); out.screen.repeat.x = 0.5;
    G.TEX = out; G.TEXSIZE = SIZE;
  };
})();
