# 手繪美術切圖：art-src（Gemini 產的原圖）→ public/art（圖示切片、主角去背、背景）
# 用法：python scripts/cut-art.py art-src public/art（需要 pillow、numpy）
import sys, os, shutil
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
# 第二批新遊戲圖示（icons-c，3×3 只用前 7 格；png 或 webp 都可以，沒有就跳過）
C = ['shikaku', 'fillomino', 'hitori', 'binairo', 'suguru', 'pentomino', 'codebreak']
sheet_c = next((f'{src}/icons-c.{e}' for e in ('webp', 'png', 'jpg') if os.path.exists(f'{src}/icons-c.{e}')), None)
if sheet_c:
    im = Image.open(sheet_c).convert('RGB')
    W, H = im.size
    for i, k in enumerate(C):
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

def drop_specks(im, min_px=40):
    """去掉很小的雜點（保留問號、燈泡光芒這類小筆畫）"""
    a = np.asarray(im.getchannel('A')) > 20
    h, w = a.shape
    lab = np.zeros((h, w), bool)
    kill = np.zeros((h, w), bool)
    for y0, x0 in zip(*np.nonzero(a)):
        if lab[y0, x0]: continue
        lab[y0, x0] = True
        q = deque([(y0, x0)]); pts = []
        while q:
            y, x = q.popleft(); pts.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and a[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = True; q.append((ny, nx))
        ys, xs = zip(*pts)
        edge = min(ys) == 0 or min(xs) == 0 or max(ys) == h - 1 or max(xs) == w - 1
        if len(pts) < min_px or (edge and len(pts) < h * w * 0.03):  # 鄰格跑進來的碎片
            kill[list(ys), list(xs)] = True
    arr = np.asarray(im).copy()
    arr[kill, 3] = 0
    return Image.fromarray(arr, 'RGBA')

def grid(sheet, names, folder, size, cols=3, rows=3, thr=236):
    """把一張 cols×rows 的圖表切成單張去背小圖"""
    im = Image.open(f'{src}/{sheet}')
    W, H = im.size
    os.makedirs(f'{out}/{folder}', exist_ok=True)
    for i, k in enumerate(names):
        r, c = divmod(i, cols)
        cell = im.crop((c * W // cols, r * H // rows, (c + 1) * W // cols, (r + 1) * H // rows))
        cut = drop_specks(cutout(cell, thr))
        cut = cut.crop(bbox(cut))
        cut.thumbnail((size, size), Image.LANCZOS)
        cut.save(f'{out}/{folder}/{k}.webp', quality=86)

# 主角動作與表情（藍＝0、黑＝1；p 動作、f 表情）
POSES = ['wave', 'think', 'idea', 'cheer', 'wow', 'sleep', 'look', 'read', 'write']
FACES = ['star', 'cry', 'angry', 'love', 'wink', 'dizzy', 'salute', 'whistle', 'dance']
for i, who in enumerate(('blue', 'black')):
    grid(f'{who}-poses.webp', [f'{i}-{k}' for k in POSES], 'hero', 360)
    grid(f'{who}-faces.webp', [f'{i}-{k}' for k in FACES], 'hero', 360)
# 遊戲內工具列圖示
grid('tools-a.webp', ['hint', 'restart', 'undo', 'pencil', 'eraser', 'skip', 'menu', 'help', 'pause'], 'tools', 144)
grid('tools-b.webp', ['fill', 'cross', 'dot', 'grass', 'line', 'star', 'tent', 'iceberg', 'wave'], 'tools', 144)
# 徽章與成就圖示
grid('medals.webp', ['bronze', 'silver', 'gold', 'blue', 'black', 'locked'], 'medals', 200, 3, 2)
grid('trophies.webp', ['steps', 'books', 'fire', 'cup', 'map', 'bolt', 'clock', 'magnifier', 'crown'], 'trophies', 144)
# 介面元件
grid('ui-parts.webp', ['sign', 'btn-yellow', 'btn-blue', 'btn-pink', 'panel', 'tile', 'tile-done', 'flag', 'ribbon'], 'ui', 400)
# 選關木牌（依難度上色）：art-src/tiles-diff.{webp,png,jpg} 3×3 前 8 格；沒有就跳過
for e in ('webp', 'png', 'jpg'):
    if os.path.exists(f'{src}/tiles-diff.{e}'):
        grid(f'tiles-diff.{e}', [f'tile-{d}{x}' for d in ('easy', 'medium', 'hard', 'expert') for x in ('', '-done')], 'ui', 400)
        break

# 封面直接用原圖（再壓縮畫質會變差）
shutil.copyfile(f'{src}/title.webp', f'{out}/title.webp')
# 其他大圖：重新壓縮，加快載入
for f in ('lobby.webp', 'lobby-mobile.webp', 'win.webp'):
    Image.open(f'{src}/{f}').convert('RGB').save(f'{out}/{f}', quality=78, method=6)
paper = Image.open(f'{src}/paper.webp').convert('RGB').resize((512, 512), Image.LANCZOS)
paper.save(f'{out}/paper.webp', quality=70, method=6)
# 圖片拼圖：50 張 2×2 圖表 → 200 張 600×600（jigsaw/<難度序*50+關卡-1>.webp；第 n 張圖表的 4 格分給 4 個難度的第 n 關）
os.makedirs(f'{out}/jigsaw', exist_ok=True)
def trim_white(a):
    """去掉四周白邊（格子間的白縫）"""
    ink = a.min(2) < 232
    rows = np.nonzero(ink.mean(1) > 0.5)[0]; cols = np.nonzero(ink.mean(0) > 0.5)[0]
    return a[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
for n in range(1, 51):
    path = f'{src}/jigsaw-{n}.webp'
    if not os.path.exists(path): continue
    a = np.asarray(Image.open(path).convert('RGB'))
    H, W = a.shape[:2]
    for q in range(4):
        r, c = divmod(q, 2)
        cell = trim_white(a[r * H // 2:(r + 1) * H // 2, c * W // 2:(c + 1) * W // 2])
        h, w = cell.shape[:2]
        m = min(h, w); y0, x0 = (h - m) // 2, (w - m) // 2
        inset = max(2, m // 60)  # 切掉殘留的邊線
        sq = cell[y0 + inset:y0 + m - inset, x0 + inset:x0 + m - inset]
        Image.fromarray(sq).resize((600, 600), Image.LANCZOS).save(f'{out}/jigsaw/{q * 50 + n - 1}.webp', quality=76, method=6)
print('ok')
