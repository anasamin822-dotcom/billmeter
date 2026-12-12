"use client";

import { useEffect, useId, useState } from "react";
import { MAX_INTAKE_CHARS } from "@/lib/intake-prompt";
import type { WorkloadLine } from "@/lib/types";

interface Props {
  onParsed: (lines: WorkloadLine[], assumptions: string[]) => void;
}

type Status =
  | { kind: "idle" }
  | { kind: "reading" }
  | { kind: "done"; assumptions: string[]; count: number }
  | { kind: "error"; message: string };

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function IntakeBox({ onParsed }: Props) {
  const id = useId();
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [readerOff, setReaderOff] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/intake")
      .then((response) => response.json())
      .then((payload: { configured?: boolean }) => {
        if (alive && payload.configured === false) setReaderOff(true);
      })
      .catch(() => {
        // The manual form below is the whole product, so a failed probe changes nothing.
      });
    return () => {
      alive = false;
    };
  }, []);

  async function read(event: React.FormEvent) {
    event.preventDefault();
    if (status.kind === "reading") return;
    setStatus({ kind: "reading" });

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        message?: string;
        lines?: WorkloadLine[];
        assumptions?: string[];
      };

      if (!payload.ok || !payload.lines) {
        setStatus({ kind: "error", message: payload.message ?? "That did not work. The manual form still does." });
        return;
      }

      onParsed(payload.lines, payload.assumptions ?? []);
      setStatus({ kind: "done", assumptions: payload.assumptions ?? [], count: payload.lines.length });
    } catch {
      setStatus({
        kind: "error",
        message: "We could not reach the reader. Fill the fields in by hand and everything still works.",
      });
    }
  }

  return (
    <form onSubmit={read} className="card p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="text-sm font-medium" htmlFor={`${id}-description`}>
          Or describe it in your own words
        </label>
        <span className="hint">
          {description.length}/{MAX_INTAKE_CHARS}
        </span>
      </div>
      <p className="hint mt-1">
        {readerOff
          ? "The reader is switched off in this build. Fill the fields below by hand; every number still works the same way."
          : "One or two sentences is enough. We fill the fields below, mark everything we guessed, and you can correct it before any number is calculated."}
      </p>

      <textarea
        id={`${id}-description`}
        value={description}
        maxLength={MAX_INTAKE_CHARS}
        rows={3}
        onChange={(e) => setDescription(e.target.value)}
        disabled={readerOff}
        placeholder={EXAMPLE}
        className="mt-3 w-full rounded-xl border border-[var(--line)] bg-[#0c0e12] p-3 text-sm text-[var(--paper)]"
      />

      <p className="hint mt-2">
        This description goes to our server and to Google&apos;s Gemini model, only to pull the numbers out of it, and
        it is not kept. The fields below are worked out in your browser, and they are not sent anywhere until you ask
        us to save them.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="btn btn-ghost"
          disabled={readerOff || status.kind === "reading" || description.trim().length < 12}
        >
          {status.kind === "reading" ? "Reading your description…" : "Read this for me"}
        </button>
        <button
          type="button"
          className="text-sm text-[var(--muted)] underline-offset-4 hover:underline"
          disabled={readerOff}
          onClick={() => setDescription(EXAMPLE)}
        >
          Use the example
        </button>
      </div>

      <div aria-live="polite" className="mt-3 text-sm">
        {status.kind === "reading" ? <p className="text-[var(--muted)]">Working through it, one moment.</p> : null}
        {status.kind === "done" ? (
          <div className="rounded-xl border border-[rgba(158,231,176,0.3)] bg-[rgba(158,231,176,0.06)] p-3">
            <p className="text-[var(--good)]">
              Read {status.count} workload{status.count > 1 ? "s" : ""}. Check the numbers below; anything we guessed is
              marked.
            </p>
            {status.assumptions.length > 0 ? (
              <ul className="mt-2 grid gap-1 text-[var(--muted)]">
                {status.assumptions.map((assumption) => (
                  <li key={assumption}>· {assumption}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {status.kind === "error" ? (
          <div className="rounded-xl border border-[rgba(255,201,0,0.35)] bg-[rgba(255,201,0,0.06)] p-3 text-[#e8e2d2]">
            {status.message}
          </div>
        ) : null}
      </div>
    </form>
  );
}
