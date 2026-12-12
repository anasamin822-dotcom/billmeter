import type { LeadPayload } from "./lead-schema";
import { money } from "./format";

/**
 * The confirmation mail is the only outbound message this app sends. It goes
 * through Resend's free tier when a key is present; with no key the send is
 * skipped and the caller is told so, instead of pretending an email went out.
 */
export type MailResult = { sent: boolean; driver: "resend" | "none" };

export function mailIsConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.LEAD_MAIL_FROM);
}

export async function sendLeadEmail(lead: LeadPayload, reportUrl?: string | null): Promise<MailResult> {
  if (!mailIsConfigured()) return { sent: false, driver: "none" };

  const lines = [
    "You asked for the numbers from your audit.",
    "",
    `Spend today: ${money(lead.monthlySpend)} a month`,
    `With the levers applied: ${money(Math.max(lead.monthlySpend - lead.monthlySaving, 0))} a month`,
    `Saving: ${money(lead.monthlySaving)} a month, across ${lead.workloads} workload${lead.workloads > 1 ? "s" : ""}`,
    "",
    ...(reportUrl ? ["", `Your report: ${reportUrl}`] : []),
    "",
    "Prices are list prices checked on 11 December 2026. Reply to this mail and a person answers, not a bot.",
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.LEAD_MAIL_FROM,
        to: lead.email,
        subject: "Your LLM bill audit",
        text: lines.join("\n"),
      }),
      signal: AbortSignal.timeout(8_000),
    });
    return { sent: response.ok, driver: "resend" };
  } catch {
    return { sent: false, driver: "resend" };
  }
}
