"use client";

import { useId, useState } from "react";

interface Props {
  monthlySpend: number;
  monthlySaving: number;
  workloads: number;
}

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "done"; message: string } | { kind: "error"; message: string };

export function LeadForm({ monthlySpend, monthlySaving, workloads }: Props) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (status.kind === "sending") return;
    setStatus({ kind: "sending" });

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          name: name.trim() || undefined,
          monthlySpend,
          monthlySaving,
          workloads,
          companyWebsite: trap,
        }),
      });
      const payload = (await response.json()) as { ok: boolean; message?: string };
      if (!payload.ok) {
        setStatus({ kind: "error", message: payload.message ?? "That did not go through. Try once more." });
        return;
      }
      setStatus({ kind: "done", message: payload.message ?? "Saved." });
      setEmail("");
      setName("");
    } catch {
      setStatus({ kind: "error", message: "We could not reach the server. Try again in a moment." });
    }
  }

  return (
    <form onSubmit={submit} className="card mt-8 p-5 md:p-6">
      <h3 className="text-lg font-semibold">Want these numbers in your inbox?</h3>
      <p className="hint mt-1">
        One email with this audit. No sequence, no newsletter, and a person reads the replies. We keep the address and
        the four numbers on this page, nothing else.
      </p>
      <p className="hint mt-1">
        Straight answer on this build: mail goes out through Resend&apos;s test sender, which only delivers to the
        account owner&apos;s address. To any other address the numbers are saved and the mail does not arrive.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1.2fr_1fr_auto] sm:items-end">
        <label className="grid gap-1 text-sm">
          <span className="text-[var(--muted)]">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            className="rounded-xl border border-[var(--line)] bg-[#0c0e12] p-3 text-sm text-[var(--paper)]"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-[var(--muted)]">Name (optional)</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            className="rounded-xl border border-[var(--line)] bg-[#0c0e12] p-3 text-sm text-[var(--paper)]"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={status.kind === "sending"}>
          {status.kind === "sending" ? "Sending…" : "Send it"}
        </button>
      </div>

      <div aria-hidden="true" className="hidden">
        <label htmlFor={`${id}-trap`}>Company website</label>
        <input id={`${id}-trap`} tabIndex={-1} value={trap} onChange={(event) => setTrap(event.target.value)} />
      </div>

      <div aria-live="polite" className="mt-3 text-sm">
        {status.kind === "done" ? <p className="text-[var(--good)]">{status.message}</p> : null}
        {status.kind === "error" ? <p className="text-[#e8c46a]">{status.message}</p> : null}
      </div>
    </form>
  );
}
