import { createHmac, timingSafeEqual } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSessionUser } from "@/lib/auth/verify.server";

/** R149 a month. Paystack amounts are in cents. */
export const PRO_AMOUNT_ZAR = 149;
export const PRO_AMOUNT_CENTS = PRO_AMOUNT_ZAR * 100;
export const PRO_CURRENCY = "ZAR";
const ACCESS_DAYS = 32;

type CheckoutResult =
  | { ok: true; url: string; reference: string }
  | { ok: false; reason: "config" | "email" | "paystack" };

function secret() {
  return env("PAYSTACK_SECRET_KEY");
}

export function paystackReady() {
  return Boolean(secret());
}

/** Public site. Paystack returns here after a charge on the live domain. */
export const SITE_ORIGIN = "https://comicprop.com";

function cleanOrigin(value: unknown) {
  const origin = String(value ?? "").trim().replace(/\/$/, "");
  if (origin === SITE_ORIGIN || origin === "https://www.comicprop.com") return SITE_ORIGIN;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  if (/^https:\/\/[a-z0-9-]+\.grok-sandbox\.com$/i.test(origin)) return origin;
  return null;
}

async function paystack(path: string, init?: RequestInit) {
  const key = secret();
  if (!key) throw new Error("Paystack is not configured");
  const response = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => null)) as { status?: boolean; message?: string; data?: Record<string, unknown> } | null;
  return { ok: response.ok && body?.status !== false, body };
}

export async function grantPro(userId: string, reference: string, subscription?: string | null, emailToken?: string | null) {
  const sql = await getSql();
  const until = new Date(Date.now() + ACCESS_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await sql`
    insert into creator_plans (user_id, status, paid_until, paystack_reference, paystack_subscription, paystack_email_token)
    values (${userId}, 'pro', ${until}, ${reference}, ${subscription ?? null}, ${emailToken ?? null})
    on conflict (user_id) do update set
      status = 'pro',
      paid_until = excluded.paid_until,
      paystack_reference = excluded.paystack_reference,
      paystack_subscription = coalesce(excluded.paystack_subscription, creator_plans.paystack_subscription),
      paystack_email_token = coalesce(excluded.paystack_email_token, creator_plans.paystack_email_token),
      updated_at = now()
  `;
  await sql`update paystack_payments set status = 'success' where reference = ${reference}`;
}

export async function revokePro(userId: string) {
  const sql = await getSql();
  await sql`delete from shared_assets where user_id = ${userId}`;
  await sql`
    insert into creator_plans (user_id, status, paid_until)
    values (${userId}, 'free', null)
    on conflict (user_id) do update set status = 'free', paid_until = null, updated_at = now()
  `;
}

function metaUserId(data: Record<string, unknown>) {
  const metadata = data.metadata;
  if (!metadata || typeof metadata !== "object") return null;
  const userId = (metadata as { userId?: unknown }).userId;
  return typeof userId === "string" && userId.length > 0 ? userId : null;
}

export async function applyVerifiedCharge(data: Record<string, unknown>) {
  if (data.status !== "success") return false;
  if (data.currency !== PRO_CURRENCY) return false;
  if (Number(data.amount) !== PRO_AMOUNT_CENTS) return false;
  const userId = metaUserId(data);
  const reference = typeof data.reference === "string" ? data.reference : "";
  if (!userId || !reference) return false;
  const subscription = typeof data.subscription_code === "string" ? data.subscription_code : null;
  await grantPro(userId, reference, subscription);
  return true;
}

export function verifyPaystackSignature(raw: string, signature: string | null) {
  const key = secret();
  if (!key || !signature) return false;
  const expected = createHmac("sha512", key).update(raw).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handlePaystackEvent(event: { event?: string; data?: Record<string, unknown> }) {
  const data = event.data ?? {};
  if (event.event === "charge.success") {
    await applyVerifiedCharge(data);
    return;
  }
  if (event.event === "subscription.create") {
    const email = typeof data.customer === "object" && data.customer ? (data.customer as { email?: unknown }).email : data.customer_email;
    const code = typeof data.subscription_code === "string" ? data.subscription_code : null;
    const token = typeof data.email_token === "string" ? data.email_token : null;
    if (typeof email !== "string" || !code) return;
    const sql = await getSql();
    const users = await sql<{ id: string }>`select id from "user" where lower(email) = ${email.toLowerCase()} limit 1`;
    const userId = users[0]?.id;
    if (!userId) return;
    await sql`
      update creator_plans
      set paystack_subscription = ${code}, paystack_email_token = ${token}, updated_at = now()
      where user_id = ${userId}
    `;
    return;
  }
  if (event.event === "subscription.disable" || event.event === "subscription.not_renew") {
    const email = typeof data.customer === "object" && data.customer ? (data.customer as { email?: unknown }).email : null;
    if (typeof email !== "string") return;
    const sql = await getSql();
    const users = await sql<{ id: string }>`select id from "user" where lower(email) = ${email.toLowerCase()} limit 1`;
    if (users[0]) await revokePro(users[0].id);
  }
}

export const getPaystackOffer = createServerFn({ method: "GET" }).handler(async () => {
  return { ready: paystackReady(), amountZar: PRO_AMOUNT_ZAR, currency: PRO_CURRENCY };
});

export const startPaystackCheckout = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown): { origin: string } => {
    const origin = input && typeof input === "object" ? cleanOrigin((input as { origin?: unknown }).origin) : null;
    if (!origin) throw new Error("Bad origin");
    return { origin };
  })
  .handler(async ({ context, data }): Promise<CheckoutResult> => {
    if (!paystackReady()) return { ok: false, reason: "config" };
    const session = await getSessionUser();
    const email = session?.id === context.userId ? session.email : null;
    if (!email) return { ok: false, reason: "email" };
    const reference = `koma_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const sql = await getSql();
    await sql`
      insert into paystack_payments (reference, user_id, amount, currency, status)
      values (${reference}, ${context.userId}, ${PRO_AMOUNT_CENTS}, ${PRO_CURRENCY}, 'pending')
    `;
    const plan = env("PAYSTACK_PLAN_CODE");
    const { ok, body } = await paystack("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email,
        amount: PRO_AMOUNT_CENTS,
        currency: PRO_CURRENCY,
        reference,
        callback_url: `${data.origin}/paystack/return`,
        metadata: { userId: context.userId, plan: "pro" },
        ...(plan ? { plan } : {}),
      }),
    });
    const url = typeof body?.data?.authorization_url === "string" ? body.data.authorization_url : "";
    if (!ok || !url) return { ok: false, reason: "paystack" };
    return { ok: true, url, reference };
  });

export const confirmPaystack = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown): { reference: string } => {
    const reference = input && typeof input === "object" ? String((input as { reference?: unknown }).reference ?? "") : "";
    if (!/^koma_[a-z0-9]+$/i.test(reference)) throw new Error("Bad reference");
    return { reference };
  })
  .handler(async ({ context, data }): Promise<{ ok: boolean; plan: "free" | "pro" }> => {
    const sql = await getSql();
    const owned = await sql<{ user_id: string }>`
      select user_id from paystack_payments where reference = ${data.reference} limit 1
    `;
    if (owned[0]?.user_id !== context.userId) return { ok: false, plan: "free" };
    const { ok, body } = await paystack(`/transaction/verify/${encodeURIComponent(data.reference)}`);
    const charge = body?.data;
    if (!ok || !charge || metaUserId(charge) !== context.userId) return { ok: false, plan: "free" };
    const granted = await applyVerifiedCharge(charge);
    return { ok: granted, plan: granted ? "pro" : "free" };
  });

export async function disablePaystackSubscription(userId: string) {
  if (!paystackReady()) return;
  const sql = await getSql();
  const rows = await sql<{ code: string | null; token: string | null }>`
    select paystack_subscription as code, paystack_email_token as token
    from creator_plans where user_id = ${userId}
  `;
  const code = rows[0]?.code;
  const token = rows[0]?.token;
  if (!code || !token) return;
  await paystack("/subscription/disable", {
    method: "POST",
    body: JSON.stringify({ code, token }),
  });
}
