import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Results } from "@/components/results";
import { evaluateWorkload } from "@/lib/cost-engine";
import { money } from "@/lib/format";
import { REPORT_ID } from "@/lib/report-share";
import { getReport } from "@/lib/report-store";
import type { ReportResult } from "@/lib/types";

export const instant = false;

async function loadReport(id: string): Promise<ReportResult | null> {
  if (!REPORT_ID.test(id)) return null;
  const payload = await getReport(id);
  if (!payload) return null;
  return evaluateWorkload(payload.lines);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) {
    return { title: "That audit is not here - BillMeter", robots: { index: false } };
  }
  const { totals } = report;
  const title = `LLM cost audit: ${money(totals.monthlySavings)} a month left on the table`;
  const description = `${money(totals.currentMonthlyCost)} a month today, ${money(
    totals.optimizedMonthlyCost,
  )} with the same work on cheaper models, caching, batch pricing and routing. ${
    report.lines.length
  } workload${report.lines.length > 1 ? "s" : ""}, list prices, no markup.`;
  return {
    title,
    description,
    alternates: { canonical: `/r/${id}` },
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReport({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) notFound();

  return (
    <main id="main-content" className="mx-auto w-full max-w-5xl px-5 py-10 md:py-14">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
          BillMeter
          <span className="hint ml-1">by Meterline</span>
        </Link>
        <Link href="/" className="btn btn-ghost text-sm">
          Run your own audit
        </Link>
      </header>

      <p className="hint mt-8">
        A shared audit. The workload numbers are the ones that were entered; nothing about the person who ran it is
        stored here.
      </p>

      <Results report={report} shared />

      <footer className="mt-12 border-t border-[var(--line)] pt-6">
        <p className="hint">
          This page is public to anyone holding the link, and it can be found by nobody else: the address is random
          and reports are never listed.
        </p>
      </footer>
    </main>
  );
}
