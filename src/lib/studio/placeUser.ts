import { characterById } from "@/lib/studio/catalog";
import { useStudio } from "@/lib/studio/store";
import type { UserAsset } from "@/lib/studio/userLibrary";

export function applyUserDrawing(asset: UserAsset) {
  if (!asset.shared) {
    void import("@/lib/studio/access").then(async ({ ownCastOpen, openGate, allowOwnCast }) => {
      if (ownCastOpen()) {
        placeUserDrawing(asset);
        return;
      }
      const allowed = await allowOwnCast();
      if (allowed === "ok") placeUserDrawing(asset);
      else openGate({ kind: "own" });
    });
    return;
  }
  placeUserDrawing(asset);
}

function placeUserDrawing(asset: UserAsset) {
  const studio = useStudio.getState();
  if (asset.kind === "background") {
    studio.setScene(`user:${asset.id}`, "clear");
    return;
  }
  if (asset.kind === "prop") {
    studio.placeProp(`user:${asset.id}`);
    return;
  }
  const panel = studio.project.panels.find((item) => item.id === studio.selection.panelId);
  const actor = panel?.actors.find((item) => item.id === studio.selection.actorId) ?? null;
  const castOwner = asset.ownerId?.startsWith("cast:") ? asset.ownerId.slice(5) : null;
  if (castOwner) {
    if (actor?.characterId !== castOwner) studio.placeActor(castOwner, characterById(castOwner).outfits[0].id);
    studio.patchActor({ artId: asset.id, shot: "full", y: 100 });
    return;
  }
  const personId = asset.kind === "character" ? asset.id : asset.ownerId ?? asset.id;
  if (actor?.characterId !== `user:${personId}`) studio.placeActor("user", "own");
  studio.patchActor({
    characterId: `user:${personId}`,
    outfitId: "own",
    artId: asset.id,
    poseId: "stand",
    moveId: "stand",
    actionId: "none",
    moodId: "calm",
    shot: "full",
    y: 100,
  });
}
