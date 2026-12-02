# SEO research, 2 December 2026

Run to answer one question: does botjobs.dev have a market, or should it pivot? Search
volumes, difficulty and traffic estimates are from DataForSEO, US market (`location_code
2840`), as of 2 December 2026; total cost was under $1. KD is DataForSEO's keyword
difficulty, 0–100. "Traffic" is DataForSEO's estimated monthly organic visits (etv).

## Search Console, botjobs.dev, 29 Aug – 29 Nov 2026

About 690 impressions and 17 clicks. Every query with more than 10 impressions:

| Query | Page | Impressions | Clicks | Avg. position |
|---|---|---|---|---|
| grok bot jobs | / | 86 | 8 | 5.8 |
| grok bot careers | / | 60 | 0 | 5.8 |
| grokbot jobs | / | 32 | 1 | 5.8 |

Everything else was 10 impressions or fewer (job pages at positions 8–68). The top queries
are most likely people looking for jobs at xAI: a name-driven mismatch that no on-page
change will convert.

## Demand: the framework

| Month | "grok bot" | "openclaw" (for comparison) | "claude skills" |
|---|---|---|---|
| Jan 2026 | 320 | 74,000 | 60,500 |
| Feb–Mar 2026 | 140–210 | 1,000,000 | 60,500–90,500 |
| Jul 2026 | 110 | 90,500 | 27,100 |
| Aug 2026 | 301,000 | 74,000 | 22,200 |
| Sep 2026 | 368,000 | 74,000 | 18,100 |
| Oct 2026 | 673,000 | 60,500 | 27,100 |

Grok Bot launched around August 2026 and is still climbing. OpenClaw is the precedent: it
peaked at 1M a month and fell 94% in eight months, and its official hub (clawhub.ai, about
10,000 visits a month, mostly navigational) took most of the directory traffic.

## Grok Bot queries (monthly searches)

| Keyword | Volume | KD |
|---|---|---|
| grok bot pricing | 5,400 | 14 |
| what is grok bot | 4,400 | – |
| grok bot download | 3,600 | 51 |
| grok bot cost | 2,400 | 13 |
| grok bot marketplace | 1,300 | 13 |
| grok bot vs muse | 1,300 | 1 |
| grok agent | 1,300 | 24 |
| grok bot vs claude | 720 | 0 |
| grok bot templates | 590 | 15 |
| grok bot alternatives | 390 | 0 |
| grok bot use cases | 320 | 33 |
| grok bot directory | 70 (480 in Aug) | – |
| best grok bots, grok bots list, grok bot store | ≈0 | – |

Who ranks (top 10):

- **"grok bot directory":** x.ai/bot/marketplace, grok-bot.directory, a GitHub repo,
  Reddit, X.
- **"grok bot templates":** X posts, grokbottemplates.dev, agentlocker.ai, Facebook.
- **"grok bot use cases":** zapier.com, Medium, mindstudio.ai, YouTube, Reddit.
- **"best grok bots" and "grok bot ideas":** YouTube, Facebook, blog listicles.

## Job-shaped queries (used for `searchTerm`)

| Job | Best phrase | Volume | KD |
|---|---|---|---|
| study-help | ai study tool / ai study | 5,400 / 18,100 | 33 / 43 |
| travel-planning | ai travel planner | 2,400 | 36 |
| crm-hygiene (open) | ai crm | 2,400 | 34 |
| lead-generation | ai lead generation | 1,600 | 34 |
| code-review | ai code review | 1,300 | 33 |
| meeting-notes | ai meeting notes | 1,000 | 50 |
| customer-support | ai customer support | 880 | 42 |
| second-brain | second brain ai / ai second brain | 720 / 590 | 20 |
| ai-chief-of-staff | ai chief of staff (already the title) | 480 | 0 |
| content-writing | ai content writing | 320 | 30 |
| apartment-search | ai apartment finder | 260 | 34 |
| prototype-building | ai prototype | 210 | 12 |
| deal-hunting | ai deal finder | 110 | 2 |
| home-automation | ai home automation | 90 | 23 |
| ai-news-monitoring, account-research, bug-reproduction, competitor-monitoring, daily-briefing, expense-management, inbox-management, market-tracking, security-questionnaires, seo-auditing, x-monitoring | no variant above 90 | – | – |

These phrases are commercial and SaaS vendors compete for them. Their results pages have
not been checked yet. Broader terms for reference: "ai agent for business" 3,600 (KD 9),
"best ai agents" 2,900 (KD 30), "ai agent directory" 140, "ai agents list" 140.

## Competing directories (estimated monthly organic visits, US)

| Site | Traffic | Ranking keywords | Notes |
|---|---|---|---|
| theresanaiforthat.com | 111,574 | 39,410 | Tool pages ranking for tool names |
| toolify.ai | 36,064 | 51,365 | Same model |
| n8n.io | 34,525 | 17,681 | Includes its workflow template library |
| clawhub.ai | 10,154 | 158 | Official OpenClaw hub; navigational |
| futuretools.io | 9,370 | 2,570 | |
| aiagentsdirectory.com | 4,782 | 1,953 | Top pages rank for product names ("where is this place") |
| mcp.so | 3,964 | 2,225 | |
| aiagentslist.com | 2,247 | 1,347 | |
| skillsmp.com | 2,091 | 176 | |
| glama.ai / pulsemcp.com / smithery.ai | ≈1,800–1,950 each | ≈1,100–2,250 | |
| grokbot.dev | 525 | 38 | Almost all from #24 for "grokbot" |
| readmultiplex.com | 52 | 70 | |
| botdirectory.ai, bot.store, grokbotlist.com, grokbotsdirectory.com, squad.so, grok-bot.directory | 0–5 | | |
| botjobs.dev | 0 | 0 | |

Every directory with real traffic earns it from a long tail of individual listing pages.
Generic directory queries are small, so none of them lives on directory searches.

## Conclusions

1. The niche is not dead. It is about four months old and growing, and no directory has
   won it. The site was not aimed at what people search.
2. Index the bot pages (done: placed bots now index), target the phrases people use
   (done: `searchTerm`, hub title), then write comparison and use-case content for
   low-KD queries (not done: needs verified product facts).
3. Hedge against platform decay by keeping jobs cross-platform.
