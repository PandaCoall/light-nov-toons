import { createFileRoute } from "@tanstack/react-router";
import { AccountAuth } from "@/components/studio/AccountAuth";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f6f1eb] p-6 text-ink">
      <AccountAuth redirectTo="/" />
    </main>
  );
}
