"use client";

import { Flag } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { REPORT_REASONS, REPORT_REASON_LABELS, type ReportReason } from "@/lib/constants";
import { sendJson } from "@/lib/client";
import { buttonStyles, inputStyles } from "./ui";

type Status = "idle" | "sending" | "sent" | "error";

export function ReportModal({ businessId, businessName }: { businessId: string; businessName: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [reason, setReason] = useState<ReportReason>("broken_link");
  const [notes, setNotes] = useState("");
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  function open(): void {
    setStatus("idle");
    setMessage("");
    dialogRef.current?.showModal();
  }

  function close(): void {
    dialogRef.current?.close();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setStatus("sending");
    const result = await sendJson("/api/reports", { businessId, reason, notes, company });
    if (result.ok) {
      setStatus("sent");
      setNotes("");
    } else {
      setStatus("error");
      setMessage(result.issues ? Object.values(result.issues)[0] ?? "" : (result.error ?? "Could not send your report."));
    }
  }

  return (
    <>
      <button type="button" onClick={open} className="inline-flex items-center gap-2 text-sm font-medium text-ink/70 underline-offset-2 hover:text-ink hover:underline">
        <Flag className="h-4 w-4" aria-hidden />
        Report outdated info or a broken link
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-ink/15 bg-paper p-0 text-ink"
      >
        <div className="space-y-5 p-6">
          <div className="space-y-1">
            <h2 id={titleId} className="font-display text-xl font-bold">
              Report {businessName}
            </h2>
            <p className="text-sm text-ink/70">Reports go to a moderator, who checks the listing and updates or removes it.</p>
          </div>

          {status === "sent" ? (
            <div className="space-y-4" role="status">
              <p className="rounded-md bg-verify/10 p-4 text-[15px] font-medium text-verify">
                Thank you. A moderator will review this listing.
              </p>
              <button type="button" onClick={close} className={buttonStyles("secondary")}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5">
              <fieldset className="space-y-2.5">
                <legend className="mb-1 text-sm font-semibold">What is wrong?</legend>
                {REPORT_REASONS.map((value) => (
                  <label key={value} className="flex cursor-pointer items-center gap-2.5 text-[15px]">
                    <input
                      type="radio"
                      name="reason"
                      value={value}
                      checked={reason === value}
                      onChange={() => setReason(value)}
                      className="h-4 w-4 accent-accent"
                    />
                    {REPORT_REASON_LABELS[value]}
                  </label>
                ))}
              </fieldset>

              <div className="space-y-1.5">
                <label htmlFor={`${titleId}-notes`} className="block text-sm font-semibold">
                  Details (optional)
                </label>
                <textarea
                  id={`${titleId}-notes`}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={500}
                  rows={3}
                  className={`${inputStyles} py-2.5`}
                />
              </div>

              {/* Honeypot: hidden from people and assistive tech, irresistible to form-filling bots. */}
              <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  Company
                  <input type="text" tabIndex={-1} autoComplete="off" value={company} onChange={(event) => setCompany(event.target.value)} />
                </label>
              </div>

              {status === "error" ? (
                <p role="alert" className="text-sm font-medium text-red-800">
                  {message}
                </p>
              ) : null}

              <div className="flex gap-3">
                <button type="submit" disabled={status === "sending"} className={buttonStyles("primary")}>
                  {status === "sending" ? "Sending" : "Send report"}
                </button>
                <button type="button" onClick={close} className={buttonStyles("ghost")}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
