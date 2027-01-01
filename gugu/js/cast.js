// 출연진과 단계 구성. 수치를 바꾸려면 여기만 고치면 된다
(() => {
  'use strict';
  const G = window.GUGU;
  // hp 체력, s 크기, shape [너비, 키, 머리, 배] 비율, v 걷기, run 달리기, cool 공격 간격, atk 공격,
  // far 공격 거리, keep 지키는 거리(0이면 끝까지 온다), wind 공격 예고 시간, pain 맞고 움찔할 확률
  G.TYPES = {
    n: { name: '김 대리', model: 'pigeon', hp: 70, s: 1, shape: [1, 1, 1, 0], v: 1.1, run: 4.2, atk: 'ring', cool: 2.8, far: 20, keep: 8, wind: 0.42, pain: 1 },
    r: { name: '비행청년', tip: '푸드덕 날아다니며 두 발씩 쏜다', model: 'youth', hp: 60, s: 0.96, shape: [0.84, 1.08, 1, 0], v: 1.8, run: 6.2, atk: 'hop', cool: 3.2, far: 18, keep: 8, wind: 0.5, pain: 1 },
    // 학교 뒤편에서 비행청년 대신 나온다: 싸우는 법은 같고, 청소년으로 보이지 않게 이름과 모습만 어른이다
    w: { name: '당직 경비원', tip: '푸드덕 날아다니며 두 발씩 쏜다', model: 'chief', hp: 60, s: 1.02, shape: [0.96, 1.04, 1, 0], v: 1.8, run: 6.2, atk: 'hop', cool: 3.2, far: 18, keep: 8, wind: 0.5, pain: 1 },
    x: { name: '돌진 박 대리', tip: '콧김을 뿜으면 옆으로 비켜라', model: 'rush', hp: 150, s: 1.12, shape: [1.16, 1, 0.92, 0], v: 1.6, run: 5.5, atk: 'lunge', cool: 1.2, far: 4.5, keep: 0, wind: 0.6, pain: 0.5, stiff: 0.2, noRegen: true },
    b: { name: '골초 과장', tip: '연기를 세 갈래로 뿜는다', model: 'fat', hp: 190, s: 1.2, shape: [1.28, 0.96, 0.95, 0.12], v: 0.9, run: 2.2, atk: 'fan', cool: 3, far: 20, keep: 5, wind: 0.5, pain: 0.6 },
    g: { name: '가래 반장', tip: '카악~ 하면 피하거나 대걸레로 받아쳐라', model: 'phlegm', hp: 210, s: 1.22, shape: [1.18, 0.96, 1.08, 0.08], v: 0.9, run: 2.4, atk: 'phlegm', cool: 3.8, far: 26, keep: 10, wind: 0.95, pain: 0.5 },
    v: { name: '전자담배 힙스터', tip: '얼굴에 침을 뱉는다! 물로 맞혀 떨어뜨려라', model: 'vape', vape: true, noRegen: true, hp: 210, s: 0.95, shape: [1.02, 0.97, 1.2, 0], v: 1.2, run: 3.5, atk: 'vape', cool: 3, far: 18, keep: 8, wind: 0.6, pain: 0.6, tip2: 0x4aa8ff },
    z: { name: '배터리 사장', tip: '', line: '바닥을 훑는 광선은 점프!', model: 'volt', vape: true, mini: true, fan: 5, calls: [[0.6, '사장이 단골을 불렀다!', ['v', 'n', 'n']], [0.3, '사장이 과부하를 건다!', ['v', 'x', 'r']]], hp: 1350, s: 1.62, shape: [1.06, 1, 0.98, 0], v: 1.2, run: 2.6, atk: 'volt', cool: 2.4, far: 22, keep: 6, wind: 0.6, pain: 0.3, stiff: 0.5, noRegen: true, tip2: 0x4aa8ff },
    t: { name: '꽁초 기사', tip: '주황색 동그라미에서 벗어나라', model: 'taxi', hp: 90, s: 1.06, shape: [0.86, 1.1, 0.95, 0], v: 1, run: 2.5, atk: 'butt', cool: 3.3, far: 22, keep: 11, wind: 0.5, pain: 1 },
    l: { name: '라이터 총무', tip: '동료에게 불을 붙여 준다. 먼저 잡아라', model: 'light', hp: 55, s: 0.76, shape: [1.18, 0.92, 1.28, 0.1], v: 1.6, run: 5.5, atk: 'ring', cool: 4, far: 18, keep: 10, wind: 0.42, pain: 1, helper: true },
    c: { name: '굴뚝 비둘기', tip: '앞은 단단하다. 등을 노려라', model: 'chim', hp: 235, s: 1.42, shape: [1.12, 1, 1, 0], v: 0.8, run: 1.9, atk: 'wall', cool: 4.5, far: 18, keep: 6, wind: 0.8, pain: 0.35, stiff: 0.6, back: true },
    // 흡연부스 안의 사람들. 규칙을 지키는 중이라 비둘기가 아니고, 쏘면 민원이 들어온다
    // 단계마다 그곳에 어울리는 사람들이 있다 (자리는 level*.js의 smokeBooth)
    ...Object.fromEntries([
      [0.95, 1, 1, 0], [1, 1.06, 1, 0.05], [1.04, 0.96, 1.02, 0], [0.93, 1.06, 0.97, 0],   // 1 빌딩숲
      [1, 1, 1, 0], [0.93, 1.04, 0.97, 0], [1, 0.96, 1, 0],   // 2 지하철역
      [1.05, 1.08, 0.98, 0.06], [1, 1, 1, 0], [0.97, 0.96, 1, 0],   // 3 먹자골목
      [1, 1, 1, 0], [0.93, 1, 0.98, 0], [1.03, 1, 1, 0],   // 4 옥상
      [1.02, 1.06, 0.98, 0.03], [0.94, 1, 0.98, 0], [1.12, 1.06, 1.02, 0],   // 5 공장
    ].map(([s, w, h, be], i) => ['p' + (i + 1), { name: '흡연구역 손님', model: 'man' + (i + 1), legal: true, hp: 70, s, shape: [w, h, 1, be], v: 1, run: 1, atk: 'ring', cool: 9, far: 0, keep: 0, wind: 1, pain: 1 }])),
    // 너구리굴 떼: 한두 방에 꺼지고 떼로 몰려온다
    d1: { name: '단골', model: 'pigeon', mob: true, hp: 95, s: 0.95, shape: [1, 1, 1, 0], v: 1.4, run: 4.4, atk: 'ring', cool: 3.6, far: 10, keep: 3.4, wind: 0.6, pain: 1 },
    d2: { name: '죽돌이', model: 'youth', mob: true, hp: 72, s: 0.92, shape: [0.88, 1.05, 1, 0], v: 1.8, run: 5.6, atk: 'puff', cool: 1.8, far: 2.9, keep: 1.6, wind: 0.65, pain: 1 },
    d3: { name: '충전맨', model: 'vape', mob: true, vape: true, hp: 160, s: 0.94, shape: [1.02, 0.97, 1.2, 0], v: 1.3, run: 4, atk: 'puff', cool: 3.8, far: 11, keep: 4.5, wind: 0.75, pain: 0.8, tip2: 0x4aa8ff },
    d4: { name: '터줏대감', model: 'fat', mob: true, hp: 420, s: 1.22, shape: [1.3, 0.96, 0.95, 0.14], v: 0.9, run: 2.6, atk: 'fan', cool: 3.6, far: 12, keep: 3, wind: 0.6, pain: 0.5 },
    // 빌딩숲 점심시간에 쏟아지는 직장인 떼
    o1: { name: '점심 먹은 대리', model: 'pigeon', mob: true, hp: 85, s: 0.98, shape: [1, 1, 1, 0], v: 1.6, run: 4.8, atk: 'ring', cool: 4.2, far: 12, keep: 3.6, wind: 0.65, pain: 1 },
    o2: { name: '늦은 신입', model: 'rush', mob: true, hp: 70, s: 0.96, shape: [0.94, 1.03, 1, 0], v: 2, run: 6, atk: 'puff', cool: 1.9, far: 2.9, keep: 1.6, wind: 0.65, pain: 1 },
    o3: { name: '전자담배 과장', model: 'vape', mob: true, vape: true, hp: 170, s: 0.95, shape: [1.02, 0.97, 1.2, 0], v: 1.4, run: 4.2, atk: 'puff', cool: 3.8, far: 11, keep: 4.5, wind: 0.75, pain: 0.8, tip2: 0x4aa8ff },
    o4: { name: '배부른 부장', model: 'fat', mob: true, hp: 380, s: 1.24, shape: [1.3, 0.96, 0.95, 0.16], v: 1, run: 2.8, atk: 'fan', cool: 3.8, far: 12, keep: 3, wind: 0.65, pain: 0.5 },
    // 스몸비 골목: 쫓아오지 않고 제자리에 멈춰 서서(still) 내 쪽으로 연기를 뿜는다. far는 물이 닿는 거리(crowd.js의 reach)보다 짧다
    a1: { name: '골목 김 대리', model: 'pigeon', hp: 100, s: 1, shape: [1, 1, 1, 0], v: 0, run: 0, atk: 'ring', cool: 2.6, far: 11, keep: 0, wind: 0.6, pain: 0.35, noRegen: true, still: true },
    a2: { name: '골목 과장', model: 'fat', hp: 330, s: 1.15, shape: [1.2, 0.98, 0.95, 0.12], v: 0, run: 0, atk: 'fan', fan: 2, gap: 0.27, cool: 3.2, far: 11, keep: 0, wind: 0.7, pain: 0.25, noRegen: true, still: true },
    ward: { name: '빌딩 경비대장', tip: '', line: '단속은 핑계다. 자기도 피운다', model: 'guard', hp: 1300, s: 1.8, shape: [1.1, 1, 1, 0.06], v: 1.6, run: 3.4, atk: 'acts', cool: 2.5, far: 26, keep: 6, wind: 0.6, pain: 0.3, boss: 1, fan: 6, acts: [[0.5, ['leap', 'fan', 'lunge', 'butts'], ['fan', 'butts']], [0, ['leap', 'burst', 'lunge', 'wall', 'fan'], ['fan', 'butts']]], calls: [[0.65, '점심조 집합!', ['o1', 'o2', 'o1', 'o2']], [0.3, '전 직원 집합!', ['o2', 'o1', 'o3', 'o2']]] },
    // 단계의 끝을 지키는 보스. line: 등장할 때 한 줄, acts: [체력 비율, 같은 높이 공격, 높이가 다를 때 공격], calls: [체력 비율, 말, 부르는 부하], fan: 부채 연기 갈래 수
    gang: { name: '비행 대장', tip: '', line: '날아오를 때 맞히면 떨어진다', model: 'gang', hp: 850, s: 1.75, shape: [1, 1.04, 1, 0], v: 1.7, run: 4, atk: 'acts', cool: 2.6, far: 24, keep: 6, wind: 0.6, pain: 0.35, boss: 1, fan: 5, acts: [[0.5, ['leap', 'fan', 'leap', 'butts'], ['fan', 'butts']], [0, ['leap', 'leap', 'fan', 'lunge'], ['fan', 'butts']]], calls: [[0.55, '대장이 동생들을 불렀다!', ['r', 'r', 'n']]] },
    block: { name: '길막 대장', tip: '', line: '역 입구를 막고 비켜 주지 않는다', model: 'fat', hp: 1050, s: 1.75, shape: [1.16, 1, 0.94, 0.1], v: 1.5, run: 3.4, atk: 'acts', cool: 2.5, far: 24, keep: 5, wind: 0.6, pain: 0.32, boss: 1, fan: 5, acts: [[0.5, ['wall', 'fan', 'leap', 'lunge'], ['fan', 'butts']], [0, ['wall', 'leap', 'fan', 'lunge', 'wall'], ['fan', 'butts']]], calls: [[0.6, '출구 앞에 모여라!', ['r', 'n', 'x']], [0.3, '아무도 못 지나간다!', ['x', 'r', 'n']]] },
    chief: { name: '급행 역장', tip: '', line: '호루라기를 불면 열차가 온다', model: 'chief', hp: 1200, s: 1.85, shape: [1.12, 0.98, 1, 0.06], v: 1.4, run: 2.8, atk: 'acts', cool: 2.5, far: 24, keep: 6, wind: 0.6, pain: 0.3, boss: 1, fan: 5, acts: [[0.5, ['horn', 'fan', 'butts', 'lunge'], ['horn', 'fan', 'butts']], [0, ['horn', 'fan', 'lunge', 'wall', 'lunge'], ['horn', 'fan', 'butts']]], calls: [[0.65, '역장이 승객을 태웠다!', ['x', 'n', 'n']], [0.3, '출입문 닫습니다!', ['x', 'r', 'n']]] },
    guard: { name: '금연단속 반장', tip: '', line: '단속은 핑계다. 큰 공을 차니 비켜라', model: 'guard', hp: 1350, s: 1.8, shape: [1.1, 1, 1, 0.06], v: 1.5, run: 3.2, atk: 'acts', cool: 2.5, far: 26, keep: 6, wind: 0.6, pain: 0.3, boss: 1, fan: 6, acts: [[0.5, ['kick', 'fan', 'kick', 'butts', 'lunge'], ['fan', 'butts', 'kick']], [0, ['kick', 'fan', 'kick', 'lunge', 'wall'], ['kick', 'fan', 'butts']]], calls: [[0.65, '반장이 단속반을 불렀다!', ['w', 'n', 'n']], [0.3, '전원 집합!', ['x', 'w', 't']]] },
    tan: { name: '너구리 두목', tip: '', line: '연기를 다시 채운다. 불빛을 쏴라', model: 'tan', hp: 1700, s: 1.95, shape: [1.2, 1, 1, 0.1], v: 1.3, run: 3, atk: 'acts', cool: 2.4, far: 24, keep: 5, wind: 0.6, pain: 0.25, boss: 1, fan: 7, acts: [[0.5, ['mist', 'fan', 'lunge', 'wall'], ['fan']], [0, ['mist', 'burst', 'lunge', 'wall', 'burst'], ['burst']]], calls: [[0.7, '두목이 단골을 불렀다!', ['d1', 'd2', 'd1', 'd2']], [0.35, '두목이 굴을 뒤집는다!', ['d2', 'd3', 'd2', 'd3', 'd2']]] },
    head: { name: '동대표', tip: '', line: '우리 동 앞은 피워도 된다고 우긴다', model: 'head', hp: 760, s: 1.75, shape: [1.12, 1, 1, 0.1], v: 1.5, run: 3.4, atk: 'acts', cool: 2.8, far: 24, keep: 6, wind: 0.65, pain: 0.4, boss: 1, fan: 5, acts: [[0.5, ['fan', 'butts', 'lunge'], ['fan', 'butts']], [0, ['fan', 'leap', 'butts', 'lunge'], ['fan', 'butts']]], calls: [[0.55, '입주자 회의 소집!', ['n', 'n']]] },
    plumb: { name: '시설 소장', tip: '', line: '비상벨이 울리면 불씨부터 감춘다', model: 'plumb', hp: 1250, s: 1.8, shape: [1.1, 1, 1, 0.06], v: 1.5, run: 3.2, atk: 'acts', cool: 2.5, far: 24, keep: 5, wind: 0.6, pain: 0.32, boss: 1, fan: 5, acts: [[0.5, ['wall', 'lunge', 'fan', 'butts'], ['fan', 'butts']], [0, ['wall', 'lunge', 'burst', 'lunge', 'butts'], ['fan', 'butts']]], calls: [[0.65, '시설팀 집합!', ['x', 'n', 'n']], [0.3, '야근이다!', ['x', 'b', 'n']]] },
    cabbie: { name: '택시 대장', tip: '', line: '막차는 자기 차라고 우긴다', model: 'cabbie', hp: 1400, s: 1.85, shape: [1.12, 1, 1, 0.08], v: 1.6, run: 3.4, atk: 'acts', cool: 2.4, far: 26, keep: 7, wind: 0.6, pain: 0.3, boss: 1, fan: 6, acts: [[0.5, ['butts', 'lunge', 'butts', 'fan'], ['butts', 'fan']], [0, ['butts', 'leap', 'lunge', 'burst', 'butts'], ['butts', 'fan']]], calls: [[0.65, '기사들 모여!', ['t', 'n', 't']], [0.3, '따블! 따따블!', ['t', 'x', 'r']]] },
    boss: { name: '골초 부장', tip: '', line: '회식의 지배자', fan: 7, acts: [[0.5, ['fan', 'fan', 'butts', 'lunge'], ['fan', 'butts']], [0, ['fan', 'butts', 'lunge', 'lunge'], ['fan', 'butts']]], calls: [[0.65, '부장이 회식을 소집했다!', ['r', 'r', 'x']], [0.3, '2차 가자!', ['v', 'x', 'n']]], model: 'boss', hp: 1350, s: 1.9, shape: [1.08, 1, 1, 0], v: 1.5, run: 2.6, atk: 'boss', cool: 2.5, far: 24, keep: 5, wind: 0.55, pain: 0.3, boss: 1 },
    king: { name: '연기 대왕', tip: '', line: '이 세상을 연기로 채운 장본인', fan: 9, acts: [[0.66, ['fan', 'butts', 'lunge'], ['fan', 'butts']], [0.33, ['fan', 'wall', 'lunge', 'butts'], ['fan', 'butts']], [0, ['burst', 'burst', 'lunge', 'butts', 'wall'], ['burst', 'butts']]], calls: [[0.75, '대왕이 연기를 불러 모은다!', ['x', 'n', 'n', 'r']], [0.5, '공장이 다시 돈다!', ['c', 'v', 'n']], [0.25, '대왕이 마지막 불씨를 태운다!', ['x', 'r', 'l', 'x']]], model: 'king', hp: 2500, s: 2.5, shape: [1.1, 1, 1, 0], v: 1.4, run: 3, atk: 'king', cool: 2.3, far: 30, keep: 6, wind: 0.6, pain: 0.2, boss: 2 },
  };
  // 웨이브: '!종류'로 시작하면 그 캐릭터가 혼자 먼저 나와 소개된다
  const w = s => s.split(' ').map(q => { const [t, z] = q.split('@'); return [z, t]; });
  G.STAGES = [
    { name: '빌딩숲 점심시간', den: true, open: true, total: 70, boss: 'ward', mobs: ['o1', 'o2', 'o3', 'o4'], card: ['점심시간!', '직장인이 쏟아진다. 줄줄이 꺼라'], say: '점심시간이다! …비둘기들도 점심시간이군.', map: 'city', sky: 'day', amb: [0.52, 0.56, 0.64], sun: [1.15, 1.02, 0.8], dir: [0.38, 0.9, 0.2], fog: 0xb7c4c8, dens: 0.008, lamp: 0, neon: 0.35, glow: 0,
      waves: [''] },
    { name: '출근길 지하철역', say: '콜록! 열차마다 담배를 물고 내리네.', map: 'sub', sky: 'night', amb: [0.37, 0.4, 0.43], sun: [0, 0, 0], dir: [0, 1, 0], fog: 0x4e5a5c, dens: 0.012, lamp: 1, neon: 0.5, glow: 0.12,
      goal: 'train', trains: ['n r n !x n n', 'n n !b r x n r n', '!g n x n r b n n'], waves: ['', '', '', 'chief@plaza n@street r@lot n@plaza n@top'] },
    { name: '회식하는 먹자골목', say: '고기 냄새보다 담배 냄새가 더 나네.', map: 'alley', sky: 'night', amb: [0.17, 0.17, 0.28], sun: [0.16, 0.2, 0.38], dir: [0.3, 0.8, -0.5], fog: 0x15172e, dens: 0.017, lamp: 1.5, neon: 1.7, glow: 0.4,
      waves: ['!v@plaza x@street n@plaza n@cafe n@top r@lot r@street n@plaza', '!t@top b@street v@lot x@plaza v@deck n@plaza n@street r@cafe t@lot', 'g@top x@plaza x@street v@cafe r@lot r@plaza t@deck n@plaza n@street b@lot', 'boss@plaza x@street n@lot g@top v@plaza n@street r@cafe'] },
    { name: '우리 아파트 옥상', say: '집에 다 왔는데… 위에서 연기가 내려온다.', map: 'roof', sky: 'smog', amb: [0.4, 0.42, 0.36], sun: [0.42, 0.42, 0.3], dir: [0.2, 0.9, 0.3], fog: 0x7d8374, dens: 0.034, lamp: 0.9, neon: 1.2, glow: 0.42, strange: 1,
      waves: ['!l@plaza n@plaza n@street x@lot r@cafe g@top n@plaza v@street r@lot', '!c@plaza t@top n@street n@cafe r@lot l@deck x@plaza b@street n@lot v@plaza', 'v@street x@lot b@plaza v@cafe t@deck l@top c@lot x@plaza r@street n@cafe n@plaza g@top', 'z@plaza v@street n@lot r@plaza t@deck x@cafe n@plaza b@lot'] },
    { name: '거대한 담배 공장', say: '여기서 다 나오는 거였군. 끝내자!', map: 'plant', sky: 'ember', amb: [0.34, 0.22, 0.2], sun: [0.8, 0.34, 0.16], dir: [-0.4, 0.5, -0.6], fog: 0x3a1614, dens: 0.024, lamp: 0.7, neon: 1.3, glow: 0.6, strange: 2,
      waves: ['x@plaza r@street r@top v@lot b@plaza n@cafe n@street n@plaza t@deck x@lot', 'c@plaza l@top x@street x@plaza t@deck v@cafe g@lot r@plaza r@street n@lot n@top b@cafe', 'c@lot c@street l@plaza g@top x@plaza x@cafe v@deck v@street b@plaza t@lot r@top r@cafe n@plaza n@street', 'king@plaza l@top n@street n@lot v@plaza r@street x@lot t@deck c@cafe'] },
  ];
  for (const s of G.STAGES) { s.waves = s.waves.map(q => q ? w(q) : []); if (location.hash === '#town') { s.map = 'town'; if (s.goal) { s.goal = null; s.waves[0] = w('n@plaza n@plaza n@street r@plaza n@lot'); s.waves[1] = w('n@plaza r@street x@plaza'); s.waves[2] = w('r@plaza g@plaza n@lot'); } } }   // #town: 옛 동네 지도에서 도는 검사용
  G.STAGES.push({ name: '너구리굴', den: true, boss: 'tan', map: 'den', total: 100, sky: 'night', amb: [0.2, 0.19, 0.19], sun: [0, 0, 0], dir: [0, 1, 0], fog: 0x77746a, dens: 0.38, lamp: 1, neon: 1.2, glow: 0.12, waves: [[]] });
  // 학교 뒤편(6)과 너구리굴(5)은 하루 동선(DY 결정)에 없어 순서표에서 뺐다. 다시 쓸 수 있게 남겨 둔다
  G.STAGES.push({ name: '방학한 학교 뒤편', say: '학교는 전부 금연인데… 여기도 많군.', map: 'school', sky: 'dusk', amb: [0.46, 0.38, 0.42], sun: [1.05, 0.66, 0.36], dir: [-0.62, 0.42, 0.5], fog: 0xc78a68, dens: 0.009, lamp: 0.8, neon: 0.7, glow: 0.1,
    waves: ['x@street n@plaza n@plaza w@top n@deck w@cafe n@lot n@alley', '!t@deck w@plaza w@street b@plaza n@top x@lot n@alley n@street', 'g@deck t@top x@plaza b@street w@lot w@cafe n@plaza n@alley t@lot', 'guard@plaza w@street n@deck x@lot n@top n@cafe w@alley'].map(w) });
  // 역까지 가는 길(7)은 나아가는 단계다. 물결 하나가 길목 하나이고, 앞 길목을 지나야 다음 물결이 나온다(road.js)
  G.STAGES.push({ name: '역까지 가는 길', say: '지각하겠네. 근데 앞에서 누가 자꾸 피워?', map: 'road', air: 'city', sky: 'dawn', amb: [0.5, 0.5, 0.62], sun: [1.1, 0.8, 0.52], dir: [0.62, 0.62, 0.36], fog: 0xc9bcc0, dens: 0.012, lamp: 0.25, neon: 0.5, glow: 0.02,
    waves: ['n@a n@a r@a n@a n@a', '!x@b n@b r@b n@b n@b n@b', 'r@c n@c x@c n@c n@c r@c n@c', 'x@d n@d r@d n@d x@d n@d r@d', 'block@plaza n@street r@street n@plaza x@street n@plaza'].map(w) });
  // 우리 아파트 단지 앞(8): 하루의 첫 단계. 처음 하는 사람은 여기서 연습한다. 아이들이 노는 곳이라 비행청년은 나오지 않는다
  G.STAGES.push({ name: '우리 아파트 단지 앞', say: '아침 공기가… 콜록! 여기도 비둘기들이 많군.', map: 'home', air: 'school', sky: 'dawn', amb: [0.47, 0.49, 0.6], sun: [1.1, 0.86, 0.58], dir: [0.58, 0.6, -0.4], fog: 0xc3c0c4, dens: 0.009, lamp: 0.25, neon: 0.4, glow: 0,
    waves: ['n@plaza n@street n@plaza n@top', '!x@plaza n@cafe n@lot n@plaza n@top', 'b@cafe n@plaza x@lot n@top n@deck n@street n@alley', 'head@plaza n@top n@lot n@cafe n@street'].map(w) });
  // 강남역 가는 퇴근길(9): 막차 시간 안에 역까지 간다. 물결 하나가 구간 하나이고, 다 끄지 않고 지나가도 된다(road.js의 clock)
  G.STAGES.push({ name: '강남역 가는 퇴근길', say: '집에 좀 가자, 제발. 막차 놓치겠네!', map: 'night', air: 'city', sky: 'night', amb: [0.19, 0.19, 0.29], sun: [0.14, 0.17, 0.32], dir: [0.3, 0.8, 0.4], fog: 0x1b1d33, dens: 0.013, lamp: 1.5, neon: 1.6, glow: 0.4,
    waves: ['n@a r@a n@a o1@a o2@a o1@a', 't@b n@b o1@b x@b r@b o2@b n@b o1@b', 'x@c v@c n@c o2@c r@c o1@c x@c', 'g@d r@d n@d t@d o3@d x@d n@d o2@d', 'cabbie@plaza n@street t@street r@plaza x@street'].map(w) });
  // 사무실(10): 아래층과 창가의 높은 쪽을 계단이 잇고, 비상벨을 쏘면 천장에서 물이 쏟아진다
  G.STAGES.push({ name: '12층 사무실', say: '회사 안에서 담배 냄새가… 누가 숨어서 피우지?', map: 'office', air: 'den', sky: 'day', amb: [0.34, 0.36, 0.4], sun: [1.05, 0.96, 0.78], dir: [-0.42, 0.42, -0.8], fog: 0xaab2b6, dens: 0.01, lamp: 1, neon: 0.5, glow: 0.08,
    goal: 'seek', hide: 'n w n x n r b', mates: 'n r n x r b w n r x n b g r', waves: ['', 'plumb@plaza w@top n@lot x@street n@plaza n@deck'].map(q => q ? w(q) : []) });
  // 돌아온 집 앞(11): 공장을 끝낸 뒤 맑아진 단지를 걸어 현관까지 간다. 싸움은 없다. 순서표에는 넣지 않는다(game.js의 homecoming)
  G.STAGES.push({ name: '맑아진 집 앞', fin: true, open: true, look: { sky: 'day', a: [0.44, 0.5, 0.58], s: [1.35, 1.2, 0.95], lit: 0.05 }, say: '다 껐다… 이제 진짜 집이다.', map: 'home', air: 'school', sky: 'day', amb: [0.52, 0.56, 0.64], sun: [1.2, 1.06, 0.82], dir: [0.5, 0.62, -0.4], fog: 0xc4dbe8, dens: 0.003, lamp: 0, neon: 0.3, glow: 0, waves: [[]] });
  // 스몸비 골목(12): 특별 단계. 점심시간이 끝나기 전에 골목을 빠져나간다. 사람들이 폰만 보며 내 쪽으로 걸어와 앞을 막고, 사이사이에 멈춰 선 비둘기가 연기로 공격한다(crowd.js, level9.js). 번호를 매기지 않는다
  G.STAGES.push({ name: '스몸비 골목', special: true, card: ['보너스 스테이지!', '시간 안에 나가면 황금 물총'], say: '이 골목만 지나면 회사인데… 콜록! 연기로 꽉 찼네.', map: 'lane', air: 'alley', sky: 'day', amb: [0.44, 0.45, 0.47], sun: [1.1, 0.98, 0.76], dir: [0.12, 0.9, -0.34], fog: 0xb8b6b0, dens: 0.062, lamp: 1, neon: 0.8, glow: 0.06,
    waves: ['a1@p1 a1@p2 a2@p3 a2@p4 a1@p5 a1@p6 a2@p7 a2@p8 a1@p9 a1@p10 a1@p11 a1@p12 a2@p13 a2@p14 a1@p15 a1@p16 a2@p17 a2@p18 a1@p19 a2@p20 a2@p21'].map(w) });
  // 공개 주소에서는 시험판(스몸비 골목)을 순서와 단추에서 뺀다. DY가 공개하자고 하면 PUB을 쓰는 곳(여기와 game.js의 단추)을 지운다
  G.PUB = /github[.-]io/.test(location.hostname);
  G.ORDER = location.hash === '#town' ? [1, 2, 3, 4] : [8, 7, 1, 10, 0, 12, 2, 9, 3, 4].filter(k => !G.PUB || !G.STAGES[k].special); G.no = i => G.STAGES[i].special ? 0 : G.ORDER.filter(k => !G.STAGES[k].special).indexOf(i) + 1;   // 화면에 보이는 단계 번호. 특별 단계는 0
  // 단계별 압박. 한 줄이 한 단계이고 하루 순서대로 적는다
  // over: 이만큼만 남으면 다음 떼가 겹쳐 온다, hurt: 맞았을 때 목숨이 줄어드는 배율, wake: 총소리에 깨는 거리, sight: 눈으로 알아채는 거리, quiet와 fly: 아무도 안 덤빌 때 날아오기까지의 시간과 마릿수, dmg: 고리 하나의 피해, spit: 누군가 침을 뱉는 간격(초)
  const PRESS = {
    8: { over: 1, hurt: 0.4, wake: 16, sight: 16, quiet: 1.6, fly: 3, dmg: 6, spit: 6 },   // 단지 앞
    7: { over: 0, hurt: 0.36, wake: 18, sight: 18, quiet: 0.9, fly: 4, dmg: 7, spit: 4 },   // 역 가는 길
    1: { over: 3, hurt: 0.25, wake: 18, sight: 18, quiet: 0.8, fly: 4, dmg: 7, spit: 3.8 },   // 지하철역
    10: { over: 3, hurt: 0.72, wake: 18, sight: 18, quiet: 0.9, fly: 4, dmg: 7, spit: 3.8 },   // 사무실
    0: { over: 2, hurt: 0.17, wake: 18, sight: 18, quiet: 0.7, fly: 4, dmg: 8, spit: 3.8 },   // 빌딩숲
    2: { over: 4, hurt: 0.32, wake: 22, sight: 18, quiet: 1.2, fly: 3, dmg: 6, spit: 3.6 },   // 먹자골목
    9: { over: 3, hurt: 0.4, wake: 20, sight: 20, quiet: 1, fly: 4, dmg: 6, spit: 3.6 },   // 퇴근길
    3: { over: 5, hurt: 0.155, wake: 20, sight: 17, quiet: 1.2, fly: 3, dmg: 6, spit: 3.4 },   // 옥상
    4: { over: 6, hurt: 0.12, wake: 22, sight: 18, quiet: 1.2, fly: 4, dmg: 6, spit: 3.4 },   // 공장
    5: { over: 0, hurt: 0.85, wake: 30, sight: 30, quiet: 9, fly: 0, dmg: 5, spit: 9, cap: 6, speed: 6.4, pace: 0.85 },   // 너구리굴과 학교는 순서표에서 뺀 단계
    6: { over: 3, hurt: 0.9, wake: 20, sight: 20, quiet: 1, fly: 4, dmg: 7, spit: 3.8, cap: 5, speed: 7.6, pace: 0.7 },
    12: { over: 0, hurt: 0.47, wake: 0, sight: 15, quiet: 1e9, fly: 0, dmg: 8, spit: 1e9, cap: 3, speed: 6.6, pace: 0.9 },   // 스몸비 골목: 날아오지도 뱉지도 않고, 아래 오르막도 따르지 않는다
  };
  // 오르막(DY 결정: 첫 단계는 더 쉽게, 깰수록 어렵게): 순서표의 첫 단계 값에서 마지막 단계 값까지 고르게 오른다. 순서를 바꾸거나 단계를 끼워도 저절로 맞는다
  // hp와 boss: 비둘기와 보스의 체력 배율, wind: 공격 예고 시간 배율, cap: 동시에 공격하는 수, speed: 고리의 빠르기, pace: 공격 간격 배율
  const CLIMB = { hp: [0.85, 1.3], boss: [0.8, 1.2], wind: [1.25, 0.8], cap: [3, 6], speed: [6.4, 9], pace: [1.05, 0.62] };
  G.PRESS = { crowd: [9, 18] };   // crowd: 빌딩숲에 한꺼번에 나와 있는 직장인 수(처음, 가장 많을 때)
  { const N = Math.max(...G.ORDER.map(G.no)) - 1; for (const i in PRESS) { const n = G.ORDER.includes(+i) && G.no(+i), k = n ? (n - 1) / N : 0.5, row = { hp: 1, boss: 1, wind: 1, ...PRESS[i] }; for (const q in CLIMB) if (n || row[q] === undefined) row[q] = CLIMB[q][0] + (CLIMB[q][1] - CLIMB[q][0]) * k; row.cap = Math.round(row.cap); for (const q in row) (G.PRESS[q] ??= [])[i] = row[q]; } }
  // 그 단계의 세기로 맞춘 캐릭터. 흡연구역 사람과 골목에 멈춰 선 비둘기는 그대로다
  const tuned = {}; G.typeOf = (k, i) => { const T = G.TYPES[k], P = G.PRESS, big = T.boss || T.mini; return T.legal || T.still || !P.hp[i] ? T : tuned[k + i] ??= Object.assign(Object.create(T), { hp: Math.round(T.hp * (big ? P.boss : P.hp)[i]), wind: T.wind * P.wind[i] }); };
  G.STORY = {
    end: [['st5', '다녀왔습니다! 공기 좋다. …근데 저 비둘기, 뭘 물고 있지?']],
    next: ['회사 앞은 점심시간. 직장인이 <b>쏟아져 나온다.</b>', '열차에서 쏟아져 내린다. <b>떠나기 전에</b> 다 꺼라.', '<b>마이크</b> 앞에 서 봐라. 다들 멍해진다.', '연기가 더 짙다. 물로 밀어서 <b>떨어뜨려라.</b>', '연기는 전부 <b>여기서</b> 나온다.', '안 보이면 <b>빨간 불빛</b>을 쏴라.', '학교는 전부 금연인데… <b>큰 공</b>을 물로 굴려 봐라.', '집에서 역까지. 뒤에서 <b>연기가 밀려온다.</b>', '놀이터 <b>뺑뺑이</b>를 물로 돌려 봐라.', '막차가 <b>곧 떠난다.</b> 다 끄지 말고 달려라.', '회사에 <b>숨어서</b> 피우는 놈들이 있다. 연기를 따라가라.', '', '<b>보너스 스테이지!</b> 시간 안에 골목을 빠져나가면 <b>황금 물총</b>을 얻는다.'],
  };
})();
