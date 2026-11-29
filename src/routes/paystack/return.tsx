import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { confirmPaystack } from "@/lib/studio/paystack";

export const Route = createFileRoute("/paystack/return")({ component: PaystackReturn });

function PaystackReturn() {
  const [state, setState] = useState<"checking" | "pro" | "failed">("checking");

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference") ?? "";
    if (!reference) {
      setState("failed");
      return;
    }
    void confirmPaystack({ data: { reference } })
      .then((result) => setState(result.ok ? "pro" : "failed"))
      .catch(() => setState("failed"));
  }, []);

  return (
    <main className="grid min-h-screen place-items-center bg-[#f6f1eb] p-6 text-ink">
      <div className="w-full max-w-md rounded-3xl border border-[#eadfd4] bg-white p-6">
        <p className="font-display text-3xl">Light Nov Toons</p>
        <h1 className="mt-2 text-lg font-medium">
          {state === "checking" ? "Checking the payment" : state === "pro" ? "Creator Pro is on" : "Payment not confirmed"}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          {state === "checking"
            ? "Paystack is confirming this charge. The plan turns on only after that check passes."
            : state === "pro"
              ? "The server accepted the Paystack charge. Your own cast and public assets are unlocked for this account."
              : "Paystack did not confirm a successful charge for this account. Nothing was unlocked."}
        </p>
        <a href="/" className="mt-5 inline-flex h-11 items-center rounded-xl bg-vermilion px-4 text-sm font-medium text-white">
          Back to Light Nov Toons
        </a>
      </div>
    </main>
  );
}
