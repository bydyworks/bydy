// 북극여우 친구 "솜이". 혼자 걸어도 심심하지 않게 내 펭귄 곁을 따라 걷고, 가끔 말을 건다.
// 솜이는 나에게만 보이는 내 친구다 (다른 펭귄에게는 보이지 않는다). 들판의 북극여우와 달리 빨간 목도리를 둘렀다.
// - 걸으면 왼쪽 곁에서 종종걸음으로 따라오고, 멀어지면 뛰어서 따라잡는다. 서 있으면 곁에 앉아 나를 쳐다본다.
// - 길이 막혀 너무 멀어지면 눈가루와 함께 퐁 하고 곁에 나타난다. 이글루에 들어가면 문 앞에 앉아 기다린다.
// - 말: 들어올 때 인사, 내가 무엇을 하면 한마디 (눈 천사, 배 썰매, 낚시…), 그리고 가끔 혼잣말 (곁에 있는 곳·시각·날씨에 맞춰).
//   다른 펭귄이 가까이 있으면 혼잣말은 줄인다. 톡 누르면 꼬리를 흔들며 대답한다.
import * as THREE from 'three';
import { build, pose, COATS, PAW_LIFE_MS } from './fox.js';

export const PAL_NAME = '솜이';
const SIDE = 0.95, BACK = 0.35;      // 걸을 때 따라오는 자리: 펭귄의 왼쪽으로 이만큼, 뒤로 이만큼 (카메라와 펭귄 사이를 가리지 않게 거의 옆)
const NEAR = 2.6;                    // 서 있을 때는 이만큼 안에 있으면 그 자리에 앉는다
const TROT = 1.9, RUN = 5.2;         // 종종걸음과 뛰기의 빠르기 (단위/초). 펭귄은 1.25로 걷는다
const POOF = 16;                     // 이만큼 멀어진 채 막히면 퐁 하고 곁에 나타난다
const STRIDE = 0.5, PAW_STEP = 0.3;
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** 솜이가 하는 말. 같은 말이 연달아 나오지 않게 고른다 */
export const LINES = {
  first: ['안녕! 나는 북극여우 솜이야. 오늘 같이 걸어도 돼?'],
  hello: ['또 왔구나! 기다리고 있었어', '왔다! 오늘은 어디 갈까?', '헤헤, 보고 싶었어!', '안녕! 오늘도 같이 걷자'],
  morning: ['좋은 아침! 눈이 반짝반짝해', '아침 공기가 차갑고 상쾌해!'],
  noon: ['햇살이 따뜻하다~ 눈이 반짝여', '오늘 눈은 폭신폭신해'],
  evening: ['해가 지고 있어. 하늘이 분홍색이야', '곧 트리에 불이 켜질 거야!'],
  night: ['밤이다! 트리 불빛 보러 갈래?', '별이 정말 많다…', '밤에는 눈이 파랗게 보여'],
  walk: ['뽀드득 뽀드득~ 이 소리 좋다', '발이 시려도 너랑 걸으니까 좋아', '킁킁, 눈 냄새가 나', '저기엔 뭐가 있을까? 가 보자!', '천천히 걸어도 돼. 나도 천천히 갈게', '내 발자국 작고 예쁘지?', '꼬리가 복슬복슬해서 하나도 안 추워', '같이 걸으니까 하나도 안 심심해!'],
  still: ['쉬는 거야? 나도 앉을래', '가만히 있으면 눈사람 된다~ 헤헤', '하늘 봐, 눈송이가 춤춰', '여기 경치 좋다…'],
  storm: ['눈보라야! 나한테 꼭 붙어 있어', '앞이 하얘! 길 잃지 마~'],
  calm: ['눈보라 끝! 눈밭이 새하얘졌어', '와, 발자국이 다 덮였다. 새 눈이야!'],
  tree: ['트리 정말 크다! 꼭대기 별 보여?', '트리 밑에 선물이 있을지도 몰라!'],
  igloo: ['이글루 안은 따뜻하대', '눈으로 만든 집이라니, 신기하다'],
  pond: ['얼음 밑에 물고기가 있대. 나도 빙어 좋아해!', '얼음 위는 미끄러워! 조심조심'],
  hill: ['저 언덕 슬라이딩 재밌겠다!', '언덕 위에서 보면 들판이 다 보여'],
  canal: ['운하 물이 반짝반짝해. 빠지면 안 돼~', '가스등이 줄지어 서 있어. 예쁘다'],
  clock: ['증기시계 노래 들어 봤어? 뿌우~', '15분마다 노래한대!'],
  glass: ['유리 구슬 만들면 나도 보여 줘!', '공방 창이 반짝반짝해'],
  rail: ['옛날엔 여기로 기차가 다녔대', '철길에 눈이 소복소복 쌓였어'],
  shop: ['오르골 소리 좋다…', '음악이 들려! 딩동댕~'],
  fire: ['모닥불 따뜻해… 마시멜로 냄새!', '불 앞에 앉으면 졸려…'],
  angel: ['우와, 눈 천사다! 날개 예쁘다', '나도 해 볼래! …난 날개가 없네 헤헤'],
  slide: ['쌩~ 기다려! 같이 가!', '우와, 빠르다!'],
  flap: ['파닥파닥! 날 수 있을 것 같아?', '헤헤, 귀여워'],
  snowman: ['앗, 눈사람이 됐다! 털어 줄까?', '진짜 눈사람인 줄 알았어!'],
  fish: ['쉿… 물고기 놀라지 않게', '나도 옆에서 볼게'],
  catch: ['잡았다!! 대단해!', '오오, 나도 한 입만…?', '우와, 낚시 왕이다!'],
  junk: ['헤헤, 그건 물고기가 아니잖아~', '보물일지도 몰라!'],
  gift: ['선물이다! 정말 잘 어울려', '와, 멋지다! 나도 하나 갖고 싶어'],
  flake: ['반짝이는 눈송이다! 소원 빌자'],
  aurora: ['오로라다…! 하늘이 춤춘다', '초록빛 하늘… 꿈 같아'],
  santa: ['산타 할아버지다! 착한 일 했지?'],
  lantern: ['등불 예쁘다… 따뜻해 보여', '불빛이 하나 더 늘었어!'],
  bead: ['반짝반짝! 나도 하나 갖고 싶다'],
  clocksing: ['뿌우~ 시계가 노래한다!'],
  inside: ['나는 밖에서 기다릴게!', '다녀와! 문 앞에 있을게'],      // (문으로 들어가기 직전에 한다: 들어간 뒤에는 솜이가 보이지 않는다)
  outside: ['왔다! 안은 따뜻했어?', '기다렸어! 또 가자'],
  wave: ['나도 안녕~!', '안녕! 반가워~'],
  friend: ['친구가 왔다! 같이 인사하자', '다른 펭귄이다! 반가워~'],
  roast: ['마시멜로 노릇노릇… 나도 하나!'],
  tap: ['응? 불렀어?', '헤헤, 간지러워', '나 여기 있어!', '꼬리는 만지면 안 돼~ 헤헤', '오늘 정말 재밌다!', '너랑 걷는 게 제일 좋아'],
  poof: ['헥헥… 따라왔다!', '여기 있었구나! 찾았다'],
};
/** 말마다 다시 말하기까지 기다리는 시간 (초). 없으면 20초 */
const AGAIN = { tap: 0, catch: 4, junk: 4, wave: 6, poof: 30, first: 0, hello: 0, inside: 0, outside: 0 };

/** 목도리: 빨간 고리와 늘어진 끝자락 */
function addScarf(root) {
  const mat = new THREE.MeshStandardMaterial({ color: '#d8423a', roughness: 0.85 });
  const u = root.userData, scarf = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 10, 22), mat);
  ring.rotation.x = Math.PI / 2 - 0.5; scarf.add(ring);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.17, 0.035), mat);
  tail.position.set(0.09, -0.07, 0.1); tail.rotation.set(0.25, 0, 0.3); scarf.add(tail);
  scarf.position.set(0, 0.5, 0.25);
  scarf.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  u.body.add(scarf);
  return scarf;
}

/**
 * @param {THREE.Scene} scene
 * @param {object} o
 * @param {(x: number, z: number) => {x: number, z: number}} o.confine 걸을 수 있는 자리로 밀어낸다 (들판 끝, 나무, 물, 이글루…)
 * @param {(x: number, z: number) => number} o.heightAt 그 자리의 땅 높이 (언덕)
 * @param {{ addPaw: Function }} o.tracks
 * @param {(x: number, z: number) => boolean} o.skipPaw 발자국이 남지 않는 자리
 * @param {(x: number, z: number) => void} o.puff 퐁 하고 나타날 때의 눈가루
 * @param {() => void} o.yip 대답할 때의 작은 소리
 * @param {HTMLElement} o.bubble 말풍선 (안에 span 과 small)
 */
export function createPal(scene, { confine, canWalk = () => true, heightAt = () => 0, tracks, skipPaw = () => false, puff = () => {}, yip = () => {}, bubble }) {
  const root = build(COATS.arctic);
  root.scale.setScalar(0.8);      // 들판의 여우보다 조금 작고 동글동글
  addScarf(root);
  root.visible = false;
  scene.add(root);
  const text = bubble.querySelector('span');
  const s = { x: 0, z: 0, yaw: 0, move: 0, sit: 0, phase: 0, look: 0, speed: 0, resting: true };
  let on = false, coming = true, away = false, hush = false, time = 0, headYaw = 0, still = 0, stuck = 0, pawDist = 0, pawSide = 1, hop = 0, wag = 0;
  let sayUntil = 0, sayAt = -Infinity, nextChat = 25, last = {}, lastLine = '', said = 0, poofs = 0, taps = 0;
  const head = new THREE.Vector3();

  function pick(kind) {
    const list = LINES[kind]; if (!list) return null;
    const choices = list.length > 1 ? list.filter((l) => l !== lastLine) : list;
    return choices[Math.floor(Math.random() * choices.length)];
  }
  /** 말풍선에 한마디. force 가 아니면 다른 말이 떠 있거나 그 말을 얼마 전에 했으면 하지 않는다. 했으면 true */
  function say(kind, { force = false, ms = 3600 } = {}) {
    if (!on) return false;
    if (!force && (away || hush || time < sayUntil || time - sayAt < 4)) return false;      // (이글루 안에 있거나 창이 떠 있어 말풍선이 안 보일 때는 말하지 않는다)
    if (!force && time - (last[kind] ?? -Infinity) < (AGAIN[kind] ?? 20)) return false;
    const line = pick(kind); if (!line) return false;
    last[kind] = time; lastLine = line; sayAt = time; sayUntil = time + ms / 1000; said++;
    text.textContent = line;
    bubble.dataset.kind = kind;
    nextChat = Math.max(nextChat, time + 30);      // 말한 뒤 한동안은 혼잣말을 하지 않는다
    return true;
  }
  /** 퐁: 펭귄 곁(뒤쪽)에 나타난다 */
  function appear(me, quiet) {
    const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw), p = confine(me.x - fx * 1.6 + fz * SIDE, me.z - fz * 1.6 - fx * SIDE);      // 왼쪽 조금 뒤
    s.x = p.x; s.z = p.z; s.yaw = Math.atan2(me.x - s.x, me.z - s.z); s.sit = 0; stuck = 0; coming = true;
    if (!quiet) { puff(s.x, s.z); poofs++; }
  }

  return {
    root,
    get state() { return s; }, get on() { return on; }, get said() { return said; }, get poofs() { return poofs; }, get taps() { return taps; },
    get line() { return time < sayUntil ? text.textContent : ''; }, get kind() { return time < sayUntil ? bubble.dataset.kind : ''; },
    get talking() { return time < sayUntil; },
    say,
    /** 들어올 때: 뒤에서 달려와 인사한다 */
    start(me, firstVisit, hour) {
      on = true; root.visible = true;
      const from = me.yaw + 0.45, p = confine(me.x + Math.sin(from) * 6, me.z + Math.cos(from) * 6);      // 왼쪽 앞에서 달려온다 (화면에 보이게)
      s.x = p.x; s.z = p.z; s.yaw = Math.atan2(me.x - s.x, me.z - s.z); coming = true;
      time = Math.max(time, 1); nextChat = time + 40;
      const tod = hour < 5 || hour >= 20 ? 'night' : hour < 11 ? 'morning' : hour < 17 ? 'noon' : 'evening';
      setTimeout(() => {
        say(firstVisit ? 'first' : 'hello', { force: true, ms: 4200 }); yip(); hop = 0.5;
        if (!firstVisit) setTimeout(() => say(tod), 4700);      // (다른 말을 하고 있으면 하지 않는다)
      }, 1400);
    },
    /** 톡 눌렀을 때: 꼬리를 흔들고 폴짝, 대답 */
    tap() { if (!on) return; taps++; wag = 2.4; hop = 0.5; yip(); say('tap', { force: true, ms: 2600 }); },
    /** 내가 인사하면 따라 인사한다 */
    wave() { if (!on) return; wag = 2; say('wave'); },
    /** 무슨 일이 있을 때의 한마디 (LINES 의 이름) */
    hear(kind, force = false) { if (!on) return false; const ok = say(kind, { force }); if (ok && ['catch', 'gift', 'flake', 'aurora', 'santa', 'bead'].includes(kind)) { hop = 0.5; wag = 2; yip(); } return ok; },
    /** 점검용: 혼잣말을 곧바로 */
    chatNow() { nextChat = time; sayUntil = 0; sayAt = -Infinity; },
    /**
     * @param {number} dt 흐른 시간(초)
     * @param {object} me 내 펭귄 ({ x, z, yaw, inside, ... })
     * @param {object} c 지금의 형편: { moving, busy(이글루 안 등 따라갈 수 없음), crowd(다른 펭귄이 곁에 있음), place(곁에 있는 곳 이름), tod, storm, quiet(말풍선을 감출 때) }
     * @param {THREE.Camera} camera
     */
    update(dt, me, c, camera) {
      time += dt; away = !!c.busy; hush = !!c.quiet;
      if (!on) { bubble.classList.remove('show'); return; }
      // ---- 어디로 갈까 ----
      const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
      let tx, tz;
      const dMe = Math.hypot(me.x - s.x, me.z - s.z);
      if (c.busy) { tx = s.x; tz = s.z; }                                          // 이글루 안: 그 자리(문 앞)에서 기다린다
      else if (c.moving || coming || dMe > NEAR + 0.8) {                         // 걷는 중이거나 멀면: 왼쪽 곁으로
        tx = me.x + fz * SIDE - fx * BACK; tz = me.z - fx * SIDE - fz * BACK;      // (펭귄이 보는 쪽 (fx, fz) 의 왼쪽은 (fz, -fx): 오른쪽에는 행동 단추가 있다)
        coming = !c.moving && Math.hypot(tx - s.x, tz - s.z) > 0.3;             // (서 있는 나에게 다가올 때는 곁에 닿을 때까지 온다)
      }
      else if (dMe < 0.85) { const k = 0.95 / (dMe || 1); tx = me.x + (s.x - me.x) * k; tz = me.z + (s.z - me.z) * k; }   // 너무 붙으면 살짝 비켜선다
      else { tx = s.x; tz = s.z; }                                               // 곁에 있으면 그 자리
      const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz);
      // ---- 걷기·뛰기 ----
      let want = d < 0.12 ? 0 : clamp(d * 1.6 + 0.4, 0, d > 3.5 ? RUN : TROT);
      s.speed += (want - s.speed) * (1 - Math.exp(-dt * 6));
      let moved = 0;
      if (s.speed > 0.02 && d > 0.01) {
        const step = Math.min(d, s.speed * dt), nx = s.x + dx / d * step, nz = s.z + dz / d * step;
        let p = confine(nx, nz);
        if (!canWalk(s.x, s.z, p.x, p.z)) p = canWalk(s.x, s.z, p.x, s.z) ? { x: p.x, z: s.z } : canWalk(s.x, s.z, s.x, p.z) ? { x: s.x, z: p.z } : { x: s.x, z: s.z };      // 언덕 비탈은 계단으로만 (펭귄과 같다)
        moved = Math.hypot(p.x - s.x, p.z - s.z);
        s.x = p.x; s.z = p.z;
        if (step > 0.002) s.yaw += clamp(angleDiff(Math.atan2(dx, dz), s.yaw), -8 * dt, 8 * dt);
        stuck = moved < step * 0.3 && d > 1.5 ? stuck + dt : Math.max(0, stuck - dt);
      } else { s.speed = Math.min(s.speed, 0.02); stuck = 0; }
      if (!c.busy && (dMe > 40 || (dMe > POOF && stuck > 1.2) || (stuck > 3 && dMe > 5))) { appear(me); say('poof', { force: false }); }
      // ---- 자세 ----
      s.move = clamp(moved / Math.max(dt, 1e-4) / TROT, 0, 1.25);
      s.phase = (s.phase + moved / STRIDE) % 1;
      still = s.move < 0.05 ? still + dt : 0;
      s.sit += ((still > 1.6 ? 1 : 0) - s.sit) * (1 - Math.exp(-dt * 4));
      s.resting = still > 0.5;
      if (still > 0.4 && !c.busy) s.yaw += clamp(angleDiff(Math.atan2(me.x - s.x, me.z - s.z), s.yaw), -2.5 * dt, 2.5 * dt);      // 서 있으면 나를 향해 돈다
      const toMe = clamp(angleDiff(Math.atan2(me.x - s.x, me.z - s.z), s.yaw), -1.2, 1.2);
      const lookWant = time < sayUntil || still > 0.4 ? toMe : Math.sin(time * 0.4) * 0.35;
      headYaw += (lookWant - headYaw) * (1 - Math.exp(-dt * 5));
      const gy = heightAt(s.x, s.z);
      root.position.set(s.x, gy, s.z);
      root.rotation.y = s.yaw;
      pose(root, s, headYaw, time);
      wag = Math.max(0, wag - dt); hop = Math.max(0, hop - dt);
      if (wag > 0 || time < sayUntil) { const g = wag > 0 ? Math.min(1, wag / 0.4) : 0.5; root.userData.tail.rotation.y += Math.sin(time * 15) * 0.5 * g; }
      if (hop > 0) root.position.y = gy + Math.sin(Math.PI * (1 - hop / 0.5)) * 0.18;
      // ---- 발자국 ----
      pawDist += moved;
      while (pawDist >= PAW_STEP) {
        pawDist -= PAW_STEP; pawSide = -pawSide;
        const px = s.x + Math.cos(s.yaw) * 0.05 * pawSide, pz = s.z - Math.sin(s.yaw) * 0.05 * pawSide;
        if (!skipPaw(px, pz) && gy < 0.01) tracks.addPaw(px, pz, s.yaw, c.now, PAW_LIFE_MS, true);
      }
      // ---- 혼잣말 ----
      if (time >= nextChat) {
        nextChat = time + (c.crowd ? 140 : 38) + Math.random() * 30;      // 다른 펭귄이 곁에 있으면 덜 말한다
        if (!c.busy && !c.quiet) {
          const kinds = [];
          if (c.storm) kinds.push('storm');
          if (c.place) kinds.push(c.place, c.place);
          else if (c.tod === 'night') kinds.push('night');
          kinds.push(c.moving ? 'walk' : 'still', c.moving ? 'walk' : 'still');
          say(kinds[Math.floor(Math.random() * kinds.length)]);
        }
      }
      // ---- 말풍선: 솜이 머리 위 ----
      let show = time < sayUntil && !c.quiet;
      if (show) {
        head.set(s.x, gy + 0.95, s.z).project(camera);
        show = head.z < 1 && Math.abs(head.x) < 1.05 && Math.abs(head.y) < 1.05;
        if (show) {
          const half = bubble.offsetWidth / 2 + 8;
          bubble.style.left = clamp((head.x + 1) / 2 * innerWidth, half, innerWidth - half) + 'px';
          bubble.style.top = Math.max(70, (1 - head.y) / 2 * innerHeight) + 'px';
        }
      }
      if (bubble.classList.contains('show') !== show) bubble.classList.toggle('show', show);
    },
  };
}
