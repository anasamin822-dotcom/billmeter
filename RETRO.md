# Retro

## 1. The hardest bug you hit, and how you found it

The hardest bug was the audit button doing nothing at all.

I had tests for the cost engine, tests for the intake route, a green build and a
green CI run. I opened the deployed page, filled in a workload, pressed "Run the
audit", and the page just sat there. No error, no spinner, no request.

What I suspected first was the engine throwing on the way in, so I opened the
console and found nothing. Then I suspected the click handler, so I clicked the
button with the keyboard instead of the mouse. Same nothing. Then I suspected the
fetch, and the network tab settled it: no request was ever made, which meant the
form never submitted. That moved the problem out of my code and into the
browser's own form validation.

What I tried: I typed the values again slowly, then read the input's validity
state in the console. `stepMismatch: true` on the token fields. The inputs had
`step={100}` and `min={1}`, so 1500 was a valid number and 1250 was not. A token
count that is not a multiple of a hundred is not invalid in any way a person can
see, and Chrome was blocking submission silently because there was no visible
validation message to show.

What worked: I removed `step` and `min` from the number inputs and moved the
checks into `workloadProblems()` in `src/lib/workload-check.ts`, which returns
plain sentences ("requests per month has to be at least 1") that render next to
the button. There is now a test for that function, and the button always submits
and always explains itself.

The lesson was not about React. It was that my tests covered the code I wrote and
nothing covered the browser's opinion of my markup. Since then I click the
deployed thing before I believe it, which is how I found the next two bugs on the
same page: a routing rationale that named the same model as both the destination
and the fallback, and a link to an anchor that did not exist.

## 2. A decision you reversed during the week, and what changed your mind

The page used to say, in a card under the form, that everything stays in the
browser unless you save it. I believed that when I wrote it, because the engine
really does run client-side: the numbers never leave the tab.

Then I traced the plain-English intake path properly, for a different reason, and
saw what I had been glossing over. That text goes to my server, and from my
server to Google's Gemini API. The claim on the page was true for the form and
false for the feature sitting directly above it, in the same visual block. A
person reading it would reasonably conclude that nothing they typed left the
browser.

I had two honest options: remove the feature, or fix the claim. Removing it would
have been the cleaner privacy story and a worse product, because the intake box is
the part that makes the tool usable by someone who does not know their token
counts. So I fixed the claim instead. There is now a sentence next to the intake
input, in the same block, that says that description goes to our server and to
Gemini only to pull the numbers out, and that the fields below are worked out in
the browser. The card under the form was rewritten to say the same thing
precisely.

The same week I reversed a second claim for the same reason: the lead form had
copy implying the email flow was complete, when Resend's sandbox sender only
delivers to the account owner's address until a domain is verified. That is now a
visible limitation line rather than a sentence I hoped nobody would test.

What changed my mind both times was the same test: would the sentence survive the
user checking it? If the answer is "only if they do not look closely", it is not
copy, it is a trap.

## 3. How your intake prompt evolved

One input broke an early version in three different ways at once:

> "we run about 40k support chats a month on gpt-4.1 mini, long system prompt, and
> about 200 tickets a night that need tagging"

The early prompt returned a single blended workload line, invented a model id
(`gpt-4.1-mini`) that the catalogue did not contain, and interpreted the 40k as
per day in one run and per month in the next. The single line was the worst of the
three, because it silently hid the batch saving on the nightly job: the blended
line had one batchable share and the batch lever could not see the part that could
wait.

Three fixes, in order of how much they helped:

1. **The catalogue went into the prompt**, generated from `src/lib/catalog.ts`, so
   the model chooses from ids the engine can price. Unknown ids are rejected in
   `parseIntake()` rather than quietly mapped to something close.
2. **Unit conversions got spelled out** with one worked example per unit ("200
   tickets a night is 6000"), which fixed the per-day/per-month flip.
3. **A rule against merging**: "never add a workload the user did not describe" and
   "one description can produce several lines; that is expected". The nightly
   tagging job now comes back as its own line with `batchableShare: 0.9`, which is
   the whole reason the batch lever has something to say.

The other change was structural rather than textual: `responseMimeType:
application/json` plus a `responseSchema`, because asking politely for JSON kept
producing markdown fences. Temperature went to 0.1 so repeated runs of the same
sentence give the same form, and `maxOutputTokens` went up to 8192 after a lower
cap truncated the JSON on a model whose thinking tokens share the budget.

## 4. How you used AI coding tools

I used an AI agent as the pair for this build: an assistant that could write code,
run the tests and read the deployed page. It wrote the first draft of the cost
engine from a spec I gave it, the React components, most of the tests, and the
first drafts of these documents. That is a lot of the repository, and pretending
otherwise would be the wrong way to answer this question.

What I did not hand over:

- **The price table.** I opened each provider's pricing page and typed the numbers
  myself, with the URL next to each row. A model that half-remembers a price is
  exactly the failure this tool cannot have.
- **Credentials and deploy.** Keys went into environment variables and nowhere
  else. The agent never saw a value it could put in a file.
- **The customer conversations.** I read those transcripts myself, and the quotes
  in `CUSTOMER_CONVERSATIONS.md` are copied from them.
- **The claims on the page.** Every sentence that says something about privacy,
  accuracy or limits I read on the live page and checked against the code.

Two times it was wrong and I caught it. The first was the form that never
submitted, because the token inputs were given a `step` that made valid numbers
invalid and the browser blocked the submit silently; every test passed while the
button was dead. The second was a routing rationale that named the same model as
both the destination and the fallback, which read as nonsense on a real report and
was invisible in the test output.

Both had the same shape: the code did what it was told, the tests tested what was
written, and the thing a person would notice was outside both. The fix in how I
work was not "trust it less", it was "open the deployed page and read it out
loud".

## 5. Self-rating

**Discipline: 8/10.** Six days, commits on five separate days, a build log written
the same day as the work, and the boring things done (CI, tests, docs) before the
fun ones. It loses a point for the docs day sliding to the end, and a point
because two of the four days ended with the deploy verified but the copy not
re-read.

**Code quality: 8/10.** The engine is a pure function with 11 tests, the boundaries
are zod schemas, and the data layer is three small fetch helpers instead of a
dependency. It would be a 9 if the rate limiter were shared across instances
rather than per-instance memory; that is documented rather than fixed, and it is
the first thing I would change at real traffic.

**Design sense: 7/10.** One dark surface, one accent colour used only on the
primary action, real numbers instead of decoration, and a mobile layout I checked
by hand. It is a solid 7 rather than an 8 because the results page still needs a
scroll to reach the lever chart, and the comparison table is denser than it needs
to be on a phone.

**Problem-solving: 8/10.** The lever ordering and the no-double-counting test were
the interesting problems, and the honest-zero path (saying "you are already lean"
instead of inventing a saving) came out of the customer conversations rather than
from the brief. The misses were the two above, both found by looking at the
running product rather than at the code.

**Product thinking: 7/10.** The scope calls were right: free, no login, no email
gate before the result, Meterline's pitch conditional on the saving being big
enough to be worth a conversation, and limitations printed on the page instead of
hidden. It is not an 8 because I built for the tool's own honesty before building
for the moment the user arrives in, which is why the landing copy needed a second
pass and the FAQ only exists now.
