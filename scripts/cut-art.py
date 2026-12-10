# 手繪美術切圖：art-src（Gemini 產的原圖）→ public/art（圖示切片、主角去背、背景）
# 用法：python scripts/cut-art.py art-src public/art（需要 pillow、numpy）
import sys, shutil, os
from collections import deque
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)

def flood_bg(rgb, is_bg):
    """從邊緣做 flood fill，回傳背景遮罩"""
    h, w = is_bg.shape
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and is_bg[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return seen

def soften(alpha):
    """邊緣 1px 半透明，避免鋸齒白邊"""
    a = alpha.astype(np.float32)
    p = np.pad(a, 1, mode='edge')
    blur = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + a) / 5
    return np.minimum(a, blur * 1.0 + 0).clip(0, 255).astype(np.uint8)

def big_parts(fg):
    """只留大塊前景（去掉背景殘留的小雜點）"""
    h, w = fg.shape
    lab = np.zeros((h, w), np.int32)
    keep = np.zeros((h, w), bool)
    n = 0
    for y0, x0 in zip(*np.nonzero(fg)):
        if lab[y0, x0]: continue
        n += 1; lab[y0, x0] = n
        q = deque([(y0, x0)]); pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n; q.append((ny, nx))
        if len(pts) > h * w * 0.02:
            ys, xs = zip(*pts); keep[list(ys), list(xs)] = True
    return keep

def cutout(img, thr, keep_big=False):
    rgb = np.asarray(img.convert('RGB')).astype(np.int16)
    mx, mn = rgb.max(2), rgb.min(2)
    is_bg = (mn > thr) & (mx - mn < 18)
    bg = flood_bg(rgb, is_bg)
    fg = ~bg
    if keep_big:
        fg = big_parts(fg)
    alpha = np.where(fg, 255, 0).astype(np.uint8)
    alpha = soften(alpha)
    rgba = np.dstack([rgb.astype(np.uint8), alpha])
    return Image.fromarray(rgba, 'RGBA')

def bbox(im):
    return im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()

# 遊戲圖示
A = ['sudoku', 'nonogram', 'slitherlink', 'hashi', 'starbattle', 'sokoban', 'iceslide', 'kakuro', 'slide']
B = ['tents', 'battleships', 'futoshiki', 'skyscrapers', 'akari', 'klotski', 'kenken', 'jigsaw', 'nurikabe']
os.makedirs(f'{out}/icons', exist_ok=True)
for sheet, keys in (('icons-a.webp', A), ('icons-b.webp', B)):
    im = Image.open(f'{src}/{sheet}')
    W, H = im.size
    for i, k in enumerate(keys):
        r, c = divmod(i, 3)
        cell = im.crop((c * W // 3, r * H // 3, (c + 1) * W // 3, (r + 1) * H // 3))
        cut = cutout(cell, 236)
        cut = cut.crop(bbox(cut))
        cut.thumbnail((240, 240), Image.LANCZOS)
        cut.save(f'{out}/icons/{k}.webp', quality=88)
lits = cutout(Image.open(f'{src}/lits.webp'), 236)
lits = lits.crop(bbox(lits)); lits.thumbnail((240, 240), Image.LANCZOS)
lits.save(f'{out}/icons/lits.webp', quality=88)

# 主角企鵝：去掉假的棋盤格背景，左右切成兩張
pg = cutout(Image.open(f'{src}/penguin.png'), 140, True)
a = np.asarray(pg.getchannel('A'))
cols = (a > 20).sum(0)
mid_lo, mid_hi = pg.width // 3, pg.width * 2 // 3
split = mid_lo + int(np.argmin(cols[mid_lo:mid_hi]))
for i, box in enumerate(((0, 0, split, pg.height), (split, 0, pg.width, pg.height))):
    p = pg.crop(box)
    p = p.crop(bbox(p))
    p.thumbnail((420, 420), Image.LANCZOS)
    p.save(f'{out}/hero-{i}.webp', quality=90)
    print('hero', i, p.size)

for f in ('title.webp', 'lobby.webp', 'lobby-mobile.webp'):
    shutil.copy(f'{src}/{f}', f'{out}/{f}')
print('ok')
