# Periverse ikonlarını üretir (web + mobil). Accent yalnızca logoda.
import sys
from PIL import Image, ImageDraw
ACC=(255,106,26,255); BG=(11,11,16,255)
def logo(size, pad_ratio=0.18, bg=BG, radius_ratio=0.22, transparent=False):
    S=size*4
    im=Image.new('RGBA',(S,S),(0,0,0,0) if transparent else (0,0,0,0))
    d=ImageDraw.Draw(im)
    if not transparent:
        d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*radius_ratio),fill=bg)
    c=S/2; R=S*(0.5-pad_ratio)
    w=max(2,int(R*0.2))
    d.ellipse([c-R*0.82,c-R*0.82,c+R*0.82,c+R*0.82],outline=ACC,width=w)
    r=R*0.3; d.ellipse([c-r,c-r,c+r,c+r],fill=ACC)
    orb=Image.new('RGBA',(S,S),(0,0,0,0)); od=ImageDraw.Draw(orb)
    od.ellipse([c-R*1.0,c-R*0.36,c+R*1.0,c+R*0.36],outline=ACC,width=max(2,int(w*0.6)))
    orb=orb.rotate(25,resample=Image.BICUBIC,center=(c,c))
    im.alpha_composite(orb)
    return im.resize((size,size),Image.LANCZOS)
web=sys.argv[1]; mob=sys.argv[2]
logo(192).save(f'{web}/icon-192.png'); logo(512).save(f'{web}/icon-512.png')
logo(512,pad_ratio=0.28,radius_ratio=0).save(f'{web}/icon-maskable-512.png')
logo(1024,radius_ratio=0).save(f'{mob}/icon.png')
logo(1024,pad_ratio=0.32,transparent=True).save(f'{mob}/adaptive-icon.png')
logo(512,pad_ratio=0.32,transparent=True).save(f"{mob}/splash-icon.png")
sp=Image.new('RGBA',(1284,2778),BG); l=logo(520,transparent=True); sp.alpha_composite(l,((1284-520)//2,(2778-520)//2-120)); sp.save(f'{mob}/splash.png')
logo(48).save(f'{mob}/favicon.png')
print('ok')
