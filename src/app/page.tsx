import { Auditor } from "@/components/auditor";
import { MODELS, PRICES_CHECKED_ON, PROVIDER_LABELS } from "@/lib/catalog";
import { PROVIDERS } from "@/lib/types";

export default function Home() {
  const providerCount = PROVIDERS.length;

  return (
    <main id="main-content">
      <header className="wrap flex items-center justify-between py-6">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)] shadow-[0_0_18px_rgba(255,201,0,0.7)]"
          />
          <span className="text-sm font-semibold tracking-tight">BillMeter</span>
          <span className="badge ml-2 hidden sm:inline-flex">by Meterline</span>
        </div>
        <a className="text-sm text-[var(--muted)] hover:text-[var(--paper)]" href="#method">
          How the math works
        </a>
      </header>

      <section className="wrap pb-4 pt-10 md:pt-16">
        <p className="eyebrow rise">Free · no login · about 30 seconds</p>
        <h1 className="display rise rise-1 mt-4">
          Find the cheaper version of <em>your LLM bill.</em>
        </h1>
        <p className="lede rise rise-2 mt-5">
          See what your workload really costs, which cheaper model does the same job, and what caching and batch
          pricing are worth.
        </p>
        <div className="rise rise-3 mt-7 flex flex-wrap items-center gap-3">
          <a className="btn btn-primary" href="#audit">
            Audit my workload
          </a>
          <a className="btn btn-ghost" href="#method">
            See the pricing behind it
          </a>
        </div>
        <p className="hint rise rise-4 mt-5">
          {MODELS.length} models across {providerCount} providers · prices read from official pages on{" "}
          {PRICES_CHECKED_ON}
        </p>
      </section>

      <section className="wrap mt-10 md:mt-14" aria-label="Workload audit">
        <Auditor />
      </section>

      <section className="wrap mt-20" aria-labelledby="proof-heading">
        <p className="eyebrow">Sample copy - not real customers</p>
        <h2 id="proof-heading" className="mt-3 text-xl font-semibold md:text-2xl">
          What the report is for, in the words of the people it is built for
        </h2>
        <p className="hint mt-2">
          BillMeter has no users yet. The two quotes below are written examples that show the shape of the problem,
          not testimonials, and they will stay labelled until real ones replace them.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <figure className="card p-6">
            <blockquote className="text-sm leading-relaxed text-[#d5d7de]">
              &ldquo;Our bill went from $400 to $1,300 in two months and I genuinely could not tell you which
              feature did it.&rdquo;
            </blockquote>
            <figcaption className="hint mt-4">Sample quote - written example, not a customer</figcaption>
          </figure>
          <figure className="card p-6">
            <blockquote className="text-sm leading-relaxed text-[#d5d7de]">
              &ldquo;I know a smaller model would probably do it. I do not know which one, and I do not have a week
              to find out.&rdquo;
            </blockquote>
            <figcaption className="hint mt-4">Sample quote - written example, not a customer</figcaption>
          </figure>
        </div>
      </section>

      <section id="method" className="wrap mt-20 border-t border-[var(--line)] pt-12">
        <h2 className="text-2xl font-semibold md:text-3xl">How the math works</h2>
        <p className="lede mt-3">
          Most teams pick a model at launch and never look again. Here is exactly what happens between your input
          and the number on the report.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="card p-6">
            <p className="eyebrow">1 · Price what you run</p>
            <p className="mt-2 text-sm text-[#d5d7de]">
              Each line is priced from the provider&apos;s own per-token rates, checked on {PRICES_CHECKED_ON} and
              committed in the repo. No markup, no averages.
            </p>
          </div>
          <div className="card p-6">
            <p className="eyebrow">2 · Apply the levers in order</p>
            <p className="mt-2 text-sm text-[#d5d7de]">
              Model, then caching, then batch, then routing. Each one is priced on what the previous one left, so
              the savings add up to the headline instead of being counted twice.
            </p>
          </div>
          <div className="card p-6">
            <p className="eyebrow">3 · Say no when there is nothing there</p>
            <p className="mt-2 text-sm text-[#d5d7de]">
              If you are already on the cheapest model that clears your quality bar, the report says so. A tool
              that always finds savings is a tool nobody trusts.
            </p>
          </div>
        </div>

        <div className="card mt-6 p-6">
          <h3 className="text-lg font-semibold">Providers covered</h3>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {PROVIDERS.map((provider) => (
              <li key={provider} className="flex items-baseline justify-between gap-6 border-b border-[var(--line)] pb-2 text-sm">
                <span>{PROVIDER_LABELS[provider]}</span>
                <span className="hint">{MODELS.filter((m) => m.provider === provider).length} models</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="wrap mt-20 border-t border-[var(--line)] pt-12" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-2xl font-semibold md:text-3xl">
          Questions people actually ask
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="card p-6">
            <h3 className="text-base font-semibold">Is my data stored?</h3>
            <p className="mt-2 text-sm text-[#d5d7de]">
              Only if you ask us to. The numbers you type stay in your browser and are priced there. The
              plain-English box is the one exception: that text goes to our server and to Google&apos;s Gemini model
              so it can be read, and it is not kept. If you leave an email to get the report, we store the address
              and the workload numbers behind the report, and a shared link never contains your email.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="text-base font-semibold">How accurate is this?</h3>
            <p className="mt-2 text-sm text-[#d5d7de]">
              The arithmetic is exact: list prices from each provider&apos;s own page, checked on{" "}
              {PRICES_CHECKED_ON}, applied per token and covered by tests. What it cannot know is your real traffic
              mix, your contract discount, or whether the cheaper model is good enough for your users. Treat the
              number as the size of the opportunity, not a quote.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="text-base font-semibold">Will a cheaper model actually be good enough?</h3>
            <p className="mt-2 text-sm text-[#d5d7de]">
              That is your call, and the tool keeps it that way: you set the quality bar per workload, and the
              recommendation never drops below it. Where a model is marked as clearing the bar for a task type, the
              reasoning is in MODEL_TIERS.md in the repo, with the sources and where judgment was used.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="text-base font-semibold">Does it cost anything, or need a card?</h3>
            <p className="mt-2 text-sm text-[#d5d7de]">
              No. No account, no card, no trial that turns into a subscription. The tool is free because it is the
              front door for Meterline&apos;s committed capacity, and the report says so in one line at the bottom
              instead of pretending otherwise.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="text-base font-semibold">What happens after I leave my email?</h3>
            <p className="mt-2 text-sm text-[#d5d7de]">
              You get one email with a link to your report, and that is it: no sequence, no newsletter. Right now
              the sending account is on a sandbox sender, so mail only reaches the address that owns it; the report
              link on screen always works either way.
            </p>
          </div>
        </div>
      </section>

      <footer className="wrap mt-20 border-t border-[var(--line)] py-10 text-sm text-[var(--muted)]">
        <p>
          BillMeter is a free tool built for Meterline, a fictional company created for this assignment. Prices
          were read from each provider&apos;s pricing page on {PRICES_CHECKED_ON}.
        </p>
      </footer>
    </main>
  );
}
