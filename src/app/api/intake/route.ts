import { NextResponse } from "next/server";
import { parseIntake } from "@/lib/intake-schema";
import { MAX_INTAKE_CHARS } from "@/lib/intake-prompt";
import { callIntakeModel, isIntakeConfigured } from "@/lib/intake-provider";
import { clientKey, takeToken } from "@/lib/rate-limit";
import { canSpend, charge, estimateUsd } from "@/lib/budget";

export async function GET() {
  return NextResponse.json({ configured: isIntakeConfigured() });
}

export async function POST(request: Request) {
  const limit = takeToken(`intake:${clientKey(request.headers)}`, 6, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "rate-limited",
        message: "That is a lot of tries in one minute. Give it a moment, or fill the fields in by hand.",
      },
      { status: 429, headers: { "retry-after": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }

  let description = "";
  try {
    const body = (await request.json()) as { description?: unknown };
    description = typeof body.description === "string" ? body.description.trim() : "";
  } catch {
    return NextResponse.json({ ok: false, code: "bad-request", message: "Send a description as JSON." }, { status: 400 });
  }

  if (description.length < 12) {
    return NextResponse.json(
      { ok: false, code: "too-short", message: "A sentence or two is enough, but we need a bit more to work with." },
      { status: 400 },
    );
  }

  if (description.length > MAX_INTAKE_CHARS) {
    return NextResponse.json(
      {
        ok: false,
        code: "too-long",
        message: `Keep it under ${MAX_INTAKE_CHARS} characters. The fields below take the detail.`,
      },
      { status: 413 },
    );
  }

  // Worst case read: the full description in, the biggest allowed answer out.
  const ceiling = estimateUsd(MAX_INTAKE_CHARS, 8_000);
  if (!(await canSpend(ceiling))) {
    return NextResponse.json(
      {
        ok: false,
        code: "budget",
        message: "The reader has hit its daily spending cap. Fill the fields in by hand and everything still works.",
      },
      { status: 429 },
    );
  }

  const result = await callIntakeModel(description);
  if (result.ok) {
    await charge(estimateUsd(result.inputTokens, result.outputTokens));
  }
  if (!result.ok) {
    return NextResponse.json({ ok: false, code: result.code, message: result.message });
  }

  const parsed = parseIntake(result.raw);
  if (!parsed.ok) {
    return NextResponse.json({
      ok: false,
      code: "schema",
      message: "The reader returned something that did not pass our checks, so we threw it away. The manual form is below.",
      errors: parsed.errors,
    });
  }

  return NextResponse.json({
    ok: true,
    lines: parsed.lines,
    assumptions: parsed.assumptions,
    latencyMs: result.latencyMs,
  });
}
