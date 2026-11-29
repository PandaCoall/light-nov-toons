import { create } from "zustand";
import { persist } from "zustand/middleware";
import { characterById, closeBurst, fightFacesRight, hasLookup, type AtmosphereId, type GradeId, type MoodId, type PoseId, type ShotId, type ToneId } from "@/lib/studio/catalog";
import { characterParts, isActionId, type ActionId, type MoveId } from "@/lib/studio/compose";
import type { ClothSlot } from "@/lib/studio/wardrobe";
import { appendPanel, cutPanel, dropPanel, pageLayout, type LayoutNode } from "@/lib/studio/layout";

export type BubbleKind = "speech" | "thought" | "shout" | "caption";
export type Format = "page" | "webtoon";

export type Actor = {
  id: string;
  characterId: string;
  outfitId: string;
  pieces?: Partial<Record<ClothSlot, string>>;
  poseId: PoseId;
  moveId?: MoveId;
  actionId?: ActionId;
  moodId: MoodId;
  shot?: ShotId;
  /** Close-up plate. "place" keeps the location. Omitted means the burst. */
  closeBg?: "burst" | "place";
  hair: string | null;
  cloth: string | null;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
  z: number;
  /** A drawing the user added. When set, this picture is shown instead of a built-in pose. */
  artId?: string | null;
};

export type PropInstance = {
  id: string;
  propId: string;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
  z: number;
};

export type Bubble = {
  id: string;
  kind: BubbleKind;
  text: string;
  x: number;
  y: number;
  speakerId?: string;
};

export type Panel = {
  id: string;
  locationId: string;
  weatherId: string;
  light: number;
  panX: number;
  panY: number;
  grade: GradeId;
  atmosphere: AtmosphereId;
  tone?: ToneId;
  warmth?: number;
  saturation?: number;
  /** Frozen close-up plate, so a cut keeps the picture on both sides. */
  plate?: string | null;
  actors: Actor[];
  props?: PropInstance[];
  bubbles: Bubble[];
};

export type Project = {
  title: string;
  format: Format;
  panels: Panel[];
  layout?: LayoutNode;
};

type Selection = { panelId: string | null; actorId: string | null; bubbleId: string | null; propId?: string | null };

type StudioState = {
  project: Project;
  selection: Selection;
  setTitle: (title: string) => void;
  setFormat: (format: Format) => void;
  selectPanel: (panelId: string) => void;
  selectActor: (panelId: string, actorId: string) => void;
  selectProp: (panelId: string, propId: string) => void;
  selectBubble: (panelId: string, bubbleId: string) => void;
  placeActor: (characterId: string, outfitId: string) => void;
  placeProp: (propId: string) => void;
  setOutfit: (characterId: string, outfitId: string) => void;
  patchActor: (patch: Partial<Omit<Actor, "id">>) => void;
  nudgeActor: (dx: number, dy: number) => void;
  orderActor: (dir: -1 | 1) => void;
  removeActor: () => void;
  patchProp: (patch: Partial<Omit<PropInstance, "id" | "propId">>) => void;
  orderProp: (dir: -1 | 1) => void;
  removeProp: () => void;
  setScene: (locationId: string, weatherId?: string) => void;
  setLight: (light: number) => void;
  setWarmth: (warmth: number) => void;
  setSaturation: (saturation: number) => void;
  setGrade: (grade: GradeId) => void;
  setAtmosphere: (atmosphere: AtmosphereId) => void;
  setTone: (tone: ToneId) => void;
  setPan: (panX: number, panY: number) => void;
  setPose: (poseId: PoseId) => void;
  setMove: (moveId: MoveId) => void;
  setAction: (actionId: ActionId) => void;
  setMood: (moodId: MoodId) => void;
  setShot: (shot: ShotId) => void;
  faceEachOther: () => void;
  addBubble: (kind?: BubbleKind) => void;
  patchBubble: (patch: Partial<Omit<Bubble, "id">>) => void;
  nudgeBubble: (dx: number, dy: number) => void;
  removeBubble: () => void;
  addPanel: () => void;
  splitPanel: (axis: "v" | "h") => void;
  clearPlate: () => void;
  removePanel: () => void;
  reset: () => void;
};

function turnTowardEachOther(actors: Actor[]): Actor[] {
  if (actors.length < 2) return actors;
  const ordered = [...actors].sort((a, b) => a.x - b.x);
  const aimed = new Set(["punch", "kick", "guard", "dodge", "swing", "reel"]);
  const next = new Map<string, Pick<Actor, "flip" | "poseId" | "moveId" | "actionId" | "shot" | "y">>();
  ordered.forEach((actor, index) => {
    const lookRight = index < ordered.length / 2;
    const parts = characterParts(actor);
    if (aimed.has(parts.action)) {
      next.set(actor.id, {
        flip: fightFacesRight(actor.characterId, parts.action) !== lookRight,
        moveId: parts.move === "toward" || parts.move === "away" ? "stand" : parts.move,
        actionId: parts.action,
        poseId: parts.action as PoseId,
        shot: "full",
        y: 100,
      });
      return;
    }
    const seated = parts.move === "sit" || parts.move === "lookup";
    next.set(actor.id, {
      flip: lookRight,
      moveId: seated && hasLookup(actor.characterId, actor.outfitId) ? "lookup" : "toward",
      actionId: parts.action,
      poseId: seated && hasLookup(actor.characterId, actor.outfitId) ? "lookup" : "toward",
      shot: "full",
      y: 100,
    });
  });
  return actors.map((actor) => {
    const patch = next.get(actor.id);
    return patch ? { ...actor, ...patch } : actor;
  });
}
function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function actorBase(partial: Pick<Actor, "id" | "characterId" | "outfitId" | "x" | "y" | "scale" | "flip" | "z"> & Partial<Actor>): Actor {
  return {
    poseId: "stand",
    moodId: "calm",
    hair: null,
    cloth: null,
    ...partial,
  };
}

export function seedProject(): Project {
  const blank = (id: string, weatherId: "glow" | "clear", grade: "warm" | "natural"): Panel => ({
    id,
    locationId: "rooftop",
    weatherId,
    light: 1,
    panX: 50,
    panY: 42,
    grade,
    atmosphere: "none",
    actors: [],
    props: [],
    bubbles: [],
  });
  return {
    title: "",
    format: "page",
    panels: [blank("p1", "glow", "warm"), blank("p2", "clear", "natural"), blank("p3", "clear", "natural")],
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function mapPanel(project: Project, panelId: string, fn: (panel: Panel) => Panel): Project {
  return { ...project, panels: project.panels.map((p) => (p.id === panelId ? fn(p) : p)) };
}

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => ({
      project: seedProject(),
      selection: { panelId: "p1", actorId: null, bubbleId: null },
      setTitle: (title) => set((s) => ({ project: { ...s.project, title } })),
      setFormat: (format) => set((s) => ({ project: { ...s.project, format } })),
      selectPanel: (panelId) => set({ selection: { panelId, actorId: null, bubbleId: null, propId: null } }),
      selectActor: (panelId, actorId) => set({ selection: { panelId, actorId, bubbleId: null, propId: null } }),
      selectProp: (panelId, propId) => set({ selection: { panelId, actorId: null, bubbleId: null, propId } }),
      selectBubble: (panelId, bubbleId) => set({ selection: { panelId, actorId: null, bubbleId, propId: null } }),
      placeActor: (characterId, outfitId) => {
        const { project, selection } = get();
        const panelId = selection.panelId ?? project.panels[0]?.id;
        if (!panelId) return;
        const panel = project.panels.find((p) => p.id === panelId);
        if (!panel || panel.actors.length >= 6) return;
        const id = uid();
        const actor: Actor = actorBase({
          id,
          characterId,
          outfitId,
          x: 28 + (panel.actors.length % 3) * 22,
          y: 100,
          scale: characterById(characterId).size ?? 1,
          flip: false,
          z: panel.actors.reduce((m, a) => Math.max(m, a.z), 0) + 1,
        });
        const actors = panel.actors.length >= 1 ? turnTowardEachOther([...panel.actors, actor]) : [actor];
        set({
          project: mapPanel(project, panelId, (p) => ({ ...p, actors })),
          selection: { panelId, actorId: id, bubbleId: null, propId: null },
        });
      },
      placeProp: (propId) => {
        const { project, selection } = get();
        const panelId = selection.panelId ?? project.panels[0]?.id;
        if (!panelId) return;
        const panel = project.panels.find((p) => p.id === panelId);
        if (!panel || (panel.props?.length ?? 0) >= 12) return;
        const id = uid();
        const z = Math.max(0, ...panel.actors.map((item) => item.z), ...(panel.props ?? []).map((item) => item.z)) + 1;
        const prop: PropInstance = { id, propId, x: 50, y: 62, scale: 1, flip: false, z };
        set({
          project: mapPanel(project, panelId, (p) => ({ ...p, props: [...(p.props ?? []), prop] })),
          selection: { panelId, actorId: null, bubbleId: null, propId: id },
        });
      },
      setOutfit: (characterId, outfitId) => {
        const { selection, project } = get();
        const panel = project.panels.find((p) => p.id === selection.panelId);
        const actor = panel?.actors.find((a) => a.id === selection.actorId);
        if (actor && actor.characterId === characterId) {
          get().patchActor({ outfitId, artId: null });
          return;
        }
        get().placeActor(characterId, outfitId);
      },
      patchActor: (patch) => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.actorId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            actors: p.actors.map((a) => (a.id === selection.actorId ? { ...a, ...patch } : a)),
          })),
        });
      },
      nudgeActor: (dx, dy) => {
        const { selection, project } = get();
        const panel = project.panels.find((p) => p.id === selection.panelId);
        const actor = panel?.actors.find((a) => a.id === selection.actorId);
        if (!actor) return;
        get().patchActor({ x: clamp(actor.x + dx, 4, 96), y: clamp(actor.y + dy, 40, 108) });
      },
      orderActor: (dir) => {
        const { selection, project } = get();
        const panel = project.panels.find((p) => p.id === selection.panelId);
        const actor = panel?.actors.find((a) => a.id === selection.actorId);
        if (!actor || !panel) return;
        const others = panel.actors.filter((item) => item.id !== actor.id);
        if (others.length === 0) return;
        const next = dir > 0 ? Math.max(...others.map((item) => item.z)) + 1 : Math.min(...others.map((item) => item.z)) - 1;
        if (next === actor.z) return;
        get().patchActor({ z: next });
      },
      removeActor: () => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.actorId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            actors: p.actors.filter((a) => a.id !== selection.actorId),
          })),
          selection: { ...selection, actorId: null },
        });
      },
      patchProp: (patch) => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.propId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            props: (p.props ?? []).map((item) => (item.id === selection.propId ? { ...item, ...patch } : item)),
          })),
        });
      },
      orderProp: (dir) => {
        const { selection, project } = get();
        const panel = project.panels.find((p) => p.id === selection.panelId);
        const prop = panel?.props?.find((item) => item.id === selection.propId);
        if (!prop || !panel) return;
        const layers = [...panel.actors.map((item) => item.z), ...(panel.props ?? []).filter((item) => item.id !== prop.id).map((item) => item.z)];
        if (layers.length === 0) return;
        const next = dir > 0 ? Math.max(...layers) + 1 : Math.min(...layers) - 1;
        get().patchProp({ z: next });
      },
      removeProp: () => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.propId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            props: (p.props ?? []).filter((item) => item.id !== selection.propId),
          })),
          selection: { ...selection, propId: null },
        });
      },
      setScene: (locationId, weatherId) => {
        const { selection, project } = get();
        const panelId = selection.panelId ?? project.panels[0]?.id;
        if (!panelId) return;
        set({
          selection: { ...selection, panelId, actorId: selection.panelId === panelId ? selection.actorId : null, bubbleId: selection.panelId === panelId ? selection.bubbleId : null },
          project: mapPanel(project, panelId, (p) => ({
            ...p,
            locationId,
            weatherId: weatherId ?? p.weatherId,
            plate: null,
          })),
        });
      },
      setLight: (light) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({ ...p, light })),
        });
      },
      setWarmth: (warmth) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (p) => ({ ...p, warmth })) });
      },
      setSaturation: (saturation) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (p) => ({ ...p, saturation })) });
      },
      setGrade: (grade) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (p) => ({ ...p, grade })) });
      },
      setAtmosphere: (atmosphere) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (p) => ({ ...p, atmosphere })) });
      },
      setTone: (tone) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (p) => ({ ...p, tone })) });
      },
      setPan: (panX, panY) => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (p) => ({ ...p, panX, panY })) });
      },
      setPose: (poseId) => {
        if (isActionId(poseId)) get().setAction(poseId);
        else get().setMove(poseId as MoveId);
      },
      setMove: (moveId) => {
        const { selection, project } = get();
        const actor = project.panels.find((p) => p.id === selection.panelId)?.actors.find((a) => a.id === selection.actorId);
        if (!actor) return;
        const parts = characterParts(actor);
        const showBody = moveId !== "none" && (actor.shot ?? "full") !== "full";
        get().patchActor({ moveId, actionId: actor.actionId ?? parts.action, artId: null, ...(showBody ? { shot: "full" as const, y: 100 } : {}) });
      },
      setAction: (actionId) => {
        const { selection, project } = get();
        const actor = project.panels.find((p) => p.id === selection.panelId)?.actors.find((a) => a.id === selection.actorId);
        if (!actor) return;
        const parts = characterParts(actor);
        const showBody = actionId !== "none" && (actor.shot ?? "full") !== "full";
        get().patchActor({ actionId, moveId: actor.moveId ?? parts.move, artId: null, ...(showBody ? { shot: "full" as const, y: 100 } : {}) });
      },
      setMood: (moodId) => {
        get().patchActor({ moodId, artId: null });
      },
      setShot: (shot) => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.actorId) return;
        const actor = project.panels.find((p) => p.id === selection.panelId)?.actors.find((a) => a.id === selection.actorId);
        if (!actor) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            actors: p.actors.map((item) => {
              if (item.id === actor.id) {
                return {
                  ...item,
                  shot,
                  y: shot === "full" ? 100 : 8,
                };
              }
              if (shot !== "full" && (item.shot ?? "full") !== "full") {
                return { ...item, shot: "full" as ShotId, y: 100 };
              }
              return item;
            }),
          })),
        });
      },
      faceEachOther: () => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({ ...p, actors: turnTowardEachOther(p.actors) })),
        });
      },
      addBubble: (kind = "speech") => {
        const { selection, project } = get();
        const panelId = selection.panelId ?? project.panels[0]?.id;
        if (!panelId) return;
        const panel = project.panels.find((p) => p.id === panelId);
        const speaker = panel?.actors.find((a) => a.id === selection.actorId) ?? panel?.actors[0];
        const id = uid();
        const x = speaker ? Math.min(56, Math.max(4, speaker.x - 16)) : 10;
        const head = speaker ? ((speaker.shot ?? "full") === "full" ? Math.max(8, speaker.y - 62) : speaker.y) : 20;
        const y = speaker ? Math.max(4, head - 16) : 12;
        const bubble: Bubble = { id, kind, text: "…", x, y, speakerId: speaker?.id };
        set({
          project: mapPanel(project, panelId, (p) => ({ ...p, bubbles: [...p.bubbles, bubble] })),
          selection: { panelId, actorId: null, bubbleId: id },
        });
      },
      patchBubble: (patch) => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.bubbleId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            bubbles: p.bubbles.map((b) => (b.id === selection.bubbleId ? { ...b, ...patch } : b)),
          })),
        });
      },
      nudgeBubble: (dx, dy) => {
        const { selection, project } = get();
        const panel = project.panels.find((p) => p.id === selection.panelId);
        const bubble = panel?.bubbles.find((b) => b.id === selection.bubbleId);
        if (!bubble) return;
        get().patchBubble({ x: clamp(bubble.x + dx, 0, 70), y: clamp(bubble.y + dy, 0, 80) });
      },
      removeBubble: () => {
        const { selection, project } = get();
        if (!selection.panelId || !selection.bubbleId) return;
        set({
          project: mapPanel(project, selection.panelId, (p) => ({
            ...p,
            bubbles: p.bubbles.filter((b) => b.id !== selection.bubbleId),
          })),
          selection: { ...selection, bubbleId: null },
        });
      },
      addPanel: () => {
        const { project } = get();
        if (project.panels.length >= 16) return;
        const id = uid();
        const panel: Panel = {
          id,
          locationId: "rooftop",
          weatherId: "clear",
          light: 1,
          panX: 50,
          panY: 50,
          grade: "natural",
          atmosphere: "none",
          actors: [],
          props: [],
          bubbles: [],
        };
        set({
          project: {
            ...project,
            panels: [...project.panels, panel],
            layout: project.layout ? appendPanel(project.layout, id) : project.layout,
          },
          selection: { panelId: id, actorId: null, bubbleId: null },
        });
      },
      splitPanel: (axis) => {
        const { project, selection } = get();
        const panelId = selection.panelId ?? project.panels[0]?.id;
        if (!panelId || project.panels.length >= 16) return;
        const index = project.panels.findIndex((item) => item.id === panelId);
        const panel = project.panels[index];
        if (!panel) return;
        const id = uid();
        const parts = axis === "v"
          ? [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }]
          : [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }];
        const place = <T extends { x: number; y: number }>(items: T[]) => {
          const bins: T[][] = [[], []];
          for (const item of items) {
            const pos = axis === "v" ? item.x / 100 : item.y / 100;
            const bin = Math.min(1, Math.floor(pos * 2));
            const rect = parts[bin];
            bins[bin].push({
              ...item,
              x: clamp(((item.x / 100 - rect.x) / rect.w) * 100, 4, 96),
              y: clamp(((item.y / 100 - rect.y) / rect.h) * 100, 2, 108),
            });
          }
          return bins;
        };
        const actors = place(panel.actors);
        const props = place(panel.props ?? []);
        const bubbles = place(panel.bubbles);
        const close = panel.actors.find((actor) => (actor.shot ?? "full") !== "full");
        const plate = panel.plate || closeBurst(close ?? { shot: "full" })?.src || null;
        const copy = { ...panel, plate, actors: actors[0], props: props[0], bubbles: bubbles[0] };
        const next: Panel = {
          ...panel,
          id,
          plate,
          actors: actors[1],
          props: props[1],
          bubbles: bubbles[1],
        };
        const panels = [...project.panels.slice(0, index), copy, next, ...project.panels.slice(index + 1)];
        set({
          project: {
            ...project,
            panels,
            layout: cutPanel(pageLayout(project.layout, project.panels.map((item) => item.id)), panelId, axis, id),
          },
          selection: { panelId, actorId: null, bubbleId: null, propId: null },
        });
      },
      clearPlate: () => {
        const { selection, project } = get();
        if (!selection.panelId) return;
        set({ project: mapPanel(project, selection.panelId, (panel) => ({ ...panel, plate: null })) });
      },
      removePanel: () => {
        const { project, selection } = get();
        if (project.panels.length <= 1 || !selection.panelId) return;
        const panels = project.panels.filter((p) => p.id !== selection.panelId);
        set({
          project: {
            ...project,
            panels,
            layout: project.layout ? dropPanel(project.layout, selection.panelId) : project.layout,
          },
          selection: { panelId: panels[0].id, actorId: null, bubbleId: null },
        });
      },
      reset: () => set({ project: seedProject(), selection: { panelId: "p1", actorId: null, bubbleId: null } }),
    }),
    { name: "koma-atelier-v5", skipHydration: true },
  ),
);
