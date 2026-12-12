# Metrics

## North Star

**Reports that reach a decision-maker.** A report counts when someone runs an
audit and the page is either shared or the person leaves an email to get it.
Not page views, not audits run.

Why that and not something tidier: this tool is used once or twice a year by one
person, at the moment a bill gets questioned. Anything counting people per day or
week measures traffic, not value, and will look dead even when the product works.
What matters is whether the audit reaches the person who controls the contract: a
report that is run and closed is a curiosity, a report that is shared or emailed
is an artifact someone is using in a decision.

## Three input metrics

1. **Intake completion rate.** Visitors who start the audit and reach a result,
   split by entry point. This is where the tool loses people, and the only place
   the model can fail them, so it doubles as the reliability number.
2. **Reports with a saving above $500 a month.** Below that, Meterline's pitch has
   nothing to attach to, and a page of small savings trains people to close the
   tab. This is the quality-of-traffic metric.
3. **Report-to-email rate.** The cheapest proxy for "this person wants to show it
   to someone else", and the only identity we get without asking for a call.

## What I would instrument first

Three events: `audit_completed` (total spend, total saving, lines, whether the
intake box was used), `report_shared`, `lead_submitted` (spend band, role).
Alongside them, the boring load-bearing counters: intake outcome by code
(rate-limited, timeout, schema, upstream), fallback-model usage, and model spend
against the daily cap. If real users hit the cap, that is a cost question before
it is a product question. For attribution, one field on the lead row from the
referrer on first load. No tracking pixel on a page that tells people it does not
track them.

## The number that would make me change direction

**If fewer than 1 in 20 completed reports shows a saving above $500 a month, the
product is aimed at the wrong user.** That means the people arriving are already
lean, and no landing-page work fixes it. The change is not a redesign: it is
re-aiming at the segment the interviews point to, teams between $400 and $1,500 a
month with more than one provider in use, and going where they already are.

The second tripwire: **if fewer than 1 in 10 reports is shared or emailed, the
report is not convincing enough to travel**, and a report nobody forwards cannot
produce a lead, however good the number is.

## What I would not measure

Daily active users, session length, returning visitors. The job is done in one
sitting, once a quarter. Optimising for return visits pushes the product toward a
dashboard nobody asked for; the interviews were clear the ask is a decision aid,
not another tab to check.
