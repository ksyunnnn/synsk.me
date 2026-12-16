import json, colorsys
from PIL import Image
base='../desk-04/design/color-brief-refs/'
files={'7':'7-steel-mezzanine-studio_建物の呼吸_決まった場所に無造作.png','8':'8-truss-brick-lounge_建物の呼吸.png','9':'9-arched-factory-hall_天井が高く、梁が見える.png'}
def lum(c):
    def f(v):
        v/=255; return v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4
    r,g,b=c; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
out={}
for k,fn in files.items():
    im=Image.open(base+fn).convert('RGB')
    q=im.quantize(colors=16, method=Image.Quantize.MEDIANCUT)
    pal=q.getpalette()[:48]; counts=sorted(q.getcolors(), reverse=True)
    total=sum(c for c,_ in counts)
    cols=[]
    for c,i in counts:
        rgb=tuple(pal[i*3:i*3+3]); h,l,s=colorsys.rgb_to_hls(*[v/255 for v in rgb])
        cols.append({'hex':'#%02X%02X%02X'%rgb,'share':round(c/total*100,1),'L':round(lum(rgb),3),'sat':round(s,2)})
    out[k]=cols
    print('==',k)
    for c in sorted(cols,key=lambda x:-x['L']): print('  ',c)
json.dump(out,open('public/_palettes/quant.json','w'),indent=1)
