# Landing copy

This is the copy on https://billmeter.vercel.app, written out so it can be
reviewed without the page. Every line below is what the site actually says; the
notes after each block are why it says that.

## Hero

**Eyebrow:** Free · no login · about 30 seconds

**Headline:** Find the cheaper version of your LLM bill.

*(8 words.)*

**Subheadline:** See what your workload really costs, which cheaper model does the
same job, and what caching and batch pricing are worth.

*(21 words.)*

**Primary CTA:** Audit my workload

**Secondary CTA:** See the pricing behind it

**Under the buttons:** 17 models across 6 providers · prices read from official
pages on 2026-12-11

Why: the headline names the outcome, not the product. "Cheaper version of your
bill" is what the person is actually after; "LLM cost optimizer" is what the
category is called, and nobody searches for the category. The subheadline does
three things in one sentence: it says the tool prices your real workload, it
promises a model swap, and it mentions the two levers people forget they already
pay for. The date under the buttons is the honesty line: a price tool that does
not date its prices is asking to be trusted rather than checked.

## Sample social proof

The page has a section headed **"What the report is for, in the words of the
people it is built for"**, with an eyebrow that reads **"Sample copy - not real
customers"** and this line above the quotes:

> BillMeter has no users yet. The two quotes below are written examples that show
> the shape of the problem, not testimonials, and they will stay labelled until
> real ones replace them.

The two quotes, each captioned **"Sample quote - written example, not a
customer"**:

> "Our bill went from $400 to $1,300 in two months and I genuinely could not tell
> you which feature did it."

> "I know a smaller model would probably do it. I do not know which one, and I do
> not have a week to find out."

Why: the brief asks for mocked social proof, labelled as mocked. The temptation is
to invent a logo wall or a quote from a made-up CTO and let the design carry it.
That is the one thing a cost tool cannot do, because its whole pitch is "check my
numbers". So the label is not small print, it is the section eyebrow, it repeats
on each card, and it says plainly that there are no users yet. Both quotes are
written from the problem the three real interviews described, not attributed to
anyone.

## How the math works

**Heading:** How the math works

**Intro:** Most teams pick a model at launch and never look again. Here is exactly
what happens between your input and the number on the report.

1. **Price what you run.** Each line is priced from the provider's own per-token
   rates, checked on 2026-12-11 and committed in the repo. No markup, no averages.
2. **Apply the levers in order.** Model, then caching, then batch, then routing.
   Each one is priced on what the previous one left, so the savings add up to the
   headline instead of being counted twice.
3. **Say no when there is nothing there.** If you are already on the cheapest
   model that clears your quality bar, the report says so. A tool that always
   finds savings is a tool nobody trusts.

Why: step 2 is the answer to the question a technical reader asks first ("are you
double counting?"), and step 3 is the answer to the question a skeptical reader
asks ("what if there is nothing to find?"). Both are up front, before the audit,
because they are the two things that would make someone close the tab.

## FAQ

**Is my data stored?**

> Only if you ask us to. The numbers you type stay in your browser and are priced
> there. The plain-English box is the one exception: that text goes to our server
> and to Google's Gemini model so it can be read, and it is not kept. If you leave
> an email to get the report, we store the address and the workload numbers behind
> the report, and a shared link never contains your email.

**How accurate is this?**

> The arithmetic is exact: list prices from each provider's own page, checked on
> 2026-12-11, applied per token and covered by tests. What it cannot know is your
> real traffic mix, your contract discount, or whether the cheaper model is good
> enough for your users. Treat the number as the size of the opportunity, not a
> quote.

**Will a cheaper model actually be good enough?**

> That is your call, and the tool keeps it that way: you set the quality bar per
> workload, and the recommendation never drops below it. Where a model is marked
> as clearing the bar for a task type, the reasoning is in MODEL_TIERS.md in the
> repo, with the sources and where judgment was used.

**Does it cost anything, or need a card?**

> No. No account, no card, no trial that turns into a subscription. The tool is
> free because it is the front door for Meterline's committed capacity, and the
> report says so in one line at the bottom instead of pretending otherwise.

**What happens after I leave my email?**

> You get one email with a link to your report, and that is it: no sequence, no
> newsletter. Right now the sending account is on a sandbox sender, so mail only
> reaches the address that owns it; the report link on screen always works either
> way.

Why these five: they are the questions this page creates, answered where they
come up.

- **"Is my data stored?"** is what anyone about to type their real token counts
  asks first, and the plain-English box is the one place text leaves the browser,
  so it needs a straight answer before the input, not after.
- **"How accurate is this?"** is the objection from the person with the largest
  bill in the interviews: "the cheapest model isn't always the cheapest
  solution." The answer separates the arithmetic, which is exact, from the
  judgment, which is theirs.
- **"Will a cheaper model be good enough?"** comes straight from the first
  conversation: "I wouldn't immediately compromise on quality just to save
  money." So the quality bar is an input, not a recommendation.
- **"Does it cost anything?"** because a free tool that belongs to a company
  selling something owes the reader that line up front.
- **"What happens after I leave my email?"** because the sender is on a sandbox
  today. A person finding that out after submitting would be worse than reading
  it here.

## What is deliberately not on the page

- **No logo wall, no "trusted by".** There are no customers yet. The sample
  section says so instead of implying otherwise.
- **No countdown, no "limited time".** Nothing about this offer expires, and
  inventing urgency in a tool that preaches honesty would be the tell.
- **No "AI-powered" badge.** The model reads one sentence; the maths is code. The
  badge would flatter the wrong part of the product.
- **No email gate before the result.** The audit is free and instant, and the
  email asks for the report, after the number is on screen.
- **No testimonial from "Sarah, CTO".** A made-up person is the cheapest way to
  lose the reader who matters.

## Voice

Short sentences. Concrete numbers. No exclamation marks. No "supercharge",
"unlock" or "10x". Where the tool has a limit, the copy says what the limit is
before the reader hits it: the sandbox sender, the price date, the model call that
leaves the browser, and the fact that there are no users yet.
