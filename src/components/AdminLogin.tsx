"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { sendJson } from "@/lib/client";
import { Field, buttonStyles, inputStyles } from "./ui";

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await sendJson("/api/admin/login", { password });
    setBusy(false);
    if (result.ok) {
      setPassword("");
      router.refresh();
    } else {
      setError(result.issues?.password ?? result.error ?? "Could not sign in.");
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-24">
      <form onSubmit={onSubmit} className="space-y-5 rounded-lg border border-ink/15 bg-white p-6">
        <h1 className="font-display text-2xl font-bold">Moderator sign in</h1>
        <Field label="Password" htmlFor="admin-password" error={error} required>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "admin-password-error" : undefined}
            className={`${inputStyles} h-11`}
          />
        </Field>
        <button type="submit" disabled={busy} className={buttonStyles("primary", "md", "w-full")}>
          {busy ? "Signing in" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
