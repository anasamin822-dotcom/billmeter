import { NextResponse } from "next/server";
import { clientKey, takeToken } from "@/lib/rate-limit";
import { normaliseShare, newReportId } from "@/lib/report-share";
import { saveReport } from "@/lib/report-store";
import { storeIsDurable } from "@/lib/store";

export async function POST(request: Request) {
  const limit = takeToken(`reports:${clientKey(request.headers)}`, 10, 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, code: "rate-limited", message: "Ten shared audits an hour is the limit. Try again a little later." },
      { status: 429, headers: { "retry-after": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad-request", message: "Send the audit as JSON." }, { status: 400 });
  }

  const normalised = normaliseShare(body);
  if (!normalised.ok) {
    return NextResponse.json({ ok: false, code: "invalid", message: normalised.message }, { status: 400 });
  }

  if (!storeIsDurable) {
    return NextResponse.json(
      {
        ok: false,
        code: "no-store",
        message: "Sharing needs the database, and this build has none. The audit itself still works.",
      },
      { status: 503 },
    );
  }

  const id = newReportId();
  const saved = await saveReport(id, { v: 1, lines: normalised.lines });
  if (!saved) {
    return NextResponse.json(
      { ok: false, code: "not-saved", message: "The link could not be saved. Try once more." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, id, path: `/r/${id}` });
}
