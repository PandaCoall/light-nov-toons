import { poseShowsFace, type MoodId, type PoseId } from "@/lib/studio/catalog";
import { outfitFit, wardrobeById } from "@/lib/studio/wardrobe";

export const MOVE_IDS = ["none", "stand", "walk", "run", "sit", "away", "toward", "lookup"] as const;
export const ACTION_IDS = ["none", "point", "cross", "lean", "wave", "crouch", "hips", "reach", "jump", "kneel", "cheer", "read", "punch", "kick", "guard", "dodge", "swing", "reel"] as const;

export type MoveId = (typeof MOVE_IDS)[number];
export type ActionId = (typeof ACTION_IDS)[number];

const MOVE_LABEL: Record<MoveId, string> = {
  none: "None",
  stand: "Still",
  walk: "Walk",
  run: "Run",
  sit: "Sit",
  away: "Turn",
  toward: "Toward",
  lookup: "Look up",
};

const ACTION_LABEL: Record<ActionId, string> = {
  none: "None",
  point: "Point",
  cross: "Cross",
  lean: "Lean",
  wave: "Wave",
  crouch: "Crouch",
  hips: "Hips",
  reach: "Reach",
  jump: "Jump",
  kneel: "Kneel",
  cheer: "Cheer",
  read: "Read",
  punch: "Punch",
  kick: "Kick",
  guard: "Guard",
  dodge: "Dodge",
  swing: "Swing",
  reel: "Reel",
};

const MOOD_LABEL: Record<MoodId, string> = {
  none: "None",
  calm: "Calm",
  smile: "Smile",
  laugh: "Laugh",
  shout: "Shout",
  shock: "Shock",
  smirk: "Smirk",
  angry: "Angry",
  shy: "Shy",
  tearful: "Tearful",
};

/** These pairs cannot share one body. Both stay selected; the picture uses the action. */
const CLASH = new Set([
  "run+kneel",
  "run+crouch",
  "run+read",
  "walk+crouch",
  "walk+kneel",
  "sit+jump",
  "sit+cheer",
  "sit+kneel",
  "sit+crouch",
  "lookup+jump",
  "lookup+cheer",
  "lookup+kneel",
  "lookup+crouch",
  "away+jump",
  "away+crouch",
  "sit+punch",
  "sit+kick",
  "sit+guard",
  "sit+dodge",
  "sit+swing",
  "sit+reel",
  "lookup+punch",
  "lookup+kick",
  "lookup+guard",
  "lookup+dodge",
  "lookup+swing",
  "lookup+reel",
  "away+punch",
  "away+kick",
  "away+swing",
  "away+reel",
]);

type PartSource = {
  characterId: string;
  outfitId: string;
  poseId?: PoseId;
  moveId?: MoveId;
  actionId?: ActionId;
  moodId?: MoodId;
};

export function isMoveId(id: string): id is MoveId {
  return (MOVE_IDS as readonly string[]).includes(id);
}

export function isActionId(id: string): id is ActionId {
  return (ACTION_IDS as readonly string[]).includes(id);
}

export function characterParts(actor: PartSource): { move: MoveId; action: ActionId; mood: MoodId } {
  const mood = actor.moodId ?? "calm";
  if (actor.moveId || actor.actionId) {
    return { move: actor.moveId ?? "stand", action: actor.actionId ?? "none", mood };
  }
  const pose = actor.poseId ?? "stand";
  if (isMoveId(pose)) return { move: pose, action: "none", mood };
  if (isActionId(pose)) return { move: "stand", action: pose, mood };
  return { move: "stand", action: "none", mood };
}

export function resolveCharacter(actor: PartSource) {
  const { move, action, mood } = characterParts(actor);
  const clash = action !== "none" && move !== "none" && CLASH.has(`${move}+${action}`);
  const combined = action !== "none" && move !== "stand" && move !== "none";
  const pose: PoseId = action !== "none" ? action : move === "stand" || move === "none" ? "stand" : move;
  const fit = outfitFit(actor.characterId, actor.outfitId, pose, mood);
  const faceDrawn = fit.src ? mood === "calm" || mood === "none" : mood === "calm" || mood === "none" || pose === "stand" || poseShowsFace(actor.characterId, actor.outfitId, pose, mood);
  const notes: string[] = [];
  if (!fit.ok && fit.reason) notes.push(fit.reason);
  if (clash) notes.push(`${MOVE_LABEL[move]} and ${ACTION_LABEL[action]} can't share one body. Both stay selected. Showing ${ACTION_LABEL[action]}.`);
  else if (combined) notes.push(`${MOVE_LABEL[move]} + ${ACTION_LABEL[action]} is not one drawing. Both stay selected. Showing ${ACTION_LABEL[action]}.`);
  if (move === "away") notes.push("Turned away, so the face stays hidden.");
  else if (!faceDrawn) notes.push(`${MOOD_LABEL[mood]} is not drawn on this outfit. The outfit stays, and the pose's own face is showing.`);
  const garment = wardrobeById(actor.outfitId)?.name;
  const summary = `${garment ? `${garment} · ` : ""}${MOOD_LABEL[mood]} + ${MOVE_LABEL[move]}${action === "none" ? "" : ` + ${ACTION_LABEL[action]}`}`;
  return { move, action, mood, pose, faceDrawn, note: notes.length ? notes.join(" ") : null, summary };
}
