"use client";

import { useId } from "react";
import { MODELS, PROVIDER_LABELS, TASK_LABELS, modelsForProvider } from "@/lib/catalog";
import { PROVIDERS, QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/types";
import type { Provider, QualityRequirement, TaskType, WorkloadLine } from "@/lib/types";

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

interface Props {
  line: WorkloadLine;
  index: number;
  onChange: (line: WorkloadLine) => void;
  onRemove: () => void;
  canRemove: boolean;
}

export function LineEditor({ line, index, onChange, onRemove, canRemove }: Props) {
  const id = useId();
  const models = modelsForProvider(line.provider);

  function patch(update: Partial<WorkloadLine>) {
    const edited = Object.keys(update);
    onChange({
      ...line,
      ...update,
      inferred: line.inferred?.filter((field) => !edited.includes(field)),
    });
  }

  function guessed(field: string) {
    return line.inferred?.includes(field) ? <span className="badge ml-2">guessed</span> : null;
  }

  function changeProvider(provider: Provider) {
    const next = modelsForProvider(provider);
    const fallback = next.find((m) => m.size === "mid") ?? next[0];
    patch({ provider, modelId: fallback.id });
  }

  const model = MODELS.find((m) => m.id === line.modelId);

  return (
    <fieldset className="card p-5 md:p-6">
      <legend className="px-1 text-sm text-[var(--muted)]">
        Workload {index + 1}
        {line.label ? ` — ${line.label}` : ""}
      </legend>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="field md:col-span-2" htmlFor={`${id}-label`}>
          <span>What is this workload?</span>
          <input
            id={`${id}-label`}
            value={line.label}
            maxLength={60}
            onChange={(e) => patch({ label: e.target.value })}
            placeholder="Support bot"
          />
        </label>

        <label className="field" htmlFor={`${id}-provider`}>
          <span>Provider</span>
          <select
            id={`${id}-provider`}
            value={line.provider}
            onChange={(e) => changeProvider(e.target.value as Provider)}
          >
            {PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {PROVIDER_LABELS[provider]}
              </option>
            ))}
          </select>
        </label>

        <label className="field" htmlFor={`${id}-model`}>
          <span>Model you use today{guessed("modelId")}</span>
          <select id={`${id}-model`} value={line.modelId} onChange={(e) => patch({ modelId: e.target.value })}>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — ${m.input}/${m.output} per 1M
              </option>
            ))}
          </select>
        </label>

        <label className="field" htmlFor={`${id}-requests`}>
          <span>Requests per month{guessed("requestsPerMonth")}</span>
          <input
            id={`${id}-requests`}
            type="number"
            min={0}
            step="any"
            inputMode="numeric"
            value={line.requestsPerMonth}
            onChange={(e) => patch({ requestsPerMonth: Math.max(0, Number(e.target.value) || 0) })}
          />
        </label>

        <label className="field" htmlFor={`${id}-task`}>
          <span>Task type{guessed("taskType")}</span>
          <select
            id={`${id}-task`}
            value={line.taskType}
            onChange={(e) => patch({ taskType: e.target.value as TaskType })}
          >
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {TASK_LABELS[task]}
              </option>
            ))}
          </select>
        </label>

        <label className="field" htmlFor={`${id}-input`}>
          <span>Average input tokens per request{guessed("avgInputTokens")}</span>
          <input
            id={`${id}-input`}
            type="number"
            min={1}
            step="any"
            inputMode="numeric"
            value={line.avgInputTokens}
            onChange={(e) => patch({ avgInputTokens: Math.max(1, Number(e.target.value) || 1) })}
          />
        </label>

        <label className="field" htmlFor={`${id}-output`}>
          <span>Average output tokens per request{guessed("avgOutputTokens")}</span>
          <input
            id={`${id}-output`}
            type="number"
            min={1}
            step="any"
            inputMode="numeric"
            value={line.avgOutputTokens}
            onChange={(e) => patch({ avgOutputTokens: Math.max(1, Number(e.target.value) || 1) })}
          />
        </label>

        <label className="field" htmlFor={`${id}-quality`}>
          <span>How good does the answer have to be?{guessed("quality")}</span>
          <select
            id={`${id}-quality`}
            value={line.quality}
            onChange={(e) => patch({ quality: e.target.value as QualityRequirement })}
          >
            {QUALITY_REQUIREMENTS.map((quality) => (
              <option key={quality} value={quality}>
                {QUALITY_LABELS[quality]}
              </option>
            ))}
          </select>
        </label>

        <div className="field">
          <label htmlFor={`${id}-cache`}>
            <span>Share of input that repeats every request{guessed("cacheableShare")}</span>
          </label>
          <input
            id={`${id}-cache`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(line.cacheableShare * 100)}
            aria-valuetext={`${Math.round(line.cacheableShare * 100)} percent`}
            onChange={(e) => patch({ cacheableShare: Number(e.target.value) / 100 })}
          />
          <span className="hint">
            {Math.round(line.cacheableShare * 100)}% — system prompt, shared context, few-shot examples.
          </span>
        </div>

        <div className="field">
          <label htmlFor={`${id}-batch`}>
            <span>Share of requests that can wait up to 24 hours{guessed("batchableShare")}</span>
          </label>
          <input
            id={`${id}-batch`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(line.batchableShare * 100)}
            aria-valuetext={`${Math.round(line.batchableShare * 100)} percent`}
            onChange={(e) => patch({ batchableShare: Number(e.target.value) / 100 })}
          />
          <span className="hint">{Math.round(line.batchableShare * 100)}% — nightly jobs, backfills, evals.</span>
        </div>
      </div>

      {model?.note ? <p className="hint mt-4">{model.note}</p> : null}

      {canRemove ? (
        <div className="mt-4 flex justify-end">
          <button type="button" className="btn btn-ghost" onClick={onRemove}>
            Remove this workload
          </button>
        </div>
      ) : null}
    </fieldset>
  );
}
