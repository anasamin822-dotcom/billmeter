"use client";

import { PROVIDER_LABELS, TASK_LABELS } from "@/lib/catalog";
import { LeadForm } from "./lead-form";
import { ShareButton } from "./share-button";
import { money, percent } from "@/lib/format";
import type { LeverBreakdown, LineResult, ReportResult } from "@/lib/types";

const LEVER_LABELS: Record<LeverBreakdown["lever"], string> = {
  downgrade: "Right-size the model",
  caching: "Prompt caching",
  batch: "Batch / off-peak",
  routing: "Route the easy requests",
};

function Stat({ label, value, tone }: { label: string; value: string; tone?: "accent" }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p
        className={`stat mt-2 text-3xl font-semibold md:text-4xl ${
          tone === "accent" ? "text-[var(--accent)]" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function LeverChart({ levers }: { levers: LeverBreakdown[] }) {
  const max = Math.max(...levers.map((l) => Math.abs(l.monthlySavings)), 1);
  return (
    <ul className="grid gap-4">
      {levers.map((lever) => (
        <li key={lever.lever}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium">{LEVER_LABELS[lever.lever]}</span>
            <span className="stat text-sm text-[var(--muted)]">
              {money(lever.monthlySavings)}/mo · {percent(lever.shareOfSavings)}
            </span>
          </div>
          <div
            className="lever-track mt-2"
            role="img"
            aria-label={`${LEVER_LABELS[lever.lever]}: ${money(lever.monthlySavings)} a month, ${percent(
              lever.shareOfSavings,
            )} of the saving`}
          >
            <div
              className="lever-fill"
              style={{ width: `${Math.max(2, (Math.abs(lever.monthlySavings) / max) * 100)}%` }}
            />
          </div>
          <p className="hint mt-1">{lever.explanation}</p>
        </li>
      ))}
    </ul>
  );
}

function LineCard({ result }: { result: LineResult }) {
  const { line, currentModel, recommendedModel } = result;
  const changed = recommendedModel.id !== currentModel.id;

  return (
    <article className="card p-5 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{line.label}</h3>
          <p className="hint mt-1">
            {PROVIDER_LABELS[line.provider]} · {TASK_LABELS[line.taskType]} ·{" "}
            {line.requestsPerMonth.toLocaleString("en-US")} requests/mo
          </p>
        </div>
        <p className="stat text-right text-xl font-semibold text-[var(--accent)]">
          {money(result.monthlySavings)}
          <span className="block text-xs font-normal text-[var(--muted)]">saved per month</span>
        </p>
      </header>

      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div className="rounded-xl border border-[var(--line)] bg-[#0c0e12] p-3">
          <p className="eyebrow">Today</p>
          <p className="mt-1 font-medium">{currentModel.name}</p>
          <p className="stat text-sm text-[var(--muted)]">{money(result.currentMonthlyCost)}/mo</p>
        </div>
        <div aria-hidden="true" className="text-center text-2xl text-[var(--muted)]">
          →
        </div>
        <div className="rounded-xl border border-[rgba(255,201,0,0.35)] bg-[rgba(255,201,0,0.06)] p-3">
          <p className="eyebrow text-[var(--accent)]">{changed ? "Recommended" : "Stays put"}</p>
          <p className="mt-1 font-medium">{recommendedModel.name}</p>
          <p className="stat text-sm text-[var(--muted)]">{money(result.optimizedMonthlyCost)}/mo</p>
        </div>
      </div>

      <p className="mt-4 text-sm text-[#d5d7de]">
        {changed
          ? `${recommendedModel.name} still clears your quality bar for ${line.taskType} work, and the pricing levers below are applied to it rather than to ${currentModel.name}.`
          : "We are not moving this line to a cheaper model. The saving comes from pricing levers only."}
      </p>

      <div className="mt-4">
        <LeverChart levers={result.levers} />
      </div>

      {result.notes.length > 0 ? (
        <ul className="mt-4 grid gap-1 text-sm text-[var(--muted)]">
          {result.notes.map((note) => (
            <li key={note}>· {note}</li>
          ))}
        </ul>
      ) : null}

      <details className="mt-5 rounded-xl border border-[var(--line)] p-3">
        <summary className="cursor-pointer text-sm font-medium">
          Top three models for this line, with the trade-off
        </summary>
        <table className="plain mt-3">
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Tier</th>
              <th scope="col">Monthly</th>
              <th scope="col">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {result.options.map((option) => (
              <tr key={option.modelId}>
                <td>{option.name}</td>
                <td>
                  <span className="badge">{option.band}</span>
                </td>
                <td className="stat">{money(option.monthlyCost)}</td>
                <td className="text-[var(--muted)]">{option.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </article>
  );
}

export function Results({ report, shared = false }: { report: ReportResult; shared?: boolean }) {
  const { totals } = report;
  const bigWin = totals.monthlySavings >= 1000;
  const smallWin = totals.monthlySavings < 50;

  return (
    <section aria-labelledby="results-heading" aria-live="polite" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="results-heading" className="text-2xl font-semibold md:text-3xl">
          {smallWin ? "Your stack is already close to the floor." : "Here is the gap."}
        </h2>
        <span className="badge">{report.lines.length} workload{report.lines.length > 1 ? "s" : ""}</span>
      </div>

      <div className="card scan mt-5 grid gap-6 p-6 md:grid-cols-3 md:p-8">
        <Stat label="You spend today" value={money(totals.currentMonthlyCost)} />
        <Stat label="With the levers applied" value={money(totals.optimizedMonthlyCost)} />
        <Stat label="Annual saving" value={money(totals.annualSavings)} tone="accent" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card p-6">
          <h3 className="text-lg font-semibold">Where the money comes from</h3>
          <p className="hint mt-1">
            Applied in this order, each lever priced on what the previous one left. That is why the numbers add
            up to the headline instead of double counting.
          </p>
          <div className="mt-5">
            <LeverChart levers={totals.levers} />
          </div>
        </div>

        {bigWin ? (
          <div className="card border-[rgba(255,201,0,0.4)] p-6">
            <p className="eyebrow text-[var(--accent)]">Worth a conversation</p>
            <h3 className="mt-2 text-xl font-semibold">
              At {money(totals.monthlySavings)} a month, committed capacity pays for itself.
            </h3>
            <p className="mt-3 text-sm text-[#d5d7de]">
              Meterline sells committed-use capacity at 20% below list, with a gateway that routes each request
              to the cheapest model that can handle it. On this workload that is another{" "}
              <strong className="stat text-[var(--accent)]">
                {money(totals.committedCapacity.monthlySavings)}
              </strong>{" "}
              a month, {money(totals.committedCapacity.annualSavings)} a year, on top of the levers above.
            </p>
            <a className="btn btn-primary mt-5" href="#talk-to-meterline">
              Book a 20-minute call
            </a>
            <p className="hint mt-3">No card. We ask for an email only after you have seen the numbers.</p>
          </div>
        ) : (
          <div className="card p-6">
            <p className="eyebrow">Straight answer</p>
            <h3 className="mt-2 text-xl font-semibold">
              {smallWin
                ? "There is not much left to cut here."
                : "You have real room, just not a Meterline-sized one yet."}
            </h3>
            <p className="mt-3 text-sm text-[#d5d7de]">
              {smallWin
                ? "Your models and pricing already line up with the workload. We would rather say that than invent a saving. If prices move, this report is worth re-running."
                : "The levers above are yours to take without buying anything. Committed capacity makes sense once the remaining spend is large enough to commit to."}
            </p>
            <a className="btn btn-ghost mt-5" href="#price-alerts">
              Tell me when prices drop for my stack
            </a>
          </div>
        )}
      </div>

      <div className="mt-10 grid gap-5">
        <h3 className="text-xl font-semibold">Line by line</h3>
        {report.lines.map((result) => (
          <LineCard key={result.line.id} result={result} />
        ))}
      </div>

      {shared ? (
        <p className="hint mt-8">
          Want the same numbers for your own workloads? The audit is free and takes about thirty seconds.
        </p>
      ) : (
        <ShareButton lines={report.lines.map((result) => result.line)} />
      )}

      {shared ? null : (
        <LeadForm
          monthlySpend={totals.currentMonthlyCost}
          monthlySaving={totals.monthlySavings}
          workloads={report.lines.length}
          lines={report.lines.map((result) => result.line)}
          anchorId="price-alerts"
          heading={smallWin ? "Tell me when prices drop for my stack" : "Want these numbers in your inbox?"}
        />
      )}

      <p className="hint mt-6">
        Prices are list prices read from each provider on 11 December 2026 and stored in the repo. Batch pricing is
        the published 50% async rate, or DeepSeek&apos;s off-peak rate where that is the waitable option. Caching is
        priced at each provider&apos;s cached-input rate; where a model publishes no cached price, we count nothing
        instead of guessing.
      </p>
    </section>
  );
}
