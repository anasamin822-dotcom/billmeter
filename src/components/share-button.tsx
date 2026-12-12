"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/types";

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; path: string }
  | { kind: "error"; message: string };

export function ShareButton({ lines }: { lines: WorkloadLine[] }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  async function share() {
    setState({ kind: "sending" });
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((line) => ({
            label: line.label,
            provider: line.provider,
            modelId: line.modelId,
            requestsPerMonth: line.requestsPerMonth,
            avgInputTokens: line.avgInputTokens,
            avgOutputTokens: line.avgOutputTokens,
            taskType: line.taskType,
            quality: line.quality,
            cacheableShare: line.cacheableShare,
            batchableShare: line.batchableShare,
          })),
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; path?: string; message?: string };
      if (!response.ok || !payload.ok || !payload.path) {
        setState({ kind: "error", message: payload.message ?? "The link did not save. Try once more." });
        return;
      }
      setOrigin(window.location.origin);
      setState({ kind: "done", path: payload.path });
    } catch {
      setState({ kind: "error", message: "We could not reach the server. Try again in a moment." });
    }
  }

  async function copy(path: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-[var(--line)] bg-[rgba(255,255,255,0.02)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Send these numbers to someone</p>
          <p className="hint mt-1">
            A public link with the audit on it. No email, no name, nothing about you goes into it.
          </p>
        </div>
        {state.kind === "done" ? null : (
          <button type="button" className="btn btn-ghost" onClick={share} disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Making the link…" : "Create a share link"}
          </button>
        )}
      </div>

      {state.kind === "done" ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <a className="text-sm text-[var(--accent)] underline underline-offset-4" href={state.path}>
            {origin}
            {state.path}
          </a>
          <button
            type="button"
            className="text-sm text-[var(--muted)] underline-offset-4 hover:underline"
            onClick={() => copy(state.path)}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}

      {state.kind === "error" ? <p className="mt-3 text-sm text-[#e8c46a]">{state.message}</p> : null}
    </div>
  );
}
