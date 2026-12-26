# 자동 플레이로 난이도 재기 (한 번에 4개까지). 예: bash tools/tests/bots.sh "ST=1" "ST=1 SLOW=1"
# ST=단계 배열 번호(0~4, 너구리굴 5), SLOW=1 사람처럼 느린 봇, K=반복 횟수
cd "$(dirname "$0")"; R=out/bots; mkdir -p $R; n=0
for a in "$@"; do n=$((n+1)); (env $a K=${K:-1} REAL=1 PORT=$((8520+n)) timeout 117 node bot.js >$R/$n 2>&1) & done; wait
n=0; for a in "$@"; do n=$((n+1)); echo "[$a]"; grep -o '^[a-z]* s[0-9]\|"ends":"[^"]*"\|"t":"[0-9]*"\|"kills":"[^"]*"\|"hitPerMin":"[^"]*"\|"minAir":"[^"]*"\|.*Error.*' $R/$n | tr '\n' ' '; echo; done
