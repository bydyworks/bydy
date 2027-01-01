# tools/icons.js가 찍은 무기를 차례로 다듬어 art/guns.png(8칸)로 모은다
import os; from PIL import Image, ImageFilter
H=os.path.dirname(os.path.abspath(__file__)); N=96; out=Image.new('RGBA',(N*8,N))
for i in range(8):
    m=Image.open(f'{H}/tests/out/gun{i}.png').convert('RGBA'); m=m.crop(m.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox()); k=(N-10)/max(m.size)*(1.07 if 2<i<6 or i==7 else 1)
    m=m.convert('RGBa').resize((round(m.width*k),round(m.height*k)),Image.BOX).convert('RGBA'); a=m.getchannel('A').point(lambda v:255 if v>110 else 0); m.putalpha(a)
    c=Image.new('RGBA',(N,N)); c.paste(m,((N-m.width)//2,(N-m.height)//2),m); e=c.getchannel('A').filter(ImageFilter.MaxFilter(5)); b=Image.new('RGBA',(N,N),(14,16,22,255)); b.putalpha(e); b.alpha_composite(c); out.paste(b,(i*N,0))
out.quantize(200,method=Image.Quantize.FASTOCTREE,dither=0).save(H+'/../art/guns.png',optimize=True)
# 황금 물총의 큰 그림(보너스 단계 결과 화면): node tools/gunsheet.js gold 1400 이 찍은 앞모습
h=f'{H}/tests/out/g_gold_hero.png'
if os.path.exists(h): m=Image.open(h).convert('RGBA'); m=m.crop(m.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()); m=m.convert('RGBa').resize((720,round(m.height*720/m.width)),Image.LANCZOS).convert('RGBA'); m.save(H+'/../art/gold.webp',quality=88,method=6)
