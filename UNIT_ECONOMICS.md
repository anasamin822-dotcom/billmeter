# Unit economics

Meterline sells committed capacity at 20% off list, so a converted customer is a
committed contract, not a subscriber to this tool. The tool's job is to be the
cheapest way to start one.

## What a customer is worth

Assumptions, stated so they can be argued with:

- **Contract:** $1,000 a month of usage at list, as a 12-month committed capacity
  agreement at 20% off: **$9,600 of revenue a year**.
- **Cost to serve:** inference costs about 60% of list. At 80% revenue and 60%
  cost, gross margin is **20% of list, $200 a month, $2,400 a year**.
- **Life:** contracts renew or lapse at twelve months, so assume 1.8 years: one
  renewal for most accounts, **about $4,300 of lifetime gross profit**.

**A converted customer is worth roughly $4,300 of gross profit**, and every
channel below has to produce one for less.

## What a report costs

The engine runs in the browser: zero. A report costs a page view, one Postgres
insert when shared, and an email when someone asks for the link. The only metered
thing is the plain-English box, about $0.004 per read, capped at $5 a day.
Hosting, database and mail are on free tiers. So cash cost per report is close to
zero and the real cost is human time in the first channel.

## CAC by channel

| Channel | Cash cost | Time cost | Customers per 100 audits | CAC |
| --- | --- | --- | --- | --- |
| 50 hand-made audits (founder time) | $0 | ~9 hours at $100/h = $900 | ~1 | ~$900 |
| Reddit / Discord / X posts with a real audit inside | $0 | ~4 hours per post | ~1 per two posts | ~$400 |
| Show HN | $0 | ~3 hours including comments | 1-2 | ~$200 |
| Newsletter mention (earned) | $0 | ~2 hours | 1-3 | ~$100 |
| Meterline statement link | $0 | already being sent | ~0.1 per 100 statements | ~$0 |

The first channel is expensive on purpose: fifty hand-made audits are how the
report gets sharp enough for the rest to work. The last is the only one that scales
for free.

## Conversion rates needed

From the $4,300 lifetime value, assuming about $2 of time and infrastructure per
report:

- 1 customer per 500 reports breaks even on a $1,000 CAC.
- The funnel I am planning for: **25% of reports get shared or emailed, 33% of
  those leave an email, 30% of leads book a call, 30% of calls close.** That is
  2.5% of reports becoming customers, twelve times better than break-even.
- Watch the weakest link, not the product of them. Below 10% report-to-lead the
  report is not convincing and no amount of traffic helps.

## What has to be true for $1M ARR in 18 months

$1M of committed revenue at $9,600 a customer is **105 customers**.

- 105 customers at a 30% close rate is **350 calls**.
- 350 calls at 30% of leads booking is **1,170 leads**.
- 1,170 leads at 25% of reports leaving an email is **4,700 reports**.
- Over 18 months that is **about 8 reports a day**, which at a 3% visitor-to-report
  rate is **270 visitors a day**.

Three things have to hold, and only one is about the product:

1. **270 visitors a day, sustained, for eighteen months.** That is the whole
   problem: roughly one good HN day a month plus steady community presence, or the
   statement channel working at low volume.
2. **The share rate holds at 25%.** A report that does not travel cannot produce a
   lead.
3. **Margin holds at 20%.** At 65% cost to serve, gross profit drops to 15% and
   every CAC above $700 stops paying back inside two years.

If one of those is wrong by a third the plan works at roughly half the size. If
the share rate and traffic are both wrong by a third, it does not, and the honest
move is a tool that generates fifty conversations a year rather than a pretend
growth engine.
