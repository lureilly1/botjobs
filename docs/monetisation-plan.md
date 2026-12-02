# Monetisation plan (December 2026)

A plan, not a commitment. It depends on traffic the site does not have yet: about 0
non-brand organic visits a month as of December 2026. See
[`seo-research-2026-12.md`](seo-research-2026-12.md) for the numbers behind it.

## The constraint: content comes before money

At these traffic levels, any revenue stream is small. Getting to about 1,000 organic visits
a month is the real problem, and the current content is not shaped for it:

- **There is little of it.** 25 job pages and 113 indexable bot pages. The directories that
  earn traffic have thousands of ranking pages (aiagentsdirectory.com: about 1,950 ranking
  keywords for about 4,800 visits a month).
- **It answers a question almost nobody searches.** "Which Grok Bot does X" has almost no
  volume: every "grok bot for …" variant we checked came back at 0.
- **The `searchTerm` titles point at a mismatched intent.** "AI code review", "AI travel
  planner" and "AI lead generation" have real volume, but their results pages are SaaS
  tool round-ups ("Top 8 automated code review tools"). A page of four Grok Bots doesn't
  match that, and it won't rank well unless it also covers the tools people are comparing.
- **Bot pages are thin:** about 240 words, much of it the shared evidence and removal
  boilerplate.
- **The Grok demand is about the product:** pricing (5,400/mo), "what is" (4,400),
  download (3,600), cost (2,400), "vs" comparisons, alternatives, templates. That is guide
  content, not directory content.

The quality is not the problem. Job intros and fit reasons are specific, honest and well
written. The problem is shape and quantity.

**The content move that also unlocks revenue: make job pages cross-platform.** Each job page
lists the Grok Bots *and* the dedicated tools for that job (and later Claude skills or n8n
templates). That matches what the results pages for "ai code review", "ai lead generation"
and "ai travel planner" actually show. It hedges against Grok Bot hype fading (OpenClaw fell
94% from its peak in eight months). And it creates the affiliate inventory below. Test it on
four high-value jobs before doing all 25.

## Why these jobs: what advertisers pay per click (DataForSEO, US)

| Query | CPC |
|---|---|
| ai customer support agent | $204 |
| ai sdr | $93 |
| ai code review | $72 |
| ai lead generation | $45 |
| ai receptionist | $44 |
| best ai agents | $27 |

The value is in sending a few qualified visitors to tools, not in showing pages to many.

## Not doing

- **Display ads.** The networks want 10k+ visits a month and pay about $10–30 per 1,000
  views. They would also break the site's zero-JavaScript, no-tracking design
  (`src/lib/analytics.ts`).
- **Paywalls, or paid rank.** Anything a sponsor pays for must never change a ranking.
  Enforce that in `src/lib/records.js`, the same way the other rules are enforced.

## Phase 1: now until the February 2027 checkpoint (building assets, no revenue)

1. **Weekly email:** "New bots this week, and the jobs nobody has filled." The Monday
   refresh already produces the material. An owned audience is the hedge against both
   Google and the platform.
2. **"Claim your listing" for bot creators:** free, and it builds the builder contact list
   that phases 2 and 3 need.
3. **Watch install clicks** (`/go/` redirect, `bot_install_click`). It's the number every
   later stream depends on.
4. **Cross-platform test on four jobs:** customer support, lead generation, code review,
   meeting notes. Also consider an AI receptionist job (about 5,400/mo outside its August
   spike, $44 CPC).

## Phase 2: once organic traffic reaches about 1,000–3,000 visits a month

5. **Affiliate links** in the tools section of the cross-platform job pages, labelled. Many
   SaaS programmes pay 20–30% recurring.
6. **One "promoted candidate" slot per job page,** sold to bot creators. Labelled, outside
   the ranked list, never affecting rank. Start at about $29–99 a month.

## Phase 3: at 5,000+ visits a month and 1,000+ subscribers

7. **Newsletter sponsorships** from AI tool vendors.
8. **Commission a bot:** paid job posts routed to builders who claimed their listings, for
   a finder's fee. This is the most defensible stream and the best fit for the job-board
   idea, but it needs both sides in place first.

## What it could earn

These are assumptions, not forecasts. At about 5,000 visits a month:

- **Affiliate:** about $300/mo (3% of visitors click through on commercial pages, 2% of
  those convert, about $100 commission each).
- **Promoted slots:** about $500/mo (10 × $49).
- **Newsletter sponsorship:** about $400–800/mo.

That's roughly **$1,000–2,000 a month**: side-project income. More needs traffic well beyond
any Grok Bot directory today; the leader, grokbot.dev, gets about 525 visits a month.

## Checkpoint

Around February 2027, 8–10 weeks after the December SEO changes shipped, look at non-brand
impressions in Search Console (exclude queries containing "jobs" or "careers"). If they're
clearly growing, start phase 2 on the four cross-platform job pages. If not, the email list
and the creator contacts are what carry over to whatever comes next.
