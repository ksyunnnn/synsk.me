import json, colorsys
from PIL import Image
base='../desk-04/design/color-brief-refs/'
files={'7':'7-steel-mezzanine-studio_建物の呼吸_決まった場所に無造作.png','8':'8-truss-brick-lounge_建物の呼吸.png','9':'9-arched-factory-hall_天井が高く、梁が見える.png'}
out={}
for k,fn in files.items():
    im=Image.open(base+fn).convert('RGB'); w,h=im.size; px=im.load()
    sel=[]; pos=[]
    for y in range(0,h,2):
        for x in range(0,w,2):
            r,g,b=px[x,y]; hh,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255)
            if s>0.35 and 0.18<l<0.8: sel.append((r,g,b)); pos.append((x,y))
    if not sel: continue
    tmp=Image.new('RGB',(len(sel),1)); tmp.putdata(sel)
    q=tmp.quantize(colors=6,method=Image.Quantize.MEDIANCUT); pal=q.getpalette()
    data=list(q.getdata()); res=[]
    for c,i in sorted(q.getcolors(),reverse=True):
        rgb=tuple(pal[i*3:i*3+3]); idx=[n for n,v in enumerate(data) if v==i]
        xs=sorted(pos[n][0] for n in idx); ys=sorted(pos[n][1] for n in idx)
        res.append({'hex':'#%02X%02X%02X'%rgb,'share':round(c/(w*h/4)*100,2),'at':[xs[len(xs)//2],ys[len(ys)//2]]})
    out[k]=res; print('==',k,'saturated px share %.1f%%'%(len(sel)/(w*h/4)*100))
    for r in res: print('  ',r)
json.dump(out,open('public/_palettes/accents.json','w'),indent=1)
