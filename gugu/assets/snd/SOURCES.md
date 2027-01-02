# 소리 출처
모두 `tools/sounds.py`로 다듬어 구웠다. 원본은 저장소에 없다.

| 파일 | 내용 | 출처와 조건 |
|---|---|---|
| `mus.js` | 첼로, 바이올린, 호른, 트롬본, 팀파니, 큰북, 우드블록 실제 녹음 | VSCO 2 Community Edition, VCSL (Sam Gossner / Versilian Studios), CC0. npm `@minicut/music-samples-1`, `-2` |
| `mus.js`의 탬버린, `fx.js`의 부딪힘, 발소리, 물, 천, 금속 | 녹음한 효과음 | Kenney, OpenGameArt, Freesound의 CC0 소리. npm `game-sound-effects` 0.2.6 |
| `fx.js`의 수정, 종 | 유리, 종 실제 녹음 | OpenGameArt와 Kenney의 CC0 소리. npm `game-sound-effects` 0.2.6. `tools/sounds.py <원본> extra`로 더함 |
| `fx.js`의 기침, 비둘기, 물총, 침, 감전, 열차, 연막탄 | 이 게임을 위해 만든 소리 | Higgsfield(Mirelo 효과음 모델)로 생성 |
| `amb_*.js` | 단계별 주변 소리 | 도로, 바람, 사람들 실제 녹음(`game-sound-effects`의 CC0)에 생성한 소리를 섞음 |
| `snipe.js` | 뒷골목 저격의 총소리, 헤드킬, 날갯짓, 올킬 팡파르 | 새로 받은 소리 없음. 위의 `fx.js`와 `mus.js`를 `tools/snipe_snd.py`로 자르고 겹쳐 만듦. 골목의 되울림은 계산으로 만든 것 |

물총, 물 튀김, 날갯짓, 뺨 치기는 생성한 소리에 실제 녹음을 겹쳤다.
CC0는 출처를 적지 않아도 게임에 쓰고 나눠 줄 수 있는 조건이다. 곡과 연주 순서는 `js/audio.js`에 직접 썼다.
Artlist 소리는 일반 요금제로 게임에 넣을 수 없어 쓰지 않았다.
