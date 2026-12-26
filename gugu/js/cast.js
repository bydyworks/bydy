// 출연진과 단계 구성. 수치를 바꾸려면 여기만 고치면 된다
(() => {
  'use strict';
  const G = window.GUGU;
  // hp 체력, s 크기, shape [너비, 키, 머리, 배] 비율, v 걷기, run 달리기, cool 공격 간격, atk 공격,
  // far 공격 거리, keep 지키는 거리(0이면 끝까지 온다), wind 공격 예고 시간, pain 맞고 움찔할 확률, fresh 가까이서 끄면 나오는 맑은 공기(분노가 내려간다)
  G.TYPES = {
    n: { name: '김 대리', model: 'pigeon', hp: 70, s: 1, shape: [1, 1, 1, 0], v: 1.1, run: 4.2, score: 100, atk: 'ring', cool: 2.8, far: 20, keep: 8, wind: 0.42, pain: 1, fresh: 6 },
    r: { name: '비행청년', tip: '푸드덕 날아다니며 두 발씩 쏜다', model: 'youth', hp: 60, s: 0.96, shape: [0.84, 1.08, 1, 0], v: 1.8, run: 6.2, score: 150, atk: 'hop', cool: 3.2, far: 18, keep: 8, wind: 0.5, pain: 1, fresh: 6 },
    x: { name: '돌진 박 대리', tip: '콧김을 뿜으면 옆으로 비켜라', model: 'rush', hp: 150, s: 1.12, shape: [1.16, 1, 0.92, 0], v: 1.6, run: 5.5, score: 250, atk: 'lunge', cool: 1.2, far: 4.5, keep: 0, wind: 0.6, pain: 0.5, fresh: 12, stiff: 0.2, noRegen: true },
    b: { name: '골초 과장', tip: '연기를 세 갈래로 뿜는다', model: 'fat', hp: 190, s: 1.2, shape: [1.28, 0.96, 0.95, 0.12], v: 0.9, run: 2.2, score: 250, atk: 'fan', cool: 3, far: 20, keep: 5, wind: 0.5, pain: 0.6, fresh: 10 },
    g: { name: '가래 반장', tip: '카악~ 하면 피하거나 대걸레로 받아쳐라', model: 'phlegm', hp: 210, s: 1.22, shape: [1.18, 0.96, 1.08, 0.08], v: 0.9, run: 2.4, score: 350, atk: 'phlegm', cool: 3.8, far: 26, keep: 10, wind: 0.95, pain: 0.5, fresh: 8 },
    v: { name: '전자담배 힙스터', tip: '안개에 숨으면 푸른 불빛을 쏴라. 물에 젖으면 감전된다', model: 'vape', vape: true, hp: 150, s: 0.95, shape: [1.02, 0.97, 1.2, 0], v: 1.2, run: 3.5, score: 250, atk: 'vape', cool: 3.6, far: 16, keep: 9, wind: 0.6, pain: 1, fresh: 8, tip2: 0x4aa8ff },
    z: { name: '배터리 사장', tip: '바닥을 훑는 광선은 점프! 물을 퍼부으면 감전된다', model: 'volt', vape: true, mini: true, hp: 1000, s: 1.62, shape: [1.06, 1, 0.98, 0], v: 1.2, run: 2.6, score: 1200, atk: 'volt', cool: 2.4, far: 22, keep: 6, wind: 0.6, pain: 0.3, fresh: 26, stiff: 0.5, noRegen: true, tip2: 0x4aa8ff },
    t: { name: '꽁초 기사', tip: '주황색 동그라미에서 벗어나라', model: 'taxi', hp: 90, s: 1.06, shape: [0.86, 1.1, 0.95, 0], v: 1, run: 2.5, score: 200, atk: 'butt', cool: 3.3, far: 22, keep: 11, wind: 0.5, pain: 1, fresh: 8 },
    l: { name: '라이터 총무', tip: '동료에게 불을 붙여 준다. 먼저 잡아라', model: 'light', hp: 55, s: 0.76, shape: [1.18, 0.92, 1.28, 0.1], v: 1.6, run: 5.5, score: 300, atk: 'ring', cool: 4, far: 18, keep: 10, wind: 0.42, pain: 1, fresh: 8, helper: true },
    c: { name: '굴뚝 비둘기', tip: '앞은 단단하다. 등을 노려라', model: 'chim', hp: 235, s: 1.42, shape: [1.12, 1, 1, 0], v: 0.8, run: 1.9, score: 400, atk: 'wall', cool: 4.5, far: 18, keep: 6, wind: 0.8, pain: 0.35, fresh: 14, stiff: 0.6, back: true },
    // 흡연부스 안의 사람들. 규칙을 지키는 중이라 비둘기가 아니고, 쏘면 민원이 들어온다
    p1: { name: '흡연부스 손님', model: 'man1', legal: true, hp: 70, s: 0.95, shape: [1, 1, 1, 0], v: 1, run: 1, score: 0, atk: 'ring', cool: 9, far: 0, keep: 0, wind: 1, pain: 1, fresh: 0 },
    p2: { name: '흡연부스 손님', model: 'man2', legal: true, hp: 70, s: 1, shape: [1.06, 1, 1, 0.05], v: 1, run: 1, score: 0, atk: 'ring', cool: 9, far: 0, keep: 0, wind: 1, pain: 1, fresh: 0 },
    p3: { name: '흡연부스 손님', model: 'man3', legal: true, hp: 70, s: 1.04, shape: [0.96, 1.02, 1, 0], v: 1, run: 1, score: 0, atk: 'ring', cool: 9, far: 0, keep: 0, wind: 1, pain: 1, fresh: 0 },
    p4: { name: '흡연부스 손님', model: 'man4', legal: true, hp: 70, s: 0.93, shape: [1.06, 0.97, 1.02, 0], v: 1, run: 1, score: 0, atk: 'ring', cool: 9, far: 0, keep: 0, wind: 1, pain: 1, fresh: 0 },
    // 너구리굴 떼: 한두 방에 꺼지고 떼로 몰려온다
    d1: { name: '단골', model: 'pigeon', mob: true, hp: 95, s: 0.95, shape: [1, 1, 1, 0], v: 1.4, run: 4.4, score: 25, atk: 'ring', cool: 3.6, far: 10, keep: 3.4, wind: 0.6, pain: 1, fresh: 2 },
    d2: { name: '죽돌이', model: 'youth', mob: true, hp: 72, s: 0.92, shape: [0.88, 1.05, 1, 0], v: 1.8, run: 5.6, score: 25, atk: 'puff', cool: 1.8, far: 2.9, keep: 1.6, wind: 0.65, pain: 1, fresh: 2 },
    d3: { name: '충전맨', model: 'vape', mob: true, vape: true, hp: 115, s: 0.94, shape: [1.02, 0.97, 1.2, 0], v: 1.3, run: 4, score: 50, atk: 'puff', cool: 3, far: 2.9, keep: 1.6, wind: 0.7, pain: 1, fresh: 2.5, tip2: 0x4aa8ff },
    d4: { name: '터줏대감', model: 'fat', mob: true, hp: 420, s: 1.22, shape: [1.3, 0.96, 0.95, 0.14], v: 0.9, run: 2.6, score: 100, atk: 'fan', cool: 3.6, far: 12, keep: 3, wind: 0.6, pain: 0.5, fresh: 8 },
    boss: { name: '골초 부장', tip: '', model: 'boss', hp: 1500, s: 1.9, shape: [1.08, 1, 1, 0], v: 1.5, run: 2.6, score: 2000, atk: 'boss', cool: 2.5, far: 24, keep: 5, wind: 0.55, pain: 0.3, fresh: 40, boss: 1 },
    king: { name: '연기 대왕', tip: '', model: 'king', hp: 2450, s: 2.5, shape: [1.1, 1, 1, 0], v: 1.4, run: 3, score: 5000, atk: 'king', cool: 2.3, far: 30, keep: 6, wind: 0.6, pain: 0.2, fresh: 60, boss: 2 },
  };
  // 웨이브: '!종류'로 시작하면 그 캐릭터가 혼자 먼저 나와 소개된다
  const w = s => s.split(' ').map(q => { const [t, z] = q.split('@'); return [z, t]; });
  G.STAGES = [
    { name: '빌딩숲 점심시간', map: 'city', sky: 'day', amb: [0.52, 0.56, 0.64], sun: [1.15, 1.02, 0.8], dir: [0.45, 0.8, 0.4], fog: 0xb7c4c8, dens: 0.008, lamp: 0, neon: 0.35, glow: 0,
      waves: ['n@street n@plaza n@plaza n@top', '!r@plaza r@street n@lot n@plaza n@plaza n@street n@top', 'r@plaza r@street r@lot n@plaza n@plaza n@deck n@cafe n@street'] },
    { name: '퇴근길 지하철역', map: 'sub', sky: 'night', amb: [0.37, 0.4, 0.43], sun: [0, 0, 0], dir: [0, 1, 0], fog: 0x4e5a5c, dens: 0.012, lamp: 1, neon: 0.5, glow: 0.12,
      waves: ['!x@plaza n@street r@street n@plaza n@lot r@top n@plaza', '!b@plaza x@street n@plaza r@plaza n@lot r@alley n@street b@cafe', '!g@plaza x@street x@plaza r@top n@cafe r@plaza b@lot n@street n@plaza'] },
    { name: '회식하는 먹자골목', map: 'alley', sky: 'night', amb: [0.17, 0.17, 0.28], sun: [0.16, 0.2, 0.38], dir: [0.3, 0.8, -0.5], fog: 0x15172e, dens: 0.017, lamp: 1.5, neon: 1.7, glow: 0.4,
      waves: ['!v@plaza x@street n@plaza n@cafe n@top r@lot', '!t@top b@street v@lot x@plaza v@deck n@plaza', 'boss@plaza x@street n@lot g@top'] },
    { name: '연기에 잠긴 옥상', map: 'roof', sky: 'smog', amb: [0.4, 0.42, 0.36], sun: [0.42, 0.42, 0.3], dir: [0.2, 0.9, 0.3], fog: 0x7d8374, dens: 0.034, lamp: 0.9, neon: 1.2, glow: 0.42, strange: 1,
      waves: ['!l@plaza n@plaza n@street x@lot r@cafe g@top', '!c@plaza t@top n@street n@cafe r@lot l@deck', '!z@plaza v@street x@lot b@plaza v@cafe t@deck l@top'] },
    { name: '거대한 담배 공장', map: 'plant', sky: 'ember', amb: [0.34, 0.22, 0.2], sun: [0.8, 0.34, 0.16], dir: [-0.4, 0.5, -0.6], fog: 0x3a1614, dens: 0.024, lamp: 0.7, neon: 1.3, glow: 0.6, strange: 2,
      waves: ['x@plaza r@street r@top v@lot b@plaza n@cafe n@street', 'c@plaza l@top x@street x@plaza t@deck v@cafe g@lot', 'king@plaza l@top n@street n@lot'] },
  ];
  for (const s of G.STAGES) { s.waves = s.waves.map(w); if (location.hash === '#town') s.map = 'town'; }   // #town: 옛 동네 지도에서 도는 검사용
  // 특별 단계 너구리굴: 배열 끝에 두고 순서표로 끼워 넣는다
  G.STAGES.push({ name: '너구리굴', den: true, map: 'den', total: 100, sky: 'night', amb: [0.2, 0.19, 0.19], sun: [0, 0, 0], dir: [0, 1, 0], fog: 0x77746a, dens: 0.38, lamp: 1, neon: 1.2, glow: 0.12, waves: [[]] });
  G.ORDER = [0, 1, 2, 5, 3, 4];
  // 단계별 압박: 총소리에 깨는 거리, 눈으로 알아채는 거리, 아무도 안 덤빌 때 날아오기까지의 시간과 마릿수, 동시에 공격하는 수, 고리 피해와 속도
  G.PRESS = { wake: [18, 18, 22, 20, 22, 30], sight: [18, 18, 18, 15, 18, 30], quiet: [1, 1.2, 2.5, 2.2, 3, 9], fly: [3, 3, 2, 2, 2, 0], cap: [3, 4, 3, 3, 3, 5], dmg: [8, 7, 6, 5, 5, 5], speed: [6.5, 6.75, 7.5, 7.5, 7.5, 6], pace: [0.95, 0.9, 0.95, 0.95, 0.9, 1], spit: [3.8, 3.8, 3.6, 3.4, 3.4, 9] }; // spit: 누군가 침을 뱉는 간격(초)
  G.STORY = {
    intro: [['st1', '금연구역 표지판 바로 아래. 누군가 내 얼굴에 연기를 뿜었다.'], ['st2', '참고, 참고, 또 참았는데… 오늘은 못 참겠다.'], ['st3', '화가 폭발한 순간, 바닥이 연기로 무너졌다.'], ['st4', '눈을 떠 보니 우리 동네인데… 전부 담배 피우는 비둘기다.']],
    end: [['st5', '연기 대왕이 꺼지자 하늘이 열렸다. 오랜만에 숨을 크게 쉰다. …그런데 저 비둘기, 뭘 물고 있지?']],
    next: ['', '퇴근길 <b>지하철역</b>입니다. 급행이 지나갈 때 선로에 있으면 튕겨 나갑니다. 비둘기도 마찬가지입니다. 한 방에 안 쓰러지고 몸으로 <b>돌진</b>하는 녀석이 옵니다. 콧김을 뿜으면 옆으로 비키거나 대걸레로 쳐내세요. 침을 멀리 뱉는 <b>가래 반장</b>도 조심하세요.', '회식이 한창인 <b>먹자골목</b>입니다. 노래방과 고깃집을 가로질러 다니세요. <b>마이크</b> 앞에 서면 삐이― 소리에 주변 비둘기가 멍해집니다. <b>전자담배 힙스터</b>가 안개에 숨습니다. 푸른 불빛을 쏘면 감전됩니다. 마지막에 <b>골초 부장</b>이 기다립니다.', '부장을 껐는데 연기가 더 짙어졌습니다. <b>옥상</b>만 겨우 남았습니다. 떨어지면 분노가 찹니다. 비둘기는 물로 밀어 <b>떨어뜨리세요</b>. 불을 붙여 주는 <b>라이터 총무</b>부터 잡으세요. 끝에는 <b>배터리 사장</b>이 있습니다.', '연기는 한곳, <b>담배 공장</b>에서 나오고 있었습니다. 컨베이어가 몸을 실어 나릅니다. 가마 곁에서 <b>연기 대왕</b>이 기다립니다.', '지하에서 연기가 새어 나옵니다. 100마리가 모인 <b>너구리굴</b>입니다. 앞이 안 보이니 <b>빨간 담뱃불</b>을 보고 찾으세요. 끌수록 공기가 맑아집니다.'],
  };
})();
