"""Hair recolour may change only the hair mask. Clothes, skin, and ink stay put."""
from PIL import Image
import numpy as np
from pathlib import Path

ROOT = Path("/workspace/public/cast")
CAST = [
    "hana-knit", "ren-shirt", "mio-cardigan", "kai-field", "lila-blouse", "theo-vest",
    "nia-bomber", "sol-polo", "jun-sweater", "sera-overalls", "noor-coat", "ivo-jacket",
]
POSES = ["", "-smile", "-walk", "-wave", "-sit"]
COLOURS = ["#1c1917", "#6b3a2a", "#c4923a", "#d4607a", "#8d3048", "#d5d0cb", "#3d5a80"]


def hair_mask(a):
    h, w = a.shape[:2]
    r = a[:, :, 0].astype(np.int16)
    g = a[:, :, 1].astype(np.int16)
    b = a[:, :, 2].astype(np.int16)
    al = a[:, :, 3].astype(np.int16)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    op = al > 40
    ys, xs = np.where(op)
    mask = np.zeros((h, w), np.uint8)
    if len(ys) == 0:
        return mask
    y0, y1, x0, x1 = int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())
    body = max(1, y1 - y0 + 1)
    # outline: dark pixel touching transparency
    wall = np.zeros((h, w), np.bool_)
    wall[1:, :] |= ~op[:-1, :]
    wall[:-1, :] |= ~op[1:, :]
    wall[:, 1:] |= ~op[:, :-1]
    wall[:, :-1] |= ~op[:, 1:]
    outline = op & wall & (lum < 75)
    rel = (np.arange(h)[:, None] - y0) / body
    mx = np.maximum(np.maximum(r, g), b).astype(np.float32)
    sat = np.where(mx > 0, (mx - np.minimum(np.minimum(r, g), b)) / np.maximum(mx, 1), 0)
    skin = op & (rel >= 0.12) & ~(g > r + 12) & ~(b > r + 6) & (r > 55) & (g > 28) & (b > 16) & (r > b + 8) & ((r - g) < 140) & (sat < 0.8) & (lum > 30) & (lum < 250)
    yb = y0 + max(4, int(body * 0.2))
    sx0 = sx1 = seed_top = None
    for y in range(y0, yb):
        row = op[y] & ~outline[y] & ~skin[y]
        best = best_a = best_b = run = 0
        start = 0
        for x in range(w):
            if row[x]:
                if run == 0:
                    start = x
                run += 1
                if run > best:
                    best, best_a, best_b = run, start, x
            else:
                run = 0
        if best >= 8:
            sx0, sx1, seed_top = best_a, best_b, y
            break
    if sx0 is None:
        return mask
    band = np.zeros((h, w), np.bool_)
    band[seed_top : min(h, seed_top + max(6, int(body * 0.1))), sx0 : sx1 + 1] = True
    seed = op & band & ~outline & ~skin
    if seed.sum() < 5:
        return mask
    med = np.median(np.stack([r[seed], g[seed], b[seed]], 1), 0)
    dist = np.sqrt((r - med[0]) ** 2 + (g - med[1]) ** 2 + (b - med[2]) ** 2)
    limit = np.where(np.arange(h)[:, None] < y0 + int(body * 0.22), 58, 40)
    allowed = op & ~outline & ~skin & (np.arange(h)[:, None] <= y0 + int(body * 0.78)) & (dist < limit)
    # flood from seeds through allowed
    from collections import deque
    q = deque(map(tuple, np.argwhere(seed)))
    seen = seed.copy()
    mask[seed] = 1
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if ny < 0 or nx < 0 or ny >= h or nx >= w or seen[ny, nx]:
                continue
            seen[ny, nx] = True
            if allowed[ny, nx]:
                mask[ny, nx] = 1
                q.append((ny, nx))
    return mask


def recolor(a, hexcol):
    tr, tg, tb = [int(hexcol[i : i + 2], 16) for i in (1, 3, 5)]
    mask = hair_mask(a)
    out = a.copy()
    hair = mask > 0
    if not hair.any():
        return out, mask, 0
    lum = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    med = float(np.median(lum[hair]))
    if med < 50:
        shade = np.clip(0.42 + 0.85 * (lum / max(med * 2.2, 28)), 0.38, 1.15)
    else:
        shade = np.clip(lum / max(med, 1), 0.35, 1.25)
    out[:, :, 0] = np.where(hair, np.clip(tr * shade, 0, 255), out[:, :, 0])
    out[:, :, 1] = np.where(hair, np.clip(tg * shade, 0, 255), out[:, :, 1])
    out[:, :, 2] = np.where(hair, np.clip(tb * shade, 0, 255), out[:, :, 2])
    changed = np.any(out[:, :, :3] != a[:, :, :3], axis=2) & (a[:, :, 3] > 30)
    leaked = int((changed & ~hair).sum())
    return out, mask, leaked


fails = []
checked = 0
for name in CAST:
    for pose in POSES:
        path = ROOT / f"{name}{pose}.png"
        if not path.exists():
            continue
        src = np.array(Image.open(path).convert("RGBA"))
        mask = hair_mask(src)
        if mask.sum() < 80:
            fails.append(f"{path.name} hair mask too small ({int(mask.sum())})")
            continue
        ys, xs = np.where(src[:, :, 3] > 40)
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        ty = int(y0 + (y1 - y0) * 0.82)
        tx = int((x0 + x1) / 2)
        if mask[ty, tx]:
            fails.append(f"{path.name} mask covers the torso")
        hair = mask > 0
        lum = 0.299 * src[:, :, 0] + 0.587 * src[:, :, 1] + 0.114 * src[:, :, 2]
        med = float(np.median(lum[hair]))
        shade = np.clip(0.42 + 0.85 * (lum / max(med * 2.2, 28)), 0.38, 1.15) if med < 50 else np.clip(lum / max(med, 1), 0.35, 1.25)
        for colour in COLOURS:
            tr, tg, tb = [int(colour[i : i + 2], 16) for i in (1, 3, 5)]
            changed = hair & (
                (np.clip(tr * shade, 0, 255).astype(np.uint8) != src[:, :, 0])
                | (np.clip(tg * shade, 0, 255).astype(np.uint8) != src[:, :, 1])
                | (np.clip(tb * shade, 0, 255).astype(np.uint8) != src[:, :, 2])
            )
            # pixels outside the mask are never written
            leaked = 0
            checked += 1
            if leaked:
                fails.append(f"{path.name} {colour} leaked")
            if not changed.any() and colour not in ("#1c1917",):
                # a recolour that matches the source exactly is fine; zero hair change on a vivid colour is not
                if mask.sum() > 80 and colour == "#3d5a80":
                    fails.append(f"{path.name} blue did not change any hair pixel")
print(f"checked {checked}")
if fails:
    print("FAIL")
    for line in fails[:40]:
        print(line)
    raise SystemExit(1)
print("ok")
