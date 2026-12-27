# 고운 재질 그림을 만든다: 원본 PNG(2048) -> assets/t2/<이름>.js. 폴더에 있는 것만 새로 굽는다
# 원본은 저장소에 두지 않는다. 다시 만들려면 원본 폴더를 인자로 준다: python3 tools/tex2.py <원본 폴더>
import base64, io, json, sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '../assets/t2')
# 이름: (크기, 품질, 이어 붙일 폭, 얼룩 고르게)
SET = {'asphalt': (768, 74, 0.12, True), 'paving': (768, 76, 0, False), 'marble': (640, 74, 0, False), 'tower': (768, 78, 0, False), 'tower2': (768, 78, 0, False), 'tower3': (768, 78, 0, False), 'leaf': (512, 76, 0.1, False), 'deck': (640, 76, 0, False),
       'concrete': (640, 74, 0.04, True), 'brick': (768, 72, 0.04, True), 'facade': (768, 76, 0, False), 'apt': (768, 76, 0, False), 'floor': (640, 72, 0, True), 'tile': (640, 74, 0, True), 'store': (768, 78, 0, False), 'shutter': (640, 74, 0.05, True), 'plate': (640, 74, 0, True), 'steel': (640, 74, 0.05, False), 'roof': (640, 72, 0, True), 'ballast': (640, 70, 0.1, True), 'sand': (640, 72, 0.1, True), 'lawn': (640, 70, 0.1, True), 'rubber': (640, 70, 0, True), 'pile': (512, 72, 0, True), 'ceil': (512, 74, 0, True), 'oak': (640, 74, 0, False), 'furnace': (640, 74, 0.05, True),
       'room': (640, 76, 0.04, False), 'carpet': (640, 72, 0.06, False), 'crate': (512, 74, 0, False), 'hazard': (512, 74, 0, False), 'bale': (512, 70, 0, False)}
for k, (n, q, w, flat) in SET.items():
    if not os.path.exists(f'{SRC}/{k}.png'): continue
    im = Image.open(f'{SRC}/{k}.png').convert('RGB').resize((n, n), Image.LANCZOS)
    if flat:  # 큰 얼룩을 빼서 되풀이가 눈에 안 띄게
        b = np.asarray(Image.fromarray(np.tile(np.asarray(im), (3, 3, 1))).filter(ImageFilter.GaussianBlur(n / 9)).crop((n, n, 2 * n, 2 * n)), float); a = np.asarray(im, float); im = Image.fromarray(np.clip(a - (b - b.mean((0, 1))) * 0.8, 0, 255).astype('uint8'))
    if w:  # 가장자리를 반대쪽과 섞어 이음매를 없앤다
        a = np.asarray(im, float); m = int(n * w)
        for ax in (1, 0):
            r = np.roll(a, n // 2, ax); d = np.abs(np.arange(n) - (n - 1) / 2); t = np.clip(1 - (d - (n / 2 - m)) / m, 0, 1); t = t * t * (3 - 2 * t); t = t[None, :, None] if ax else t[:, None, None]; a = a * t + r * (1 - t)
        im = Image.fromarray(a.clip(0, 255).astype('uint8'))
    f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=6); open(f'{OUT}/{k}.js', 'w').write(f'(window.GUGU_T2||={{}}).{k}="data:image/webp;base64,{base64.b64encode(f.getvalue()).decode()}";\n'); print(k, len(f.getvalue()) // 1024, 'KB')
