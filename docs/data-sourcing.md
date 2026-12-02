# Data sourcing

Where each kind of record comes from, what counts as evidence, and how it is kept true. The
validator in `src/lib/records.js` enforces the parts that can be checked mechanically; this
document is the rest.

## Bots (`data/bots/`), unchanged

- **Discovery:** weekly ingest from the public catalogues (grokbot.dev, bot.store), via
  `.github/workflows/refresh.yml`.
- **Evidence:** each listing is reconciled against its official x.ai page (`pnpm verify`).
  The creator's own wording is stored as `official.description` and quoted, never passed
  off as ours.
- **Our words:** `description` is written by us (`scripts/describe-bots.mjs`, or by hand).
  The validator rejects anything too close to the official text.

## Tools (`data/tools/`), new in December 2026

Tools are the dedicated products that do a job, compared beside the Grok Bots on job pages.
They are held to a stricter rule than bots, because a wrong price or feature on a buying
comparison costs the reader money.

### The rule: every fact comes from the vendor's own site, with its quote

Each fact is stored with three things:

- **`source`:** the vendor page it came from.
- **`quote`:** the vendor's exact words on that page that support it, 3–60 words.
- **`checkedAt`:** the date it was read.

Quotes are stored, never rendered. They exist so that anyone, or a script, can re-check
the fact against its page. What the page shows is our own short claim, linked to the
source.

**Never used as a source of facts:**
- Round-up articles, G2, Capterra or any review site (they are fine for discovering names).
- AI-generated summaries.
- Memory, ours or a model's.
- Inference. "HIPAA-compliant" appears only if the vendor says so.

**Not stored at all:** ratings, scores or "we tested". We read the sites; we do not use the
products. The validator rejects `rating`, `score`, `stars` and `reviewCount` keys.

### Pipeline

1. **Choose the searches** with DataForSEO keyword data (volume, difficulty, CPC). See
   `docs/high-value-content-plan.md`.
2. **Discover candidates.** Run the Google results (top 20, organic and paid) for each
   target search. Collect:
   - vendors whose own pages rank;
   - vendors running paid ads, who are actively selling to this searcher;
   - products named in the round-up articles that rank.

   Prefer products that turn up across several sources.
3. **Select.** A tool qualifies if:
   - it has a live product page;
   - it does this job directly, rather than as a minor feature of a platform;
   - it publishes enough to support at least 3 facts.
4. **Fetch the vendor's own pages:** product, pricing and the relevant industry page.
   Pages are fetched through DataForSEO's content parser (`on_page/content_parsing/live`,
   about $0.0015 a page). It renders JavaScript, and works from a cloud sandbox that blocks
   vendor sites.
5. **Extract** each fact with its exact quote from the fetched text. Pricing records the
   lowest published price, the model (flat, per seat, per minute, per call, usage or
   contact sales) and the free trial, or `contact-sales` with `from: null` when there is
   no public price.
6. **Verify mechanically.** Every quote must appear verbatim (ignoring case and spacing) in
   the fetched text of its source page. No match, no fact.
7. **Write our own words:** the tool `summary`, and the job's `fitReason`, which says why it
   fits and its honest limit.
8. **Publish through the validator.**
   - Each tool needs at least 3 facts, each with a source, quote and date.
   - An industry page needs its own intro and at least 3 tools whose vendors market to that
     industry, quoted.
   - Affiliate links are labelled and can never change a tool's rank.

### Keeping it true

- **`pnpm verify:tools`** (`scripts/verify-tools.mjs`) refetches every source page and
  checks each quote is still there.
  - **GONE:** the quote is no longer on the page. The vendor has changed its pricing or
    product, and the fact needs re-researching by a person. The script never rewrites a
    fact.
  - **`--write`** bumps `checkedAt` on quotes that are still present.
  - **`--older-than=60`** limits the run to evidence checked 60 or more days ago.
- **Cadence:** monthly is enough for features, and pricing changes more often than
  features do. Not yet in CI. Adding it to `refresh.yml` needs `DATAFORSEO_LOGIN` and
  `DATAFORSEO_PASSWORD` as repository secrets. In a Claude Code cloud session the proxy
  injects the credential, so placeholders work:
  `NODE_USE_ENV_PROXY=1 DATAFORSEO_LOGIN=proxy DATAFORSEO_PASSWORD=injected pnpm verify:tools`
  (the first variable makes Node's `fetch` use the proxy; without it every page reports
  as unreachable).
- **Corrections from vendors:** they come through `/report` like bot removals. Fix the
  record, with a new quote and source, within 48 hours.

### Costs

A job with about 10 tools takes roughly 40–80 page fetches, about $0.10. The search and
keyword research behind choosing a job is about $0.05–0.15. A full re-check of all tools
costs about $0.0015 per source page.

### Who does the research

The pilot's research (AI receptionist, its dental and medical pages, and AI SDR) was done
by Claude agents following this pipeline, with every quote verified by script before
commit. A person should still read each job's tools before publishing more: the script
proves a quote exists, not that our claim is a fair reading of it.

## Keyword and search data

DataForSEO, US market, through the Labs and SERP APIs. Pulls are dated in the docs that use
them (`docs/seo-research-2026-12.md`, `docs/high-value-content-plan.md`). Search Console is
the source for what the site itself ranks for.
