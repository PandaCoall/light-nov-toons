import { useEffect, useState } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { authorizeOwnCast, getCreatorPlan, getPublicAsset, listMyShares, listPublicAssets, publishAsset, setCreatorPlan, unpublishAsset, type PublishResult } from "@/lib/studio/sharing";
import { confirmPaystack, getPaystackOffer, startPaystackCheckout } from "@/lib/studio/paystack";
import { ensureUserLibrary, listUserAssets, replaceShared, setLocalVisibility, userAsset, type UserAsset } from "@/lib/studio/userLibrary";

export type Gate =
  | { kind: "pro" | "signin" | "own"; assetId?: string }
  | { kind: "size" | "type" | "limit" | "fail" }
  | null;

const gateListeners = new Set<(gate: Gate) => void>();
let gate: Gate = null;
let plan: "free" | "pro" | "unknown" = "unknown";
const planListeners = new Set<(value: typeof plan) => void>();

function emitGate() {
  gateListeners.forEach((fn) => fn(gate));
}

function emitPlan() {
  planListeners.forEach((fn) => fn(plan));
}

export function openGate(next: Exclude<Gate, null>) {
  gate = next;
  emitGate();
}

export function closeGate() {
  gate = null;
  emitGate();
}

export function subscribeGate(fn: (value: Gate) => void) {
  gateListeners.add(fn);
  return () => {
    gateListeners.delete(fn);
  };
}

function notePlan(next: "free" | "pro") {
  plan = next;
  emitPlan();
}

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const comma = text.indexOf(",");
      resolve(comma >= 0 ? text.slice(comma + 1) : text);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function isUnauthorized(error: unknown) {
  return error instanceof Error && error.message === "Unauthorized";
}

export function ownCastOpen() {
  return plan === "pro";
}

export async function allowOwnCast(): Promise<"ok" | "pro" | "signin"> {
  try {
    const result = await authorizeOwnCast();
    if (result.ok) {
      notePlan("pro");
      return "ok";
    }
    notePlan("free");
    return "pro";
  } catch (error) {
    if (isUnauthorized(error)) return "signin";
    return "pro";
  }
}

export async function refreshPublic() {
  try {
    const rows = await listPublicAssets();
    const loaded = await Promise.all(rows.map(async (row) => {
      const full = await getPublicAsset({ data: { id: row.id } });
      if (!full) return null;
      const asset: UserAsset = {
        id: `shared:${full.id}`,
        kind: full.kind,
        name: full.name,
        visibility: "public",
        shared: true,
        src: full.src,
      };
      return asset;
    }));
    replaceShared(loaded.filter((item): item is UserAsset => item !== null));
  } catch {
    replaceShared([]);
  }
}

export async function syncMineVisibility() {
  await ensureUserLibrary();
  try {
    const mine = await listMyShares();
    const ids = new Set(mine.map((item) => item.localId));
    for (const asset of listUserAssets()) {
      if (asset.shared) continue;
      const want = ids.has(asset.id) ? "public" : "private";
      if (asset.visibility !== want) await setLocalVisibility(asset.id, want);
    }
  } catch {
    // Signed out, or the plan check is not available yet.
  }
}

export async function commitVisibility(id: string, visibility: "private" | "public"): Promise<{ ok: true } | { ok: false; reason: string }> {
  const asset = userAsset(id);
  if (!asset || asset.shared) return { ok: false, reason: "fail" };
  if (visibility === "private") {
    if (asset.visibility === "public") {
      try {
        await unpublishAsset({ data: { localId: id } });
      } catch (error) {
        if (isUnauthorized(error)) {
          openGate({ kind: "signin", assetId: id });
          return { ok: false, reason: "auth" };
        }
        openGate({ kind: "fail" });
        return { ok: false, reason: "fail" };
      }
    }
    await setLocalVisibility(id, "private");
    return { ok: true };
  }
  let result: PublishResult;
  try {
    const blob = await fetch(asset.src).then((response) => response.blob());
    if (blob.size > 1_500_000) {
      openGate({ kind: "size" });
      return { ok: false, reason: "size" };
    }
    const dataBase64 = await blobToBase64(blob);
    result = await publishAsset({ data: { localId: id, kind: asset.kind, name: asset.name, dataBase64 } });
  } catch (error) {
    if (isUnauthorized(error)) {
      openGate({ kind: "signin", assetId: id });
      return { ok: false, reason: "auth" };
    }
    openGate({ kind: "fail" });
    return { ok: false, reason: "fail" };
  }
  if (!result.ok) {
    if (result.reason === "pro") openGate({ kind: "pro", assetId: id });
    else openGate({ kind: result.reason });
    return result;
  }
  await setLocalVisibility(id, "public");
  await refreshPublic();
  return { ok: true };
}

export async function changePlan(next: "free" | "pro") {
  if (next === "pro") return startPaystack();
  const saved = await setCreatorPlan({ data: { plan: next } });
  notePlan(saved.plan);
  if (saved.plan === "free") await syncMineVisibility();
  await refreshPublic();
  return saved.plan;
}

export async function startPaystack() {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const result = await startPaystackCheckout({ data: { origin } });
  if (!result.ok) return result;
  window.location.assign(result.url);
  return result;
}

export async function confirmPaystackReturn(reference: string) {
  const result = await confirmPaystack({ data: { reference } });
  if (result.ok) notePlan("pro");
  return result;
}

export function usePaystackOffer() {
  const [offer, setOffer] = useState<{ ready: boolean; amountZar: number }>({ ready: false, amountZar: 149 });
  useEffect(() => {
    let live = true;
    void getPaystackOffer()
      .then((row) => {
        if (live) setOffer({ ready: row.ready, amountZar: row.amountZar });
      })
      .catch(() => {
        if (live) setOffer({ ready: false, amountZar: 149 });
      });
    return () => {
      live = false;
    };
  }, []);
  return offer;
}

export function useCreatorPlan() {
  const { user, isPending } = useCurrentUserState();
  const [value, setValue] = useState(plan);
  useEffect(() => subscribePlan(setValue), []);
  useEffect(() => {
    if (isPending) return;
    if (!user) {
      notePlan("free");
      return;
    }
    let live = true;
    void getCreatorPlan()
      .then((row) => {
        if (live) notePlan(row.plan);
      })
      .catch(() => {
        if (live) notePlan("free");
      });
    return () => {
      live = false;
    };
  }, [user?.id, isPending]);
  return value;
}

function subscribePlan(fn: (value: typeof plan) => void) {
  planListeners.add(fn);
  return () => {
    planListeners.delete(fn);
  };
}

export function useAccessGate() {
  const [value, setValue] = useState<Gate>(gate);
  useEffect(() => subscribeGate(setValue), []);
  return value;
}
