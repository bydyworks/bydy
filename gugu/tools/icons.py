# tools/icons.js가 찍은 무기 셋을 다듬어 art/guns.png(3칸)로 모은다
import os; from PIL import Image, ImageFilter
H=os.path.dirname(os.path.abspath(__file__)); N=96; out=Image.new('RGBA',(N*3,N))
for i in range(3):
    m=Image.open(f'{H}/tests/out/gun{i}.png').convert('RGBA'); m=m.crop(m.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox()); k=(N-10)/max(m.size)
    m=m.convert('RGBa').resize((round(m.width*k),round(m.height*k)),Image.BOX).convert('RGBA'); a=m.getchannel('A').point(lambda v:255 if v>110 else 0); m.putalpha(a)
    c=Image.new('RGBA',(N,N)); c.paste(m,((N-m.width)//2,(N-m.height)//2),m); e=c.getchannel('A').filter(ImageFilter.MaxFilter(5)); b=Image.new('RGBA',(N,N),(14,16,22,255)); b.putalpha(e); b.alpha_composite(c); out.paste(b,(i*N,0))
out.quantize(128,method=Image.Quantize.FASTOCTREE,dither=0).save(H+'/../art/guns.png',optimize=True)
