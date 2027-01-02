// 소리: 녹음한 효과음, 악기, 주변 소리(assets/snd/*.js, 굽는 법은 tools/sounds.py)를 튼다.
// 아직 못 받았거나 받기에 실패하면 코드로 만든 소리(S)가 대신 난다
(() => {
  'use strict';
  const G = window.GUGU; let C, out, sfx, mus, gtr, amb, noise, pm = 1; const R = Math.random;
  const A = G.audio = { on: true, music: true, heat: 0, boss: false, ear: null };
  const shape = k => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; };
  A.start = () => {
    try {
      if (!C) {
        C = new (window.AudioContext || window.webkitAudioContext)(); const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(C.destination);
        sfx = out = C.createGain(); out.connect(cp); mus = C.createGain(); mus.connect(cp); amb = C.createGain(); amb.connect(cp);
        const gs = C.createWaveShaper(), gf = C.createBiquadFilter(), gv = C.createGain(); gs.curve = shape(7); gf.type = 'lowpass'; gf.frequency.value = 3200; gv.gain.value = 0.42; gtr = C.createGain(); gtr.connect(gs).connect(gf).connect(gv).connect(mus); A.cut = gf;
        noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
        next = C.currentTime + 0.1; setInterval(seq, 90); air();
      }
      C.resume(); A.set();
    } catch (e) { C = null; }
  };
  A.set = () => { if (C) { out.gain.value = A.on ? 0.9 : 0; amb.gain.value = A.on ? muf ? 0.07 : 0.42 : 0; mus.gain.cancelScheduledValues(0); mus.gain.value = A.on && A.music && !hush ? MV : 0; } };
  // 오프닝: 제목이 터질 때까지 음악을 멈추고(hush), 문을 열기 전에는 바깥 소리를 죽인다(muffle). kick은 음악을 센 첫 박부터 시작한다
  let hush = false, muf = false; A.hush = v => { hush = v; A.set(); }; A.muffle = v => { muf = v; A.set(); }; A.kick = () => { beat = 0; lv = 2; calm = -1; next = C ? C.currentTime + 0.05 : 0; };
  A.pause = p => { if (C) p ? C.suspend() : C.resume(); };
  const MV = 0.3, duck = (k, d) => { if (!A.on || !A.music || hush) return; const t = C.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(MV * k, t, 0.01); mus.gain.setTargetAtTime(MV, t + d, 0.09); };
  const env = (g, t, v, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  // 음 하나: 주파수 f0→f1
  function tone(type, f0, f1, v, d, dl = 0, dest = out, a = 0.003) { if (dest === out) { f0 *= pm; f1 *= pm; } const t = C.currentTime + dl, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + d); env(g, t, v, a, d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + a + 0.05); return o; }
  function hiss(ft, f0, f1, q, v, d, dl = 0, dest = out, a = 0.002) { if (dest === out) { f0 *= pm; f1 *= pm; } const t = C.currentTime + dl, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, v, a, d); s.connect(f).connect(g).connect(dest); s.start(t, R() * 1.5); s.stop(t + d + a + 0.05); }
  // 목소리: 톱니파를 두 울림으로 걸러 '꾸욱' 하고 떨게 한다
  function voc(sets, p, v) {
    const f1 = C.createBiquadFilter(), f2 = C.createBiquadFilter(), g = C.createGain(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 720 * p * pm; f2.frequency.value = 1500 * p * pm; f1.Q.value = 2.5; f2.Q.value = 4; g.gain.value = v * 2.6; g.connect(f1).connect(out); g.connect(f2).connect(out); p *= pm;
    for (const [a, b, d, at = 0] of sets[R() * sets.length | 0]) { const o = tone('sawtooth', a * p, b * p, 0.8, d, at, g, 0.012), m = C.createOscillator(), k = C.createGain(), t = C.currentTime + at; tone('square', a * p * 0.5, b * p * 0.5, 0.3, d, at, g, 0.012); m.frequency.value = 30; k.gain.value = a * p * 0.09; m.connect(k).connect(o.frequency); m.start(t); m.stop(t + d + 0.1); }
  }
  const S = {
    // 물대포: 쿵 하는 낮은 몸통 + 넓은 물보라. 무거운 소리가 날 때는 음악이 잠깐 물러난다
    pump: () => { duck(0.5, 0.12); tone('sine', 165, 40, 1.1, 0.26); tone('sawtooth', 120, 42, 0.35, 0.13); hiss('lowpass', 5600, 320, 0.8, 1, 0.34); hiss('bandpass', 1900, 700, 1, 0.55, 0.14); hiss('highpass', 2600, 5200, 0.5, 0.25, 0.2, 0.05); },
    drop: () => { tone('sine', 300, 90, 0.45, 0.12); [784, 1046].forEach((f, i) => tone('square', f, f, 0.12, 0.1, 0.06 + i * 0.07)); },   // 구구 소굴에서 소화기나 물폭탄이 떨어질 때
    rack: () => { hiss('bandpass', 1300, 800, 4, 0.75, 0.05); tone('square', 180, 90, 0.2, 0.05); hiss('bandpass', 2500, 1500, 5, 0.85, 0.055, 0.13); tone('square', 330, 120, 0.2, 0.06, 0.13); tone('sine', 110, 60, 0.4, 0.07, 0.13); },
    rifle: () => { tone('triangle', 420, 160, 0.4, 0.06); tone('sine', 170, 60, 0.55, 0.07); hiss('bandpass', 2400, 850, 1.3, 0.7, 0.08); },
    // 소화기: 세찬 물기둥이 끊기지 않게 겹쳐 깐다
    ext: () => { hiss('bandpass', 2600 + R() * 900, 1900, 0.5, 0.42, 0.17, 0, out, 0.02); hiss('lowpass', 760, 420, 0.7, 0.55, 0.16, 0, out, 0.02); tone('sine', 92 + R() * 14, 62, 0.3, 0.12); },
    clang: () => { tone('triangle', 940, 610, 0.3, 0.16); tone('square', 1480, 1100, 0.09, 0.1); hiss('bandpass', 3200, 1600, 3, 0.35, 0.06); },
    whistle: () => { for (const d of [0, 0.2]) { tone('sine', 2350, 2500, 0.3, 0.16, d); tone('sine', 2420, 2390, 0.24, 0.16, d); hiss('bandpass', 2600, 2700, 9, 0.25, 0.15, d); } },
    slap: () => { hiss('bandpass', 1200, 420, 1.2, 1, 0.1); tone('sine', 230, 62, 0.85, 0.11); tone('square', 150, 70, 0.14, 0.05); hiss('highpass', 3800, 6000, 0.6, 0.2, 0.18); },
    crit: () => { S.slap(); tone('triangle', 1250, 1850, 0.22, 0.12); },
    splat: () => hiss('lowpass', 2400, 500, 0.7, 0.22, 0.14),
    // 새 물총: 압력솥(모인 만큼 큰 소리, 딸랑이는 추, 삐이 하는 김), 태엽 오리, 꽂히는 스프링클러, 비눗방울
    cooker: (q = 1) => { duck(1 - 0.6 * q, 0.16); tone('sine', 190 - 40 * q, 34, 0.5 + 0.8 * q, 0.16 + 0.3 * q); tone('sawtooth', 110, 36, 0.4 * q, 0.2); hiss('lowpass', 6000, 240, 0.8, 0.5 + 0.7 * q, 0.2 + 0.4 * q); hiss('highpass', 2400, 5600, 0.5, 0.35 * q, 0.5, 0.06); },
    boil: (q = 1) => { tone('triangle', 2100 + R() * 500, 1700, 0.05 + 0.06 * q, 0.035); hiss('bandpass', 4200, 3000, 5, 0.06 + 0.08 * q, 0.03); },
    steamw: () => { tone('sine', 1500, 2250, 0.1, 0.5, 0, out, 0.05); tone('sine', 1515, 2290, 0.07, 0.5, 0, out, 0.05); hiss('highpass', 3200, 6400, 0.8, 0.22, 0.5, 0, out, 0.04); },
    quack: (v = 1) => { for (const d of R() < 0.5 ? [0] : [0, 0.13]) { tone('sawtooth', 620, 400, 0.2 * v, 0.1, d, out, 0.008); tone('square', 310, 205, 0.1 * v, 0.1, d); hiss('bandpass', 1500, 1000, 5, 0.3 * v, 0.1, d); } },
    tub: () => { hiss('bandpass', 1500, 900, 4, 0.5, 0.05); tone('triangle', 240, 620, 0.35, 0.14, 0.02); hiss('lowpass', 1600, 500, 1, 0.5, 0.18, 0.03); S.quack(0.9); },
    boom2: () => { tone('sine', 210, 46, 0.85, 0.26); hiss('lowpass', 4200, 300, 0.8, 0.8, 0.34); hiss('highpass', 2200, 4800, 0.6, 0.25, 0.4, 0.05); },
    spring: () => { tone('square', 190, 90, 0.25, 0.06); tone('sine', 150, 60, 0.7, 0.14); hiss('bandpass', 700, 2200, 1.5, 0.5, 0.16, 0.02); },
    sprk: (v = 1) => { hiss('bandpass', 3400, 2200, 2.5, 0.24 * v, 0.035); hiss('highpass', 2600, 4200, 0.6, 0.11 * v, 0.14); },
    bubble: () => tone('sine', 420 + R() * 320, 900 + R() * 500, 0.14, 0.07), bubin: () => { tone('sine', 300, 1150, 0.35, 0.2); tone('sine', 620, 1700, 0.14, 0.16, 0.08); }, bubpop: (p = 1) => { tone('sine', 900 * p, 2100 * p, 0.4, 0.04); hiss('bandpass', 2600 * p, 1500, 1.5, 0.6, 0.05); hiss('lowpass', 2800, 600, 0.8, 0.3, 0.16, 0.02); },
    // 불 꺼짐: 치이익 + 쿵 + 맥 빠지는 소리
    douse: () => { hiss('highpass', 6000, 1500, 0.6, 0.6, 0.7); for (let i = 0; i < 7; i++) hiss('bandpass', 3000 + R() * 3000, 2500, 8, 0.35, 0.025, R() * 0.4); tone('sine', 130, 34, 1.05, 0.3); hiss('lowpass', 1700, 160, 1, 0.9, 0.24); },
    // 비둘기 목소리: 알아챔 셋, 아픔 둘, 쓰러짐 셋. 덩치가 크면 낮다
    alert: (p = 1) => voc([[[170, 320, 0.1], [320, 190, 0.26]], [[240, 360, 0.09], [300, 210, 0.12, 0.13], [330, 170, 0.2, 0.27]], [[150, 260, 0.32], [260, 140, 0.14, 0.3]]], p, 0.6),
    pain: (p = 1) => voc([[[520, 260, 0.14]], [[380, 560, 0.05], [540, 230, 0.13, 0.04]]], p, 0.5),
    dead: (p = 1) => voc([[[400, 90, 0.6]], [[330, 420, 0.1], [410, 70, 0.55, 0.09]], [[300, 200, 0.13], [260, 160, 0.13, 0.16], [210, 60, 0.42, 0.32]]], p, 0.62),
    slam: () => { duck(0.3, 0.3); tone('sine', 120, 26, 1.3, 0.6); tone('sawtooth', 90, 30, 0.5, 0.25); hiss('lowpass', 2600, 120, 0.8, 1.2, 0.55); hiss('bandpass', 900, 300, 1.5, 0.6, 0.3, 0.05); },
    ouch: () => { duck(0.45, 0.14); tone('sawtooth', 190, 95, 0.5, 0.2); tone('sine', 84, 38, 0.9, 0.2); hiss('bandpass', 1000, 500, 1.4, 0.7, 0.12); },
    puff: () => { hiss('bandpass', 500, 900, 1.4, 0.4, 0.3, 0, out, 0.15); hiss('lowpass', 2400, 500, 0.8, 0.55, 1.1, 0.35, out, 0.15); },
    coo: (p = 1) => { [[0, 0.12], [0.17, 0.3]].forEach(([d, l]) => { const o = tone('sine', 430 * p, 340 * p, 0.3, l, d, out, 0.03), m = C.createOscillator(), g = C.createGain(); m.frequency.value = 27; g.gain.value = 34 * p; m.connect(g).connect(o.frequency); m.start(C.currentTime + d); m.stop(C.currentTime + d + l); }); },
    wings: () => { for (let i = 0; i < 11; i++) hiss('bandpass', 900 - i * 25, 380, 0.9, 0.34 * (1 - i / 13), 0.055, 0.1 + i * 0.07); },
    ring: () => { hiss('bandpass', 500, 1300, 1.2, 0.35, 0.35, 0, out, 0.08); tone('sine', 210, 150, 0.16, 0.3); },
    inhale: () => hiss('bandpass', 700, 2200, 2, 0.28, 0.3, 0, out, 0.2), snort: () => { for (const d of [0, 0.22]) { hiss('lowpass', 1300, 300, 1.5, 0.9, 0.16, d); tone('sawtooth', 120, 60, 0.4, 0.17, d); } }, lunge: () => { tone('sawtooth', 210, 90, 0.4, 0.5); tone('square', 160, 70, 0.18, 0.5); hiss('lowpass', 900, 300, 1, 0.5, 0.5); },
    vape: () => { hiss('bandpass', 1800, 900, 3, 0.4, 0.55, 0, out, 0.3); tone('sine', 900, 1300, 0.07, 0.5); }, flick: () => { hiss('highpass', 4000, 6000, 1, 0.5, 0.03); tone('triangle', 1500, 700, 0.2, 0.06); }, throw: () => hiss('bandpass', 700, 2400, 2, 0.4, 0.16), click: () => { hiss('highpass', 5000, 3000, 2, 0.35, 0.025); hiss('bandpass', 2400, 1800, 6, 0.35, 0.03, 0.05); },
    rumble: () => { tone('sine', 62, 36, 0.9, 0.7); hiss('lowpass', 260, 120, 1, 0.8, 0.7, 0, out, 0.1); }, swish: () => hiss('bandpass', 1500, 3400, 0.9, 0.3, 0.24, 0, out, 0.08), swing: () => hiss('bandpass', 420, 1700, 1.4, 0.55, 0.2, 0, out, 0.07), bonk: () => { tone('triangle', 330, 110, 0.6, 0.14); tone('square', 190, 80, 0.2, 0.08); }, breath: () => { tone('sine', 660, 990, 0.16, 0.12); hiss('highpass', 3000, 5000, 0.5, 0.08, 0.15); },
    // 카악~ / 퉤 / 끈적한 발 / 닦기
    hawk: (v = 1, p = 1) => { for (let i = 0; i < 9; i++) hiss('bandpass', (520 + i * 70) * p, 380 * p, 3, 0.5 * v * (0.5 + i / 12), 0.045, i * 0.055); tone('sawtooth', 74 * p, 128 * p, 0.3 * v, 0.5, 0, out, 0.12); hiss('highpass', 2600, 4200, 0.8, 0.16 * v, 0.5, 0, out, 0.2); },
    ptui: (v = 1) => { hiss('highpass', 1800, 5200, 0.7, 0.6 * v, 0.06); tone('sine', 420, 130, 0.5 * v, 0.07); }, plop: (v = 1) => { tone('sine', 300, 90, 0.45 * v, 0.1); hiss('lowpass', 1300, 300, 2, 0.4 * v, 0.1); },
    sticky: () => { tone('sine', 140, 420, 0.3, 0.09); hiss('bandpass', 700, 1900, 4, 0.35, 0.08, 0.03); }, goo: () => { S.plop(1.6); hiss('lowpass', 900, 200, 3, 0.8, 0.35); tone('sine', 190, 60, 0.6, 0.3); }, wash: () => { hiss('bandpass', 1500, 3800, 2, 0.4, 0.16); tone('sine', 880, 1320, 0.14, 0.1, 0.04); }, wipe: () => { hiss('bandpass', 900, 2600, 3, 0.6, 0.22, 0, out, 0.05); tone('sine', 700, 1500, 0.12, 0.2); },
    // 감전, 안개, 과열, 펑
    zap: (v = 1) => { for (let i = 0; i < 9; i++) { tone('sawtooth', 110 + R() * 60, 60 + R() * 200, 0.26 * v, 0.05, i * 0.055); hiss('highpass', 3200, 6000, 1, 0.3 * v * R(), 0.03, i * 0.055); } tone('square', 60, 55, 0.2 * v, 0.5); },
    mist: () => { hiss('highpass', 900, 3600, 0.6, 0.6, 0.6, 0, out, 0.12); tone('sine', 1400, 500, 0.1, 0.5); }, heat: () => { tone('sawtooth', 140, 1150, 0.16, 1, 0, out, 0.2); hiss('bandpass', 900, 5200, 3, 0.4, 1, 0, out, 0.5); }, beam: () => { hiss('bandpass', 2600, 2100, 0.7, 0.7, 1.7, 0, out, 0.05); tone('sawtooth', 96, 88, 0.3, 1.8); tone('square', 193, 180, 0.08, 1.8); },
    burst: () => { tone('sine', 260, 45, 0.8, 0.2); hiss('lowpass', 5000, 400, 0.8, 0.8, 0.25); tone('triangle', 1800, 500, 0.2, 0.1); },
    bell: () => { for (let i = 0; i < 26; i++) { tone('sine', 1950, 1930, 0.22, 0.09, i * 0.055); tone('triangle', 2900, 2880, 0.1, 0.07, i * 0.055); } }, tick: () => tone('square', 1200, 900, 0.12, 0.04),
    // 소나기 기관총, 수정 소리, 보상을 받을 때
    gat: (q = 0) => { tone('triangle', 300 + 60 * q, 110, 0.42, 0.07); hiss('bandpass', 1900, 650, 1.1, 0.75, 0.09); }, crystal: (n = 1) => { for (const k of [1, 2.76, 5.4]) tone('sine', 1180 * n ** 0.5 * k, 1180 * n ** 0.5 * k, 0.16 / k, 0.9 / k ** 0.5); }, gift: () => { [523, 784, 1047, 1568].forEach((f, i) => { tone('sine', f, f, 0.24, 0.9, i * 0.09); tone('sine', f * 2.76, f * 2.76, 0.06, 0.5, i * 0.09); }); },
    fan: () => { tone('sawtooth', 40, 150, 0.35, 1.6, 0, out, 0.4); hiss('lowpass', 300, 2600, 0.8, 0.9, 2.2, 0, out, 0.7); [392, 523, 659].forEach((f, i) => tone('square', f, f, 0.12, 0.14, 0.15 + i * 0.1)); },
    bomb: () => { S.plop(1.8); tone('sine', 150, 38, 0.9, 0.45); hiss('lowpass', 3200, 260, 0.8, 1, 0.5); hiss('highpass', 1800, 4200, 0.6, 0.4, 0.8, 0.08, out, 0.05); },
    gush: () => { hiss('bandpass', 500, 2600, 0.8, 0.7, 0.5, 0, out, 0.08); hiss('highpass', 2600, 1500, 0.6, 0.3, 0.7, 0.2, out, 0.1); },
    fount: () => { hiss('bandpass', 500, 2600, 0.8, 0.8, 0.6, 0, out, 0.1); hiss('highpass', 2600, 1500, 0.6, 0.35, 3.4, 0.3, out, 0.3); tone('sine', 120, 320, 0.4, 0.3); },
    chime: () => { [659, 784, 988, 784].forEach((f, i) => { tone('sine', f, f, 0.26, 0.42, i * 0.2, out, 0.01); tone('triangle', f * 2, f * 2, 0.05, 0.3, i * 0.2); }); hiss('lowpass', 140, 420, 1, 0.5, 4, 0.4, out, 2.5); },
    express: () => { hiss('lowpass', 500, 2600, 0.7, 1, 0.5, 0, out, 0.2); hiss('lowpass', 2600, 300, 0.7, 1, 2.6, 0.3, out, 0.1); tone('sawtooth', 330, 262, 0.22, 0.9); tone('sawtooth', 415, 330, 0.18, 0.9); for (let i = 0; i < 11; i++) { tone('sine', 85, 42, 0.7, 0.09, 0.2 + i * 0.19); tone('sine', 85, 42, 0.5, 0.09, 0.28 + i * 0.19); } },
    // 휴대폰 알람, 현관문, 역에 서는 열차, 얼음
    gate: () => { hiss('bandpass', 700, 1100, 2, 0.35, 0.45, 0, out, 0.05); tone('sine', 140, 70, 0.25, 0.12, 0.42); }, clunk: () => { tone('triangle', 120, 52, 0.5, 0.16); hiss('bandpass', 900, 400, 2, 0.35, 0.1); }, burst2: () => { hiss('lowpass', 500, 1600, 0.7, 0.8, 0.9, 0, out, 0.12); }, ldoor: () => { hiss('bandpass', 420, 700, 3, 0.25, 0.6, 0, out, 0.1); tone('sine', 90, 60, 0.3, 0.14, 0.58); }, lift: () => { tone('sine', 62, 58, 0.22, 3.1, 0, out, 0.2); hiss('lowpass', 260, 220, 1, 0.3, 3.1, 0, out, 0.3); }, arrive: () => { hiss('lowpass', 500, 2400, 0.7, 0.9, 1.2, 0, out, 0.4); hiss('bandpass', 2600, 900, 5, 0.22, 2.2, 1.4, out, 0.3); tone('sine', 85, 42, 0.6, 2.4, 0, out, 0.3); hiss('highpass', 3000, 2000, 0.6, 0.4, 0.5, 3.7); }, ding2: () => { tone('sine', 2300, 2280, 0.25, 0.4); tone('triangle', 3450, 3400, 0.12, 0.3, 0.03); },
    yell: () => S.fit(),
    fit: () => { for (const d of [0, 0.3, 0.75, 1.3]) for (const k of [0, 0.19]) { hiss('bandpass', 900, 420, 1.6, 0.8, 0.11, d + k); tone('sawtooth', 170, 95, 0.22, 0.1, d + k); } },
    cough: () => { for (const d of [0, 0.19]) { hiss('bandpass', 900, 420, 1.6, 0.8, 0.11, d); tone('sawtooth', 170, 95, 0.22, 0.1, d); } },
    hurry: () => { tone('square', 660, 660, 0.1, 0.09); tone('square', 660, 660, 0.1, 0.09, 0.16); },
    fill: () => tone('sine', 300 + G.S.water * 7, 380 + G.S.water * 8, 0.2, 0.09),
    full: () => { tone('triangle', 780, 780, 0.25, 0.1); tone('triangle', 1170, 1170, 0.25, 0.18, 0.1); },
    drip: () => tone('sine', 900 + R() * 300, 420, 0.16, 0.07),
    empty: () => { tone('square', 150, 90, 0.18, 0.05); hiss('bandpass', 1800, 1500, 5, 0.25, 0.03); },
    bad: () => { tone('sawtooth', 210, 200, 0.28, 0.16); tone('sawtooth', 150, 140, 0.28, 0.3, 0.18); },
    pick: () => [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, 0.13, 0.1, i * 0.07)),
    swap: () => { hiss('bandpass', 1400, 2200, 4, 0.35, 0.06); tone('square', 260, 190, 0.08, 0.05, 0.05); },
    jump: () => hiss('lowpass', 700, 300, 1, 0.22, 0.09), land: () => { tone('sine', 110, 50, 0.4, 0.09); hiss('lowpass', 900, 200, 1, 0.25, 0.08); }, step: () => hiss('lowpass', 520 + R() * 200, 200, 1, 0.12, 0.05),
    wave: () => { const n = root() * 2; for (const [f, d] of [[1, 0], [1.006, 0], [1.4142, 0.42], [1.0595, 0.42]]) { tone('sawtooth', n * f, n * f, 0.4, 0.7, d, gtr); } tone('sine', 110, 30, 1.1, 0.5); tone('sine', 110, 30, 1.1, 0.6, 0.42); hiss('lowpass', 300, 4200, 1, 0.45, 0.42, 0, out, 0.35); }, win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone('square', f, f, 0.15, i === 4 ? 0.6 : 0.13, i * 0.12)), lose: () => [147, 139, 110, 73].forEach((f, i) => { tone('sawtooth', f, f * 0.98, 0.3, 0.5, i * 0.3); tone('sine', f / 2, f / 2.1, 0.5, 0.5, i * 0.3); }),
  };
  // ---------- 녹음 소리 ----------
  // bank.fx {이름: [소리, ...]}, bank.mus {악기: [[음높이Hz, 소리], ...]}, bank.amb_맵. 실패하면 false로 남는다
  const D = window.GUGU_SND = window.GUGU_SND || {}, bank = A.bank = {}, got = {}, prev = {};
  const tag = n => new Promise(ok => { const s = document.createElement('script'), end = () => { clearTimeout(t); ok(); }, t = setTimeout(end, 40000); s.onload = s.onerror = end; s.src = 'assets/snd/' + n + '.js'; document.head.append(s); });
  const raw = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  let dec = null; const wave = b => (dec = dec || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100)).decodeAudioData(raw(b));
  const get = n => got[n] = got[n] || (async () => {
    try {
      for (let i = 0; i < 2 && !D[n]; i++) await tag(n); const d = D[n], o = {}; if (!d) throw new Error('no sound file'); delete D[n];
      await Promise.all(Object.keys(d).map(async k => { o[k] = Array.isArray(d[k]) ? await Promise.all(d[k].map(async v => Array.isArray(v) ? [v[0], await wave(v[1])] : wave(v))) : d[k]; })); bank[n] = o;
    } catch (e) { bank[n] = false; console.warn('sound', n, e); }
  })();
  // 첫 화면이 뜬 뒤 차례로 받는다. 지금 단계의 주변 소리도 이때 받는다
  A.load = async () => { await get('fx'); if (room) await get('amb_' + room).then(air); await get('mus'); };
  const pickN = (k, L) => { let i = R() * L.length | 0; if (L.length > 1 && i === prev[k]) i = (i + 1) % L.length; prev[k] = i; return L[i]; };
  // 소리 하나: v 크기, p 빠르기(높이), dl 늦추기, d 길이(0이면 끝까지), a 서서히 커지는 시간
  function smp(k, v = 1, p = 1, dl = 0, d = 0, a = 0) {
    const s = C.createBufferSource(), g = C.createGain(), t = C.currentTime + dl; s.buffer = pickN(k, bank.fx[k]); s.playbackRate.value = p * pm; g.gain.setValueAtTime(a ? 0.0001 : v, t); if (a) g.gain.linearRampToValueAtTime(v, t + a);
    s.connect(g).connect(out); s.start(t); if (d) { g.gain.setTargetAtTime(0, t + d, 0.05); s.stop(t + d + 0.3); }
  }
  // 누르는 동안 이어지는 소리: 부를 때마다 조금씩 늘린다
  const held = {};
  function hold(k, v, p, tail) {
    const t = C.currentTime; let h = held[k]; if (!h || h.end < t) { const s = C.createBufferSource(), g = C.createGain(); s.buffer = bank.fx[k][0]; s.loop = true; s.loopStart = 0.08; s.loopEnd = s.buffer.duration - 0.08; g.gain.value = 0; s.connect(g).connect(sfx); s.start(t, 0.1 + R() * (s.buffer.duration - 0.3)); h = held[k] = { s, g }; }
    h.s.playbackRate.setTargetAtTime(p, t, 0.05); h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(v, t, 0.015); h.g.gain.setTargetAtTime(0, t + tail, 0.05); h.end = t + tail + 0.3; h.s.stop(h.end);
  }
  // 악기 음 하나: 가장 가까운 높이의 녹음을 골라 맞춘다. f가 0이면 북처럼 높이가 없는 악기
  function ins(k, f, v, d, dl = 0, a = 0.004, rel = 0.12, dest = mus, bend = 1) {
    let L = bank.mus[k]; if (f) { const m = Math.min(...L.map(q => Math.abs(Math.log(q[0] / f)))); L = L.filter(q => Math.abs(Math.log(q[0] / f)) < m + 0.001); } const [hz, b] = pickN(k + f, L), s = C.createBufferSource(), g = C.createGain(), t = C.currentTime + dl, p = f ? f / hz : 1;
    s.buffer = b; s.playbackRate.setValueAtTime(p, t); if (bend !== 1) s.playbackRate.exponentialRampToValueAtTime(p * bend, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + Math.max(a, d), rel / 3); s.connect(g).connect(dest); s.start(t); s.stop(t + Math.max(a, d) + rel * 2);
  }
  const BRASS = { wave: 1, win: 1, lose: 1 }, N = {
    pump: () => { duck(0.5, 0.12); smp('pump', 1.15); }, rack: () => smp('latch', 0.6), rifle: () => { smp('splat', 0.42, 1.25, 0, 0.09); smp('click', 0.16, 1.3, 0, 0.05); }, ext: () => hold('jet', 0.85, 1, 0.11),
    clang: () => smp('metal', 0.6), whistle: () => smp('whistle', 0.5), slap: () => { smp('slap', 0.95); smp('punch', 0.4); }, crit: () => { N.slap(); smp('ding', 0.2, 1.5, 0, 0.12); }, splat: () => smp('splat', 0.26, 1.1),
    cooker: (q = 1) => { duck(1 - 0.6 * q, 0.16); smp('pump', 0.5 + 0.3 * q, 1.2 - 0.35 * q); if (q > 0.5) smp('bomb', 0.5 * q, 0.85, 0.03); smp('hiss', 0.3 * q, 0.8, 0.06, 0.5); }, boil: (q = 1) => smp('metal', 0.03 + 0.06 * q, 2.3 + R() * 0.5, 0, 0.03), steamw: () => { S.steamw(); smp('hiss', 0.3, 1.5, 0, 0.45); }, tub: () => { smp('latch', 0.45, 1.3); smp('splat', 0.4, 0.9); S.quack(0.9); }, boom2: () => { smp('bomb', 0.6, 1.3); smp('splash', 0.5, 1.1); },
    spring: () => { smp('latch', 0.6, 0.8); smp('swing', 0.5, 0.9); }, sprk: (v = 1) => { smp('tick', 0.16 * v, 1.7, 0, 0.04); smp('spray', 0.14 * v, 1.4, 0, 0.1); }, bubble: () => smp('plop', 0.16, 1.6 + R() * 0.9), bubin: () => { S.bubin(); smp('plop', 0.5, 0.7); }, bubpop: (p = 1) => { smp('pop', 0.55, 1.3 * p); smp('splat', 0.3, 1.2); }, douse: () => smp('douse', 0.85),
    alert: (p = 1) => smp('alert', 0.75, p), pain: (p = 1) => smp('pain', 0.6, p), dead: (p = 1) => smp('dead', 0.75, p), coo: (p = 1) => smp('coo', 0.42, p), wings: () => smp('wings', 0.55),
    slam: () => { duck(0.3, 0.3); smp('slam', 1.3); }, ouch: () => { duck(0.45, 0.14); smp('punch', 0.9); smp('slap', 0.5, 0.8); }, puff: () => smp('puff', 0.55), ring: () => smp('puff', 0.45, 1.3, 0, 0.4), inhale: () => smp('breath', 0.5, 1, 0, 0.4), snort: () => smp('snort', 0.9, 0.85), lunge: () => { smp('swing', 0.6, 0.7); smp('alert', 0.4, 0.75, 0, 0.4); },
    vape: () => smp('hiss', 0.45, 1.1), flick: () => smp('lighter', 0.55), throw: () => smp('swing', 0.5, 1.2), click: () => smp('click', 0.5, 1.3), rumble: () => smp('slam', 0.7, 0.55), swing: () => smp('swing', 0.7, 0.9), bonk: () => smp('wood', 0.9), breath: () => smp('gasp', 0.4),
    hawk: (v = 1, p = 1) => smp('hawk', 0.8 * v, p), ptui: (v = 1) => smp('ptui', 0.75 * v), plop: (v = 1) => smp('squish', 0.5 * v), sticky: () => smp('squish', 0.4, 1.3), goo: () => { smp('squish', 0.9, 0.7); smp('plop', 0.4, 0.8); }, wash: () => smp('splash', 0.4, 1.3, 0, 0.35), swish: () => { smp('spray', 0.4, 1.15, 0, 0.16, 0.05); smp('swing', 0.2, 0.7); }, wipe: () => { smp('cloth', 0.6, 1.2); smp('squish', 0.2, 1.6); },
    zap: (v = 1) => smp('zap', 0.75 * v), mist: () => smp('hiss', 0.6, 0.85), heat: () => { smp('spark', 0.5, 1, 0, 1, 0.9); smp('motor', 0.45, 1.5, 0, 1, 0.8); }, beam: () => { smp('spray', 0.8, 0.8, 0, 1.7); smp('spark', 0.4, 0.8, 0, 1.7); }, burst: () => { smp('pop', 0.9, 0.8); smp('splash', 0.6); }, fan: () => { smp('motor', 0.8, 1, 0, 0, 0.6); smp('swing', 0.5, 0.5, 0.2); smp('coins', 0.4, 1, 0.3); },
    bell: () => { duck(0.5, 1.4); for (let i = 0; i < 26; i++) smp('ding', 0.5 * (1 - i * 0.02), 2.2 + (i & 1) * 0.05, i * 0.055, 0.07); }, tick: () => smp('tick', 0.45),
    gat: (q = 0) => { smp('splat', 0.5, 0.92 + 0.14 * q, 0, 0.1); smp('click', 0.2, 0.9 + 0.3 * q, 0, 0.05); hold('jet', 0.16 + 0.14 * q, 0.9, 0.12); }, crystal: (n = 1) => { smp('crystal', 0.4, 0.75 + 0.2 * n); smp(n > 1 ? 'chimes' : 'chimel', 0.45, 1.05); }, gift: () => { duck(0.35, 1.6); smp('chimel', 0.8, 0.9); smp('chimes', 0.8, 1, 0.22); smp('crystal', 0.5, 0.9, 0.42); },
    bomb: () => { duck(0.45, 0.2); smp('bomb', 1.15); }, fount: () => { smp('splash', 0.8, 0.8); smp('flow', 0.6, 1, 0.1, 3, 0.2); }, gush: () => { smp('splash', 0.75, 0.9); smp('flow', 0.5, 1.15, 0.05, 0.7, 0.1); }, chime: () => [659, 784, 988, 784].forEach((f, i) => smp('ding', 0.4, f / 880, i * 0.22)), express: () => { duck(0.4, 2.6); smp('train', 1.1); },
    gate: () => { smp('swing', 0.5, 0.5); smp('metal', 0.16, 0.55, 0.4); }, clunk: () => { smp('metal', 0.26, 0.42); smp('slam', 0.3, 0.6); }, burst2: () => { smp('hiss', 0.6, 0.55); smp('puff', 0.9, 0.6); smp('swing', 0.4, 0.4); }, ldoor: () => { smp('motor', 0.3, 0.9, 0, 0.6, 0.15); smp('metal', 0.12, 0.45, 0.55); }, lift: () => { smp('motor', 0.34, 0.45, 0, 3.1, 0.4); }, arrive: () => { duck(0.5, 2.4); smp('train', 0.9, 0.85, 0, 3.4); smp('hiss', 0.5, 0.8, 3.7); }, ding2: () => { smp('ding', 0.45, 2.4, 0, 0.3); smp('click', 0.4, 1.6); },
    yell: () => { duck(0.15, 1.1); smp('yell', 1); }, fit: () => { duck(0.1, 3); smp('fit', 1.1); }, cough: () => smp('cough', 0.8), hurry: () => { smp('tick', 0.6); smp('tick', 0.6, 0.8, 0.18); }, fill: () => hold('flow', 0.4, 0.8 + G.S.water * 0.006, 0.14), full: () => smp('ding', 0.4, 1.2), empty: () => smp('click', 0.5, 0.8), drip: () => smp('plop', 0.4, 1.35 + Math.random() * 0.5),
    bad: () => { smp('wood', 0.4, 0.8); smp('ding', 0.4, 0.62); smp('wood', 0.4, 0.65, 0.17); smp('ding', 0.4, 0.5, 0.17); }, pick: () => { smp('coins', 0.55); smp('ding', 0.32, 1.35, 0.04); }, swap: () => smp('belt', 0.5), jump: () => smp('cloth', 0.35), land: (v = 1) => { smp('land', 0.5 * v); smp('step', 0.7 * v, 0.8); }, step: () => smp('step', 0.3),
    wave: () => { const n = root(); for (const [f, d] of [[1, 0], [1.4142, 0.42]]) { ins('trom', n * 2 * f, 0.6, d ? 0.8 : 0.34, d, 0.01, 0.3, sfx); ins('horn', n * f, 0.7, d ? 0.8 : 0.34, d, 0.01, 0.3, sfx); ins('timp', 0, 1, 1, d, 0.002, 0.3, sfx); ins('drum', 0, 0.9, 0.8, d, 0.002, 0.1, sfx); } },
    win: () => { [[196, 0, 0.12], [247, 0.13, 0.12], [294, 0.26, 0.12], [392, 0.39, 0.9]].forEach(([f, d, l]) => { ins('trom', f, 0.5, l, d, 0.008, 0.2, sfx); ins('horn', f / 2, 0.5, l, d, 0.008, 0.2, sfx); }); for (const f of [247, 294, 588]) ins(f > 500 ? 'violin' : 'horn', f, 0.35, 0.9, 0.39, 0.02, 0.4, sfx); ins('timp', 0, 0.9, 1, 0.39, 0.002, 0.4, sfx); smp('coins', 0.4, 1, 0.5); },
    lose: () => [[147, 0.3], [139, 0.3], [131, 0.3], [123, 1.1]].forEach(([f, l], i) => { ins('trom', f, 0.6, l, i * 0.38, 0.02, 0.15, sfx, i === 3 ? 0.89 : 0.98); if (i === 3) ins('timp', 0, 0.8, 1, 1.14, 0.002, 0.3, sfx); }),
  };
  // 주변 소리: 단계마다 다른 곳의 공기를 낮게 깐다. 앞뒤 여분(pad)은 건너뛰고 이음새 없이 돈다
  let room = '', airS = null; A.room = k => { if (k === room) return; room = k; if (k && (C || got.fx)) get('amb_' + k).then(air); air(); };
  function air() {
    if (!C || airS && airS.k === room) return; const t = C.currentTime, b = bank['amb_' + room]; if (airS) { airS.g.gain.setTargetAtTime(0, t, 0.25); airS.s.stop(t + 1.5); airS = null; } if (!b) return;
    const s = C.createBufferSource(), g = C.createGain(); s.buffer = b.d[0]; s.loop = true; s.loopStart = b.pad / 2; s.loopEnd = b.pad / 2 + b.len; g.gain.value = 0; g.gain.setTargetAtTime(1, t, 0.6); s.connect(g).connect(amb); s.start(t, b.pad / 2 + R() * b.len * 0.9); airS = { k: room, s, g };
  }
  // 같은 소리도 매번 높이를 조금 바꾼다(줍기나 알림은 그대로). 거리로 작아지고 좌우로 갈린다
  const DRY = { crystal: 1, drop: 1, gift: 1, pick: 1, full: 1, fill: 1, win: 1, lose: 1, hurry: 1, chime: 1, wave: 1, breath: 1, express: 1, fit: 1, yell: 1, bad: 1, gate: 1, clunk: 1, burst2: 1, ldoor: 1, lift: 1, arrive: 1 }, last = {}; let busy = [];
  A.play = (n, ...a) => { if (C && A.on && C.state === 'running') try { const t = C.currentTime; if (t - (last[n] || -1) < 0.03) return; last[n] = t; pm = DRY[n] ? 1 : 0.93 + R() * 0.14; (bank.fx && (bank.mus || !BRASS[n]) && N[n] || S[n])(...a); } catch (e) { A.err = n + ': ' + e; } };   // 소리가 안 나도 게임은 계속

  A.at = (x, z, n, ...a) => {
    if (!C || !A.on || C.state !== 'running') return; let g, d = 0; if (A.ear) { const [ex, ez, yaw] = A.ear(), dx = x - ex, dz = z - ez; d = Math.hypot(dx, dz); const v = d < 4 ? 1 : 1 - (d - 4) / 26; if (v <= 0.02) return;
      const t = C.currentTime; if (A.must) last[n] = -1; else if (t - (last[n] || -1) < 0.03) return; busy = busy.filter(b => b > t); if (busy.length > 7 && d > 9 && !A.must) return; busy.push(t + 0.4);   // 방금 난 같은 소리는 어차피 안 들리니 자리를 차지하지 않는다. A.must: 아무리 시끄러워도 꼭 들려야 하는 소리
      g = C.createGain(); g.gain.value = A.must ? Math.max(0.6, v) : v; if (C.createStereoPanner) { const q = C.createStereoPanner(); q.pan.value = d < 0.5 ? 0 : 0.7 * (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d; g.connect(q).connect(sfx); } else g.connect(sfx); out = g; }
    try { A.play(n, ...a); } finally { out = sfx; } if (g) setTimeout(() => g.disconnect(), 4000);
  };

  // ---------- 뒷골목 저격(assets/snd/snipe.js, 굽는 법은 tools/snipe_snd.py) ----------
  // 골목 끝에서 맞혀도 코앞처럼 또렷해야 하므로 거리로 줄이지 않고 좌우로만 가른다. 높이를 제멋대로 바꾸지도 않는다: 연속 헤드킬은 도레미파까지만 오른다(더 올리면 얇아져 덜 묵직하다)
  const STEP = [0, 2, 4, 5], OLD = { shot: 'pump', bolt: 'rack', hit: 'crit', body: 'slap', miss: 'splat', all: 'win', coo: 'coo', in: 'click', out: 'click' };
  function sn(k, v = 1, p = 1, dl = 0, pan = 0, to = pan) {
    const b = pickN(k, bank.snipe[k]), s = C.createBufferSource(), g = C.createGain(), t = C.currentTime + dl; if (b.on === undefined) { const x = b.getChannelData(0); let m = 0, i = 0; for (const q of x) m = Math.max(m, Math.abs(q)); while (i < x.length && Math.abs(x[i]) < m * 0.04) i++; b.on = Math.max(0, i / b.sampleRate - 0.0015); }   // mp3 앞에 붙는 빈틈을 건너뛰어 누르자마자 난다
    s.buffer = b; s.playbackRate.value = p; g.gain.value = v; s.connect(g); if (pan !== 0 && C.createStereoPanner) { const q = C.createStereoPanner(); q.pan.setValueAtTime(pan, t); if (to !== pan) q.pan.linearRampToValueAtTime(to, t + 1.2); g.connect(q).connect(sfx); } else g.connect(sfx); s.start(t, b.on);
  }
  const SN = {
    shot: () => { duck(0.5, 0.16); sn('shot', 1, 0.985 + R() * 0.03); }, bolt: () => sn('bolt'), in: () => sn('in'), out: () => sn('out'), miss: o => sn('miss', o.v || 1, 0.94 + R() * 0.12, 0, o.pan), coo: o => sn('coo', 1, 0.95 + R() * 0.15, 0.12, o.pan),
    // 머리: 딱! 하고 나서 치이익, 그리고 날갯짓이 옆으로 멀어진다
    hit: o => { const i = Math.min((o.k || 1) - 1, 3), a = o.pan || 0.001, up = 2 ** (STEP[i] / 12); duck(0.22, 0.42); sn('hit', 1, up); sn('hiss', 1, 1 + 0.02 * i, 0.07, a * 0.7); sn('wings', 1, 0.97 + R() * 0.1, 0.16, a, a < 0 ? -0.9 : 0.9); if (!o.last && R() < 0.35) sn('coo', 1, 0.95 + R() * 0.25, 0.8, a); },
    body: o => { sn('body', 1, 0.95 + R() * 0.1, 0, o.pan); }, all: () => { duck(0.05, 2.6); sn('all'); }, load: () => { sn('bolt', 1.3, 0.94, 0.5); sn('bolt', 1.3, 1.02, 0.78); },
  };
  A.snipe = (n, o = {}) => {
    if (n === 'load') return void get('snipe').then(() => C && A.on && C.state === 'running' && bank.snipe && SN.load()); if (!C || !A.on || C.state !== 'running') return;
    try { if (bank.snipe) SN[n](o); else if (OLD[n]) A.play(OLD[n]); } catch (e) { A.err = 'snipe ' + n + ': ' + e; }
  };

  // 배경 음악: 직접 지은 곡. 근음 바로 위 반음과 트라이톤으로 조이고, 상황에 따라 마디마다 층이 쌓인다
  // 0 아무도 못 봄: 낮은 첼로와 심장 같은 북 / 1 들켰다: 짧게 끊는 첼로 / 2 셋 이상: 큰북과 호른 / 3 여섯 이상이나 목숨이 35 밑: 16분음과 높은 현
  let next = 0, beat = 0, lv = 0, calm = 0; const KEY = [[138, 0], [142, 2], [134, -2], [146, 3], [150, 1], [152, 4], [140, 1], [148, -1], [132, 5], [144, -2], [136, 2], [138, 0], [124, -3]], _ = null;   // 단계별 빠르기와 근음(D에서 반음)
  const RIFF = [[0, _, 0, 0, _, 1, 0, _, 0, 0, _, 6, _, 5, 1, _], [0, _, 0, 0, _, 1, 0, _, 3, _, 4, _, 5, _, 6, 6], [0, 0, _, 0, 0, _, 3, _, 1, 1, _, 1, 0, _, 6, 5], [0, 0, _, 0, 0, _, 1, _, 8, _, 6, _, 5, _, 1, _]], FORM = [0, 0, 0, 1, 0, 0, 0, 1, 2, 2, 2, 3, 2, 2, 3, 1];
  const KICK = { 0: 1, 3: 1, 6: 1, 8: 1, 11: 1 }, key = () => KEY[G.S && G.S.stage || 0] || KEY[0], root = () => 73.42 * 2 ** ((key()[1] + (A.boss ? 1 : 0)) / 12);
  A.level = () => lv;
  // 단계를 끝내면 같은 근음의 밝은 화음(으뜸, 딸림, 버금딸림)으로 바뀐다
  let sunny = false; A.bright = v => { if (v === sunny) return; sunny = v; beat = 0; lv = calm = 0; next = C ? C.currentTime + (v ? 1.5 : 0) : 0; };
  function bright(i, bar, d, s, D, st) {
    const [o, m] = [[0, 4], [7, 4], [9, 3], [5, 4]][bar % 4], f = k => D * st(o + k - (o > 6 ? 12 : 0)), arp = [0, 7, 12, 12 + m, 19, 12 + m, 12, 7];
    if (!bank.mus) { if (i % 2 === 0) tone('triangle', f(arp[i / 2]) * 2, f(arp[i / 2]) * 2, 0.22, s * 2.5, d, mus, 0.01); if (i === 0) for (const k of [0, m, 7]) tone('triangle', f(k) * 2, f(k) * 2, 0.12, s * 15, d, mus, s * 2); return; }
    if (i % 2 === 0) ins('spic', f(arp[i / 2]) * 2, i % 8 ? 0.6 : 0.85, 0.5, d);
    if (i === 0) { ins('cello', f(0), 0.8, s * 15, d, s, 0.4); ins('horn', f(12), 0.46, s * 14, d, s * 2, 0.4); ins('horn', f(12 + m), 0.42, s * 14, d, s * 2, 0.4); ins('violin', f(24 + (bar % 8 > 3 ? 7 : m)), 0.42, s * 14, d, s * 2, 0.5); ins('drum', 0, 0.7, 0.5, d); }
    if (i % 8 === 4) ins('tamb', 0, 0.3, 0.2, d); if (i === 8 && bar % 2) ins('timp', 0, 0.35, 0.8, d);
  }
  // 실제 악기로 한 박(16분음)씩 연주한다
  function band(i, bar, d, s, D, st) {
    const n = RIFF[FORM[bar % 16]][i], end = bar % 8 === 7, acc = n > 0 || i === 0;
    if (i === 0) { ins('cello', D, lv ? 0.4 : 0.6, s * 15, d, s * 1.5, 0.4); if (!lv || bar % 2) ins('cello', D * st(lv ? 13 : 7), lv ? 0.22 : 0.26, s * 14, d, s * 4, 0.4); }
    if (!lv) { if (i === 0 || i === 3) ins('drum', 0, i ? 0.4 : 0.7, 0.5, d); if (i === 8 && bar % 2) { ins('violin', D * 4, 0.16, s * 8, d, s * 2, 0.5); if (bar % 4 === 3) ins('violin', D * st(25), 0.13, s * 8, d, s * 3, 0.5); } if (i === 12 && bar % 4 === 1) ins('wood', 0, 0.2, 0.2, d); return; }
    if (n !== _) { const f = D * st(n), v = acc ? 0.95 : 0.6; ins('spic', f, v, 0.45, d); ins('spic', f * 2, v * (lv > 1 ? 0.7 : 0.45), 0.4, d); if (lv > 2 && acc) ins('trom', f * 2, 0.32, s * 1.4, d, 0.01, 0.1); }
    if (lv < 2) { if (i % 8 === 0) ins('drum', 0, 0.75, 0.6, d); if (i % 8 === 4) ins('wood', 0, 0.35, 0.2, d); if (i % 4 === 2) ins('tamb', 0, 0.12, 0.15, d); return; }
    if (i === 0 && bar % 2 === 0 || i === 10 && bar % 4 === 3) for (const k of [12, 19]) ins('horn', D * st(k + (i ? 1 : 0)), 0.42, s * 7, d, 0.02, 0.3);
    if (KICK[i]) ins('drum', 0, 1, 0.5, d); if (i === 4 || i === 12) { ins('tamb', 0, 0.5, 0.3, d); ins('wood', 0, 0.3, 0.2, d); } else if (i % 2 === 0) ins('tamb', 0, 0.16, 0.12, d);
    if (i === 0 || lv > 2 && i === 8 || end && i > 11) ins('timp', 0, end && i > 11 ? 0.45 + (i - 12) * 0.12 : 0.7, 0.6, d);
    if (lv > 2 && i === 0) { ins('violin', D * (bar % 2 ? st(30) : 8), 0.24, s * 7, d, s * 1.5, 0.2); ins('violin', D * st(bar % 2 ? 31 : 25), 0.22, s * 7, d + s * 8, s * 1.5, 0.2); }
  }
  function seq() {
    if (!C || C.state !== 'running') return; const s = 60 / (sunny ? 116 : key()[0] + (A.boss ? 8 : 0)) / 4; if (next < C.currentTime - 0.3) next = C.currentTime;
    while (next < C.currentTime + 0.25) {
      const i = beat % 16, bar = beat / 16 | 0, d = Math.max(0, next - C.currentTime), D = root(), st = k => 2 ** (k / 12);
      if (i === 0) { const want = !G.playing ? 0 : A.boss ? 3 : A.heat; if (want >= lv) { lv = want; calm = 0; } else if (++calm > 1) { lv--; calm = 0; } A.cut.frequency.setTargetAtTime([900, 1900, 3000, 4600][lv], C.currentTime + d, 0.1); }   // 올라갈 때는 바로, 내려갈 때는 두 마디 기다렸다가
      if (sunny) { if (A.on && A.music) bright(i, bar, d, s, D, st); }
      else if (A.on && A.music && bank.mus) band(i, bar, d, s, D, st);
      else if (A.on && A.music && bank.mus === false) {
        const n = RIFF[FORM[bar % 16]][i], end = bar % 8 === 7;
        if (i === 0) { tone('sawtooth', D, D, 0.16, s * 15, d, mus, s * 2); tone('sawtooth', D * 1.008, D * 1.008, 0.16, s * 15, d, mus, s * 2); tone('triangle', D * st(lv ? 13 : 7), D * st(lv ? 13 : 7), 0.12, s * 14, d, mus, s * 5); }
        if (!lv) { if (i === 0 || i === 3) tone('sine', 92, 40, i ? 0.6 : 0.95, 0.16, d, mus); if (i === 8 && bar % 2) for (const k of [24, 25]) tone('sine', D * st(k), D * st(k), 0.09, s * 7, d, mus, s); }
        if (lv && n !== _) { const f = D * st(n), acc = n > 0 || i === 0, l = acc ? s * 1.5 : s * 0.75, v = acc ? 0.5 : 0.38; tone('sawtooth', f, f, v, l, d, gtr); tone('square', f * 1.004, f, v * 0.5, l, d, gtr); if (lv > 1 && acc) tone('sawtooth', f * 1.4983, f * 1.4983, v * 0.7, l, d, gtr); tone('sine', f, f, 0.3, l, d, mus); }
        if (lv > 1 && (i === 0 && bar % 2 === 0 || i === 10 && bar % 4 === 3)) for (const k of [12, 19, 24]) { const f = D * st(k + (i ? 1 : 0)); tone('sawtooth', f, f, 0.3, s * 7, d, gtr); }
        if (lv > 1 ? KICK[i] || lv > 2 && i % 4 === 2 : lv && i % 8 === 0) { tone('sine', 150, 40, 1.15, 0.14, d, mus); hiss('lowpass', 2600, 500, 1, 0.3, 0.02, d, mus); }
        if (lv > 1 && (i === 4 || i === 12 || end && i > 11)) { hiss('bandpass', 1900, 900, 0.7, 0.95, 0.13, d, mus); tone('triangle', 230, 120, 0.5, 0.08, d, mus); }
        if (lv && (lv > 2 || i % 2 === 0)) hiss('highpass', 7500, 7500, 0.6, i % 4 === 2 ? 0.26 : 0.13, i % 4 === 2 ? 0.07 : 0.025, d, mus);
        if (lv > 2 && i === 0 && bar % 2) { tone('sawtooth', D * 4, D * st(25), 0.13, s * 7, d, mus, s * 2); tone('sawtooth', D * st(30), D * st(31), 0.11, s * 7, d + s * 8, mus, s * 2); }
        if (lv && end && i === 8) hiss('bandpass', 500, 5000, 1.2, 0.35, s * 1, d, mus, s * 7);
      }
      next += s; beat++;
    }
  }
})();
