from PIL import Image, ImageDraw, ImageFont
import os

ROOT = "/Volumes/lucahdd/Antigravity/qingdao-jaro-talk"
PUB = os.path.join(ROOT, "public")
os.makedirs(PUB, exist_ok=True)

def font(size):
    for p, idx in [("/System/Library/Fonts/STHeiti Medium.ttc", 0), ("/System/Library/Fonts/Hiragino Sans GB.ttc", 1)]:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size, index=idx)
            except Exception:
                pass
    return ImageFont.load_default()

def make(size=1024, pad_ratio=0.0, bg_full=False):
    S = size
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    inset = int(S * pad_ratio)
    r = int((S - 2 * inset) * 0.23)
    # 세로 그라디언트 블루
    grad = Image.new("RGBA", (S, S))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        t = y / S
        c = (int(70 + (27 - 70) * t), int(150 + (100 - 150) * t), int(255 + (218 - 255) * t), 255)
        gd.line([(0, y), (S, y)], fill=c)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    if bg_full:
        md.rectangle([0, 0, S, S], fill=255)
    else:
        md.rounded_rectangle([inset, inset, S - inset, S - inset], radius=r, fill=255)
    img.paste(grad, (0, 0), mask)
    # 말풍선
    cx, cy = S // 2, int(S * 0.47)
    bw, bh = int(S * 0.56), int(S * 0.44)
    d.rounded_rectangle([cx - bw // 2, cy - bh // 2, cx + bw // 2, cy + bh // 2], radius=int(bh * 0.32), fill=(255, 255, 255, 255))
    tail = [(cx - int(S * 0.12), cy + bh // 2 - 4), (cx - int(S * 0.2), cy + bh // 2 + int(S * 0.1)), (cx - int(S * 0.01), cy + bh // 2 - 4)]
    d.polygon(tail, fill=(255, 255, 255, 255))
    f = font(int(S * 0.27))
    txt = "说"
    bb = d.textbbox((0, 0), txt, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    d.text((cx - tw / 2 - bb[0], cy - th / 2 - bb[1]), txt, font=f, fill=(27, 100, 218, 255))
    return img

master = make(1024)
master.save(os.path.join(ROOT, "icon_master.png"))
for s, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")]:
    master.resize((s, s), Image.LANCZOS).save(os.path.join(PUB, name))

# 안드로이드 런처 아이콘
res = os.path.join(ROOT, "android/app/src/main/res")
if os.path.isdir(res):
    sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    fg_sizes = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    full = make(1024, bg_full=True)
    for k, s in sizes.items():
        dd = os.path.join(res, f"mipmap-{k}")
        os.makedirs(dd, exist_ok=True)
        ic = master.resize((s, s), Image.LANCZOS)
        ic.save(os.path.join(dd, "ic_launcher.png"))
        ic.save(os.path.join(dd, "ic_launcher_round.png"))
        fs = fg_sizes[k]
        fg = Image.new("RGBA", (fs, fs), (0, 0, 0, 0))
        inner = full.resize((int(fs * 0.70), int(fs * 0.70)), Image.LANCZOS)
        # 적응형 아이콘: 전경은 전체를 채우고 배경색과 동일하게
        fg = full.resize((fs, fs), Image.LANCZOS)
        fg.save(os.path.join(dd, "ic_launcher_foreground.png"))
    print("android icons updated")
print("done")
