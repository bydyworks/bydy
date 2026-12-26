# 게임에 나오는 글자만 담은 글꼴(font.css)을 다시 만든다. 화면 글자를 바꾸면 꼭 실행: python3 tools/font.py  (pip install fonttools brotli)
import base64,glob,os,subprocess,tempfile
H=os.path.dirname(os.path.abspath(__file__)); G=H+'/../'; D=tempfile.mkdtemp()+'/'
t=''.join(open(p,encoding='utf-8').read() for p in [G+'index.html']+glob.glob(G+'js/*.js'))
open(D+'g.txt','w').write(''.join(sorted(set(t)|set(map(chr,range(32,127))))))
subprocess.check_call(['pyftsubset',H+'/Galmuri11-Bold.ttf','--text-file='+D+'g.txt','--flavor=woff2','--output-file='+D+'g.woff2'])
b=base64.b64encode(open(D+'g.woff2','rb').read()).decode()
open(G+'font.css','w').write('/* Galmuri11 Bold (SIL Open Font License 1.1, https://github.com/quiple/galmuri). 게임에 쓰는 글자만 담음 */\n@font-face { font-family: "Galmuri11"; font-weight: 700; src: url(data:font/woff2;base64,'+b+') format("woff2"); }\n')
