"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/ui/button";
import { attempt, UNREACHED } from "./attempt";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    setPending(true);
    const res = await attempt(() => authClient.signOut());
    setPending(false);
    // Still signed in: leaving as if not would say otherwise on a shared screen.
    if (!res || res.error) {
      setError(res ? "Signing out didn’t go through. Try again." : UNREACHED);
      return;
    }
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button onClick={signOut} disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {error ? (
        <span role="alert" className="text-mini text-alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}
