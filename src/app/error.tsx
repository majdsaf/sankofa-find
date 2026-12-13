"use client";

import { buttonStyles } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-24 sm:px-6">
      <h1 className="font-display text-4xl font-extrabold">This page did not load.</h1>
      <p className="font-serif text-lg text-ink/75">
        We could not reach the directory just now. Try again in a moment; if it keeps happening, the site owner has been
        notified through the server logs.
      </p>
      <button type="button" onClick={reset} className={buttonStyles("primary")}>
        Try again
      </button>
    </div>
  );
}
