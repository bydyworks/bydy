// 줄인 모델(tools/slim.py)이 원래 모양 그대로 풀리나. node slim.js <줄이기 전 게임 폴더>  점마다 2mm 안쪽, 면과 그림 자리가 같아야 한다
const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../..'), old = process.argv[2]; let bad = 0, n = 0, ms = 0;
const src = fs.readFileSync(root + '/js/models.js', 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), { slim, plain } = new Function(cut('  const b64 =', '  async function unpack') + 'return { slim, plain };')();
const read = f => { const w = { GUGU_MODELS: {} }; new Function('window', fs.readFileSync(f, 'utf8'))(w); return w.GUGU_MODELS; };
for (const f of fs.readdirSync(root + '/assets/m')) {
  if (!fs.existsSync(old + '/assets/m/' + f)) { console.log('견줄 것 없음', f); continue; }
  const A = read(old + '/assets/m/' + f), B = read(root + '/assets/m/' + f);
  for (const k in A) {
    const a = (A[k].v === 2 ? slim : plain)(A[k]), t = performance.now(), b = (B[k].v === 2 ? slim : plain)(B[k]), d = performance.now() - t; ms += d; let e = 0, u = 0, same = a.idx.length === b.idx.length && a.frames.length === b.frames.length;
    if (same) for (let i = 0; i < a.idx.length; i++) { const p = a.idx[i], q = b.idx[i]; for (let c = 0; c < 2; c++) u = Math.max(u, Math.abs(a.uv[p * 2 + c] - b.uv[q * 2 + c])); for (let g = 0; g < a.frames.length; g++) { const x = a.frames[g], y = b.frames[g]; e = Math.max(e, Math.hypot(x[p * 3] - y[q * 3], x[p * 3 + 1] - y[q * 3 + 1], x[p * 3 + 2] - y[q * 3 + 2])); } }
    const ok = same && e < 0.0022 && u < 0.0003 && JSON.stringify(A[k].clips) === JSON.stringify(B[k].clips) && JSON.stringify(A[k].mouths) === JSON.stringify(B[k].mouths); n++; if (!ok) bad++; if (!ok || process.env.V) console.log(ok ? '통과' : '실패', k, '오차 ' + (e * 1000).toFixed(2) + 'mm', '그림 자리 ' + u.toFixed(5), '푸는 데 ' + d.toFixed(0) + 'ms');
  }
}
console.log(n + '개', bad ? '문제 ' + bad : '모두 통과', '푸는 시간 합계 ' + ms.toFixed(0) + 'ms'); process.exit(bad ? 1 : 0);
