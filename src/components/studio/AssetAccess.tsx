import { SignInGate, UserButton } from "@/lib/auth/gates";
import { AccountAuth } from "@/components/studio/AccountAuth";
import { changePlan, closeGate, commitVisibility, openGate, allowOwnCast, useAccessGate, useCreatorPlan, startPaystack, usePaystackOffer } from "@/lib/studio/access";
import { addUserFiles, type UserAssetKind } from "@/lib/studio/userLibrary";
import { useRef, useState } from "react";

export function VisibilitySwitch({ value, onChange }: { value: "private" | "public"; onChange: (next: "private" | "public") => void }) {
  return (
    <span className="mt-1 flex overflow-hidden rounded-full border border-line text-[10px]">
      {(["private", "public"] as const).map((id) => (
        <span
          key={id}
          role="button"
          tabIndex={0}
          onClick={(event) => {
            event.stopPropagation();
            onChange(id);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.stopPropagation();
            onChange(id);
          }}
          className={`px-1.5 py-0.5 ${value === id ? "bg-ink text-paper" : "bg-white text-ink-soft"}`}
        >
          {id === "private" ? "Private" : "Public"}
        </span>
      ))}
    </span>
  );
}

const COPY: Record<string, { title: string; body: string }> = {
  pro: {
    title: "Public sharing is Creator Pro",
    body: "Free accounts keep every upload private. Creator Pro is R149 a month, paid with Paystack. The server turns the plan on only after Paystack confirms the charge.",
  },
  own: {
    title: "Your own cast is Creator Pro",
    body: "You do not have to use the ready-made people. Creator Pro is R149 a month with Paystack. It unlocks your own characters, clothes, poses and props on any background. The server checks the plan before a file is saved.",
  },
  signin: {
    title: "Sign in to change sharing",
    body: "Private drawings stay on this device. Publishing one, or taking it back, is tied to your account.",
  },
  size: {
    title: "That file is too large",
    body: "Public assets have to be 1.5 MB or smaller.",
  },
  type: {
    title: "That file is not an image",
    body: "Use a PNG, JPEG, WebP, or GIF. The server checks the file itself, not just the name.",
  },
  limit: {
    title: "Public shelf is full",
    body: "Creator Pro can keep 40 of your assets public at a time. Make one private to free a slot.",
  },
  fail: {
    title: "That did not save",
    body: "The asset is still private. Try the public switch again.",
  },
};

export function AssetPaywall() {
  const gate = useAccessGate();
  const plan = useCreatorPlan();
  const offer = usePaystackOffer();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!gate) return null;
  const copy = COPY[gate.kind];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#eadfd4] bg-[#fbf7f3] p-5 text-ink shadow-xl">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">Creator Pro</p>
        <h2 className="font-display mt-1 text-2xl">{copy.title}</h2>
        <p className="mt-2 text-sm text-ink-soft">{copy.body}</p>
        {gate.kind === "signin" ? (
          <div className="mt-4">
            <SignInGate fallback={<AccountAuth compact />}>
              <p className="text-sm">You are signed in. You can close this and try the switch again.</p>
            </SignInGate>
          </div>
        ) : null}
        {gate.kind === "pro" || gate.kind === "own" ? (
          <div className="mt-4">
            <SignInGate fallback={<AccountAuth compact />}>
              <p className="text-sm text-ink-soft">
                {plan === "pro"
                  ? "Creator Pro is already on for this account."
                  : offer.ready
                    ? `Pay R${offer.amountZar} a month with Paystack. Access lasts until the paid window ends, and a new charge extends it.`
                    : "Paystack is not connected on this server yet. Add PAYSTACK_SECRET_KEY before anyone can pay."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {plan !== "pro" ? (
                  <button
                    type="button"
                    disabled={busy || !offer.ready}
                    onClick={() => {
                      setBusy(true);
                      setNote(null);
                      void startPaystack()
                        .then((result) => {
                          if (result && "ok" in result && !result.ok) {
                            setNote(result.reason === "email" ? "This account has no email to bill." : "Paystack did not start the checkout.");
                            setBusy(false);
                          }
                        })
                        .catch(() => setBusy(false));
                    }}
                    className="h-10 rounded-xl bg-vermilion px-3 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {busy ? "Opening Paystack…" : offer.ready ? `Pay R${offer.amountZar} with Paystack` : "Paystack not connected"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setBusy(true);
                      void changePlan("free").finally(() => {
                        setBusy(false);
                        closeGate();
                      });
                    }}
                    className="h-10 rounded-xl border border-line bg-white px-3 text-sm disabled:opacity-50"
                  >
                    Turn off Creator Pro
                  </button>
                )}
                {note ? <p className="w-full text-xs text-vermilion">{note}</p> : null}
              </div>
            </SignInGate>
          </div>
        ) : null}
        <div className="mt-4 flex items-center justify-between gap-3">
          <UserButton />
          <button type="button" onClick={closeGate} className="h-10 rounded-xl border border-line bg-white px-3 text-sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function AddOwnFile({
  kind,
  label,
  ownerId,
  className,
}: {
  kind: UserAssetKind;
  label: string;
  ownerId?: string;
  className: string;
}) {
  const plan = useCreatorPlan();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          if (plan === "pro") {
            input.current?.click();
            return;
          }
          if (plan === "unknown") {
            void allowOwnCast().then((result) => {
              if (result !== "ok") openGate({ kind: "own" });
            });
            return;
          }
          openGate({ kind: "own" });
        }}
      >
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept={kind === "background" ? "image/png,image/jpeg,image/webp" : "image/png,image/webp"}
        multiple
        className="hidden"
        onChange={(event) => {
          const files = event.target.files;
          if (files?.length) void addUserFiles(kind, files, ownerId);
          event.target.value = "";
        }}
      />
    </>
  );
}

export function PlanActions({ onClose }: { onClose?: () => void }) {
  const plan = useCreatorPlan();
  const offer = usePaystackOffer();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      {plan !== "pro" ? (
        <button
          type="button"
          disabled={busy || plan === "unknown" || !offer.ready}
          onClick={() => {
            setBusy(true);
            void startPaystack()
              .then((result) => {
                if (result && "ok" in result && result.ok) onClose?.();
                else setBusy(false);
              })
              .catch(() => setBusy(false));
          }}
          className="h-10 rounded-xl bg-vermilion px-3 text-sm text-white disabled:opacity-50"
        >
          {plan === "unknown" ? "Checking plan…" : busy ? "Opening Paystack…" : offer.ready ? `Pay R${offer.amountZar} with Paystack` : "Paystack not connected"}
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void changePlan("free").finally(() => setBusy(false));
          }}
          className="h-10 rounded-xl border border-line bg-white px-3 text-sm disabled:opacity-50"
        >
          {busy ? "Saving…" : "Turn off Creator Pro"}
        </button>
      )}
    </div>
  );
}
