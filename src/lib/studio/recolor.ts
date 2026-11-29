import { useEffect, useState } from "react";

const cache = new Map<string, string>();

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function clamp(n: number) {
  return Math.max(0, Math.min(255, n));
}

function isSkin(r: number, g: number, b: number, lum: number, sat: number) {
  if (g > r + 12 || b > r + 6) return false;
  return r > 55 && g > 28 && b > 16 && r > b + 8 && r - g < 140 && sat < 0.8 && lum > 30 && lum < 250;
}

function median(values: number[]) {
  if (!values.length) return 0;
  const copy = values.slice().sort((p, q) => p - q);
  return copy[Math.floor(copy.length / 2)];
}

/** Hair colour is a mask over the hair shape only. Clothes, skin, eyes, and ink lines are outside it. */
function hairMask(data: Uint8ClampedArray, w: number, h: number) {
  const mask = new Uint8Array(w * h);
  let y0 = h;
  let y1 = -1;
  let x0 = w;
  let x1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] <= 40) continue;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
    }
  }
  if (y1 < y0) return mask;
  const body = y1 - y0 + 1;
  const opaque = (x: number, y: number) => data[(y * w + x) * 4 + 3] > 40;
  const lumAt = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };
  const outline = (x: number, y: number) => {
    if (!opaque(x, y) || lumAt(x, y) >= 75) return false;
    return x === 0 || y === 0 || x === w - 1 || y === h - 1 || !opaque(x - 1, y) || !opaque(x + 1, y) || !opaque(x, y - 1) || !opaque(x, y + 1);
  };
  const skin = (x: number, y: number) => {
    const rel = (y - y0) / body;
    if (rel < 0.12) return false;
    const i = (y * w + x) * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b);
    const sat = mx > 0 ? (mx - Math.min(r, g, b)) / mx : 0;
    if (g > r + 12 || b > r + 6) return false;
    return r > 55 && g > 28 && b > 16 && r > b + 8 && r - g < 140 && sat < 0.8 && lum > 30 && lum < 250;
  };
  const yb = y0 + Math.max(4, Math.floor(body * 0.2));
  let sx0 = w;
  let sx1 = -1;
  let seedTop = y0;
  for (let y = y0; y < yb; y++) {
    let run = 0;
    let runStart = 0;
    let best = 0;
    let bestA = 0;
    let bestB = 0;
    for (let x = x0; x <= x1; x++) {
      if (opaque(x, y) && !outline(x, y) && !skin(x, y)) {
        if (run === 0) runStart = x;
        run++;
        if (run > best) {
          best = run;
          bestA = runStart;
          bestB = x;
        }
      } else run = 0;
    }
    if (best >= 8) {
      sx0 = bestA;
      sx1 = bestB;
      seedTop = y;
      break;
    }
  }
  if (sx1 < sx0) return mask;
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  const seeds: number[] = [];
  const seedBottom = Math.min(y1, seedTop + Math.max(6, Math.floor(body * 0.1)));
  for (let y = seedTop; y < seedBottom; y++) {
    for (let x = sx0; x <= sx1; x++) {
      if (!opaque(x, y) || outline(x, y) || skin(x, y)) continue;
      const i = (y * w + x) * 4;
      rs.push(data[i]);
      gs.push(data[i + 1]);
      bs.push(data[i + 2]);
      seeds.push(y * w + x);
    }
  }
  if (rs.length < 5) return mask;
  const med = [median(rs), median(gs), median(bs)];
  const maxY = y0 + Math.floor(body * 0.78);
  const headY = y0 + Math.floor(body * 0.22);
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qh = 0;
  let qt = 0;
  for (const index of seeds) {
    if (seen[index]) continue;
    seen[index] = 1;
    mask[index] = 1;
    queue[qt++] = index;
  }
  while (qh < qt) {
    const index = queue[qh++];
    const y = Math.floor(index / w);
    const x = index - y * w;
    const next = [index - 1, index + 1, index - w, index + w];
    for (const n of next) {
      if (n < 0 || n >= w * h || seen[n]) continue;
      const ny = Math.floor(n / w);
      const nx = n - ny * w;
      if (ny > maxY || !opaque(nx, ny) || outline(nx, ny) || skin(nx, ny)) {
        seen[n] = 1;
        continue;
      }
      const i = n * 4;
      const dist = Math.hypot(data[i] - med[0], data[i + 1] - med[1], data[i + 2] - med[2]);
      const limit = ny < headY ? 58 : 40;
      seen[n] = 1;
      if (dist < limit) {
        mask[n] = 1;
        queue[qt++] = n;
      }
    }
  }
  return mask;
}

/** Recolour hair inside its mask. The middle of the hair becomes the chosen colour. Shadows stay darker, so a dark red does not turn into flat pink. */
export function applyRecolor(data: Uint8ClampedArray, w: number, h: number, hair: string | null, cloth: string | null) {
  const hairT = hair ? hexRgb(hair) : null;
  const clothT = cloth ? hexRgb(cloth) : null;
  const mask = hairT ? hairMask(data, w, h) : null;
  let minL = 255;
  let maxL = 0;
  let yTop = h;
  let yBot = 0;
  let count = 0;
  if (mask && hairT) {
    for (let p = 0; p < mask.length; p++) {
      if (!mask[p]) continue;
      const i = p * 4;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < minL) minL = lum;
      if (lum > maxL) maxL = lum;
      const y = Math.floor(p / w);
      if (y < yTop) yTop = y;
      if (y > yBot) yBot = y;
      count++;
    }
  }
  const span = Math.max(18, maxL - minL);
  const depth = Math.max(1, yBot - yTop);
  let shadeSum = 0;
  const shadeAt = (p: number) => {
    const i = p * 4;
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const y = Math.floor(p / w);
    const strand = (lum - minL) / span;
    const light = 1.08 - 0.32 * ((y - yTop) / depth);
    return (0.42 + strand * 0.78) * light;
  };
  if (mask && count) {
    for (let p = 0; p < mask.length; p++) if (mask[p]) shadeSum += shadeAt(p);
  }
  const shadeMid = count ? shadeSum / count : 1;
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (data[i + 3] < 30) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (mask?.[p] && hairT) {
      const shade = Math.max(0.32, Math.min(1.2, shadeAt(p) / shadeMid));
      data[i] = clamp(hairT[0] * shade);
      data[i + 1] = clamp(hairT[1] * shade);
      data[i + 2] = clamp(hairT[2] * shade);
      continue;
    }
    if (!clothT || mask?.[p]) continue;
    const mx = Math.max(r, g, b);
    const sat = mx > 0 ? (mx - Math.min(r, g, b)) / mx : 0;
    if (isSkin(r, g, b, lum, sat)) continue;
    if (lum < 40 && sat < 0.45) continue;
    const shade = Math.max(0.16, Math.min(1.2, lum / 148));
    const strength = 0.96;
    data[i] = clamp(r * (1 - strength) + clothT[0] * shade * strength);
    data[i + 1] = clamp(g * (1 - strength) + clothT[1] * shade * strength);
    data[i + 2] = clamp(b * (1 - strength) + clothT[2] * shade * strength);
  }
}

export async function recolorToUrl(src: string, hair: string | null, cloth: string | null) {
  if (!hair && !cloth) return src;
  const key = `${src}|${hair ?? ""}|${cloth ?? ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  applyRecolor(image.data, canvas.width, canvas.height, hair, cloth);
  ctx.putImageData(image, 0, 0);
  const url = canvas.toDataURL("image/png");
  cache.set(key, url);
  return url;
}

const faceCache = new Map<string, string>();

function boxOf(data: Uint8ClampedArray, w: number, h: number) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] <= 80) continue;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1 };
}

function headLine(data: Uint8ClampedArray, w: number, box: { x0: number; y0: number; x1: number; y1: number }) {
  const mid = box.y0 + Math.floor((box.y1 - box.y0) / 2);
  const xs: number[] = [];
  for (let y = mid; y <= box.y1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      if (data[(y * w + x) * 4 + 3] > 80) xs.push(x);
    }
  }
  xs.sort((a, b) => a - b);
  const axis = xs[Math.floor(xs.length / 2)] ?? Math.floor((box.x0 + box.x1) / 2);
  const span = Math.max(24, Math.floor((box.x1 - box.x0) * 0.22));
  let top = box.y0;
  for (let y = box.y0; y <= box.y1; y++) {
    let count = 0;
    for (let x = Math.max(0, axis - span); x < Math.min(w, axis + span); x++) {
      if (data[(y * w + x) * 4 + 3] > 80) count++;
    }
    if (count > 8) {
      top = y;
      break;
    }
  }
  let neck = top + 10;
  let narrow = 1e9;
  const limit = top + Math.floor((box.y1 - top) * 0.36);
  for (let y = top + Math.floor((box.y1 - top) * 0.1); y < limit; y++) {
    let count = 0;
    for (let x = Math.max(0, axis - span); x < Math.min(w, axis + span); x++) {
      if (data[(y * w + x) * 4 + 3] > 80) count++;
    }
    if (count > 0 && count < narrow) {
      narrow = count;
      neck = y;
    }
  }
  return { axis, top, neck };
}

async function pixels(src: string) {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(img, 0, 0);
  return { canvas, ctx, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
}

/** Put the expression's head on the pose's body when no combined drawing exists. */
export async function composeFace(poseSrc: string, faceSrc: string) {
  const key = `${poseSrc}|${faceSrc}`;
  const hit = faceCache.get(key);
  if (hit) return hit;
  const pose = await pixels(poseSrc);
  const face = await pixels(faceSrc);
  const poseBox = boxOf(pose.data, pose.canvas.width, pose.canvas.height);
  const faceBox = boxOf(face.data, face.canvas.width, face.canvas.height);
  if (!poseBox || !faceBox) return poseSrc;
  const poseHead = headLine(pose.data, pose.canvas.width, poseBox);
  const faceHead = headLine(face.data, face.canvas.width, faceBox);
  const head = document.createElement("canvas");
  head.width = face.canvas.width;
  head.height = Math.max(1, faceHead.neck - faceHead.top + 8);
  const hctx = head.getContext("2d");
  if (!hctx) return poseSrc;
  hctx.drawImage(face.canvas, 0, faceHead.top, face.canvas.width, head.height, 0, 0, face.canvas.width, head.height);
  const headData = hctx.getImageData(0, 0, head.width, head.height).data;
  let left = head.width;
  let right = -1;
  for (let y = 0; y < head.height; y++) {
    for (let x = 0; x < head.width; x++) {
      if (headData[(y * head.width + x) * 4 + 3] <= 40) continue;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  if (right < 0) return poseSrc;
  const poseSpan = Math.max(24, Math.floor((poseBox.x1 - poseBox.x0) * 0.34));
  const scale = (poseSpan / Math.max(1, right - left)) * 1.12;
  const dw = Math.max(1, Math.round((right - left) * scale));
  const dh = Math.max(1, Math.round(head.height * scale));
  const dx = Math.round(poseHead.axis - dw / 2);
  const dy = Math.round(poseHead.neck - dh + 6);
  pose.ctx.drawImage(head, left, 0, right - left, head.height, dx, dy, dw, dh);
  const url = pose.canvas.toDataURL("image/png");
  faceCache.set(key, url);
  return url;
}

export function useFigure(src: string, faceSrc: string | null, hair: string | null, cloth: string | null) {
  const [url, setUrl] = useState(src);
  useEffect(() => {
    let cancel = false;
    void (async () => {
      const base = faceSrc ? await composeFace(src, faceSrc) : src;
      const next = await recolorToUrl(base, hair, cloth);
      if (!cancel) setUrl(next);
    })().catch(() => {
      if (!cancel) setUrl(src);
    });
    return () => {
      cancel = true;
    };
  }, [src, faceSrc, hair, cloth]);
  return url;
}

export function useRecolored(src: string, hair: string | null, cloth: string | null) {
  const [url, setUrl] = useState(src);
  useEffect(() => {
    let cancel = false;
    void recolorToUrl(src, hair, cloth).then((next) => {
      if (!cancel) setUrl(next);
    });
    return () => {
      cancel = true;
    };
  }, [src, hair, cloth]);
  return url;
}
