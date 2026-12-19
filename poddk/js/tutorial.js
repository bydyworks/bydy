// 처음 온 펭귄의 길잡이: "눈밭 도장판".
// 처음 들어오면 "가볍게 하나씩 다 해 볼까요?" 하고 묻고, 좋다고 하면 왼쪽 위의 작은 카드가 놀이를 하나씩 알려 준다.
//   · 읽고 넘기는 것이 아니라 해 보면 넘어간다: 걸으면, 썰매를 타면, 낚싯대를 드리우면 도장이 쾅 찍힌다.
//   · 멀리 있는 놀이는 펭귄 앞에 그쪽을 가리키는 화살표가 뜨고, 그 자리 가까이 가면 무엇을 하는지 알려 준다.
//     걷기 힘들면 [데려다 줄게요] 로 그 앞까지 데려다 준다 (화면이 잠깐 어두워졌다 밝아진다).
//   · 선물 상자 칸에서는 산타 할아버지가 썰매를 타고 날아와 바로 앞에 선물을 떨어뜨려 준다.
//   · 언제든 [다음 ›] 으로 건너뛰고, ✕ 로 그만둘 수 있다. 첫 화면의 [길잡이 다시 하기] 로 처음부터 다시 할 수 있다.
//   · 카드에 없어도 그 놀이를 하면 도장이 찍힌다. 다 모으면 산타 모자를 선물로 준다.
// 해 본 것은 이 기기에 적어 두어서 나갔다 들어와도 이어서 한다 (점검 중에는 적지 않는다).

const KEY = 'poddk.tut.v1';

/**
 * 도장판의 칸들. key: 그 놀이를 했을 때 main.js 가 알려 주는 이름 (tut.on(key)).
 * say: 할 일 (글 또는 글을 돌려주는 함수). btn: 눌러야 할 단추 (두근거리게 한다).
 * at: 가야 할 자리 { x, z, d(거리), near(가까이 왔나), arrow(화살표를 띄울까) } 를 돌려준다 (없으면 그 자리에서 할 수 있는 놀이).
 * where: 장소 칸이면 그 장소 ("소원판으로"): 멀리 있을 때는 할 일 대신 "화살표를 따라 ~ 가 봐요" 를 보인다.
 * go: [데려다 줄게요] 로 데려다 줄 자리 { x, z, yaw }. enter: 그 칸이 되었을 때 (false 를 돌려주면 다음 박자에 다시 해 본다).
 * skip: 지금은 할 수 없으면 true (예: 크리스마스 철이 아니면 선물 상자)
 */
export function makeSteps(p) {
  return [
    { key: 'walk', icon: '🐾', title: '걸어 보기', say: p.coarse ? '화면 왼쪽을 밀면 걸어요. 뽀드득 발자국이 남아요' : '방향키로 걸어요. 뽀드득 발자국이 남아요', coach: 'walk' },
    { key: 'look', icon: '👀', title: '둘러보기', say: p.coarse ? '화면 오른쪽을 끌어 둘러봐요. 두 손가락으로 가까이·멀리' : '마우스로 끌어 둘러봐요. 휠로 가까이·멀리', coach: 'look' },
    { key: 'slide', icon: '🛷', title: '배 썰매', say: '아래 썰매 단추를 눌러 배로 쭉 미끄러져요', btn: '#slide' },
    { key: 'angel', icon: '😇', title: '눈 천사', say: '천사 단추를 누르면 벌러덩 누워 눈 천사를 그려요', btn: '#angel' },
    { key: 'flap', icon: '🪽', title: '파닥파닥', say: '날개 단추로 파닥파닥! 쌓인 눈도 털려요', btn: '#flap' },
    { key: 'flake', icon: '❄️', title: '특별한 눈송이', say: '앞에 반짝이는 눈송이가 내려왔어요. 걸어가서 주워요', enter: p.dropFlake },
    { key: 'snowman', icon: '⛄', title: '눈사람 만들기', say: '⛄ 단추를 누르고 걸으면 눈덩이가 커져요. 크게 굴려 봐요', btn: '#act' },
    { key: 'gift', icon: '🎁', title: '선물 상자 열기', say: p.giftSay, enter: p.callSanta, at: p.atGift, skip: () => !p.xmasOn() },
    { key: 'wish', icon: '🎄', title: '소원판', where: '소원판으로', say: '소원판 앞이에요! 단추를 눌러 다른 펭귄들의 소원을 봐요', btn: '#act', at: p.atWish, go: p.toWish },
    { key: 'mail', icon: '💌', title: '엽서 보내기', where: '빨간 우체통으로', say: '우체통 앞이에요! 단추를 눌러 친구에게 같이 걷자고 엽서를 써요', btn: '#act', at: p.atMail, go: p.toMail },
    { key: 'fish', icon: '🎣', title: '얼음 낚시', where: '얼음 구멍으로', say: '구멍 앞에서 🎣 단추! 찌가 쑥 들어가면 한 번 더 눌러요', btn: '#act', at: p.atHole, go: p.toHole },
    { key: 'wave', icon: '👋', title: '인사하기', where: '아기 물개에게', say: '아기 물개 곁이에요! 👋 단추로 인사해요. 친구 펭귄에게도 돼요', btn: '#social', at: p.atSeal, go: p.toSeal },
    { key: 'igloo', icon: '🏠', title: '이글루 놀러 가기', where: '이글루 문 앞으로', say: '이글루 문 앞이에요! 단추를 누르면 눈집 안으로 들어가요', btn: '#act', at: p.atIgloo, go: p.toIgloo },
    { key: 'roast', icon: '🔥', title: '마시멜로 굽기', where: '모닥불로', say: '그루터기에 다가가 🔥 단추로 앉아서 마시멜로를 구워요', btn: '#act', at: p.atFire, go: p.toFire },
    { key: 'hill', icon: '⛰️', title: '언덕 슬라이딩', where: '언덕 계단으로', say: p.hillSay, at: p.atHill, go: p.toHill },
    { key: 'race', icon: '🏁', title: '썰매 경주', where: '썰매 경주 출발선으로', say: '출발선이에요! 썰매 단추로 얼마나 멀리 가나 재 봐요', btn: '#slide', at: p.atLane, go: p.toLane },
  ];
}

/**
 * @param {object} o
 * @param {(sel: string) => HTMLElement} o.$
 * @param {object[]} o.steps makeSteps() 의 칸들
 * @param {boolean} o.remember 이 기기에 적어 둘까 (점검 중에는 false)
 * @param {() => boolean} o.hold 지금은 카드를 접어 둘 때인가 (창이 떠 있거나 이글루 안 등)
 * @param {() => boolean} o.canGo 데려다 줄 수 있나 (이글루 밖에서 아무것도 하지 않을 때)
 * @param {(x: number, z: number, yaw: number) => void} o.go 데려다 주기
 * @param {() => void} o.ding 도장 소리
 * @param {() => void} o.reward 다 모았을 때
 */
export function createTutorial({ $, steps, remember, hold, canGo, go, ding, reward, onStamp = () => {}, onOff = () => {} }) {
  const card = $('#tut');
  let saved = {};
  if (remember) { try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { saved = {}; } }
  const st = { state: saved.state || 'new', stamped: saved.stamped || {}, skipped: saved.skipped || {}, rewarded: saved.rewarded || 0 };      // state: new(아직 묻지 않음) | ask | on | off(그만둠) | done
  const save = () => { if (!remember) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* 저장소가 막혀 있으면 이번 방문 동안만 */ } };
  let cur = null, cheer = 0, lit = null, entered = null, coachOn = null;
  let place = null, near = true, shownSay = '', target = null;      // place: 지금 칸의 가야 할 자리 (at())
  const sayOf = (s) => (typeof s.say === 'function' ? s.say() : s.say) || '';
  /** 지금 칸의 글: 장소 칸인데 아직 멀면 화살표를 따라가라고 한다 */
  function sayNow() {
    if (!cur) return '';
    if (cur.where && place && !place.near) return `🧭 화살표를 따라 ${cur.where} 가 봐요 · ${Math.max(1, Math.round(place.d))}m`;
    return sayOf(cur);
  }
  const far = () => !!(cur && cur.where && place && !place.near);
  const looked = { px: 0 };

  const current = () => steps.find((s) => !st.stamped[s.key] && !st.skipped[s.key] && !(s.skip && s.skip())) || null;
  const count = () => steps.filter((s) => st.stamped[s.key]).length;

  function light(sel) {
    if (lit === sel) return;
    if (lit) $(lit)?.classList.remove('tut-ping');
    lit = sel; if (lit) $(lit)?.classList.add('tut-ping');
  }
  function coach(kind) {
    if (coachOn === kind) return;
    document.body.classList.toggle('coach-walk', kind === 'walk');
    document.body.classList.toggle('coach-look', kind === 'look');
    coachOn = kind;
  }
  function stamps() {
    const box = card.querySelector('.tut-stamps'); box.innerHTML = '';
    for (const s of steps) {
      const i = document.createElement('i');
      i.textContent = s.icon; i.title = s.title;
      if (st.stamped[s.key]) i.className = 'on'; else if (s === cur) i.className = 'now';
      box.append(i);
    }
  }
  function draw() {
    const head = card.querySelector('.tut-title'), say = card.querySelector('.tut-say');
    const goBtn = card.querySelector('.tut-go'), skipBtn = card.querySelector('.tut-skip'), yes = card.querySelector('.tut-yes'), no = card.querySelector('.tut-no');
    card.dataset.mode = st.state === 'ask' ? 'ask' : cheer ? 'cheer' : st.state === 'done' ? 'done' : far() ? 'far' : 'step';
    card.querySelector('.tut-count').textContent = st.state === 'ask' ? '' : `${count()}/${steps.length}`;
    goBtn.hidden = skipBtn.hidden = yes.hidden = no.hidden = true;
    if (st.state === 'ask') {
      head.textContent = '🐧 처음 왔어요?';
      say.textContent = '놀거리가 많아요! 눈밭 도장판을 들고 하나씩 가볍게 해 볼까요?';
      yes.hidden = no.hidden = false; yes.textContent = '좋아요'; no.textContent = '괜찮아요';
    } else if (st.state === 'done') {
      head.textContent = st.rewarded ? '🎉 도장판 완성!' : '🎉 한 바퀴 다 돌았어요!';
      say.textContent = st.rewarded ? '선물로 산타 모자를 드려요 (오른쪽 위 옷장). 친구 곁에서는 👋 인사와 ❄️ 눈덩이도 돼요'
        : '건너뛴 칸도 해 보면 도장이 찍혀요. 다 모으면 산타 모자를 드려요!';
      yes.hidden = false; yes.textContent = '마음껏 놀기';
    } else if (cheer) {
      head.textContent = '✨ 잘했어요!';
      say.textContent = cur ? `${cur.icon} ${cur.title} 도장 쾅!` : '';
    } else if (cur) {
      head.textContent = `${cur.icon} ${cur.title}`;
      say.textContent = shownSay = sayNow();
      goBtn.hidden = !cur.go || !far(); goBtn.disabled = !canGo();      // (가까이 왔으면 데려다 줄 필요가 없다)
      skipBtn.hidden = false;
    }
    stamps();
    if (!card.hidden) document.documentElement.style.setProperty('--tut-h', card.offsetHeight + 'px');      // (새 놀이 쪽지와 알림을 카드 아래로)
  }
  function show(on) { card.hidden = !on; document.body.classList.toggle('tut-on', on); if (on) document.documentElement.style.setProperty('--tut-h', card.offsetHeight + 'px'); }
  function enter(s) {
    cur = s; entered = s;
    place = s && s.at ? s.at() : null; near = !place || place.near;
    if (s && s.enter && s.enter() === false) entered = null;      // (지금은 할 수 없다: 다음 박자에 다시)
  }
  /** 다 모았나 (지금 할 수 없는 칸은 빼고) */
  const full = () => steps.every((s) => st.stamped[s.key] || (s.skip && s.skip()));
  function finish() {
    st.state = 'done'; cur = null; light(null); coach(null);
    if (full() && !st.rewarded) { st.rewarded = 1; reward(false); }
    save(); draw();
  }
  function next() {
    const s = current();
    if (!s) { finish(); return; }
    enter(s); draw();
  }

  card.querySelector('.tut-yes').addEventListener('click', () => {
    if (st.state === 'ask') { st.state = 'on'; save(); next(); return; }
    if (st.state === 'done') { st.state = 'off'; save(); show(false); }      // (다 모은 뒤: 카드를 접는다)
  });
  const quit = () => { const was = st.state; st.state = 'off'; save(); show(false); light(null); coach(null); if (was === 'ask' || was === 'on') onOff(); };
  card.querySelector('.tut-no').addEventListener('click', quit);
  card.querySelector('.tut-x').addEventListener('click', quit);
  // 누른 단추에 초점이 남으면 스페이스(배 썰매)가 그 단추를 다시 누르게 된다: 누르자마자 초점을 놓는다
  card.addEventListener('click', (e) => { if (e.target.closest('button')) e.target.closest('button').blur(); });
  card.querySelector('.tut-skip').addEventListener('click', () => { if (!cur) return; st.skipped[cur.key] = 1; save(); next(); });
  card.querySelector('.tut-go').addEventListener('click', () => {
    if (!cur || !cur.go || !canGo()) return;
    const at = cur.go(); if (!at) return;
    go(at.x, at.z, at.yaw);
  });

  return {
    /** 지금 카드가 떠서 길잡이를 하고 있나 (다른 알림을 쉬게 한다) */
    get active() { return st.state === 'ask' || st.state === 'on'; },
    get state() { return st.state; },
    get step() { return cur ? cur.key : null; },
    /** 화살표가 가리킬 자리 { x, z } (없으면 null) */
    get target() { return target; },
    /** 지금 칸의 장소에 가까이 왔나 (장소 칸이 아니면 true) */
    get near() { return near; },
    get stamped() { return Object.keys(st.stamped).filter((k) => st.stamped[k]); },
    /** 다시 해 본 적이 있나 (첫 화면의 [다시 하기] 를 보일까) */
    get seen() { return st.state !== 'new'; },
    /** 들어온 직후: 처음이면 묻고, 하던 중이면 이어서 */
    start(force = false) {
      if (force) { st.state = 'on'; st.stamped = {}; st.skipped = {}; save(); next(); show(true); return; }      // (다시 하기: 도장판을 비우고 처음부터. 받은 선물은 그대로)
      if (st.state === 'new') { st.state = 'ask'; save(); draw(); show(true); return; }
      if (st.state === 'ask') { draw(); show(true); return; }
      if (st.state === 'on') { next(); show(true); }
    },
    /** 놀이를 했다: 도장판에 있으면 도장을 찍는다 */
    on(key) {
      if (!steps.some((s) => s.key === key) || st.stamped[key]) return;
      st.stamped[key] = 1; delete st.skipped[key]; onStamp(key);
      if (st.state !== 'on' && st.state !== 'ask' && full() && !st.rewarded) { st.rewarded = 1; reward(true); }      // (길잡이를 마친 뒤에 나머지 칸을 채웠다)
      save();
      if (st.state !== 'on') return;
      ding();
      if (cur && cur.key === key) { cheer = 1.1; draw(); }
      else { stamps(); card.querySelector('.tut-count').textContent = `${count()}/${steps.length}`; }
    },
    /** 둘러본 양(px): 둘러보기 칸 */
    note(moved, look) { if (st.state === 'on' && cur && cur.key === 'look') { looked.px += look; if (looked.px > 80) this.on('look'); } },
    /** 매 프레임 */
    update(dt) {
      target = null;
      if (st.state !== 'on' && st.state !== 'ask' && st.state !== 'done') return;
      if (card.hidden && st.state !== 'done') return;
      const h = hold();
      card.classList.toggle('held', h);
      if (cheer > 0) { cheer -= dt; if (cheer <= 0) { cheer = 0; next(); } }
      if (st.state === 'on' && cur && !cheer) {
        if (cur.skip && cur.skip()) { next(); return; }
        place = cur.at ? cur.at() : null;
        const n = !place || place.near;
        if (n !== near) { near = n; draw(); }                                   // 장소에 막 다다랐거나 멀어졌다: 카드를 다시 그린다
        else { const t = sayNow(); if (t !== shownSay) card.querySelector('.tut-say').textContent = shownSay = t; }      // (남은 거리, 산타가 왔나 등)
        const goBtn = card.querySelector('.tut-go'); if (cur.go && goBtn.disabled === canGo()) goBtn.disabled = !canGo();
      }
      const step = st.state === 'on' && !cheer && !h ? cur : null;
      light(step && step.btn && (!step.where || near) ? step.btn : null);      // (장소 칸의 단추는 그 자리에 다다라야 두근거린다)
      coach(step && step.coach ? step.coach : null);
      target = step && place && place.arrow ? place : null;
      if (entered !== cur) enter(cur);
    },
  };
}
