# 〈구구〉 작업 안내

담배 연기에 화가 난 주인공이 담배 피우는 비둘기들의 세상에서 물대포로 담배를 끄는 1인칭 게임.
브라우저에서 `index.html`을 열면 바로 돌아간다(빌드 없음). 갤럭시 가로 화면이 기준이다.

## 지키는 것
- 게이지는 목숨 하나(`S.air`, 화면에는 숫자만). 연기를 맞을 때만 줄고 0이면 콜록대다 쓰러져 진다. 얼굴 그림 `art/face.png`은 다섯 칸이고 뒤로 갈수록 창백하다.
- 피와 죽음은 없다. 담배만 끈다. 흡연구역 안은 비둘기가 아니라 사람이고 쏘면 민원.
- 화면은 고전 1인칭 게임처럼: 아래쪽 숫자, 발사 버튼 없음(자동 발사). 시선은 위아래로도 돈다(설정에서 좌우만으로 바꿀 수 있다). 밀기만 해서는 발사되지 않는다.
- 소화전에 다가가면 물이 얼마 남았든 가득 찬다. 한 번 채우면 사라지고 6초 뒤 다른 자리에 솟는다. 한 번에 두 개만 켜진다.
- 오른쪽 가운데는 시선을 미는 자리라 버튼을 두지 않는다. 버튼 위에서 밀면 시선만 움직이고, 무기는 맨 아래의 작은 무기 그림(`#gunB`)이나 화면 아래 가운데의 총을 톡 누르면 바뀐다(`js/input.js`).
- 미로와 막다른 길은 만들지 않는다. 총이 화면을 가리지 않는다. 긴장감이 있어야 한다.
- 다른 게임의 이름·그림·맵·소리·캐릭터, 실제 상표는 쓰지 않는다.

## 순서
단지 앞 → 역까지 가는 길(`road`) → 지하철역(`sub`) → 사무실 → (보너스: 구구 소굴(`den`)) → 빌딩숲(`city`) → 먹자골목(`alley`) → 퇴근길 → 아파트 옥상(`roof`) → 담배 공장(`plant`). 순서표는 `js/cast.js`의 `G.ORDER`.
**맵도 캐릭터다**: 단계마다 구조가 다르고, 고유한 장치가 하나씩 있다. 같은 지도를 두 단계에 쓰지 않는다.
| 지도 | 구조 | 장치 |
|---|---|---|
| city | 큰길 양쪽의 뚫린 로비, 광장, 테라스, 기둥 주차장 | 초록불마다 건너오는 직장인 떼 |
| sub | 높은 대합실과 승강장, 선로 | 급행 `TRAIN` |
| school | 높은 뒷마당, 세 칸 스탠드, 낮은 운동장, 조회대, 체육창고 | 물로 굴리는 큰 공 `ROLLS` |
| alley | 골목 두 줄과 사거리, 뚫고 지나는 노래방과 고깃집 | 던지는 스프링클러가 처음 나온다 |
| den | 문 넷 달린 좁은 반지하 사무실(보너스 단계) | 문마다 쏟아지는 100마리, 꾹 누르는 대걸레 `SWARM`, 환풍기 |
| back | 강남역 옆 빌딩 뒤편의 곧은 골목 하나, 나는 옥상에 서 있다(보너스 단계, 시험 중) | 망원경 세 단계와 저격 `NEST` |
| roof | 높이가 다른 옥상 여섯과 다리 | 낭떠러지 `VOID` (바닥 없는 곳은 floorAt이 -9) |
| plant | 가마를 도는 넓은 홀과 높은 난간길 | 컨베이어 `BELTS` |

1단계를 시작할 때마다 튜토리얼 여덟 걸음(걷기, 화면 돌리기, 톡 눌러 쏘기, 비둘기 맞추기, 일회용 물총 줍기, 물총 바꾸기, 물 채우기, 침 닦기)이 나온다. `js/game.js`의 `LES`. 건너뛸 수 있고, 설정의 `튜토리얼` 단추로 끈다.

물폭탄은 맵에 하나씩 나타나고 주우면 22초 뒤 다른 자리에 다시 생긴다(최대 2개). 값은 `js/game.js`의 `BOMB`. 자리는 `ZONES`를 그대로 쓴다.

옛 동네(`town`)는 게임에 나오지 않고 `index.html#town`으로 여는 검사에만 쓴다.

## 파일
- `js/level.js`(동네, 역) `js/level2.js`(빌딩숲, 골목) `js/level3.js`(옥상, 공장) `js/level4.js`(학교) `js/level5.js`(역까지 가는 길, 규칙은 `js/road.js`) 지도(`G.MAPS`): 상자로 짓는다. `FLOW`를 켜면 길찾기가 자동으로 된다. 바닥은 0 이상 2.9 이하, 층을 겹치지 않는다.
- `js/level9.js`(구구 소굴, 규칙은 `js/swarm.js`)
- `js/level10.js`(뒷골목 저격, 규칙은 `js/snipe.js`. 아직 순서표에 없고 첫 화면의 단추로만 들어간다)
- `js/world.js` 충돌·빛 굽기·길찾기, `js/cast.js` 비둘기·단계·이야기, `js/hazards.js` 연기 공격, `js/game.js` 진행
- `js/water.js` 총의 투명 물통과 바닥났을 때 떨어지는 물방울
- `js/models.js` 3D, `js/fx.js` 효과, `js/audio.js` 소리, `js/textures.js` 벽 그림과 간판
- `assets/m/<이름>.js` 구운 3D 모델 하나씩(비둘기, 흡연구역 사람 man1~16, 무기, 소화전). `tools/slim.py`로 줄여 둔 것이고 푸는 쪽은 `js/models.js`의 `slim`. 처음에는 비둘기, 기본 물총, 대걸레, 소화전만 받고 나머지는 뒤에서 받는다(`G.stageModels`, `G.restModels`)

## 도구
- `python3 tools/font.py` 화면 글자를 바꾼 뒤 꼭 실행
- `python3 tools/cast.py <GLB 폴더> <이름>` 새 3D 악당 굽기
- `python3 tools/slim.py [이름 ...]` 구운 모델과 벽 그림 줄이기. 모델을 새로 구운 뒤 꼭 실행(이미 줄인 것은 건너뛴다). `node tools/tests/slim.js <줄이기 전 게임 폴더>`는 모양이 그대로인지 점마다 재 본다
- `node tools/tests/<이름>.js` 검사(Playwright 필요). 스크린샷은 `tools/tests/out/`
- `node tools/tests/maps.js home|night|office|den|city|sub|school|alley|roof|plant [x,y,z,yaw ...]` 지도 점검: 길이 다 이어지나, 끼는 곳이 없나, 사진
- `node tools/tests/learn.js [L|R|P|K|S|H|W]` 튜토리얼을 진짜 터치와 마우스로 끝까지 해 보기(가로, 이미 끝낸 사람이 다시 온 세로, 세로, PC, 건너뛰기, 앞으로 꾹 누른 채 시작하기), `node tools/tests/fresh.js` 새로 올린 뒤 폰에서 예전 파일과 새 파일이 안 섞이나, `node tools/tests/learn3.js [몇 곳]` 튜토리얼 자리 검사(빨리 감기), `node tools/tests/open3.js [몇 판]` 오프닝 속 튜토리얼 검사(어디서 물총을 줍고 어디를 보든 비둘기가 눈앞에 있지 않고, 화면만 돌려도 맞는지), `node tools/tests/pad.js` 화면 돌리기 표시가 다른 단추와 안 겹치나, `node tools/tests/fixes.js` 낭떠러지·다리·보스 길 검사(빨리 감기)
- `node tools/tests/exit.js [save|home|play|scene|aim|fit|pc]` 종료 단추와 위아래 시선: 한 번 묻고 첫 화면으로 나가나, 어느 장면에서 나가도 흔적이 없나, 예전 설정이 남은 폰도 위아래가 켜지나, 첫 화면의 보너스 단추로 들어갔다 나와도 '시작'은 1단계인가, 위의 세 단추가 다른 글과 안 겹치나
- `node tools/tests/sound.js [fx|mus]` 소리 파일을 다 받나, 모든 소리가 오류 없이 나나, 크기가 넘치지 않나. 녹음은 `out/snd_*.wav`
- `node tools/tests/water.js [가로x세로] [pc]` 소화전과 물통: 얼마 남았든 채워지나, 채우면 사라져 새 자리에 나오나, 총 위 알림이 뜨나, 바닥나면 찔끔 나오나
- `node tools/tests/view.js <단계> <이름> "x,z,yaw,pitch;…" [화질]` 어느 단계든 정한 자리에서 그림 찍기
- `node tools/tests/gfx.js` 고운 화면을 켜고 끄기, 느릴 때 내려가기, 셰이더 실패, 화질 설정. `node tools/tests/look.js <이름> [화질 칸] [가로x세로] [장면,장면]` 1단계의 정해진 자리에서 같은 장면을 찍는다(전후 비교용)
- `node tools/tests/day.js [가로x세로] [단계,단계]` 단계마다 연기 속 시작, 대사, 숫자가 다시 차지 않는지
- `node tools/tests/road.js [가로x세로]` 나아가는 단계: 장막, 뒤따르는 연기, 보스를 끄면 바로 끝나는 것까지. 자리마다 사진을 찍는다
- `node tools/tests/spin.js`, `night.js [가로x세로]`, `bell.js` 새 맵의 장치: 뺑뺑이, 막차 시계와 환풍구, 비상벨
- `node tools/tests/peek.js [가로x세로] [pc]` 사무실을 시작하기 직전의 비상벨 비추기: 멈춰 있나, 두 마디를 하나, 제자리로 돌아오나, 건너뛰기, 멈춤
- `node tools/tests/opening.js [가로x세로] [pc]` 오프닝을 처음부터 1단계까지, 다시 온 사람, 건너뛰기
- `node tools/tests/goals.js [가로x세로] [pc] [train|seek]` 열차, 숨바꼭질
- `node tools/tests/home.js [가로x세로]` 끝 장면: 공장 뒤 맑아진 집 앞, 현관, 마지막 결과
- `node tools/tests/end.js [단계,단계] [가로x세로]` 단계의 끝: 남은 비둘기가 꺼지고 안개가 걷히고 결과가 나오나. 사진도 찍는다
- `node tools/tests/arms.js [0] [잴 무기 번호들, rule, spawn]` 새 물총 셋(일회용). spawn: 단계마다 계속 나오나, 줍기, 다 쓰면 버리고 기본 물총으로 돌아가나(몇 분 걸린다). rule: 총마다의 규칙. 번호(예 `2345`): 한 통을 쓰는 시간과 한 마리, 세 마리에게 주는 힘. 그림은 `SIZE=832x384 node tools/tests/armshot.js <3~5> [이름]`(PC는 `PC=1`)
- `node tools/tests/rack.js` 총 그림 줄(총이 셋 이상일 때 잠깐 뜨는 것): 그림 위에서 걷기 시작하고 총이 바뀌어도 손을 떼면 멈추는지, 다른 단추와 안 겹치는지, 톡 치면 바뀌는지. 갤럭시 네 크기
- `PORT=8101 ST=<단계> W=<3~5> K=2 node tools/tests/bot.js` 로봇이 새 물총 하나만으로 단계를 해 본다
- `node tools/tests/live.js <주소> <이름> <가로x세로> [pc]` 공개 주소를 새 브라우저로 열어 첫 화면, 시험판이 숨었는지, 전체 화면, 1단계, 물총, 받은 양, 오류를 본다. 올리기 전에는 `SITE=<Jekyll로 구운 폴더>`를 주면 그 파일을 공개 주소인 것처럼 연다
- `node tools/tests/cold.js [A|S|B|Q|F|H|E|O|I]` 처음 온 사람의 첫 1분: 검은 화면까지 받는 양, 준비되기 전에 누르기, 타자마자 건너뛰기, 타는 중 화질 바꾸기, 파일 실패와 멈춤, 막대가 뒤로 안 가나, 아이폰 무음 모드 안내
- `node tools/tests/loading.js` 느린 인터넷, 파일 실패, 3D를 못 켜는 기기에서도 '불러오는 중'에 갇히지 않나
- `node tools/tests/boss.js` 단계마다 보스가 나오고, 공격하고, 지면 단계가 끝나나. 소화기 줍기와 버리기
- `node tools/tests/brain.js [단계 번호...]` 보스가 피하고 이어 치고 빈틈을 보이나, 전자담배 침이 얼굴에 붙나, 감전이 죽이지는 않나
- `node tools/tests/gat.js [가로x세로] [몇 가지만: 정규식]` 소나기 기관총과 보너스 단계: 단계마다 주는 충전식 물총, 2단계의 바꾸기 배우기, 보너스에서 기관총으로 바뀌기, 점점 빨라지기, 힘과 물, 소화전, 보너스의 상, 못 깼을 때 다음 단계로
- `node tools/tests/spk.js` 던지는 스프링클러: 나오는 단계와 자리, 줍기, 던진 자리, 8초 동안 주는 힘, 벽과 낭떠러지, 단추와 R 키
- `python3 tools/rifle.py`, `python3 tools/gatgun.py` 연발 소총과 소나기 기관총 모양 굽기(bpy가 든 파이썬). 보기는 `node tools/gunsheet.js rifle,gat 1400`
- `node tools/tests/den.js [가로x세로] [화질] [pic 또는 정규식]` 구구 소굴: 문이 차례로 터지나, 대걸레를 누르고 있으면 떼를 쓰나, 물폭탄이 차나, 소화기와 물폭탄이 번갈아 떨어지나, 두목을 끄면 끝나나, 못 깨도 다음 단계로 가나. `pic`은 사진만
- `node tools/tests/school.js` 큰 공: 물, 대걸레, 몸, 스탠드, 보스가 찬 공, 지도 밖으로 안 나가나
- `bash tools/tests/bots.sh "ST=1"` 자동 플레이로 난이도 재기
- `node tools/tests/curve.js` 단계별 난이도를 한 줄로 견주기: 사람처럼 늦게 반응하고 빗나가는 로봇 셋(빠른, 보통, 느린)이 단계마다 체력을 얼마나 잃는지. 단계와 판 수는 `ST=8,7 SK=slow K=6`, 다른 폴더의 게임은 `ROOT=<폴더>`. 로봇은 맵에 나온 새 물총을 주워 다 쓸 때까지 쓴다. `GUN=1`은 연발 소총만, `GUN=3`~`5`는 그 총을 끝없이, `GUN=6`은 소나기 기관총
- `node tools/icons.js && python3 tools/icons.py` 무기 버튼 그림을 3D 무기에서 다시 찍기
