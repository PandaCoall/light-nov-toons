import { useEffect, useState } from "react";
import { explainRejected } from "@/lib/studio/assetFit";
import { authorizeOwnCast } from "@/lib/studio/sharing";

export type UserAssetKind = "character" | "outfit" | "expression" | "pose" | "background" | "prop";

export type UserAsset = {
  id: string;
  kind: UserAssetKind;
  name: string;
  ownerId?: string;
  visibility: "private" | "public";
  shared?: boolean;
  src: string;
};

type Row = {
  id: string;
  kind: UserAssetKind;
  name: string;
  ownerId?: string;
  visibility?: "private" | "public";
  blob: Blob;
};

const assets: UserAsset[] = [];
const listeners = new Set<(items: UserAsset[]) => void>();
let ready: Promise<UserAsset[]> | null = null;

function emit() {
  const snapshot = assets.slice();
  listeners.forEach((fn) => fn(snapshot));
}

export function listUserAssets() {
  return assets;
}

export function userAsset(id: string | null | undefined) {
  if (!id) return null;
  return assets.find((item) => item.id === id) ?? null;
}

export function userSrc(id: string | null | undefined) {
  return userAsset(id)?.src ?? null;
}

export function subscribeUserAssets(fn: (items: UserAsset[]) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("koma-user-assets", 1);
    request.onupgradeneeded = () => {
      const base = request.result;
      if (!base.objectStoreNames.contains("assets")) base.createObjectStore("assets", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function ensureUserLibrary() {
  if (typeof indexedDB === "undefined") return Promise.resolve(assets);
  if (!ready) {
    ready = (async () => {
      const base = await openDb();
      const rows = await new Promise<Row[]>((resolve, reject) => {
        const request = base.transaction("assets", "readonly").objectStore("assets").getAll();
        request.onsuccess = () => resolve(request.result as Row[]);
        request.onerror = () => reject(request.error);
      });
      const shared = assets.filter((item) => item.shared);
      assets.splice(
        0,
        assets.length,
        ...rows.map((row) => ({
          id: row.id,
          kind: row.kind,
          name: row.name,
          ownerId: row.ownerId,
          visibility: row.visibility === "public" ? "public" as const : "private" as const,
          src: URL.createObjectURL(row.blob),
        })),
        ...shared,
      );
      emit();
      return assets;
    })();
  }
  return ready;
}

export async function addUserFiles(kind: UserAssetKind, files: FileList | File[], ownerId?: string) {
  if (typeof indexedDB === "undefined") return [];
  let allowed = false;
  try {
    allowed = (await authorizeOwnCast()).ok;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    const { openGate } = await import("@/lib/studio/access");
    openGate({ kind: "own" });
    return [];
  }
  await ensureUserLibrary();
  const { accepted } = await explainRejected(Array.from(files), kind);
  const base = await openDb();
  const made: UserAsset[] = [];
  for (const file of accepted) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const name = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Untitled";
    const row: Row = { id, kind, name, ownerId, visibility: "private", blob: file };
    await new Promise<void>((resolve, reject) => {
      const tx = base.transaction("assets", "readwrite");
      tx.objectStore("assets").put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    made.push({ id, kind, name, ownerId, visibility: "private", src: URL.createObjectURL(file) });
  }
  assets.unshift(...made);
  emit();
  return made;
}

export async function removeUserAsset(id: string) {
  const existing = assets.find((item) => item.id === id);
  if (existing?.shared) return;
  if (typeof indexedDB === "undefined") return;
  await ensureUserLibrary();
  const base = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = base.transaction("assets", "readwrite");
    tx.objectStore("assets").delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  const index = assets.findIndex((item) => item.id === id);
  if (index >= 0) {
    URL.revokeObjectURL(assets[index].src);
    assets.splice(index, 1);
    emit();
  }
}

export async function setLocalVisibility(id: string, visibility: "private" | "public") {
  const asset = assets.find((item) => item.id === id && !item.shared);
  if (!asset) return;
  asset.visibility = visibility;
  emit();
  if (typeof indexedDB === "undefined") return;
  const base = await openDb();
  const row = await new Promise<Row | undefined>((resolve, reject) => {
    const request = base.transaction("assets", "readonly").objectStore("assets").get(id);
    request.onsuccess = () => resolve(request.result as Row | undefined);
    request.onerror = () => reject(request.error);
  });
  if (!row) return;
  row.visibility = visibility;
  await new Promise<void>((resolve, reject) => {
    const tx = base.transaction("assets", "readwrite");
    tx.objectStore("assets").put(row);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function replaceShared(next: UserAsset[]) {
  for (let index = assets.length - 1; index >= 0; index -= 1) {
    if (assets[index].shared) {
      URL.revokeObjectURL(assets[index].src);
      assets.splice(index, 1);
    }
  }
  assets.push(...next);
  emit();
}

export function useUserLibrary() {
  const [items, setItems] = useState<UserAsset[]>(() => assets.slice());
  useEffect(() => {
    let live = true;
    void ensureUserLibrary().then((next) => {
      if (live) setItems(next.slice());
    });
    return subscribeUserAssets((next) => setItems(next.slice()));
  }, []);
  return items;
}
