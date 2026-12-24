"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/field";
import { Prose } from "@/ui/text";
import { attempt, UNREACHED } from "./attempt";

/**
 * Deletes the account and every trip in it. Two steps, the second with the
 * password, because nothing brings them back. An account made with Google has
 * no password: the server then wants a sign-in from the last day.
 */
export function DeleteAccount() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setError(null);
    setPending(true);
    const res = await attempt(() =>
      authClient.deleteUser(password ? { password } : {}),
    );
    setPending(false);
    if (!res) return setError(UNREACHED);
    if (res.error) {
      return setError(
        res.error.code === "SESSION_EXPIRED"
          ? "Enter your password. If you use Google, sign out, sign in again and then delete."
          : (res.error.message ?? "That didn’t go through. Try again."),
      );
    }
    router.push("/");
    router.refresh();
  }

  if (!asking) {
    return (
      <div className="flex items-center gap-3 px-4 py-3.5">
        <div className="flex-1">
          <div className="text-small font-medium">Delete account</div>
          <div className="text-mini text-ink-faint">
            Removes your account and every trip in it.
          </div>
        </div>
        <Button size="sm" onClick={() => setAsking(true)}>
          Delete…
        </Button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3 px-4 py-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        void remove();
      }}
    >
      <Prose>
        This deletes your account, your trips, your saved places and your watch
        passes. It can&rsquo;t be undone.
      </Prose>
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="Leave empty if you sign in with Google."
        error={error ?? undefined}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Deleting…" : "Delete my account"}
        </Button>
        <Button
          size="sm"
          disabled={pending}
          onClick={() => {
            setAsking(false);
            setPassword("");
            setError(null);
          }}
        >
          Keep it
        </Button>
      </div>
    </form>
  );
}
