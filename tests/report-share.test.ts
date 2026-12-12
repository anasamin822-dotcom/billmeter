import { beforeEach, describe, expect, it } from "vitest";
import { normaliseShare, newReportId, REPORT_ID } from "../src/lib/report-share";

const goodLine = {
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
};

describe("shared audits", () => {
  it("keeps only the workload fields, even when the request carries more", () => {
    const result = normaliseShare({
      lines: [{ ...goodLine, email: "someone@example.com", name: "Someone", id: "client-chosen" }],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(1);
    const line = result.lines[0]!;
    expect(Object.keys(line).sort()).toEqual(
      [
        "avgInputTokens",
        "avgOutputTokens",
        "batchableShare",
        "cacheableShare",
        "id",
        "label",
        "modelId",
        "provider",
        "quality",
        "requestsPerMonth",
        "taskType",
      ].sort(),
    );
    expect(line.id).toBe("line-1");
    expect(JSON.stringify(result.lines)).not.toContain("someone@example.com");
  });

  it("refuses a model that is not in the price table", () => {
    const result = normaliseShare({ lines: [{ ...goodLine, modelId: "gpt-9-imaginary" }] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.message).toContain("price table");
  });

  it("refuses more than six workloads", () => {
    const result = normaliseShare({ lines: Array.from({ length: 7 }, () => goodLine) });
    expect(result.ok).toBe(false);
  });

  it("refuses numbers that are not real numbers", () => {
    expect(normaliseShare({ lines: [{ ...goodLine, requestsPerMonth: -5 }] }).ok).toBe(false);
    expect(normaliseShare({ lines: [{ ...goodLine, cacheableShare: 4 }] }).ok).toBe(false);
    expect(normaliseShare({ lines: [] }).ok).toBe(false);
    expect(normaliseShare({}).ok).toBe(false);
  });

  it("gives blank labels a readable name", () => {
    const result = normaliseShare({ lines: [{ ...goodLine, label: "   " }] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]!.label).toBe("Workload 1");
  });

  it("mints ids that match the pattern the reader accepts and do not repeat", () => {
    const ids = new Set(Array.from({ length: 200 }, () => newReportId()));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(REPORT_ID.test(id)).toBe(true);
  });
});

describe("report route", () => {
  beforeEach(() => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_KEY;
    delete process.env.SUPABASE_SERVICE_KEY;
  });

  it("says so plainly when the build has no database instead of pretending", async () => {
    const { POST } = await import("../src/app/api/reports/route");
    const response = await POST(
      new Request("http://localhost/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.7" },
        body: JSON.stringify({ lines: [goodLine] }),
      }),
    );
    expect(response.status).toBe(503);
    const payload = (await response.json()) as { message: string };
    expect(payload.message).toContain("database");
  });

  it("rejects a body that is not JSON", async () => {
    const { POST } = await import("../src/app/api/reports/route");
    const response = await POST(
      new Request("http://localhost/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.8" },
        body: "not json",
      }),
    );
    expect(response.status).toBe(400);
  });
});
