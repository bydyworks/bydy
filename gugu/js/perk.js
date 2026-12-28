// 능력: 단계를 끝낼 때마다 셋 중 하나를 골라 이번 판 동안 쓴다. 상점(shop.js)은 다음 판에도 남는 숫자 올리기이고, 여기는 노는 법이 바뀌는 것만 둔다.
// 목숨을 채우는 능력은 만들지 않는다(DY 결정). 효과는 game.js에서 G.perk.lv(이름)으로 읽는다
(() => {
  'use strict';
  const G = window.GUGU, $ = id => document.getElementById(id);
  // [이름, 단계별 한 줄]. 줄 수가 올릴 수 있는 횟수다. 순서는 art/perks.png의 그림 순서
  const LIST = [
    ['bounce', '튕기는 물', ['맞힌 물이 옆 비둘기에게 튄다', '두 마리에게 더 세게 튄다']],
    ['ice', '얼음물', ['맞은 비둘기가 느려진다', '계속 맞히면 꽁꽁 언다']],
    ['bomb', '물폭탄 두 배', ['주우면 두 개, 넷까지 든다', '더 넓게 터진다']],
    ['burst', '터지는 마무리', ['꺼진 비둘기가 물을 터뜨린다', '더 넓고 세게 터진다']],
    ['jump', '이단 점프', ['공중에서 한 번 더 뛴다']],
    ['spin', '대걸레 회오리', ['한 바퀴 돌려 치고 물도 찬다', '더 세게 돌린다']],
    ['fill', '끄면 물 충전', ['한 마리 끌 때마다 물이 찬다', '물이 두 배로 찬다']],
    ['can', '소화기 배달', ['단계마다 소화기를 들고 시작', '소화기가 두 배 오래간다']],
  ].map(([id, name, text]) => ({ id, name, text }));
  const has = () => G.S.perk || (G.S.perk = {});
  const X = G.perk = { LIST, lv: id => has()[id] || 0, count: () => LIST.reduce((n, p) => n + X.lv(p.id), 0), add: id => { has()[id] = X.lv(id) + 1; } };
  const pic = p => { const u = document.createElement('u'); u.style.backgroundPosition = LIST.indexOf(p) / 7 * 100 + '% 0'; return u; };
  // 멈춤 화면에 보여 줄 가진 능력
  X.html = () => LIST.filter(p => X.lv(p.id)).map(p => '<span class="pk"><u style="background-position:' + LIST.indexOf(p) / 7 * 100 + '% 0"></u>' + p.name + (X.lv(p.id) > 1 ? ' 2' : '') + '</span>').join('');
  let done = null, openT = 0, cards = [];
  function take(i) { if (!done || performance.now() < openT || !cards[i]) return; const f = done; done = null; X.add(cards[i].id); G.audio.start(); G.audio.play('pick'); $('perkL').children[i].classList.add('got'); setTimeout(() => { $('perk').classList.add('hidden'); f(); }, 320); }
  X.open = f => {
    const all = LIST.filter(p => X.lv(p.id) < p.text.length); for (let i = all.length; --i > 0;) { const j = Math.random() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    cards = all.slice(0, 3); if (!cards.length) return f(); done = f; openT = performance.now() + 450;
    $('perkL').replaceChildren(...cards.map((p, i) => { const b = document.createElement('button'), l = X.lv(p.id); b.type = 'button'; b.append(pic(p)); for (const [t, x] of [['b', p.name + (l ? ' 2' : '')], ['span', p.text[l]]]) { const n = document.createElement(t); n.textContent = x; b.append(n); } b.style.animationDelay = i * 70 + 'ms'; b.addEventListener('click', e => { e.stopPropagation(); take(i); }); return b; }));
    $('overlay').classList.add('hidden'); $('perk').classList.remove('hidden');
  };
  addEventListener('keydown', e => { if (done && /^(Digit|Numpad)[123]$/.test(e.code)) take(+e.code.slice(-1) - 1); });
})();
