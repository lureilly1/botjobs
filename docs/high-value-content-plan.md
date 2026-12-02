# Plan: targeting the high-value searches (December 2026)

Companion to [`monetisation-plan.md`](monetisation-plan.md). Data is DataForSEO, US, pulled
2 December 2026 (cost about $0.12). KD is keyword difficulty, 0–100; "easy" means KD ≤ 30.
CPC is what advertisers pay per click, a proxy for what a visitor is worth.

## What the searchers want

Every high-value search here is someone **choosing a tool**. The pages that rank are
"best X compared" round-ups and vendor pages. Nobody is ranking a list of Grok Bots, so a
Grok-only page does not answer the question. To rank, a page has to compare the actual
tools, with the Grok Bot templates as one option among them.

**These are winnable.** The top 10 includes small sites with little authority:
onelittleweb.com, aidevgen.org and opsjuice.com for "best ai receptionist"; fueler.io,
conversiongems.com and aiaxio.com for "ai sdr"; buzz4ai.com, poweredbyai.app and lite14.net
for "ai lead generation tools". Directories rank too (slashdot.org, aiagentstore.ai). A
focused, well-sourced comparison page can get onto page one.

**The catch:** every one of these results pages shows an AI overview, which takes some of
the clicks.

## The clusters, in priority order

| # | Cluster | Volume at KD ≤ 30 | CPC | Fit with the site today |
|---|---|---|---|---|
| 1 | AI receptionist | about 8,500 (15,100 minus brand navigation such as "ringcentral ai receptionist") | $40–165 | New job; an "After-Hours Receptionist" bot is already on file |
| 2 | AI SDR | 2,700 | $70–118 | New job; next to lead generation and account research |
| 3 | AI code review | about 4,000 (12,100 minus an 8,100 news spike) | $55–103 | Existing job, 4 bots |
| 4 | AI lead generation | 1,840 | $45–172 | Existing job, 8 bots |
| 5 | AI customer support agents | 1,580 | $130–218 | Existing job, 3 bots |
| – | AI meeting notes | 5,350, but led by brand searches (Read, Otter, Notion) | $13–20 | Skip for now: low value, brands own it |

### 1. AI receptionist: the biggest prize, and it splits by industry

| Keyword | Volume | KD | CPC |
|---|---|---|---|
| ai receptionist | 74,000 (about 5,400 before an August spike) | 33 | $44 |
| ai receptionist for small business(es) | 3,600 | 31 | $62 |
| best ai receptionist | 590 | 24 | $41 |
| best ai receptionist for small business | 320 | 39 | $92 |
| ai phone receptionist / ai voice receptionist | 260 each | 25 | $39–58 |
| ai dental receptionist, plus dentist and dental variants | 260 + 170 + 3 × 140 | 7–22 | $81–141 |
| ai receptionist for medical office | 170 | 6 | $166 |
| ai medical receptionist | 140 | 6 | $110 |
| ai receptionist for clinics | 140 | – | $148 |

The industry variants have very low difficulty and the highest click values on the list.
Each needs genuinely industry-specific content to avoid being a thin copy of the main page:
medical privacy rules (HIPAA) for medical and dental, emergency triage after hours,
integrations with practice-management systems.

### 2. AI SDR (sales development rep)

| Keyword | Volume | KD | CPC |
|---|---|---|---|
| ai sdr | 1,600 | 33 | $93 |
| ai sdr agent(s) | 320 + 320 | 30 | $106 |
| ai sdr tool(s) | 260 + 260 | 7 | $94 |
| ai sdr software | 260 | 12 | $39 |
| what is an ai sdr | 260 | 17 | $12 |
| best ai sdr tools / best ai sdr | 90 + 90 | 5–13 | $96–118 |
| ai sdr platform(s) | 70 + 70 | 0 | $74 |

### 3. AI code review

| Keyword | Volume | KD | CPC |
|---|---|---|---|
| ai powered code review tools | 1,000 | 19 | $103 |
| ai code review | 1,300 | 33 | $72 |
| ai code review tools | 590 | 29 | $59 |
| best ai code review tool(s) | 170 + 170 | 11–17 | $85 |
| github / gitlab ai code review | 110 + 110 | 5–18 | $34–41 |

### 4. AI lead generation

| Keyword | Volume | KD | CPC |
|---|---|---|---|
| ai lead generation | 1,600 | 34 | $45 |
| lead generation ai | 210 | 19 | $60 |
| ai lead generation software | 170 | 27 | $89 |
| ai agents for lead generation | 110 | 16 | $87 |
| best ai lead generation tools | 90 | 20 | $92 |
| ai b2b lead generation | 70 | 0 | $172 |

### 5. AI customer support agents

| Keyword | Volume | KD | CPC |
|---|---|---|---|
| ai customer support (and variants) | 880 | 42 | $106 |
| ai agents for customer support | 390 | 22 | $218 |
| customer support ai agent(s) | 140 | 15 | $132 |
| ai customer support agent(s) | 90 | 22–33 | $205 |

## What to build

### A new record type: tools

`data/tools/<slug>.json`, held to the same standard as bots:

- **Fields:** name, URL, what it does (our words), pricing as published, notable limits,
  integrations, which jobs it fits and why.
- **Every fact carries a source URL and a check date.** Pricing goes stale, so the weekly
  refresh should flag tools not checked in 60 days.
- **`affiliate: true|false`.** The validator must enforce that it never affects rank, and the
  page must disclose it where the link appears.
- **No invented ratings, no "we tested" unless we did.** The site's existing evidence
  language (references checked; not watched working) carries straight over.

### Job pages become "every way to get this job done"

- **Order:** dedicated tools compared first (a table: price from, best for, integrations,
  source), then "Or build it with a Grok Bot", then the candidates as today.
- **The architecture is ready.** The job page already reserves a slot for "a second
  framework lands as a sibling section".
- **Add a short FAQ** where the searches ask one ("what is an ai sdr", 260/mo).

### Industry pages: receptionist only, at first

- **URLs** like `/jobs/ai-receptionist/dental`, `/medical`, `/small-business`. A new URL
  pattern, so agree it and add it to `urls` in `src/config.ts`.
- **Only publish one** if it has industry-specific content and at least 3 tools that serve
  that industry. Otherwise it is a thin variant, and the validator should refuse it.

## Order of work

1. **Pilot, about 2 weeks:** an AI receptionist job with tools, the dental and medical
   industry pages, and an AI SDR job with tools. That's two new jobs with the highest value
   per visit and many low-difficulty variants.
2. **Upgrade existing jobs:** code review, lead generation, customer support.
3. **Measure 6–8 weeks after each ships** (Search Console non-brand impressions and
   positions for the target phrases, plus outbound clicks on tool links), then decide
   whether to roll out to the remaining jobs.
4. **Affiliate links come after rankings,** per the monetisation plan. Check which of the
   vendors run affiliate programmes while researching; don't assume.

## What it could bring

Rough, not a forecast:

- Ranking in the top 5 for half the easy volume across clusters 1–5 (about 18,600 a month),
  at about 5% click-through with AI overviews present: **roughly 450 visits a month.**
- **Each visit is worth a lot more than the Grok traffic.** These searchers are buying, and
  advertisers pay $40–200 a click for the same people.
- **This alone does not reach 1,000 a month.** It's the highest value per visit available,
  and the pilot shows whether a tools-comparison site can rank before more is spent on it.

## Decisions for the owner

1. **Listing non-Grok tools changes what the site says it is.** The tagline is "the
   independent directory of things you can get Grok Bot to do". This plan makes it "every
   way to get the job done, including Grok Bots". The job-first architecture was built for
   this, but it's a positioning call.
2. **Research needs open network access to vendor sites.** Pricing and features must be
   checked against the vendor's own pages; the cloud sandbox blocks most of them. Run the
   research from a session with web access, or allow the vendor hosts.
