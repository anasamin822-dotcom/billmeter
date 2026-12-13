# Customer conversations

Three conversations, 12 December 2026, over WhatsApp text because that is how
these three people answer. Same ten questions each, about ten minutes of their
time. They appear as Customer A, B and C.

Everything identifying is removed. No names, handles, phone numbers, email
addresses, company names, profile photos, order or invoice references, and no
links back to the original threads. What is left is role, rough monthly spend,
the work they run, and their answers in their own words. The images are
reconstructions of the exchange, drawn from the transcribed text with the contact
details left out, not screen captures of the threads.

The questions: what they run and why, rough monthly API spend, what eats most of
it, whether a bill ever caught them out, what they would cut first, when they
really need the bigger model, whether they have switched models, how they track
cost today, the one thing they wish a tool did, and who decides.

A note on what is not here: I did not ask their company stage or headcount, so
anything about stage below is marked as an inference rather than presented as
something they told me.

Each section carries an image of the conversation, and it is a reconstruction:
the text was transcribed from the original WhatsApp thread, and the image was
rendered from that text in a WhatsApp-like layout with the contact details
removed. It is there so the shape of the exchange is readable at a glance. The
source of every quote is the thread itself, not the image. The one thing in each
thread that is not an answer to my questions is the closing line, which is a
sign-off, and it is not used as a quote.

---

## Conversation 1 - Customer A

![Reconstruction of the conversation with Customer A from the original chat, contact details removed](docs/customer-interviews/interview-1.png)

**Role:** decides models with their tech lead ("Mostly me and our tech lead. We
test models, compare quality and costs, and then decide"). Reads like a founder
or engineering lead at a small product team. **Stage:** not asked; a two-person
decision and a Google Sheet suggest an early team, which is an inference.
**Spend:** $250-350 a month, "depends on how much we're testing and deploying".

**What they run:** OpenAI and Anthropic. "GPT-4.1 mini handles most of our
regular tasks, and we use Claude for some coding and more complex reasoning."
They tried Gemini and never finished integrating it.

**What they said:**

> "Honestly, it's mostly repeated API calls and long context windows. Our
> document processing feature eats quite a bit."

> "Once we accidentally left a testing workflow running overnight. Didn't notice
> until we checked the usage dashboard the next morning."

> "I'd start with caching. Then move repetitive tasks to smaller models. I
> wouldn't immediately compromise on quality just to save money."

> "I'd love something that automatically tells me which prompts are unnecessarily
> expensive and suggests cheaper alternatives without affecting output quality."

**What surprised me:** they had already done the obvious work, moving off GPT-4
because "the quality was good enough for those tasks". The gap is not knowing
what to do, it is knowing which of the remaining calls are the expensive ones.

**What it changed:** the quality requirement stayed a hard floor in the engine.
The audit never recommends below the bar the person picked, and when nothing
cheaper clears it the report says so instead of showing a number.

**Not built:** prompt-level analysis. They want to know which prompts are
expensive; BillMeter works one level up, at the workload line.

---

## Conversation 2 - Customer B

![Reconstruction of the conversation with Customer B from the original chat, contact details removed](docs/customer-interviews/interview-2.png)

**Role:** solo developer building automation workflows for clients. "It's mostly
me. I'm a small team, so I handle the technical decisions and choose models based
on the client's requirements and project budget." **Stage:** not asked; solo
operator by their own description. **Spend:** $80-120 a month, and rising: "It
used to be lower, but I've been building more automation workflows recently."

**What they run:** OpenAI for most automation, Gemini when they want to
experiment with pricing and capabilities, Claude occasionally. "I don't really
stick to one provider."

**What they said:**

> "Chatbots and customer support automation. Especially when users send long
> messages or have multiple follow-up questions. Token usage adds up quickly."

> "I once forgot to set usage limits on a new workflow. It was making way more
> API calls than I expected because of a loop in the automation."

> "A tool that monitors all providers in one place, predicts the monthly bill and
> alerts me before spending gets out of control. Bonus points if it recommends
> cheaper models automatically."

> "I think 30% is achievable without sacrificing much."

**What surprised me:** the fear is not the bill, it is the runaway loop. Both of
the first two people described the same failure: something kept running and
nobody noticed until the dashboard the next morning. That is a monitoring problem
more than a pricing problem.

**What it changed:** the tool shows the monthly figure before anyone signs up, and
the "tell me when prices drop for my stack" signup is the cheap version of what
they asked for. A live monitor across providers is a different product, and the
report copy does not pretend otherwise.

---

## Conversation 3 - Customer C

![Reconstruction of the conversation with Customer C from the original chat, contact details removed](docs/customer-interviews/interview-3.png)

**Role:** engineer on a product team. "Our engineering lead usually makes the
final call, but product and finance also have input. We look at quality, latency
and cost before changing anything." **Stage:** not asked; product and
finance in the room suggests a company past the first hires (inference).
**Spend:** $400-500 a month, "it fluctuates depending on development activity and
user traffic".

**What they run:** OpenAI, Anthropic and Gemini. "GPT models handle most of our
application tasks, Claude is useful for coding and complex reasoning."

**What they said:**

> "Every conversation involves multiple requests, and we're also passing
> conversation history to maintain context. That's where a lot of tokens go."

> "We didn't realize how much the longer prompts would increase token
> consumption. The monthly bill jumped quite a bit."

> "I'd love a platform that tracks spending by individual feature, identifies
> expensive prompts, compares model performance and tells us where we can save
> money."

> "The cheapest model isn't always the cheapest solution. If it gives poor
> responses and requires three retries, you've probably saved nothing."

**What surprised me:** that last line, from the person with the largest bill. It
is the best argument for the honest zero I heard all day: cheap plus retries is
not cheap, which is why the engine prices the recommended model on the traffic it
can really handle.

**What it changed:** the report says plainly when a line is already efficient
instead of inventing a saving, and each line says what does not apply ("no
traffic can wait, so the batch price does not apply"). Their "by feature" ask is
why the form takes a line per workload.

**Not built:** recommendations from real usage. BillMeter asks for the numbers by
hand; a provider usage API is the next thing.
