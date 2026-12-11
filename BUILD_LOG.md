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
