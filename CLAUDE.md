# Bot Jobs — notes for Claude sessions

botjobs.dev: an independent directory of Grok Bots, organised by **job** (what you want
done), not by bot. Astro server output on Fly.io, records as JSON in `data/`. The README
covers deploy and the submission inbox; this file covers what a session needs to work here
without re-learning it.

## Commands

```sh
pnpm install                  # also sets core.hooksPath to .githooks (validates data/ on commit)
pnpm dev                      # http://localhost:4321
pnpm validate                 # record rules (src/lib/records.js) — the publication gate
pnpm check                    # astro check (types)
pnpm build && pnpm check:seo  # SEO invariants against the built server: sitemap, noindex, canonicals, breadcrumbs, redirects
pnpm check:consistency        # summary vs creator quote per listing; --llm for a Claude second opinion
```

CI (`.github/workflows/validate.yml`) runs those five on every PR and push (consistency
blocks PRs only; accepted cases are in `data/consistency-baseline.json`). **A push to
`main` deploys production** (Fly), and only CI deploys. Run all five before pushing.

`refresh.yml` runs every Monday and commits `chore: weekly refresh` straight to `main`
(ingest from grokbot.dev and bot.store, then re-verify against x.ai). Expect `main` to have
moved; rebase or merge rather than force-push.

Job pages' `datePublished` comes from `publishedAt` on the job record, filled from git
history by `pnpm dates:jobs --write` (the weekly refresh does it for new jobs). Never
derive a page date from the build clock.

Scripts that call Claude (`pnpm describe`, `scripts/map-jobs.mjs`, `check:consistency --llm`) need `ANTHROPIC_API_KEY`
in `.env`. Their output is a diff for a person to review, never a direct publish.

## Rules the code already enforces — read before changing them

Every one of these has a long comment at its definition explaining why. Read it first.

- **Job-first URLs.** `/jobs/<role>`, no framework in the path. All URLs are built in
  `urls` in `src/config.ts`. The string `grok-bot` appears only in `src/config.ts`
  (`PATH_SEGMENT`) and `src/lib/redirects.ts`.
- **Moving a URL means adding a 301 to `src/lib/redirects.ts` in the same change.**
  `check:seo` verifies redirects.
- **Voice** is defined in `src/config.ts`: a dry recruitment-desk metaphor (jobs are
  filled or open, bots are put forward). Evidence claims stay literal: never imply a bot
  was tested when it was not.
- **Never reuse a source directory's description.** Ingest leaves `description: null`, and
  the validator rejects copies. Descriptions are written by `scripts/describe-bots.mjs`.
- **Indexing policy** is in `src/lib/data.ts` (`isBotIndexable`, `MIN_JOBS_FOR_BOT_INDEX`,
  `isCategoryIndexable`). The sitemap derives from the same predicates, so indexable and
  in-sitemap never disagree.
- **Open jobs** (no bots) must have a hand-written intro (`introCurated: true`) plus
  `openReason` and `wouldNeed`. A filled job's intro must not claim that nothing exists.
- **Tools** (`data/tools/`, `validateTool`): dedicated products listed beside the bots.
  Every fact carries the vendor's own words (`quote`), its page (`source`) and
  `checkedAt`. Never take a fact from a round-up or review site, never add ratings, and
  never let `affiliate` change rank. The pipeline is in
  [`docs/data-sourcing.md`](docs/data-sourcing.md). Re-check quotes with
  `NODE_USE_ENV_PROXY=1 DATAFORSEO_LOGIN=proxy DATAFORSEO_PASSWORD=injected pnpm verify:tools`.
- **Industry pages** (`segments` on a job, `/jobs/<job>/<industry>`) need their own
  intro and at least 3 tools whose vendors market to that industry, quoted.
- **Job titles are role nouns.** An optional `searchTerm` carries the phrase people
  actually search ("AI code review") and is used in the title tag, H1 and description of
  filled jobs. Set it only from measured volume, not by guess.

## SEO state (December 2026)

Full numbers and sources: [`docs/seo-research-2026-12.md`](docs/seo-research-2026-12.md).

- **Search Console** property `https://botjobs.dev/`: about 690 impressions and 17 clicks
  from Sep to Nov 2026, almost all for "grok bot jobs" and "grok bot careers". Those are
  people looking for jobs at xAI, not users, so the brand name pulls the wrong searches.
- **Demand is real.** "grok bot" went from about 100 to 673,000 US searches a month
  between July and October 2026. Most of it is about the product itself (pricing,
  download, "what is", "vs"). Directory-shaped queries are small: "grok bot templates"
  590, "grok bot use cases" 320, "grok bot directory" 70.
- **No Grok Bot directory earns search traffic yet.** The leader, grokbot.dev, gets about
  525 visits a month. Results for list-type queries are YouTube, Reddit, X and blog posts.
- **Platform hype decays.** OpenClaw fell 94% from its peak in 8 months, and its official
  hub took most of the directory traffic. Keep the job-first architecture: a job outlives
  the platform.
- **What we changed in December 2026:** bot pages placed on at least one job now index (the
  sitemap went from 37 to 149 URLs); 12 jobs got a `searchTerm`; the `/grok-bot` hub
  title now targets use cases, ideas and templates.
- **Next, not yet done:**
  - Comparison pages ("grok bot vs claude" 720/mo, "grok bot alternatives" 390, "grok bot
    vs muse" 1,300, all KD 0–1). They need verified product facts, so source them.
  - Second-framework sections on job pages (Claude skills, n8n templates) as a hedge.
  - Descriptions for the ~1,900 undescribed bots, so more of them can be placed on jobs.
- **Suggested kill criterion** (proposed in December 2026, not yet agreed): if non-brand
  impressions are not clearly growing 8–10 weeks after these changes ship, stop or pivot.

## SEO tooling in cloud sessions

- **Use DataForSEO directly, not OpenSEO** (owner's preference). In Claude Code cloud
  sessions the environment's proxy injects the API credential for `api.dataforseo.com`.
  Send any placeholder Basic auth (`-u proxy:injected`) and the proxy replaces it. Check
  the balance first, free: `GET https://api.dataforseo.com/v3/appendix/user_data`.
- Useful endpoints (US = `location_code 2840`, `language_code en`):
  `dataforseo_labs/google/keyword_overview/live` (volume, KD, intent, monthly trend),
  `dataforseo_labs/google/keyword_suggestions/live` (long tail),
  `dataforseo_labs/google/domain_rank_overview/live` (a domain's traffic estimate),
  `dataforseo_labs/google/ranked_keywords/live` (what earns a domain its traffic),
  `serp/google/organic/live/advanced` (who ranks). The research in `docs/` cost under $1.
- botjobs.dev and most third-party sites are not reachable from the cloud sandbox network.
  To check rendered output, build and run locally:
  `PORT=4398 HOST=127.0.0.1 node dist/server/entry.mjs`.
