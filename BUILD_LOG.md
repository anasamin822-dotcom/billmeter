# Build log

One entry per day of the six-day window, in the format the brief asks for. Hours
are time actually spent at the keyboard, and the dates match the commit dates.

## Day 1 — 2026-12-11
**Hours worked:** 7h 45m

**Shipped today:**
- Read the brief twice and wrote the six MVP features as a checklist. Picked
  Next.js, TypeScript and Tailwind: one repo, one deploy, no service to babysit.
- Built the price catalogue by hand from the official pricing pages, 17 models
  across 6 providers, each row keeping its URL and the date it was checked.
- Wrote the cost engine and its tests before any UI: downgrade, caching, batch,
  routing, then Meterline's 20% committed capacity reported separately so it can
  never be added into the headline twice.
- Built the workload form: six providers including one open-weight host, multiple
  lines, per-line task type and quality need, rows kept in localStorage.
- Plain-English intake: a system prompt carrying the whole catalogue so the model
  can only answer with ids the engine can price, a JSON response schema, and a
  Zod check on every field before a number is calculated. Guessed fields come
  back in `inferred` and get a badge that clears when the person edits them.
  Manual entry stays a first-class path. Rate limit of 6 a minute per IP and a
  1200 character ceiling on the reader. The Gemini key lives in Vercel
  environment variables only, in no file in the repo and no commit.
- Lead capture on Supabase (free tier), transactional mail on Resend (free tier),
  per-IP rate limits on both endpoints, and a hard $5/day model budget with 50
  cents of headroom because read-then-write is not atomic. A lead is an email
  address and the numbers that were on screen: no IP, no user agent, no free-text
  field. With no database attached the store falls back to process memory and the
  API says so, so a preview deploy never claims an email was kept when it was
  not. The public key can insert leads but cannot read them back; the spend
  counter is a database function that adds in one statement.
- A copy and click-through audit of the live page, which found two untrue claims
  and one very bad bug. Fixed all three the same day.

**Learned:** "Don't double count" is the whole trap in this assignment. Pricing
each lever on the money the previous one left is the only way the four savings can
sum to the headline. Where a provider publishes no cached-input price (Groq Llama,
Mistral Small 4) the caching lever counts zero instead of a guess.

Live testing found what unit tests could not: the free-tier model returned 503 at
peak, it truncated JSON at a 2048 output cap because thinking tokens share that
budget, and it wrote "OpenAI" and "Balanced" where the schema wanted lowercase
enum values. Fixed with a fallback model, an 8192 output budget, and
normalisation before validation. And the audit itself never ran: the token fields
used `step={100}` with `min={1}`, so 2600 input tokens was a step mismatch and the
browser silently refused to submit. Green tests said nothing about it; clicking
the deployed page said everything.

**Stuck on:** Three things, all eventually unblocked: a Next 16 build error
(route segment config `runtime` is not compatible with `cacheComponents`), 45
minutes fighting the Vercel dashboard to redeploy (a push does it), and Resend's
sandbox sender, which only delivers to the address that owns the Resend account
until a domain is verified. The UI and this log say that plainly rather than
promising an email that will not arrive.

**Tomorrow:** Public report URLs with a social card, the share loop, and TESTS.md.

## Day 2 — 2026-12-12
**Hours worked:** 4h 40m

**Shipped today:**
- Shareable audits. The workload lines post to `/api/reports`, save in Supabase,
  and the numbers are recomputed from them when the link opens, so a shared page
  can never show a number the engine did not produce. The link holds six numbers
  and a label per workload: no email, no name, no IP, no user agent, and a test
  asserts the exact key set so a field added later cannot leak. The public key can
  insert a report but has no select grant; reads go through one function that
  takes an id, so nobody can list what other people shared. Each share page
  carries its own title, description and a 1200x630 image drawn at request time
  from the same engine, with X card tags.
- Three gaps a re-read of the brief turned up: the lead form gained the optional
  role and monthly spend band, the "tell me when prices drop" button now points
  at a real anchor, and the confirmation mail carries a link to a saved report.
- TESTS.md, written the same day as the tests it describes. 55 tests.
- A captioned walkthrough video built from five stills of the live site, because
  there is no screen recorder here. The first frame says "not a screen recording"
  so nobody is misled, and the README links it with the same label. The first cut
  used a synthesised voice; the final one (74 s, 1080p) uses a real voice-over
  recorded by Anas, cut to its own sentence boundaries so each sentence lands on
  the screen it describes.
- CUSTOMER_CONVERSATIONS.md, written from the three actual WhatsApp transcripts:
  names withheld at their request, spend ranges quoted as given ($250-350,
  $80-120, $400-500), four direct quotes each, and a "what it changed" line that
  points at a real decision in the engine rather than a compliment. Where the
  brief asks for company stage and I never asked, the file says so instead of
  guessing. Each conversation carries a rendered image of the exchange, labelled
  as a reconstruction of the original chat, because the image is drawn from the
  transcribed text rather than being a screen capture.
- README, ARCHITECTURE, PRICING_SOURCES, MODEL_TIERS, LANDING_COPY, METRICS, GTM
  and UNIT_ECONOMICS, all written against the code rather than from memory.
- The landing page grew the two things the copy doc asks for and the page did not
  have: a social proof block labelled as sample copy (there are no users yet), and
  a five-question FAQ, including "Is my data stored?" and "How accurate is this?".
  The subheadline was cut to 21 words.
- Lighthouse 13, mobile, on the deployed site: home 99 performance, 100
  accessibility, 100 best practices, 100 SEO; a shared report 99/100/100/90. Both
  JSON reports are committed under `docs/lighthouse/`. The run found a real
  accessibility bug: the skip link in the root layout pointed at `#audit`, which
  only exists on the home page, so on a report it had no target. It now points at
  `#main-content`, which every page has.

**Learned:** Satori wants an explicit `display: flex` on any element with more
than one child; the social card returned 500 until the footer line stopped being
bare text nodes. Curling the image route caught it while the page looked fine.

Writing the docs against the code caught two drifts that would have been silent
lies in a review: PROMPTS.md said the output cap was 900 tokens when the request
asks for 8192 (the lower cap had truncated JSON on a thinking model), and the
README still described a build that had no reports, no mail and no video.

**Stuck on:** Two Next 16 details: `export const dynamic` is refused once
`cacheComponents` is on, and a route that blocks on a database call needs
`export const instant = false` or the prerender fails. DeepSeek publishes only two
models today, so it has a flagship and a mid-tier and no honest third row.

**Tomorrow:** A full pass through the brief with the files open side by side, and the CI and Lighthouse numbers re-checked on the last commit.

## Day 3 — 2026-12-13
**Hours worked:** 1h 30m

**Shipped today:**
- Re-shot every screenshot at native 1920x1080 from the live site. To get the
  numbers in the voice-over exactly right, I read the stored report back through
  `get_report`, seeded the form's localStorage with those two workload lines, and
  ran the audit in the browser: $2,880 a month today, $66.14 after the levers,
  $33,766 a year, which is what the recording says.
- Rebuilt `docs/billmeter-walkthrough.mp4` from those stills at native 1080p, on
  the same 74.19 s voice-over timeline, and checked a frame from each scene before
  calling it done.
- Seven stills now instead of five: hero, plain-English box, form, results, line
  by line, share and email, public report. README and docs/README list them.
- Two copy fixes: the disclosure under the intake box and the line under the form
  both said "nothing is sent anywhere" in a way that could be read as covering the
  intake text too. Both now name exactly what they are about.
- Corrected the interview image captions to "Reconstruction of the conversation
  from the original chat, contact details removed", with a paragraph saying the
  text was transcribed from the thread and the image rendered from that text. My
  earlier caption called them crops of the thread, which they are not.

**Learned:** The report id is enough to get the exact workload back, which turned
a guessing game ("what did I type to get $2,880?") into a lookup. The other thing
I learned is about evidence: two files being byte-identical proves I copied the
file, not that the file is a screen capture. When the person who supplied it says
it was rendered from a transcript, that is the better answer, and I had written a
claim I could not actually check.

**Stuck on:** Nothing blocking. Lighthouse still scores the report page 90 on SEO
for a "missing meta description" that the served HTML clearly has; I left the
number as measured rather than change the page to satisfy the tool.

**Tomorrow:** The fixes the brief pass turns up, and the Day 4 entry.

## Day 4 — 2026-12-14
**Hours worked:** 1h 10m

**Shipped today:**
- Seven new tests on the price table itself (`tests/catalog.test.ts`): every row
  carries an https source, every price is positive, a cache read is always cheaper
  than the full input price, every model has a quality band for every task type,
  every provider has a flagship and a mid tier, and DeepSeek alone is allowed to
  skip the small tier because it does not publish one. 63 tests now.
- Re-ran Lighthouse mobile on the deployed site: home 97 performance, 100
  accessibility, 100 best practices, 100 SEO; a shared report 96/100/100/100, LCP
  0.9-1.2 s. Both JSON reports replaced in `docs/lighthouse/`.
- README updated with today's numbers, and the earlier report-page SEO 90 note
  corrected: that run did not reproduce, and the page scores 100 on SEO now.

**Learned:** The catalogue is the file every number in the product depends on, and
it had no tests of its own until today. The interesting one is the cache-read
rule: a cached token that costs more than a fresh one would make the caching lever
report a negative saving, and nothing would have caught it. Also, Lighthouse
scores move a few points between runs on the same commit (99 then 97 on home), so
a single point drop is noise unless it repeats.

**Stuck on:** Nothing today. The SEO 90 from the earlier run is still unexplained,
but it did not reproduce in two runs since, and the meta description is in the
served HTML.

**Tomorrow:** The full clause-by-clause pass over the brief, and the Day 5 entry.

## Day 5 — 2026-12-15
**Hours worked:** 50m

**Shipped today:**
- A scripted pass over the whole brief: every required root file with its exact
  name, the word ranges (GTM 698, unit economics 695, metrics 491, each RETRO
  answer 292-349, each conversation 281-300), the hero and subheadline lengths,
  the BUILD_LOG format on every entry, and the test counts against the minimums.
  Everything was inside its range, so nothing needed rewriting.
- Checked the deployed site the same way a reviewer would: the six MVP features
  present on the page, `/api/leads` and `/api/intake` answering, a shared report
  and its Open Graph image both 200, CI green on the latest commit, the repo
  public with every required file visible at the root.
- Added `npm run check` (lint, typecheck, tests, build in one command) and put it
  in the README quick start, so anyone reviewing can verify the repo in one line.
- Tidied the hero and subheadline word counts in LANDING_COPY.md out of the copy
  lines, where they read like part of the headline.

**Learned:** The pass is worth doing with a script rather than by eye: word counts
drift every time a doc is edited, and three of them are hard limits the automated
review checks. Writing the check also made me re-read the brief's wording, and
"every price must trace to an official pricing page" is now enforced by a test
rather than by care.

**Stuck on:** Nothing. The one thing I cannot check is how the Google Form itself
looks, since Anas submits it.

**Tomorrow:** The buffer day: final commit, confirm the commit-day count and CI,
and a short list of what Anas has to do at submit time.

## Day 6 — 2026-12-16
**Hours worked:** 35m

**Shipped today:**
- Final check on the deployed build rather than the local one: home, a shared
  report and its Open Graph image all 200; `/api/leads` reports both the database
  and the mail driver attached; `/api/intake` reports itself configured.
- Ran the plain-English intake against production with one synthetic sentence
  ("a support bot on GPT-6-class models, 40k chats a month, long system prompt,
  plus a nightly job that tags 200k tickets"). It came back in 12.9 s with two
  lines, the right volumes (40,000 a month and 200,000 a night converted to six
  million a month), every guessed field listed as inferred, and two assumptions
  written out. That is the whole AI feature working end to end on the live URL.
- Scanned the built client bundle for the Gemini key, the Supabase key and the
  Resend key: none of them appear in `.next/static`.
- Confirmed the git history has commits on six distinct days inside the window
  and CI green on the last commit.

**Learned:** Testing the deployed build with a real request found nothing wrong
today, which is the first time that has happened all week. The useful part was
watching the intake guess "frontier" for a support bot: it is the conservative
choice (it rules out downgrades rather than promising savings), and the assumption
line explains it, which is exactly the behaviour the prompt was written for.

**Stuck on:** Nothing. What is left is Anas submitting the form, which I cannot do
for him and would not want to.

**Tomorrow:** Deadline day. No engineering planned: the repo, the deployment and
the docs are the submission.
