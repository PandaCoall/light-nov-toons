import { FIGURE_PANEL_RATIO, closeBurst, closeSrc, figureSrc, gradeFilter, poseScale, sceneSrc, toneSrc } from "@/lib/studio/catalog";
import { recolorToUrl } from "@/lib/studio/recolor";
import type { Actor, Bubble, Panel, Project, PropInstance } from "@/lib/studio/store";
import { FULL_SLICE, pageLayout, type LayoutNode, type Slice } from "@/lib/studio/layout";
import { ensureUserLibrary, userSrc } from "@/lib/studio/userLibrary";
import { propById } from "@/lib/studio/props";

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, panX: number, panY: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = (w - dw) * (panX / 100);
  const dy = (h - dh) * (panY / 100);
  ctx.drawImage(img, dx, dy, dw, dh);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words.length ? words : [""]) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 6);
}

function drawBubble(ctx: CanvasRenderingContext2D, bubble: Bubble, pw: number, ph: number, actors: Actor[]) {
  const widthPct = bubble.kind === "caption" ? 70 : 38;
  const xPct = Math.min(Math.max(2, bubble.x), 98 - widthPct);
  const yPct = Math.min(Math.max(2, bubble.y), bubble.kind === "caption" ? 86 : 72);
  const x = (xPct / 100) * pw;
  const y = (yPct / 100) * ph;
  const width = (widthPct / 100) * pw;
  ctx.font = bubble.kind === "shout" ? "700 22px Outfit, sans-serif" : "500 20px Outfit, sans-serif";
  const lines = wrap(ctx, bubble.text, width - 28);
  const lineH = 26;
  const height = Math.min(ph * 0.42, Math.max(48, lines.length * lineH + 22));
  const radius = bubble.kind === "thought" ? 28 : bubble.kind === "caption" || bubble.kind === "shout" ? 6 : 18;
  ctx.save();
  if (bubble.kind === "caption") {
    ctx.fillStyle = "#1c1917";
    roundRect(ctx, x, y, width, height, radius);
    ctx.fill();
    ctx.fillStyle = "#f3ede4";
  } else {
    ctx.fillStyle = "#fffaf3";
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = bubble.kind === "shout" ? 4 : 3;
    roundRect(ctx, x, y, width, height, radius);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1c1917";
  }
  lines.forEach((line, i) => {
    const drawn = bubble.kind === "shout" ? line.toUpperCase() : line;
    ctx.fillText(drawn, x + 14, y + 28 + i * lineH);
  });
  const linked = actors.find((actor) => actor.id === bubble.speakerId);
  const speaker =
    linked ??
    (bubble.kind === "caption"
      ? undefined
      : actors.reduce<Actor | undefined>((best, actor) => {
          if (!best) return actor;
          return Math.abs(actor.x - xPct) < Math.abs(best.x - xPct) ? actor : best;
        }, undefined));
  if (speaker && bubble.kind !== "caption") {
    const head = (speaker.shot ?? "full") === "full" ? Math.max(8, speaker.y - 62) : speaker.y;
    const sx = (speaker.x / 100) * pw;
    const sy = (head / 100) * ph;
    const cx = x + width / 2;
    const cy = y + height / 2;
    const dx = sx - cx;
    const dy = sy - cy;
    const vertical = Math.abs(dy) / (height / 2) >= Math.abs(dx) / (width / 2);
    const ex = vertical ? cx : dx > 0 ? x + width : x;
    const ey = vertical ? (dy > 0 ? y + height : y) : cy;
    ctx.fillStyle = "#fffaf3";
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 3;
    if (bubble.kind === "thought") {
      for (let i = 1; i <= 3; i++) {
        const t = i / 4.2;
        ctx.beginPath();
        ctx.arc(ex + (sx - ex) * t, ey + (sy - ey) * t, 11 - i * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      const tipX = ex + (sx - ex) * 0.72;
      const tipY = ey + (sy - ey) * 0.72;
      const ang = Math.atan2(sy - ey, sx - ex) + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * 9, ey + Math.sin(ang) * 9);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(ex - Math.cos(ang) * 9, ey - Math.sin(ang) * 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAtmosphere(ctx: CanvasRenderingContext2D, kind: Panel["atmosphere"], w: number, h: number) {
  if (!kind || kind === "none") return;
  ctx.save();
  if (kind === "rain") {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 110; i++) {
      const x = (i * 97) % w;
      const y = (i * 53) % h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12, y + 32);
      ctx.stroke();
    }
  } else if (kind === "snow") {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 60; i++) {
      const x = (i * 83) % w;
      const y = (i * 47) % h;
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(212,96,122,0.8)";
    for (let i = 0; i < 34; i++) {
      const x = (i * 113) % w;
      const y = (i * 71) % h;
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 2.4, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

async function drawPanel(ctx: CanvasRenderingContext2D, panel: Panel, w: number, h: number, slice: Slice = FULL_SLICE) {
  const close = panel.actors.find((actor) => (actor.shot ?? "full") !== "full");
  const burst = panel.plate ? { src: panel.plate } : close ? closeBurst(close) : null;
  const bg = await loadImage(burst ? burst.src : sceneSrc(panel.locationId, panel.weatherId));
  ctx.save();
  if (!burst) ctx.filter = gradeFilter(panel.grade ?? "natural", panel.light);
  const fullW = w / slice.w;
  const fullH = h / slice.h;
  const scale = Math.max(fullW / bg.width, fullH / bg.height);
  const dw = bg.width * scale;
  const dh = bg.height * scale;
  ctx.drawImage(bg, (fullW - dw) * ((panel.panX ?? 50) / 100) - slice.x * fullW, (fullH - dh) * ((panel.panY ?? 50) / 100) - slice.y * fullH, dw, dh);
  ctx.restore();
  const tone = burst ? null : toneSrc(panel.tone);
  if (tone) {
    const overlay = await loadImage(tone);
    ctx.save();
    ctx.globalAlpha = panel.tone === "speed" ? 0.5 : 0.34;
    if (panel.tone === "speed") {
      cover(ctx, overlay, w, h, 50, 50);
    } else {
      const pattern = ctx.createPattern(overlay, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  const layers: Array<{ z: number; actor?: Actor; prop?: PropInstance }> = [
    ...panel.actors.map((actor) => ({ z: actor.z, actor })),
    ...(panel.props ?? []).map((prop) => ({ z: prop.z, prop })),
  ].sort((a, b) => a.z - b.z);
  for (const layer of layers) {
    if (layer.actor) {
      const actor = layer.actor;
      const shot = actor.shot ?? "full";
      const custom = actor.artId ? userSrc(actor.artId) : actor.characterId.startsWith("user:") ? userSrc(actor.characterId.slice(5)) : null;
      const src = await recolorToUrl(
        custom ??
          (shot === "full"
            ? figureSrc(actor.characterId, actor.outfitId, actor.poseId, actor.moodId)
            : closeSrc(actor.characterId, actor.moodId ?? "calm")),
        custom ? null : actor.hair,
        custom ? null : actor.cloth,
      );
      const img = await loadImage(src);
      if (shot === "full") {
        const height = h * FIGURE_PANEL_RATIO * actor.scale * poseScale(actor.poseId ?? "stand");
        const width = height * (img.width / img.height);
        const footX = (actor.x / 100) * w;
        const footY = (actor.y / 100) * h;
        ctx.save();
        ctx.translate(footX, footY);
        ctx.scale(actor.flip ? -1 : 1, 1);
        ctx.drawImage(img, -width / 2, -height, width, height);
        ctx.restore();
      } else {
        const height = h * (shot === "face" ? 1.55 : 0.92) * actor.scale;
        const width = height * (img.width / img.height);
        const lift = shot === "face" ? 0.08 : 0.06;
        const top = (actor.y / 100) * h - height * lift;
        const cx = (actor.x / 100) * w;
        ctx.save();
        ctx.translate(cx, 0);
        ctx.scale(actor.flip ? -1 : 1, 1);
        ctx.drawImage(img, -width / 2, top, width, height);
        ctx.restore();
      }
    } else if (layer.prop) {
      const art = propById(layer.prop.propId);
      if (!art) continue;
      const img = await loadImage(art.src);
      const height = h * 0.22 * layer.prop.scale;
      const width = height * (img.width / img.height);
      ctx.save();
      ctx.translate((layer.prop.x / 100) * w, (layer.prop.y / 100) * h);
      ctx.scale(layer.prop.flip ? -1 : 1, 1);
      ctx.drawImage(img, -width / 2, -height / 2, width, height);
      ctx.restore();
    }
  }
  drawAtmosphere(ctx, panel.atmosphere, w, h);
  for (const bubble of panel.bubbles) drawBubble(ctx, bubble, w, h, panel.actors);
  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
}

function placeNodes(
  node: LayoutNode,
  x: number,
  y: number,
  w: number,
  h: number,
  slice: Slice,
  gap: number,
  frame: number,
  byId: Map<string, Panel>,
  boxes: { panel: Panel; x: number; y: number; w: number; h: number; slice: Slice }[],
): number {
  if (node.t === "panel") {
    const panel = byId.get(node.id);
    if (panel) boxes.push({ panel, x, y, w, h, slice });
    return h;
  }
  if (node.t === "stack") {
    let cursor = y;
    node.children.forEach((child, index) => {
      const used = placeNodes(child, x, cursor, w, frame, FULL_SLICE, gap, frame, byId, boxes);
      cursor += used + (index < node.children.length - 1 ? gap : 0);
    });
    return cursor - y;
  }
  const count = node.children.length;
  const gutter = 8;
  if (node.axis === "v") {
    const cell = (w - gutter * (count - 1)) / count;
    node.children.forEach((child, index) => {
      placeNodes(
        child,
        x + index * (cell + gutter),
        y,
        cell,
        h,
        { x: slice.x + (slice.w * index) / count, y: slice.y, w: slice.w / count, h: slice.h },
        gap,
        frame,
        byId,
        boxes,
      );
    });
    return h;
  }
  const cell = (h - gutter * (count - 1)) / count;
  node.children.forEach((child, index) => {
    placeNodes(
      child,
      x,
      y + index * (cell + gutter),
      w,
      cell,
      { x: slice.x, y: slice.y + (slice.h * index) / count, w: slice.w, h: slice.h / count },
      gap,
      frame,
      byId,
      boxes,
    );
  });
  return h;
}

export async function exportProject(project: Project) {
  await ensureUserLibrary();
  const pw = 1200;
  const ph = 675;
  const gap = project.format === "webtoon" ? 10 : 28;
  const pad = project.format === "webtoon" ? 0 : 48;
  const titleH = project.format === "webtoon" ? 0 : 72;
  const byId = new Map(project.panels.map((panel) => [panel.id, panel]));
  const boxes: { panel: Panel; x: number; y: number; w: number; h: number; slice: Slice }[] = [];
  const content = placeNodes(pageLayout(project.layout, project.panels.map((panel) => panel.id)), pad, pad + titleH, pw, ph, FULL_SLICE, gap, ph, byId, boxes);
  const width = pw + pad * 2;
  const height = pad + titleH + content + pad;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = project.format === "webtoon" ? "#1c1917" : "#f3ede4";
  ctx.fillRect(0, 0, width, height);
  if (titleH) {
    ctx.fillStyle = "#1c1917";
    ctx.font = "560 40px Fraunces, Georgia, serif";
    ctx.fillText(project.title || "Untitled", pad, pad + 36);
  }
  for (const box of boxes) {
    if (!box.panel) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.translate(box.x, box.y);
    await drawPanel(ctx, box.panel, box.w, box.h, box.slice);
    ctx.restore();
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("export");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(project.title || "koma").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "koma"}.png`;
  a.click();
  URL.revokeObjectURL(url);
}
