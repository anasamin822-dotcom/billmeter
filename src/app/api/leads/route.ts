import { NextResponse } from "next/server";
import { parseLead } from "@/lib/lead-schema";
import { saveLead } from "@/lib/lead-store";
import { mailIsConfigured, sendLeadEmail } from "@/lib/mailer";
import { clientKey, takeToken } from "@/lib/rate-limit";
import { storeIsDurable } from "@/lib/store";
import { normaliseShare, newReportId } from "@/lib/report-share";
import { saveReport } from "@/lib/report-store";

export async function GET() {
  return NextResponse.json({ durable: storeIsDurable, mail: mailIsConfigured() });
}

export async function POST(request: Request) {
  const limit = takeToken(`leads:${clientKey(request.headers)}`, 5, 60 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, code: "rate-limited", message: "Five sends an hour is the limit. Try again a little later." },
      { status: 429, headers: { "retry-after": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad-request", message: "Send the form as JSON." }, { status: 400 });
  }

  const parsed = parseLead(body);
  if (!parsed.ok) {
    // A filled honeypot gets a quiet success so the script does not learn anything.
    if (parsed.code === "honeypot") return NextResponse.json({ ok: true, stored: false });
    return NextResponse.json(
      { ok: false, code: parsed.code, message: parsed.message, errors: parsed.errors },
      { status: 400 },
    );
  }

  const saved = await saveLead(parsed.lead);

  // The email is only useful if it links to the report, so save one when the
  // lines came with the form. No lines, no link, and the mail says so by
  // leaving the line out.
  let reportUrl: string | null = null;
  if (parsed.lead.lines && storeIsDurable) {
    const normalised = normaliseShare({ lines: parsed.lead.lines });
    if (normalised.ok) {
      const id = newReportId();
      if (await saveReport(id, { v: 1, lines: normalised.lines })) {
        reportUrl = `https://billmeter.vercel.app/r/${id}`;
      }
    }
  }

  const mail = await sendLeadEmail(parsed.lead, reportUrl);

  return NextResponse.json({
    ok: true,
    stored: saved.stored,
    durable: saved.durable,
    mailed: mail.sent,
    reportPath: reportUrl ? reportUrl.replace("https://billmeter.vercel.app", "") : null,
    message: saved.durable
      ? mail.sent
        ? "Saved, and the numbers are in your inbox."
        : "Saved. This build could not send the confirmation mail, so keep this tab."
      : "Kept for this session only. The database is not attached to this build.",
  });
}
