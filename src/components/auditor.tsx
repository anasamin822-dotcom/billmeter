"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IntakeBox } from "@/components/intake-box";
import { LineEditor } from "@/components/line-editor";
import { Results } from "@/components/results";
import { evaluateWorkload } from "@/lib/cost-engine";
import { workloadProblems } from "@/lib/workload-check";
import { emptyLine } from "@/lib/intake-schema";
import type { ReportResult, WorkloadLine } from "@/lib/types";

const STORAGE_KEY = "billmeter.workload.v1";

const EXAMPLE: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Support bot",
    provider: "openai",
    modelId: "gpt-6.2-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_600,
    avgOutputTokens: 380,
    taskType: "chat",
    quality: "good-enough",
    cacheableShare: 0.65,
    batchableShare: 0,
  },
  {
    id: "line-2",
    label: "Nightly ticket tagging",
    provider: "openai",
    modelId: "gpt-6.2-astra",
    requestsPerMonth: 200_000,
    avgInputTokens: 700,
    avgOutputTokens: 40,
    taskType: "classification",
    quality: "cheapest",
    cacheableShare: 0.2,
    batchableShare: 0.95,
  },
];

export function Auditor() {
  const [lines, setLines] = useState<WorkloadLine[]>([emptyLine("line-1")]);
  const [report, setReport] = useState<ReportResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(2);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { lines?: WorkloadLine[] };
        if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
          // One-time hydration of saved form state; this cannot run during render
          // because localStorage is not available on the server.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setLines(parsed.lines);
          nextId.current = parsed.lines.length + 1;
        }
      }
    } catch {
      // A corrupt entry should not stop the tool from working.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines }));
    } catch {
      // Storage can be full or blocked; the audit still works in memory.
    }
  }, [lines, hydrated]);

  const updateLine = useCallback((index: number, line: WorkloadLine) => {
    setLines((current) => current.map((item, i) => (i === index ? line : item)));
  }, []);

  const removeLine = useCallback((index: number) => {
    setLines((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : current));
  }, []);

  function addLine() {
    const id = `line-${nextId.current}`;
    nextId.current += 1;
    setLines((current) => [...current, { ...emptyLine(id), label: `Workload ${current.length + 1}` }]);
  }

  function runAudit(event: React.FormEvent) {
    event.preventDefault();
    const problems = workloadProblems(lines);
    if (problems.length > 0) {
      setProblem(problems.slice(0, 3).join(" "));
      return;
    }
    setProblem(null);
    const clean = lines.map((line) => ({
      ...line,
      requestsPerMonth: Math.max(0, Math.round(line.requestsPerMonth)),
      avgInputTokens: Math.max(1, Math.round(line.avgInputTokens)),
      avgOutputTokens: Math.max(1, Math.round(line.avgOutputTokens)),
    }));
    setReport(evaluateWorkload(clean));
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function loadExample() {
    setLines(EXAMPLE.map((line) => ({ ...line })));
    setReport(null);
    nextId.current = EXAMPLE.length + 1;
  }

  function applyParsed(parsed: WorkloadLine[]) {
    setLines(parsed.map((line, index) => ({ ...line, id: `line-${index + 1}` })));
    nextId.current = parsed.length + 1;
    setReport(null);
  }

  return (
    <div id="audit" className="grid gap-5">
      <IntakeBox onParsed={applyParsed} />

      <form onSubmit={runAudit} noValidate className="grid gap-5">
        {lines.map((line, index) => (
          <LineEditor
            key={line.id}
            line={line}
            index={index}
            onChange={(next) => updateLine(index, next)}
            onRemove={() => removeLine(index)}
            canRemove={lines.length > 1}
          />
        ))}

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-ghost" onClick={addLine}>
            Add another workload
          </button>
          <button type="button" className="btn btn-ghost" onClick={loadExample}>
            Fill in an example
          </button>
          <button type="submit" className="btn btn-primary ml-auto">
            Run the audit
          </button>
        </div>
        {problem ? <p className="text-sm text-[#e8c46a]">{problem}</p> : null}
        <p className="hint">
          The numbers you type here are calculated in your browser and are not sent anywhere until you ask us to save
          them. The plain-English box above is the one exception: that sentence goes to our server and to Google&apos;s
          Gemini model, only so a model can read it, and it is not kept. There is no account and no card.
        </p>
      </form>

      <div ref={resultsRef}>{report ? <Results report={report} /> : null}</div>
    </div>
  );
}
