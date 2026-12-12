# Build log

One entry per working day, in the format the brief asks for. Hours are time
actually spent at the keyboard.

One thing worth saying up front, because it will look odd next to the git
history: Days 1 to 3 all landed on 11 December. I had the day free and used it.
The commits show the same dates, and I would rather the log match the commits
than look tidy. Days 4 to 6 are on their own dates.

## Day 1 — 2026-12-11
**Hours worked:** 3h 15m

**Shipped today:** Read the brief twice and wrote the six MVP features as a
checklist. Picked Next.js, TypeScript and Tailwind: one repo, one deploy, no
service to babysit. Built the price catalogue by hand from the official pricing
pages, 17 models across 6 providers, each row keeping its URL and the date it
was checked. Wrote the cost engine and its tests before any UI: downgrade,
caching, batch, routing, then Meterline's 20% committed capacity reported
separately so it can never be added into the headline twice. Built the workload
form: six providers including one open-weight host, multiple lines, per-line task
type and quality need, rows kept in localStorage. 27 tests, lint and typecheck
clean.

**Learned:** "Don't double count" is the whole trap in this assignment. Pricing
each lever on the money the previous one left is the only way the four savings
can sum to the headline. Where a provider publishes no cached-input price (Groq
Llama, Mistral Small 4) the caching lever counts zero instead of a guess.

**Stuck on:** A Next 16 build error for 20 minutes: route segment config
`runtime` is not compatible with `cacheComponents`. Removed it.

**Tomorrow:** The plain-English intake, and getting this deployed.

## Day 2 — 2026-12-11
**Hours worked:** 2h 30m

**Shipped today:** Plain-English intake. The system prompt carries the whole
catalogue so the model can only answer with ids the engine can price, plus a JSON
response schema; the prompt and the reason for each rule went into PROMPTS.md.
A Zod schema validates every field against the catalogue before a number is
calculated, guessed fields come back in `inferred` and get a badge that clears
when the person edits that field. Manual entry stays a first-class path. Rate
limit of 6 a minute per IP and a 1200 character ceiling on the reader. Created
the free Gemini key and put it in Vercel environment variables only; it is in no
file in the repo and no commit. 28 tests, lint, typecheck and a production build
green, and the live endpoint parsed two workloads from one sentence in 17
seconds.

**Learned:** Live testing found three bugs unit tests could not: the free-tier
model returned 503 at peak, it truncated JSON at a 2048 output cap because
thinking tokens share that budget, and it wrote "OpenAI" and "Balanced" where the
schema wanted lowercase enum values. Fixed with a fallback model, an 8192 output
budget, and normalisation before validation.

**Stuck on:** 45 minutes fighting the Vercel dashboard to trigger a redeploy. A
push did it in the end, and that is what I do now.

**Tomorrow:** Lead capture, a real backend, and the mail.

## Day 3 — 2026-12-11
**Hours worked:** 2h

**Shipped today:** Lead capture on Supabase (free tier), transactional mail on
Resend (free tier), per-IP rate limits on both endpoints, and a hard $5/day model
budget with 50 cents of headroom because read-then-write is not atomic. A lead is
an email address and the numbers that were on screen, nothing else: no IP, no
user agent, no free-text field. With no database attached the store falls back to
process memory and the API says so, so a preview deploy never claims an email was
kept when it was not. The public key can insert leads but cannot read them back;
the spend counter is a database function that adds in one statement and refuses
any amount over fifty cents. 38 tests. Then a copy audit on the live page, which
found two untrue claims and one very bad bug.

**Learned:** The audit never ran. The token fields used `step={100}` and
`step={50}` with `min={1}`, so 2600 input tokens and 380 output tokens were a
step mismatch and the browser silently refused to submit the form. The example
data itself was blocked. Green tests said nothing about it; clicking the
deployed page said everything. Same pass found the routing lever naming the same
model as both destination and fallback, and two copy claims that were not true
("everything stays in your browser" while the plain-English box goes to Gemini).

**Stuck on:** Resend's sandbox sender only delivers to the address that owns the
Resend account until a domain is verified. The UI and the build log say so
plainly rather than promising an email that will not arrive.

**Tomorrow:** Public report URLs, the social card, and the share loop.

## Day 4 — 2026-12-12
**Hours worked:** 2h 20m

**Shipped today:** Shareable audits. The workload lines post to `/api/reports`,
save in Supabase, and the numbers are recomputed from them when the link opens,
so a shared page can never show a number the engine did not produce. The link
holds six numbers and a label per workload: no email, no name, no IP, no user
agent, and a test asserts the exact key set so a field added later cannot leak.
The public key can insert a report but has no select grant; reads go through one
function that takes an id, so `GET /reports?select=id` is `permission denied` and
nobody can list what other people shared. Each share page carries its own title,
description and a 1200x630 image drawn at request time from the same engine, with
X card tags. Also fixed three gaps a re-read of the brief turned up: the lead
form now has the optional role and monthly spend band, the "tell me when prices
drop" button finally points at a real anchor with that heading under $50, and the
confirmation mail carries a link to a saved report. Wrote TESTS.md the same day.
55 tests.

**Learned:** Satori wants an explicit `display: flex` on any element with more
than one child; the social card returned 500 until the footer line stopped being
bare text nodes. Curling the image route caught it while the page looked fine.

**Stuck on:** Two Next 16 details: `export const dynamic` is refused once
`cacheComponents` is on, and a route that blocks on a database call needs
`export const instant = false` or the prerender fails. DeepSeek publishes only
two models today, so it has a flagship and a mid-tier and no honest third row.

**Tomorrow:** The docs the brief reads most closely: README with screenshots and
a demo video, ARCHITECTURE, PRICING_SOURCES, MODEL_TIERS, LANDING_COPY, METRICS,
GTM, UNIT_ECONOMICS.
- Recorded the demo as a 30 second captioned walkthrough built from stills of
  the live site, because I have no screen recorder here. The first frame says
  "not a screen recording" so nobody is misled, and the README will link it with
  the same label. If a real screen recording replaces it, this stays as the
  fallback. Five 1280x720 screenshots are committed next to it.
- The three customer conversations arrived and went into
  CUSTOMER_CONVERSATIONS.md, written from the actual WhatsApp transcripts:
  names withheld, spend ranges quoted as given ($250-350, $80-120, $400-500),
  four direct quotes each, and a "what it changed" line that points at a real
  decision in the engine rather than a compliment. Where the brief asks for
  company stage and I never asked, the file says so instead of guessing.
- Each conversation now carries the screenshot of the actual WhatsApp thread,
  committed under docs/customer-interviews/. The quotes in the file can be
  checked against the source instead of taken on trust, which is the point of
  asking for real conversations in the first place.

