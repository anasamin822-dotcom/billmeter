import { NextResponse } from "next/server";
import { parseLead } from "@/lib/lead-schema";
import { saveLead } from "@/lib/lead-store";
import { mailIsConfigured, sendLeadEmail } from "@/lib/mailer";
import { clientKey, takeToken } from "@/lib/rate-limit";
import { storeIsDurable } from "@/lib/store";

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
  const mail = await sendLeadEmail(parsed.lead);

  return NextResponse.json({
    ok: true,
    stored: saved.stored,
    durable: saved.durable,
    mailed: mail.sent,
    message: saved.durable
      ? mail.sent
        ? "Saved, and the numbers are in your inbox."
        : "Saved. The confirmation mail is switched off in this build, so keep this tab."
      : "Kept for this session only. The database is not attached to this build.",
  });
}
