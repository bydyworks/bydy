// 소리는 전부 코드로 만든다 (녹음 파일 없음)
(() => {
  'use strict';
  const G = window.GUGU; let C, out, mus, noise, loopN = {}; const R = Math.random;
  const A = G.audio = { on: true, music: true };
  A.start = () => {
    try {
      if (!C) {
        C = new (window.AudioContext || window.webkitAudioContext)(); const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(C.destination);
        out = C.createGain(); out.connect(cp); mus = C.createGain(); mus.gain.value = 0.2; mus.connect(cp);
        noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
        next = C.currentTime + 0.1; setInterval(seq, 90);
      }
      C.resume(); A.set();
    } catch (e) { C = null; }
  };
  A.set = () => { if (C) { out.gain.value = A.on ? 0.9 : 0; mus.gain.value = A.on && A.music ? 0.2 : 0; } };
  A.pause = p => { if (C) p ? C.suspend() : C.resume(); };
  const env = (g, t, v, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  // 음 하나: 주파수 f0→f1
  function tone(type, f0, f1, v, d, dl = 0, dest = out, a = 0.003) { const t = C.currentTime + dl, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + d); env(g, t, v, a, d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + a + 0.05); return o; }
  function hiss(ft, f0, f1, q, v, d, dl = 0, dest = out, a = 0.002) { const t = C.currentTime + dl, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, v, a, d); s.connect(f).connect(g).connect(dest); s.start(t, R() * 1.5); s.stop(t + d + a + 0.05); }
  const S = {
    pump: () => { tone('sine', 190, 38, 0.95, 0.24); tone('square', 110, 50, 0.16, 0.08); hiss('lowpass', 5200, 420, 0.8, 0.85, 0.3); hiss('highpass', 2500, 5000, 0.5, 0.22, 0.12); },
    rack: () => { hiss('bandpass', 1500, 900, 5, 0.5, 0.05); tone('square', 210, 120, 0.12, 0.05); hiss('bandpass', 2300, 1700, 6, 0.55, 0.05, 0.13); tone('square', 320, 150, 0.12, 0.05, 0.13); },
    rotary: () => { tone('sine', 170 + R() * 30, 60, 0.5, 0.07); hiss('bandpass', 2600, 700, 0.9, 0.5, 0.08); },
    ext: () => hiss('bandpass', 3400 + R() * 800, 2400, 0.6, 0.3, 0.16, 0, out, 0.03),
    slap: () => { hiss('bandpass', 1100 + R() * 300, 480, 1.4, 0.75, 0.09); tone('sine', 240, 80, 0.6, 0.09); hiss('highpass', 3800, 6000, 0.6, 0.18, 0.16); },
    crit: () => { S.slap(); tone('triangle', 1250, 1850, 0.22, 0.12); },
    splat: () => hiss('lowpass', 2400, 500, 0.7, 0.22, 0.14),
    douse: () => { hiss('highpass', 5200, 2600, 0.6, 0.5, 0.65); for (let i = 0; i < 7; i++) hiss('bandpass', 3000 + R() * 3000, 2500, 8, 0.3, 0.025, R() * 0.4); tone('sine', 120, 34, 0.9, 0.28); hiss('lowpass', 1500, 180, 1, 0.7, 0.22); },
    coo: (p = 1) => { [[0, 0.12], [0.17, 0.3]].forEach(([d, l]) => { const o = tone('sine', 430 * p, 340 * p, 0.3, l, d, out, 0.03), m = C.createOscillator(), g = C.createGain(); m.frequency.value = 27; g.gain.value = 34 * p; m.connect(g).connect(o.frequency); m.start(C.currentTime + d); m.stop(C.currentTime + d + l); }); },
    wings: () => { for (let i = 0; i < 11; i++) hiss('bandpass', 900 - i * 25, 380, 0.9, 0.34 * (1 - i / 13), 0.055, 0.1 + i * 0.07); },
    ring: () => { hiss('bandpass', 500, 1300, 1.2, 0.35, 0.35, 0, out, 0.08); tone('sine', 210, 150, 0.16, 0.3); },
    inhale: () => hiss('bandpass', 700, 2200, 2, 0.28, 0.3, 0, out, 0.2), snort: () => { for (const d of [0, 0.22]) { hiss('lowpass', 1300, 300, 1.5, 0.9, 0.16, d); tone('sawtooth', 120, 60, 0.4, 0.17, d); } }, lunge: () => { tone('sawtooth', 210, 90, 0.4, 0.5); tone('square', 160, 70, 0.18, 0.5); hiss('lowpass', 900, 300, 1, 0.5, 0.5); },
    vape: () => { hiss('bandpass', 1800, 900, 3, 0.4, 0.55, 0, out, 0.3); tone('sine', 900, 1300, 0.07, 0.5); }, flick: () => { hiss('highpass', 4000, 6000, 1, 0.5, 0.03); tone('triangle', 1500, 700, 0.2, 0.06); }, throw: () => hiss('bandpass', 700, 2400, 2, 0.4, 0.16), click: () => { hiss('highpass', 5000, 3000, 2, 0.35, 0.025); hiss('bandpass', 2400, 1800, 6, 0.35, 0.03, 0.05); },
    rumble: () => { tone('sine', 62, 36, 0.9, 0.7); hiss('lowpass', 260, 120, 1, 0.8, 0.7, 0, out, 0.1); }, swing: () => hiss('bandpass', 420, 1700, 1.4, 0.55, 0.2, 0, out, 0.07), bonk: () => { tone('triangle', 330, 110, 0.6, 0.14); tone('square', 190, 80, 0.2, 0.08); }, breath: () => { tone('sine', 660, 990, 0.16, 0.12); hiss('highpass', 3000, 5000, 0.5, 0.08, 0.15); },
    // 카악~ / 퉤 / 끈적한 발 / 닦기
    hawk: (v = 1, p = 1) => { for (let i = 0; i < 9; i++) hiss('bandpass', (520 + i * 70) * p, 380 * p, 3, 0.5 * v * (0.5 + i / 12), 0.045, i * 0.055); tone('sawtooth', 74 * p, 128 * p, 0.3 * v, 0.5, 0, out, 0.12); hiss('highpass', 2600, 4200, 0.8, 0.16 * v, 0.5, 0, out, 0.2); },
    ptui: (v = 1) => { hiss('highpass', 1800, 5200, 0.7, 0.6 * v, 0.06); tone('sine', 420, 130, 0.5 * v, 0.07); }, plop: (v = 1) => { tone('sine', 300, 90, 0.45 * v, 0.1); hiss('lowpass', 1300, 300, 2, 0.4 * v, 0.1); },
    sticky: () => { tone('sine', 140, 420, 0.3, 0.09); hiss('bandpass', 700, 1900, 4, 0.35, 0.08, 0.03); }, goo: () => { S.plop(1.6); hiss('lowpass', 900, 200, 3, 0.8, 0.35); tone('sine', 190, 60, 0.6, 0.3); }, wash: () => { hiss('bandpass', 1500, 3800, 2, 0.4, 0.16); tone('sine', 880, 1320, 0.14, 0.1, 0.04); }, wipe: () => { hiss('bandpass', 900, 2600, 3, 0.6, 0.22, 0, out, 0.05); tone('sine', 700, 1500, 0.12, 0.2); },
    // 감전, 안개, 과열, 펑
    zap: (v = 1) => { for (let i = 0; i < 9; i++) { tone('sawtooth', 110 + R() * 60, 60 + R() * 200, 0.26 * v, 0.05, i * 0.055); hiss('highpass', 3200, 6000, 1, 0.3 * v * R(), 0.03, i * 0.055); } tone('square', 60, 55, 0.2 * v, 0.5); },
    mist: () => { hiss('highpass', 900, 3600, 0.6, 0.6, 0.6, 0, out, 0.12); tone('sine', 1400, 500, 0.1, 0.5); }, heat: () => { tone('sawtooth', 140, 1150, 0.16, 1, 0, out, 0.2); hiss('bandpass', 900, 5200, 3, 0.4, 1, 0, out, 0.5); }, beam: () => { hiss('bandpass', 2600, 2100, 0.7, 0.7, 1.7, 0, out, 0.05); tone('sawtooth', 96, 88, 0.3, 1.8); tone('square', 193, 180, 0.08, 1.8); },
    burst: () => { tone('sine', 260, 45, 0.8, 0.2); hiss('lowpass', 5000, 400, 0.8, 0.8, 0.25); tone('triangle', 1800, 500, 0.2, 0.1); },
    fan: () => { tone('sawtooth', 40, 150, 0.35, 1.6, 0, out, 0.4); hiss('lowpass', 300, 2600, 0.8, 0.9, 2.2, 0, out, 0.7); [392, 523, 659].forEach((f, i) => tone('square', f, f, 0.12, 0.14, 0.15 + i * 0.1)); },
    bomb: () => { S.plop(1.8); tone('sine', 150, 38, 0.9, 0.45); hiss('lowpass', 3200, 260, 0.8, 1, 0.5); hiss('highpass', 1800, 4200, 0.6, 0.4, 0.8, 0.08, out, 0.05); },
    fount: () => { hiss('bandpass', 500, 2600, 0.8, 0.8, 0.6, 0, out, 0.1); hiss('highpass', 2600, 1500, 0.6, 0.35, 3.4, 0.3, out, 0.3); tone('sine', 120, 320, 0.4, 0.3); },
    howl: () => { tone('sawtooth', 1900, 2500, 0.2, 1.1, 0, out, 0.12); tone('sine', 2450, 2380, 0.32, 1.3, 0.05, out, 0.1); tone('square', 610, 640, 0.12, 0.9, 0.1, out, 0.1); hiss('bandpass', 2400, 3000, 6, 0.4, 1, 0, out, 0.1); },
    chime: () => { [659, 784, 988, 784].forEach((f, i) => { tone('sine', f, f, 0.26, 0.42, i * 0.2, out, 0.01); tone('triangle', f * 2, f * 2, 0.05, 0.3, i * 0.2); }); hiss('lowpass', 140, 420, 1, 0.5, 4, 0.4, out, 2.5); },
    express: () => { hiss('lowpass', 500, 2600, 0.7, 1, 0.5, 0, out, 0.2); hiss('lowpass', 2600, 300, 0.7, 1, 2.6, 0.3, out, 0.1); tone('sawtooth', 330, 262, 0.22, 0.9); tone('sawtooth', 415, 330, 0.18, 0.9); for (let i = 0; i < 11; i++) { tone('sine', 85, 42, 0.7, 0.09, 0.2 + i * 0.19); tone('sine', 85, 42, 0.5, 0.09, 0.28 + i * 0.19); } },
    yell: () => { for (const [f, v] of [[196, 0.4], [294, 0.28], [588, 0.14]]) { tone('sawtooth', f, f * 1.9, v, 0.28); tone('sawtooth', f * 1.9, f * 0.8, v, 0.9, 0.25); } hiss('bandpass', 900, 1500, 2, 0.4, 0.9, 0, out, 0.1); },
    rage: () => { tone('sawtooth', 82, 330, 0.4, 0.5); tone('sawtooth', 123, 495, 0.3, 0.5); hiss('lowpass', 400, 5000, 1, 0.6, 0.5, 0, out, 0.2); },
    cough: () => { for (const d of [0, 0.19]) { hiss('bandpass', 900, 420, 1.6, 0.8, 0.11, d); tone('sawtooth', 170, 95, 0.22, 0.1, d); } },
    hurry: () => { tone('square', 660, 660, 0.1, 0.09); tone('square', 660, 660, 0.1, 0.09, 0.16); },
    fill: () => tone('sine', 300 + G.S.water * 7, 380 + G.S.water * 8, 0.2, 0.09),
    full: () => { tone('triangle', 780, 780, 0.25, 0.1); tone('triangle', 1170, 1170, 0.25, 0.18, 0.1); },
    empty: () => { tone('square', 150, 90, 0.18, 0.05); hiss('bandpass', 1800, 1500, 5, 0.25, 0.03); },
    bad: () => { tone('sawtooth', 210, 200, 0.28, 0.16); tone('sawtooth', 150, 140, 0.28, 0.3, 0.18); },
    pick: () => [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, 0.13, 0.1, i * 0.07)),
    swap: () => { hiss('bandpass', 1400, 2200, 4, 0.35, 0.06); tone('square', 260, 190, 0.08, 0.05, 0.05); },
    jump: () => hiss('lowpass', 700, 300, 1, 0.22, 0.09), land: () => { tone('sine', 110, 50, 0.4, 0.09); hiss('lowpass', 900, 200, 1, 0.25, 0.08); }, step: () => hiss('lowpass', 520 + R() * 200, 200, 1, 0.12, 0.05),
    wave: () => { tone('sawtooth', 98, 98, 0.22, 0.5); tone('sawtooth', 147, 147, 0.18, 0.5); tone('sawtooth', 196, 294, 0.14, 0.6); }, win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone('square', f, f, 0.15, i === 4 ? 0.6 : 0.13, i * 0.12)), lose: () => [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.97, 0.16, 0.3, i * 0.2)),
  };
  A.play = (n, ...a) => { if (C && A.on && C.state === 'running') try { S[n](...a); } catch (e) { /* 소리가 안 나도 게임은 계속 */ } };

  // 배경 음악: 직접 만든 16박 반복 (E단조, 126박)
  let next = 0, beat = 0; const E = 41.2, BASS = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 3, 5, 6, 5], BAR = [0, 0, -4, -2], LEAD = [19, 0, 0, 22, 0, 19, 17, 0, 15, 0, 17, 0, 12, 0, 0, 0];
  function seq() {
    if (!C || C.state !== 'running') return; const s = 60 / 126 / 4; if (next < C.currentTime - 0.3) next = C.currentTime;
    while (next < C.currentTime + 0.25) {
      const i = beat % 16, bar = beat / 16 | 0, d = Math.max(0, next - C.currentTime), n = E * 2 ** ((BASS[i] + BAR[(bar >> 1) & 3]) / 12), hot = G.playing;
      if (A.on && A.music) {
        tone('sawtooth', n, n, hot ? 0.34 : 0.2, s * 0.9, d, mus); tone('square', n * 2.01, n * 2, 0.1, s * 0.7, d, mus);
        if (hot) { if (i % 4 === 0) tone('sine', 130, 38, 1, 0.13, d, mus); if (i % 8 === 4) { hiss('bandpass', 1700, 900, 0.7, 0.75, 0.11, d, mus); } hiss('highpass', 7500, 7500, 0.6, i % 2 ? 0.1 : 0.2, 0.03, d, mus); if ((bar & 7) > 3 && LEAD[i]) tone('square', E * 4 * 2 ** (LEAD[i] / 12), E * 4 * 2 ** (LEAD[i] / 12), 0.13, s * 1.6, d, mus); }
      }
      next += s; beat++;
    }
  }
})();
