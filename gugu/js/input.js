// 조작: 터치(왼쪽 스틱, 오른쪽 시선, 톡 치면 한 발), 마우스, 키보드
(() => {
  'use strict';
  const G = window.GUGU, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const I = G.input = { f: 0, s: 0, fire: false, jump: false, melee: false, meleeOn: false, mash: false, bomb: false, spk: false, dyaw: 0, dpitch: 0, touch: matchMedia('(pointer: coarse)').matches, slow: 1, sens: 1, invert: false, auto: true, free: false, keys: Object.create(null), level: false, snipe: false, trig: 0, zoom: -1, rad: 0.002, kz: 1 };
  if (I.touch) document.body.classList.add('touch');
  const K = I.keys; let mouseFire = false, mouseMop = false, edge = 0, move = null; const looks = new Map(), fires = new Set();
  const knob = $('knob'), stick = $('stick'), fire = $('fire'), pad = $('pad'), dot = pad.firstChild; let px = 0, py = 0, pw = '';
  I.reset = () => { for (const k in K) K[k] = false; mouseFire = mouseMop = I.meleeOn = false; tapOnce = false; edge = 0; move = null; looks.clear(); fires.clear(); I.jump = false; I.melee = false; I.bomb = I.spk = false; I.trig = 0; I.zoom = -1; I.touchF = I.touchS = 0; for (const b of ['fire', 'jump', 'mop', 'swap', 'gunB', 'bomb', 'spk']) $(b).classList.remove('on'); knob.style.transform = ''; stick.style.cssText = ''; };
  I.touchF = I.touchS = 0; I.shot = () => { tapFire = 0; };
  // 화면 돌리기 표시(#pad): 손가락을 미는 동안 가운데 동그라미가 그쪽으로 쏠렸다가 돌아온다. 누르는 단추가 아니라 미는 자리라서, 오른쪽 어디를 밀어도 똑같이 움직인다
  function padStep(dt) { const k = Math.exp(-7 * dt), v = [...looks.values()].some(o => o.slid || !o.act && (!o.fire || o.moved >= 4)) ? 'on' : ''; px *= k; py *= k; if (Math.abs(px) < 0.3) px = 0; if (Math.abs(py) < 0.3) py = 0; const q = px.toFixed(1) + 'px,' + py.toFixed(1) + 'px'; if (q !== pw) { pw = q; dot.style.transform = 'translate(' + q + ')'; } if (pad.className !== v) pad.className = v; }
  I.poll = dt => {
    padStep(dt);
    I.f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + I.touchF; I.s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + I.touchS;
    // 자동 발사일 때 발사 버튼은 가만히 누르면 쏘고, 밀면 시야만 움직인다
    const now = performance.now(); let btn = now < tapFire || tapOnce; tapOnce = false; for (const id of fires) { const o = looks.get(id); if (!I.auto || !o || !o.slid && now - o.t0 > HOLD) btn = true; }
    for (const o of looks.values()) if (o.act && o.act !== 'swap' && o.act !== 'rack' && !o.did && !o.slid && (o.n = (o.n || 0) + 1) > 3 && now - o.b0 > PRESS) press(o);   // n: 화면이 버벅여도 밀기를 먼저 알아채게
    I.fire = mouseFire || !!K.KeyF || btn; I.meleeOn = I.mash && (mouseMop || !!K.KeyV || !!K.KeyE || [...looks.values()].some(mashing));
    I.dyaw += ((K.ArrowLeft ? 1 : 0) - (K.ArrowRight ? 1 : 0) - edge) * 2.4 * dt * I.kz; I.dpitch += ((K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0)) * 1.6 * dt * I.kz;
  };
  // ----- 터치 -----
  const wrap = $('wrap'), LOOK = 0.007; let tapT = 0, tapFire = 0, tapOnce = false;   // tapOnce: 화면이 버벅여 그 짧은 틈을 놓쳐도 톡 친 한 발은 나간다
  const HOLD = 170, PRESS = 140, SLIP = 8;
  // 버튼은 누른 채 가만히 있거나 톡 뗄 때만 눌린다. 그 위에서 손가락을 밀면 시선만 움직인다. 무기는 톡 뗄 때만 바뀐다
  // mash: 구구 소굴에서는 대걸레를 누르고 있는 동안 계속 휘두른다. 누른 채 밀면 시선도 돈다
  const mashing = o => I.mash && o.act === 'mop';
  function press(o) { o.did = true; if (o.act === 'jump') I.jump = true; else if (o.act === 'mop') I.melee = true; else if (o.act === 'bomb') I.bomb = true; else if (o.act === 'spk') I.spk = true; else if (o.act === 'rack') G.setWeapon(o.w); else G.nextWeapon(); }
  // 손가락이 움직이는 데 걸린 시간. 화면이 버벅이면 이벤트가 늦게 한꺼번에 오므로, 받은 때가 아니라 손가락이 움직인 때(timeStamp)로 잰다. 받은 때로 재면 빨리 민 것이 천천히 민 것이 되어 절반쯤만 돈다. 그래도 길게 멈췄다 온 것은 0.12초 안에 민 것으로 본다
  function pace(o, e) { const d = e.timeStamp - o.e1; o.e1 = e.timeStamp; return clamp(d, 4, 120); }
  // 저격(snipe.js): 화면의 한 점이 눈앞의 한 점이 되게 맞춘다. 천천히 밀면 머리 하나를 고르고, 빨리 밀면 골목 끝까지 간다. 머리 위에서는 느려진다(I.slow)
  function aim(t, o, e) {
    const dx = t.clientX - o.x, dy = t.clientY - o.y, v = Math.hypot(dx, dy) / pace(o, e); o.x = t.clientX; o.y = t.clientY; o.moved = (o.moved || 0) + Math.abs(dx) + Math.abs(dy);
    let k = clamp((v - 0.2) / 1.3, 0, 1); k = k * k * (3 - 2 * k); const g = I.rad * I.sens * (1.1 + 2.3 * k) * (v > 1 ? 1 : I.slow); px = clamp(px + dx, -24, 24); py = clamp(py + dy, -24, 24); I.dyaw -= dx * g; I.dpitch -= dy * g * (I.invert ? -1 : 1);
  }
  function look(t, o, onFire, e) {
    if (I.snipe) return aim(t, o, e);
    if (o.act && !o.slid && !mashing(o)) { if (Math.hypot(t.clientX - o.x0, t.clientY - o.y0) < SLIP) return; o.slid = true; o.el.classList.remove('on'); }
    if (onFire && I.auto) { if (!o.slid && Math.hypot(t.clientX - o.x0, t.clientY - o.y0) < 6) return; o.slid = true; onFire = false; }
    const dx = t.clientX - o.x, dy = t.clientY - o.y, v = Math.hypot(dx, dy) / pace(o, e);
    o.x = t.clientX; o.y = t.clientY; o.moved = (o.moved || 0) + Math.abs(dx) + Math.abs(dy); o.ax = (o.ax || 0) + Math.abs(dx); o.ay = (o.ay || 0) + Math.abs(dy);
    if (onFire && o.moved < 4) return;
    let k = clamp((v - 0.2) / 0.8, 0, 1); k = k * k * (3 - 2 * k);   // 보통 빠르기로 한 번 밀면 화면 하나만큼은 돈다. 천천히 겨눌 때는 그대로
    // 비둘기 위에서 느려지는 것(I.slow)은 천천히 고를 때만. 옆으로 빨리 훑을 때는 엄지가 그리는 호 때문에 하늘이나 땅으로 새지 않게 위아래를 덜 움직인다(비스듬히 밀거나 천천히 밀면 그대로)
    const g = LOOK * I.sens * (1 + k) * (onFire ? 0.85 : 1) * (I.slow + (1 - I.slow) * k), up = 1 - k * (1 - clamp((o.ay / (o.ax || 1) - 0.25) / 0.5, 0, 1));
    px = clamp(px + dx, -24, 24); if (I.free) py = clamp(py + dy, -24, 24); I.dyaw -= dx * g; I.dpitch -= dy * g * 0.8 * up * (I.invert ? -1 : 1);
  }
  wrap.addEventListener('touchstart', e => {
    if (!I.touch) { I.touch = true; document.body.classList.add('touch'); }
    if (!G.playing) return; if (e.target.closest('.ui')) return; e.preventDefault();
    const live = new Set([...e.touches].map(t => t.identifier));
    if (move && !live.has(move.id)) stickEnd(); for (const id of looks.keys()) if (!live.has(id)) looks.delete(id); for (const id of fires) if (!live.has(id)) fires.delete(id);
    for (const t of e.changedTouches) {
      const el = t.target.closest ? t.target.closest('button') : null, o = { x: t.clientX, y: t.clientY, t: performance.now(), x0: t.clientX, y0: t.clientY, b0: performance.now(), e0: e.timeStamp, e1: e.timeStamp };   // e0: 손가락이 닿은 진짜 때. 화면이 버벅여도 톡과 누르기를 안 헷갈린다
      // 저격: 발사 단추는 닿자마자 쏘고 시선을 안 건드린다. 망원경 칸 말고는 어디를 밀어도 시선이다
      if (I.snipe) { if (el === fire) { fires.add(t.identifier); fire.classList.add('on'); I.trig = 1; } else if (el && el.dataset.z) I.zoom = +el.dataset.z; else looks.set(t.identifier, o); continue; }
      if (el === fire) { fires.add(t.identifier); if (!I.auto) tapOnce = true; looks.set(t.identifier, { ...o, fire: true, t0: o.t }); fire.classList.add('on'); }
      else if (el && (el.id === 'jump' || el.id === 'mop' || el.id === 'swap' || el.id === 'bomb' || el.id === 'spk')) { el.classList.add('on'); looks.set(t.identifier, { ...o, act: el.id, el }); }
      else if (el && el.id === 'gunB') { el.classList.add('on'); looks.set(t.identifier, { ...o, act: 'swap', el }); }
      else if (el && el.dataset.w) looks.set(t.identifier, { ...o, act: 'rack', w: +el.dataset.w, el });
      else if (t.clientX < innerWidth * 0.45 && !move) { move = { id: t.identifier, x: t.clientX, y: t.clientY }; stick.style.left = t.clientX - 58 + 'px'; stick.style.top = t.clientY - 58 + 'px'; stick.style.bottom = 'auto'; }
      else looks.set(t.identifier, o);
    }
  }, { passive: false });
  function stickEnd() { move = null; I.touchF = I.touchS = 0; knob.style.transform = ''; stick.style.cssText = ''; }
  addEventListener('touchmove', e => {
    if (!G.playing) return; if (e.cancelable) e.preventDefault();
    for (const t of e.changedTouches) {
      if (move && t.identifier === move.id) {
        let dx = t.clientX - move.x, dy = t.clientY - move.y, d = Math.hypot(dx, dy); const RAD = 52;
        if (d > RAD) { move.x += dx * (1 - RAD / d); move.y += dy * (1 - RAD / d); dx *= RAD / d; dy *= RAD / d; d = RAD; stick.style.left = move.x - 58 + 'px'; stick.style.top = move.y - 58 + 'px'; }
        const m = clamp((d / RAD - 0.12) / 0.88, 0, 1) ** 1.2; I.touchS = d ? dx / d * m : 0; I.touchF = d ? -dy / d * m : 0; knob.style.transform = `translate(${dx}px,${dy}px)`;
      } else {
        const o = looks.get(t.identifier); if (o && o.act === 'rack' && !o.slid && !move && o.x0 < innerWidth * 0.45 && Math.hypot(t.clientX - o.x0, t.clientY - o.y0) >= SLIP) { looks.delete(t.identifier); move = { id: t.identifier, x: o.x0, y: o.y0 }; stick.style.left = o.x0 - 58 + 'px'; stick.style.top = o.y0 - 58 + 'px'; stick.style.bottom = 'auto'; }   // 왼쪽에 뜬 총 그림 위에서 밀면 걷기다
        else if (o) look(t, o, o.fire, e);
      }
    }
  }, { passive: false });
  const end = e => {
    for (const t of e.changedTouches) {
      if (move && t.identifier === move.id) stickEnd(); if (fires.delete(t.identifier) && !fires.size) fire.classList.remove('on');
      const o = looks.get(t.identifier); if (o && o.fire && I.auto && !o.slid && performance.now() - o.t0 <= HOLD) { tapFire = performance.now() + 90; tapOnce = true; } if (o && o.act) { if (!o.did && !o.slid && e.type === 'touchend' && (o.act !== 'swap' && o.act !== 'rack' || performance.now() - o.b0 < 500)) press(o); o.el.classList.remove('on'); } if (o && !o.fire && !o.act && e.timeStamp - o.e0 < (I.easy ? 600 : 230) && (o.moved || 0) < (I.easy ? 18 : 9)) { const n = performance.now(); if (I.free && !I.auto && n - tapT < 280) I.level = true; tapT = n; if (I.auto) { tapFire = n + 110; tapOnce = true; } }
      looks.delete(t.identifier);
    }
  };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  // ----- 마우스 -----
  const locked = () => document.pointerLockElement === $('view'); let lx = 0, ly = 0;
  addEventListener('mousemove', e => {
    if (!G.playing || I.touch) { lx = e.clientX; ly = e.clientY; return; } const k = (locked() ? 0.0024 : 0.004) * I.sens * I.kz * (I.snipe ? I.slow : 1), dx = locked() ? e.movementX : e.clientX - lx, dy = locked() ? e.movementY : e.clientY - ly; lx = e.clientX; ly = e.clientY;
    I.dyaw -= dx * k; I.dpitch -= dy * k * (I.invert ? -1 : 1); const m = innerWidth * 0.08; edge = locked() ? 0 : e.clientX < m ? -1 : e.clientX > innerWidth - m ? 1 : 0;
  });
  addEventListener('mousedown', e => {
    if (I.snipe && G.playing && !I.touch) { if (e.target.closest('.ui')) return; const z = e.target.closest('[data-z]'); if (z) return G.snipe.cell(+z.dataset.z); if (e.button === 2) return G.snipe.flip(); if (e.button === 0) { I.trig = 1; lx = e.clientX; ly = e.clientY; } return; }
    if (G.playing && !I.touch && e.button === 2) I.melee = mouseMop = true; if (G.playing && !I.touch && e.button === 0 && !e.target.closest('.ui')) { const g = e.target.closest('[data-w]'); if (g) return G.setWeapon(+g.dataset.w); mouseFire = true; lx = e.clientX; ly = e.clientY; } });
  addEventListener('mouseup', e => { if (e.button === 2) mouseMop = false; else mouseFire = false; }); document.addEventListener('mouseleave', () => { edge = 0; });
  addEventListener('wheel', e => { if (G.playing && I.snipe) return G.snipe.step(e.deltaY < 0 ? 1 : -1); if (G.playing) G.nextWeapon(e.deltaY < 0 ? -1 : 1); }, { passive: true });
  addEventListener('contextmenu', e => e.preventDefault());
  // ----- 키보드 -----
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && G.playing) return G.pause(); if (/^(Space|Arrow)/.test(e.code) && (G.playing || !(e.target.closest && e.target.closest('button')))) e.preventDefault(); if (e.repeat) return;
    if (!G.playing) { const b = e.target.closest && e.target.closest('button'); if (b && b.id !== 'go') return; if (e.code === 'Enter' || e.code === 'Space') G.inStory() ? G.page() : G.go(); return; }
    K[e.code] = true; if (I.snipe) { const z = /^Digit([1-3])$/.exec(e.code); if (z) G.snipe.zoom(+z[1] - 1); else if (e.code === 'KeyQ') G.snipe.cycle(); else if (e.code === 'Space' || e.code === 'KeyF') I.trig = 1; else if (e.code === 'KeyP') G.pause(); else if (e.code === 'Tab') e.preventDefault(); return; }
    if (e.code === 'Space') I.jump = true; if (e.code === 'KeyV' || e.code === 'KeyE') I.melee = true; if (e.code === 'Tab' || e.code === 'KeyM') { e.preventDefault(); G.toggleMap(); } if (e.code === 'KeyQ') G.nextWeapon(); if (e.code === 'KeyG') I.bomb = true; if (e.code === 'KeyR') I.spk = true; if (e.code === 'KeyN') G.skipLearn(); if (e.code === 'Home') I.level = true; if (e.code === 'KeyP') G.pause();
    const n = /^Digit([1-7])$/.exec(e.code); if (n) G.setWeapon(+n[1] - 1);
  });
  addEventListener('keyup', e => { K[e.code] = false; });
  addEventListener('blur', () => { I.reset(); G.leave && G.leave(); }); addEventListener('focus', () => G.back && G.back()); document.addEventListener('visibilitychange', () => { I.reset(); if (document.hidden) G.leave && G.leave(); else G.back && G.back(); });
  addEventListener('orientationchange', I.reset);
  document.addEventListener('pointerlockchange', () => { if (!locked() && G.playing && I.wasLocked) { I.wasLocked = false; G.pause(); } else I.wasLocked = locked(); });
  I.lock = () => { if (I.touch) { const d = document.documentElement; try { const p = d.requestFullscreen && !document.fullscreenElement && d.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) { /* 막혀 있으면 그대로 */ } } else try { const p = $('view').requestPointerLock && $('view').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 막혀 있으면 일반 마우스 */ } };
})();
