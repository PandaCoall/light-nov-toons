import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import { disablePaystackSubscription, paystackReady } from "@/lib/studio/paystack";

const KINDS = ["character", "outfit", "expression", "pose", "background", "prop"] as const;
export type ShareKind = (typeof KINDS)[number];
const MAX_BYTES = 1_500_000;
const MAX_PUBLIC = 40;

export type PublicAssetMeta = { id: string; kind: ShareKind; name: string };
export type PlanState = { plan: "free" | "pro" };

export type PublishResult =
  | { ok: true; id: string }
  | { ok: false; reason: "pro" | "size" | "type" | "limit" };

function sniff(bytes: Uint8Array): string | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function decodeBase64(data: string): Uint8Array | null {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length > 2_100_000) return null;
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function cleanName(value: unknown) {
  const name = String(value ?? "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
  return name || "Untitled";
}

function cleanLocalId(value: unknown) {
  const id = String(value ?? "");
  if (!/^[a-z0-9]{6,40}$/.test(id)) return null;
  return id;
}

function asKind(value: unknown): ShareKind | null {
  return KINDS.includes(value as ShareKind) ? (value as ShareKind) : null;
}

async function readPlan(userId: string): Promise<"free" | "pro"> {
  const sql = await getSql();
  const rows = await sql<{ status: string; paid_until: string | null }>`
    select status, paid_until from creator_plans where user_id = ${userId}
  `;
  const row = rows[0];
  if (row?.status !== "pro") return "free";
  if (!paystackReady()) return "pro";
  if (!row.paid_until || new Date(row.paid_until).getTime() <= Date.now()) return "free";
  return "pro";
}

export const getCreatorPlan = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<PlanState> => {
    return { plan: await readPlan(context.userId) };
  });

export const setCreatorPlan = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown): { plan: "free" | "pro" } => {
    const plan = input && typeof input === "object" ? (input as { plan?: unknown }).plan : null;
    if (plan !== "pro" && plan !== "free") throw new Error("Bad plan");
    return { plan };
  })
  .handler(async ({ context, data }): Promise<PlanState> => {
    if (data.plan === "pro") return { plan: await readPlan(context.userId) };
    const sql = await getSql();
    await disablePaystackSubscription(context.userId);
    await sql`delete from shared_assets where user_id = ${context.userId}`;
    await sql`
      insert into creator_plans (user_id, status, paid_until)
      values (${context.userId}, 'free', null)
      on conflict (user_id) do update set status = 'free', paid_until = null, updated_at = now()
    `;
    return { plan: "free" };
  });

export const authorizeOwnCast = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ ok: true } | { ok: false; reason: "pro" }> => {
    if ((await readPlan(context.userId)) !== "pro") return { ok: false, reason: "pro" };
    return { ok: true };
  });

export const listMyShares = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ localId: string }[]> => {
    const sql = await getSql();
    return sql<{ localId: string }>`
      select a.local_id as "localId"
      from shared_assets a
      join creator_plans p on p.user_id = a.user_id
      where a.user_id = ${context.userId} and p.status = 'pro' and (${paystackReady() ? "on" : "off"} = 'off' or p.paid_until > now())
    `;
  });

export const listPublicAssets = createServerFn({ method: "GET" }).handler(async (): Promise<PublicAssetMeta[]> => {
  const sql = await getSql();
  const rows = await sql<{ id: string; kind: string; name: string }>`
    select a.id, a.kind, a.name
    from shared_assets a
    join creator_plans p on p.user_id = a.user_id
    where p.status = 'pro' and (${paystackReady() ? "on" : "off"} = 'off' or p.paid_until > now())
    order by a.created_at desc
    limit 80
  `;
  return rows.filter((row): row is PublicAssetMeta => KINDS.includes(row.kind as ShareKind));
});

export const getPublicAsset = createServerFn({ method: "POST" })
  .validator((input: unknown): { id: string } => {
    const id = input && typeof input === "object" ? String((input as { id?: unknown }).id ?? "") : "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Bad asset");
    return { id };
  })
  .handler(async ({ data }): Promise<{ id: string; kind: ShareKind; name: string; src: string } | null> => {
    const sql = await getSql();
    const rows = await sql<{ id: string; kind: string; name: string; mime: string; data_b64: string }>`
      select a.id, a.kind, a.name, a.mime, a.data_b64
      from shared_assets a
      join creator_plans p on p.user_id = a.user_id
      where a.id = ${data.id} and p.status = 'pro' and (${paystackReady() ? "on" : "off"} = 'off' or p.paid_until > now())
      limit 1
    `;
    const row = rows[0];
    if (!row || !KINDS.includes(row.kind as ShareKind)) return null;
    return { id: row.id, kind: row.kind as ShareKind, name: row.name, src: `data:${row.mime};base64,${row.data_b64}` };
  });

export const publishAsset = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    if (!input || typeof input !== "object") throw new Error("Bad asset");
    const body = input as { localId?: unknown; kind?: unknown; name?: unknown; dataBase64?: unknown };
    const localId = cleanLocalId(body.localId);
    const kind = asKind(body.kind);
    const dataBase64 = typeof body.dataBase64 === "string" ? body.dataBase64 : "";
    if (!localId || !kind || !dataBase64) throw new Error("Bad asset");
    return { localId, kind, name: cleanName(body.name), dataBase64 };
  })
  .handler(async ({ context, data }): Promise<PublishResult> => {
    if ((await readPlan(context.userId)) !== "pro") return { ok: false, reason: "pro" };
    const bytes = decodeBase64(data.dataBase64);
    if (!bytes) return { ok: false, reason: "type" };
    if (bytes.byteLength > MAX_BYTES) return { ok: false, reason: "size" };
    const mime = sniff(bytes);
    if (!mime) return { ok: false, reason: "type" };
    const sql = await getSql();
    const existing = await sql<{ id: string }>`
      select id from shared_assets where user_id = ${context.userId} and local_id = ${data.localId}
    `;
    if (!existing[0]) {
      const countRows = await sql<{ n: number }>`select count(*) as n from shared_assets where user_id = ${context.userId}`;
      if (Number(countRows[0]?.n ?? 0) >= MAX_PUBLIC) return { ok: false, reason: "limit" };
    }
    const id = existing[0]?.id ?? crypto.randomUUID();
    const saved = await sql<{ id: string }>`
      insert into shared_assets (id, user_id, local_id, kind, name, mime, data_b64, byte_len)
      values (${id}, ${context.userId}, ${data.localId}, ${data.kind}, ${data.name}, ${mime}, ${data.dataBase64}, ${bytes.byteLength})
      on conflict (user_id, local_id) do update set
        kind = excluded.kind,
        name = excluded.name,
        mime = excluded.mime,
        data_b64 = excluded.data_b64,
        byte_len = excluded.byte_len
      returning id
    `;
    return { ok: true, id: saved[0]?.id ?? id };
  });

export const unpublishAsset = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown): { localId: string } => {
    const localId = input && typeof input === "object" ? cleanLocalId((input as { localId?: unknown }).localId) : null;
    if (!localId) throw new Error("Bad asset");
    return { localId };
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await sql`delete from shared_assets where user_id = ${context.userId} and local_id = ${data.localId}`;
    return { ok: true as const };
  });
