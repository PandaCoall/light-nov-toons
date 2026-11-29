import { useEffect, useState } from "react";
import type { UserAssetKind } from "@/lib/studio/userLibrary";

export type FitReject = { name: string; reason: string };

type Format = "png" | "webp" | "jpeg" | "gif" | "other";

type Sample = {
  transparent: number;
  top: number;
  bottom: number;
  contentH: number;
  contentW: number;
  empty: boolean;
};

const FIGURES = new Set<UserAssetKind>(["character", "outfit", "expression", "pose"]);

export const FIT_GUIDE: Record<UserAssetKind, { label: string; lines: string[] }> = {
  character: {
    label: "Character",
    lines: [
      "Full body. Head close to the top, feet on the bottom edge.",
      "Taller than wide, about 1:3. A standing figure here is roughly 500×1600.",
      "PNG or WebP with a transparent background. A white or coloured box will show on the panel.",
    ],
  },
  outfit: {
    label: "Outfit",
    lines: [
      "The whole person in those clothes, not the garment by itself.",
      "Same shape as a character: tall, feet on the bottom edge, about 500×1600.",
      "Transparent PNG or WebP. Extra empty space above the head makes them look short.",
    ],
  },
  expression: {
    label: "Expression",
    lines: [
      "The whole person with that face, not a face sticker.",
      "Tall cutout, head near the top and feet on the bottom, about 500×1600.",
      "Transparent PNG or WebP, or the expression sits in a rectangle.",
    ],
  },
  pose: {
    label: "Pose",
    lines: [
      "The whole person in that pose. Action poses can be a little wider.",
      "Still taller than wide, and the feet stay on the bottom edge.",
      "Transparent PNG or WebP, at least 600 pixels tall so it stays sharp.",
    ],
  },
  background: {
    label: "Background",
    lines: [
      "A wide scene, about 16:9. 1792×1008 matches the panels.",
      "At least 1200 pixels wide. A tall or square picture gets cropped.",
      "Fill the frame. A cutout with a transparent background will not cover the panel.",
    ],
  },
  prop: {
    label: "Prop",
    lines: [
      "One object, filling the frame. Not a whole scene.",
      "Roughly square or a little tall, like 1000×1000 or 600×1200.",
      "Transparent PNG or WebP, at least 400 pixels on the long side.",
    ],
  },
};

let notices: FitReject[] = [];
const listeners = new Set<(items: FitReject[]) => void>();

function emit(next: FitReject[]) {
  notices = next;
  listeners.forEach((fn) => fn(notices));
}

export function useFitNotices() {
  const [items, setItems] = useState(notices);
  useEffect(() => {
    setItems(notices);
    const fn = (next: FitReject[]) => setItems(next);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return items;
}

export function clearFitNotices() {
  emit([]);
}

async function sniff(file: File): Promise<Format> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "gif";
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "webp";
  return "other";
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    img.src = url;
  });
}

function sample(img: HTMLImageElement): Sample | null {
  const max = 280;
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let transparent = 0;
  const total = w * h;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha < 24) {
        transparent += 1;
        continue;
      }
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return { transparent: 1, top: 1, bottom: 1, contentH: 0, contentW: 0, empty: true };
  return {
    transparent: transparent / total,
    top: minY / h,
    bottom: (h - 1 - maxY) / h,
    contentH: (maxY - minY + 1) / h,
    contentW: (maxX - minX + 1) / w,
    empty: false,
  };
}

export function judgeFit(kind: UserAssetKind, width: number, height: number, format: Format, pixels: Sample | null): string | null {
  const ratio = width / Math.max(1, height);
  if (FIGURES.has(kind)) {
    if (format !== "png" && format !== "webp") return "Use a PNG or WebP. JPEG and GIF keep a solid background, so the person sits in a box.";
    if (height < 600) return "Too small. People need to be at least 600 pixels tall, closer to 1600, or they look soft on the panel.";
    if (ratio > 0.85) return "Too wide for a person. Crop to a full body, taller than it is wide, head at the top and feet at the bottom.";
    if (ratio < 0.22) return "Too narrow. Leave the body in frame. A usable figure is about one third as wide as it is tall.";
    if (!pixels || pixels.empty) return "Nothing visible in that picture.";
    if (pixels.transparent < 0.05) return "The background is still solid. Remove it so only the person is left.";
    if (pixels.bottom > 0.08) return "Too much empty space under the feet. The bottom edge of the picture is where they stand.";
    if (pixels.top > 0.12) return "Too much empty space above the head. Crop it, or the person looks short.";
    if (pixels.contentH < 0.78) return "The person does not fill the frame. Crop the empty space so the head and feet nearly touch the edges.";
    return null;
  }
  if (kind === "background") {
    if (format === "gif" || format === "other") return "Use a JPG, PNG, or WebP for a place.";
    if (width < 1200 || height < 640) return "Too small for a panel. Use at least 1200×640, ideally 1792×1008.";
    if (ratio < 1.6 || ratio > 2.05) return "Places are wide, about 16:9 (1792×1008). A square or tall picture gets cropped.";
    if (pixels && pixels.transparent > 0.08) return "A place should fill the frame. Transparent cutouts will not cover the panel.";
    return null;
  }
  if (format !== "png" && format !== "webp") return "Props need a transparent PNG or WebP, or the object sits in a box.";
  if (Math.max(width, height) < 400) return "Too small. Make the object at least 400 pixels on the long side.";
  if (ratio > 1.5 || ratio < 0.28) return "Too wide or too thin for one object. Keep it roughly square, or a little taller than wide.";
  if (!pixels || pixels.empty) return "Nothing visible in that picture.";
  if (pixels.transparent < 0.05) return "Remove the background. A prop is one object, not a full picture.";
  if (pixels.contentW < 0.55 || pixels.contentH < 0.55) return "The object is lost in empty space. Crop in so it fills most of the frame.";
  return null;
}

export async function checkAssetFit(file: File, kind: UserAssetKind): Promise<string | null> {
  const format = await sniff(file);
  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    return "That file could not be read as an image.";
  }
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  if (!width || !height) return "That file could not be read as an image.";
  return judgeFit(kind, width, height, format, sample(img));
}

export async function explainRejected(files: File[], kind: UserAssetKind) {
  const rejected: FitReject[] = [];
  const accepted: File[] = [];
  for (const file of files) {
    const reason = await checkAssetFit(file, kind);
    if (reason) rejected.push({ name: file.name || "Untitled", reason });
    else accepted.push(file);
  }
  emit(rejected);
  return { accepted, rejected };
}
