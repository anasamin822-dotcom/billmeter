# Go to market

## Who exactly

**The tech lead or founding engineer at a 10-80 person software company, three to
eighteen months past their first paying customer, running two or more model
providers.** They own the API bill without having chosen the pricing model, and
finance pings them when the statement looks wrong.

The three interviews put a face on it: a co-founder deciding models from a Google
Sheet, a solo developer whose bill is his margin, an engineer whose product and
finance teams both have a say. All three are between $80 and $500 a month, all
three had a bill surprise them, and none could say which call was the expensive
one.

## The moment

Not "someone interested in AI costs". The moment is specific: **the monthly
invoice arrived, or the usage dashboard crossed a line, and nobody can explain the
jump.** One interview described a test workflow left running overnight, another a
loop making far more calls than expected, the third longer prompts quietly raising
consumption. Same shape: the number moved, the cause is unknown, and the person
has an hour, not a week.

What they search: "why did my OpenAI bill go up", "reduce openai api costs",
"prompt caching worth it", "openai batch api discount". The tool should answer
those with a page that ends in an audit, not a blog post that ends in a
newsletter.

## Where they are

- **Reddit:** r/LocalLLaMA cost threads, r/OpenAI and r/Anthropic when someone
  posts a usage screenshot, r/ExperiencedDevs "how do you keep AI costs sane".
- **Discords:** Latent Space, the OpenAI and Anthropic developer communities, and
  the build-in-public servers where solo devs like Customer B hang out.
- **X:** the few accounts that post real usage numbers rather than benchmarks.
  People reply to those threads with their own bills, which is the highest-intent
  traffic this tool will ever see.
- **Newsletters:** TLDR AI, Ben's Bites, Import AI. Pitch as a free tool, not an ad.
- **HN:** Show HN on a Tuesday morning, plus every "Ask HN: how are you managing
  LLM costs" thread, answered with a real number rather than a link.

## First 100 users in 30 days, no budget

1. **Days 1-5: fifty hand-made audits.** Find people who publicly posted a bill or
   a "why is this so expensive" complaint, run their numbers from what they
   posted, and send the link with one sentence about the line I would look at.
   Fifty messages, not a campaign, and the only way to learn whether the report
   convinces anyone before a crowd sees it.
2. **Days 6-10: two posts, one per community, each carrying a real audit.**
   r/LocalLLaMA on "what the four levers are actually worth, with the maths", and
   the solo-dev Discord on the runaway-loop story from Customer B.
3. **Days 11-20: Show HN** with the honest angle: a free cost audit, no login, and
   a page that says where the tool can be wrong. The comments are the research.
4. **Days 21-30: the three interviewees get it first**, plus anyone who asked a
   question in the earlier threads, and one ask each: an intro to whoever signs
   off on their API spend.

Target: 100 audits run, 25 reports shared or emailed.

## The channel only Meterline could use

**The Meterline statement itself.** Meterline sells committed capacity, so every
month it already sees which customers are paying list price for usage their
commitment does not cover. Nobody else has that list. On the monthly usage email,
one line: "34% of your usage last month ran outside your committed capacity, about
$180 at list. Here is the audit of the rest," linking to BillMeter pre-filled with
their own numbers. It is the only channel here where the recipient has already
told us the answer matters, and it is why the tool can be free.

## What a good week one looks like

300 visitors from two posts, 60 completed audits, 12 reports shared or emailed, 3
emails left, 1 call booked. Above 20% report-to-email says the report travels, and
one booked call would justify the next four weeks. Fewer than 10 audits from 300
visitors means the form is the problem, not the traffic.
