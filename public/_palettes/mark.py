# 比べるページの画像（img7.jpg・img8.jpg・img9.jpg）を作る。元の画像は desk-04 の design/color-brief-refs/ にあり、
# ほかのサイトの写真なのでリポジトリに入れない。palettes.json の from にある「位置 x,y」に印を付ける。
# 走らせ方：リポジトリの直下で python3 public/_palettes/mark.py
import json, re
from PIL import Image, ImageDraw
base = '../desk-04/design/color-brief-refs/'
files = {'img7': '7-steel-mezzanine-studio_建物の呼吸_決まった場所に無造作.png', 'img8': '8-truss-brick-lounge_建物の呼吸.png', 'img9': '9-arched-factory-hall_天井が高く、梁が見える.png'}
for p in json.load(open('public/_palettes/palettes.json')):
    if p['id'] not in files:
        continue
    im = Image.open(base + files[p['id']]).convert('RGB')
    d = ImageDraw.Draw(im)
    for role, txt in p['from'].items():
        m = re.search(r'位置 (\d+),(\d+)', txt)
        if not m:
            continue
        x, y = int(m.group(1)), int(m.group(2))
        d.ellipse([x - 12, y - 12, x + 12, y + 12], outline=(255, 255, 255), width=4)
        d.ellipse([x - 9, y - 9, x + 9, y + 9], outline=(0, 0, 0), width=2)
        d.rectangle([x + 14, y - 10, x + 14 + 8 * len(role), y + 8], fill=(0, 0, 0))
        d.text((x + 16, y - 8), role, fill=(255, 255, 255))
    im.thumbnail((720, 720))
    im.save(f"public/_palettes/{p['id']}.jpg", quality=85)
