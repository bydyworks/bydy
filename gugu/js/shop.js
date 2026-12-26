// 클린포인트 상점: 단계를 마치거나 지면 번 포인트가 쌓이고, 산 것은 다음 판에도 남는다
(() => {
  'use strict';
  const G = window.GUGU, $ = id => document.getElementById(id), KEY = 'gugushop';
  const ITEMS = G.ITEMS = [
    { id: 'tank', name: '큰 물통', text: '물이 15% 덜 닳는다', cost: [4000, 9000, 16000] },
    { id: 'power', name: '센 노즐', text: '물줄기가 12% 세진다', cost: [5000, 11000, 20000] },
    { id: 'mask', name: '방진 마스크', text: '연기 피해가 12% 준다', cost: [4000, 9000, 16000] },
    { id: 'shoes', name: '새 운동화', text: '6% 빨라진다', cost: [3000, 8000] },
    { id: 'mop', name: '긴 대걸레', text: '더 멀리, 더 세게 닦는다', cost: [3000, 8000] },
    { id: 'candy', name: '비상 목캔디', text: '공기 20 밑이면 저절로 +35', cost: [1500, 1500, 1500], use: true },
  ];
  const D = { cp: 0, lv: {} }; try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); D.cp = Math.max(0, +d.cp || 0); for (const i of ITEMS) D.lv[i.id] = Math.min(i.cost.length, Math.max(0, (d.lv && d.lv[i.id]) | 0)); } catch (e) { /* 저장 못 해도 됨 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* 저장 못 해도 됨 */ } };
  const S = G.shop = { data: D, lv: id => D.lv[id] || 0, earn(n) { D.cp += Math.max(0, Math.round(n)); save(); }, use(id) { if (!D.lv[id]) return false; D.lv[id]--; save(); return true; },
    buy(id) { const i = ITEMS.find(o => o.id === id), l = S.lv(id); if (l >= i.cost.length || D.cp < i.cost[l]) return false; D.cp -= i.cost[l]; D.lv[id] = l + 1; save(); return true; } };
  let done = null, openT = 0;
  function draw() {
    $('shopP').textContent = D.cp.toLocaleString(); $('shopL').replaceChildren(...ITEMS.map(i => {
      const l = S.lv(i.id), max = l >= i.cost.length, b = document.createElement('button'); b.type = 'button'; b.disabled = max || D.cp < i.cost[l]; b.className = max ? 'max' : '';
      const pic = document.createElement('u'); pic.style.backgroundPosition = ITEMS.indexOf(i) * 20 + '% 0'; b.append(pic);
      for (const [t, x] of [['b', i.name], ['span', i.text], ['i', i.use ? '가진 것 ' + l + '/' + i.cost.length : '■'.repeat(l) + '□'.repeat(i.cost.length - l)], ['em', max ? (i.use ? '가득' : '완료') : i.cost[l].toLocaleString()]]) { const n = document.createElement(t); n.textContent = x; b.append(n); }
      b.addEventListener('click', () => { if (performance.now() < openT) return; if (S.buy(i.id)) { openT = performance.now() + 250; G.audio.start(); G.audio.play('pick'); draw(); } }); return b;
    }));
  }
  S.open = f => { done = f; openT = performance.now() + 400; draw(); $('shop').classList.remove('hidden'); };
  $('shopX').addEventListener('click', () => { $('shop').classList.add('hidden'); const f = done; done = null; if (f) f(); });
})();
