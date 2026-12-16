# Devlog

This is a pointer, not a second diary. The day-by-day log the brief asks for is
[BUILD_LOG.md](BUILD_LOG.md): one entry per day for all six days, with hours
worked, what shipped, what I learned, what I was stuck on, and what came next.

This file exists because the submission form lists both names, so it records the
milestones that can be checked against git rather than repeating the daily
entries. Every line below is a real commit in this repo; `git show <hash>` shows
the change. Nothing here is invented, and nothing here contradicts the build log.

| Date | Milestone | Commit |
| --- | --- | --- |
| 2026-12-11 | The cost engine, priced across six providers, with the four levers applied in order | `5e9c9c6` |
| 2026-12-11 | Plain-English intake: system prompt, JSON schema, and a Zod check before any number is calculated | `a4ac4b1` |
| 2026-12-11 | Lead capture on Supabase, the report mail through Resend, and the hard $5/day model budget | `c8ca540` |
| 2026-12-11 | Copy corrected on the live page: what leaves the browser, and the sandbox sender limit | `828b7e8` |
| 2026-12-12 | Shareable audit links with no personal data in them, and a generated social card | `4c175df` |
| 2026-12-12 | The lead form fields the brief asks for, a working price-alert anchor, TESTS.md | `0e8c4df` |
| 2026-12-12 | The six-day build log, in the brief's exact per-day format | `74b555f` |
| 2026-12-13 | The lead form asks for the company name the brief asks for | `ad400bc` |
| 2026-12-13 | The routing split is printed as an assumption, with the reasoning in ARCHITECTURE.md | `ffc5323` |
| 2026-12-13 | Native 1080p stills and walkthrough rebuilt on the real voice-over | `1845f9d` |
| 2026-12-14 | Seven tests on the price table itself, and the Lighthouse run recorded | `bb5a74f` |
| 2026-12-15 | `npm run check`, and the scripted pass over the whole brief | `71fc0d7` |
| 2026-12-16 | The deployed build checked end to end: live intake, APIs, report page, bundle scan | `3a6380b` |

Where to look for the rest:

- **Why each decision was made:** [README.md](README.md) (Decisions) and
  [ARCHITECTURE.md](ARCHITECTURE.md).
- **How the intake prompt evolved, including what failed:** [PROMPTS.md](PROMPTS.md).
- **What is tested and how to run it:** [TESTS.md](TESTS.md).
- **The deployed app:** https://billmeter.vercel.app
