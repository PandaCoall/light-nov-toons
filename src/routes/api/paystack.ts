import { createFileRoute } from "@tanstack/react-router";
import { handlePaystackEvent, verifyPaystackSignature } from "@/lib/studio/paystack";

export const Route = createFileRoute("/api/paystack")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        if (!verifyPaystackSignature(raw, request.headers.get("x-paystack-signature"))) {
          return new Response("Invalid signature", { status: 401 });
        }
        try {
          const event = JSON.parse(raw) as { event?: string; data?: Record<string, unknown> };
          await handlePaystackEvent(event);
        } catch {
          return new Response("Could not apply event", { status: 500 });
        }
        return new Response("ok");
      },
    },
  },
});
