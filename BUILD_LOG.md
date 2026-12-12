# Build log

One entry per working day. Hours are the time actually spent at the keyboard,
not elapsed days.

## Dec 11, 2026 - Day 1 (3h 15m)

- Read the brief twice, wrote the six MVP features as a checklist so nothing in
  section 4 got missed. Noticed early that "no double counting" is the trap in
  the savings math and decided the engine would price levers one after another
  on the money that is left, never each on the original total.
- Picked the stack: Next.js, TypeScript, Tailwind. One repo, one deploy, no
  service to babysit.
- Built the price catalogue by hand from the official pricing pages, 17 models
  across 6 providers, each row keeping the URL and the date it was checked
  (2026-12-11). Where a provider publishes no cached-input price (Groq Llama,
  Mistral Small 4) the caching lever counts zero instead of a guess.
- Wrote the cost engine and its tests first: downgrade, caching, batch, routing,
  then Meterline's 20 percent committed capacity reported separately from the
  headline saving so the two can never be added twice.
- Built the workload form: six providers, one open-weight host, rows persisted
  in localStorage, per-row task type and quality need.
- 27 tests, lint and typecheck clean. Two commits.
- Lost 20 minutes to a Next 16 build error: route segment config `runtime` is
  not compatible with `cacheComponents`. Removed it.

## Dec 11, 2026 - Day 2 (2h 30m)

- Plain-English intake. Wrote the system prompt with the catalogue inline so the
  model can only choose ids the engine can price, plus a JSON response schema.
  The prompt and the reasoning behind each rule went into PROMPTS.md.
- Zod schema validates every field against the catalogue before a single number
  is calculated. Guessed fields come back in `inferred`, get a badge in the UI,
  and the badge clears when the person edits that field.
- Manual entry stays a first-class path: the reader is a shortcut, not the
  product. If it is slow, off, or wrong, the form below still works.
- Rate limit on the endpoint (6 per minute per IP) and a 1200 character ceiling.
- Created the free Gemini key, put it in the Vercel environment variables only.
  It appears in no file in this repo and in no commit.
- Live testing found three real bugs that unit tests could not: the free-tier
  model answered 503 during peak hours, it truncated JSON at a 2048 output cap
  (thinking tokens eat the budget), and it wrote "OpenAI" and "Balanced" where
  the schema wanted lowercase enum values. Fixed all three: one fallback model,
  an 8192 output budget, and normalisation before validation.
- Added a probe so the intake box says plainly when the reader is switched off
  instead of failing on submit.
- 28 tests, lint, typecheck, production build green. Live endpoint verified:
  two workloads parsed from one sentence, three assumptions listed, 17 seconds.
- Hours lost: 45 minutes fighting the Vercel dashboard to trigger a redeploy;
  a push did it in the end.

## Dec 11, 2026 - Day 3 (2h)

- Lead capture. A lead is an email address plus the four numbers that were on
  screen, nothing else: no IP, no user agent, no free-text field that could
  collect something nobody agreed to give.
- Backend behind one small PostgREST client, because Supabase is the free tier
  already in the account and it speaks plain HTTPS. With no database attached the
  store falls back to process memory and the API says so out loud, so a preview
  deploy never claims an email was kept when it was not.
- Rate limits per IP on both endpoints (6 reads a minute, 5 lead sends an hour),
  a honeypot field that gets a quiet success instead of an error, and a 1200
  character ceiling on the reader.
- Hard daily model budget: five dollars, counted from the tokens the model
  actually reports, with fifty cents of headroom because read-then-write is not
  atomic. When the cap is hit the reader switches off and the manual form stays.
- Transactional email through Resend's free tier behind one function; with no key
  the send is skipped and the response says `mailed: false` rather than pretending.
- 38 tests. New ones cover the email validation, the honeypot, the memory store
  admitting it is not durable, and the budget refusing a read at the cap.
- Supabase project live for BillMeter only (RevenueLens and InvoiceLens untouched):
  `leads` takes inserts from a key that can only write, and reading leads back
  needs a role this app never holds. The daily spend counter is a database
  function, so it adds in one statement and two requests cannot overwrite each
  other. Function refuses any amount over fifty cents, so a stranger with the
  public key cannot move the counter in one jump.
- Still open: the three real customer conversations (Anas is supplying them).
- Resend account is live on the free tier, no card. The key is a Vercel
  environment variable in all three environments and in the gitignored
  `.env.local`, nowhere else.
- One honest limit worth writing down: without a verified domain, Resend's
  sandbox sender (`onboarding@resend.dev`) only delivers to the address that
  owns the Resend account. So the confirmation mail proves end to end today
  for the owner's address, and a stranger's address gets `mailed: false` plus
  the message saying the mail is switched off. Verifying a domain is a DNS
  record away and is the first thing to do if this ships.
- Copy audit after Anas read the live page. Two claims were not true and are
  gone. The form used to say everything stays in the browser; the plain-English
  box does go to our server and to Gemini, so the box now says exactly that, and
  the line under the form says the typed numbers are the part that never leaves.
  The lead form also said "one email with this audit" flatly, which the test
  sender cannot promise, so it now says the mail only reaches the account
  owner's address on this build and the numbers are saved either way.
- Found a bug while checking that copy on the live site, and it was a bad one:
  the audit never ran. The token fields used `step={100}` and `step={50}` with
  `min={1}`, so 2600 input tokens and 380 output tokens are a step mismatch and
  the browser refused to submit the form. Nothing visible happened on click.
  The example data itself was blocked. Fixed by letting the browser accept any
  number and checking the values ourselves, with a plain sentence next to the
  button that names the workload and the field. Five tests cover the check.
  Lesson worth keeping: click the thing on the deployed site before believing a
  green test run.
- Second copy bug the same click-through found: the routing lever read "35% of
  requests go to Mistral Large 4, the rest stay on Mistral Large 4" whenever the
  downgrade had already landed on the cheapest model. It now says nothing
  cheaper clears the bar and no request moves, and a test keeps the two names
  from being the same model again.

## Dec 12, 2026 - Day 4 (2h 20m)

- Shareable audits. The workload lines are posted to `/api/reports`, saved in
  Supabase, and the numbers are recomputed from them when someone opens the
  link. Storing the inputs instead of the totals means a shared page can never
  show a number the engine did not produce.
- What the link holds: six numbers and a label per workload. No email, no name,
  no IP, no user agent. A test asserts the stored object has exactly those keys,
  so a field added to the form later cannot leak into a public page by accident.
- Reading is deliberately awkward. The public key can insert a report but has no
  select grant on the table; reads go through one database function that takes
  an id. `GET /reports?select=id` comes back `permission denied`, which is the
  point: nobody can list what other people shared. Ids are twelve characters
  from an alphabet without look-alikes, so a link can be read aloud.
- The share page carries its own social card: title with the monthly saving,
  description with the before and after, and a 1200x630 image drawn at request
  time from the same engine. The X card is `summary_large_image`.
- Rates: ten new links an hour per IP, and a build with no database says so
  instead of handing out links that go nowhere.
- 52 tests. Nine new ones cover the payload shape, unknown models, the line cap,
  id format and the no-database answer.
- Two Next 16 details cost time: `export const dynamic` is refused once
  `cacheComponents` is on, and a route that blocks on a database call needs
  `export const instant = false` or it fails the prerender.
- The social card came back 500 on the first deploy: Satori wants an explicit
  `display: flex` on any element with more than one child, and the footer line
  ("2 workloads · 17 models · 6 providers") was plain text nodes. Caught it by
  curling the image route, not by looking at the page, which was fine.
- Brief re-read against the live site turned up three gaps, fixed the same day.
  The lead form was missing the role and the monthly spend band the brief asks
  for (both optional, both stored as their own columns). The "tell me when
  prices drop" button pointed at an anchor that did not exist; the form now
  carries that id and, when the saving is under $50, that heading. And the
  confirmation mail now carries a link to a saved report instead of only the
  numbers, which is what the brief asks for.
- Wrote TESTS.md the same day rather than leaving it for later, since the brief
  treats a missing required file as a rejection.
- DeepSeek publishes two models today (deepseek-flash and deepseek-v4-pro) and
  nothing else, so it has a flagship and a mid-tier and no third row. Inventing
  a third price to fill a slot would break the rule that every price traces to
  an official page; MODEL_TIERS.md says so in as many words.

