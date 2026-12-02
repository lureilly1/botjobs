#!/usr/bin/env node
/**
 * Does each listing's summary describe the same bot as the creator's own words?
 *
 *   pnpm check:consistency              keyword check, writes the report
 *   pnpm check:consistency --ci         same, exits 1 on mismatches not in the baseline
 *   pnpm check:consistency --llm        then asks Claude to judge what the keyword
 *                                       check flagged or could not read
 *   pnpm check:consistency --llm-all    asks Claude about every pair
 *   pnpm check:consistency --update-baseline
 *                                       accepts every current mismatch into the baseline
 *
 * WHY THIS EXISTS.
 *
 * A bot card shows two descriptions side by side: our summary, and "What the
 * creator says", quoted from the official x.ai page. The summary is written
 * once; the quote is re-fetched every week. When a creator repoints a share
 * link at a different bot, the quote changes and the summary does not — which
 * is how /jobs/ai-chief-of-staff came to put forward "Chief of Staff (Avid)"
 * with a summary about running your day and a creator quote about auditing
 * your other bots. Nothing else catches that: the validator only checks the
 * summary is not TOO close to the quote (records.js, MAX_DESCRIPTION_SIMILARITY).
 *
 * HOW.
 *
 * Summaries are deliberately written in different words from the quote, so the
 * overlap of two faithful descriptions is low to begin with. The keyword check
 * therefore only flags the near-zero end, plus a second, sharper signal: the
 * record's name sharing no word with the official title, which is what a
 * repointed share link looks like. Creator text that is mostly not English
 * cannot be compared by keywords and is counted as unchecked, not as fine.
 *
 * The optional Claude pass is a second opinion, never a writer: it clears
 * keyword flags it judges consistent and (with --llm-all) can add ones the
 * keywords missed. It needs ANTHROPIC_API_KEY, so CI runs without it.
 *
 * OUTPUT.
 *
 * data/consistency-report.json — every current mismatch (gitignored; it is a
 * run artefact). data/consistency-baseline.json — mismatches already looked at
 * and accepted, keyed by bot and a fingerprint of both texts, so an accepted
 * entry comes back as new the moment either text changes.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type Anthropic from '@anthropic-ai/sdk';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT_PATH = join(ROOT, 'data/consistency-report.json');
const BASELINE_PATH = join(ROOT, 'data/consistency-baseline.json');

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const option = (name: string) => argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');

const LLM_ALL = flag('llm-all');
const LLM = LLM_ALL || flag('llm');
const CI = flag('ci') || process.env.CI === 'true';
const UPDATE_BASELINE = flag('update-baseline');
const MODEL = option('model') ?? 'claude-haiku-5-5';

/* ------------------------------------------------------------- thresholds */

/**
 * Overlap coefficient (shared content words / the smaller set) between the
 * summary and the creator text, below which a pair is flagged.
 *
 * Tuned on the 408 described listings in December 2026. Faithful paraphrases
 * bottom out around 0.06–0.10 (credit-card-max 0.063, rutin 0.067, love
 * 0.077), so the bar sits below them. Every pair under it was a different
 * bot from the one described, apart from one paraphrase with no shared noun
 * (send-chad-money: "hand over cash" for "send you money"), now baselined.
 */
const MIN_OVERLAP = 0.05;

/**
 * Where the record's name shares no word with the official title — the shape
 * of a share link that now points at another bot — the bar rises to this.
 * Plenty of faithful listings sit below it, but almost none of them also have
 * a name that has nothing to do with the official title.
 */
const MIN_OVERLAP_NAME_MISMATCH = 0.25;

/* ------------------------------------------------------------- tokenising */

const STOPWORDS = new Set(
  `a an the and or but if then than so of to in on at by for from with without into onto over under about as is
  are was were be been being it its this that these those you your yours we our us i me my he she they them their
  his her not no nor do does did done can could will would should may might must shall just only also very more
  most less least any all each every some such own same other others which who whom whose what when where why how
  there here up down out off again once both few too one two bot bots grok before after while until through during
  per via don like get gets got make makes made use uses used using thing things way ways ai you're it's never
  anything everything something nothing first then`
    .split(/\s+/)
    .filter(Boolean)
);

/** Crude suffix stripping, so "audits" meets "auditing" and "replies" meets "reply". */
const stem = (w: string) =>
  w
    .replace(/ies$/, 'y')
    .replace(/(ing|ed|es|s|ers|er|ly)$/, '')
    .replace(/e$/, '');

function tokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/\.\.\.|…/g, ' ')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
      .map(stem)
      .filter((w) => w.length > 2)
  );
}

function overlap(a: Set<string>, b: Set<string>): { score: number; shared: string[] } {
  const shared = [...a].filter((w) => b.has(w));
  const smaller = Math.min(a.size, b.size);
  return { score: smaller ? shared.length / smaller : 0, shared };
}

/**
 * Creator text a keyword comparison cannot read: mostly non-Latin script, or a
 * Romance-language blurb (Spanish and Portuguese listings are common here).
 */
const ROMANCE = new Set('de que para los las com em uma um del por con sin seu sua não dos das una ao às pelo pela'.split(' '));
function isNotEnglish(text: string): boolean {
  const letters = text.replace(/[^\p{L}]/gu, '');
  const latin = letters.replace(/[^a-zA-ZÀ-ɏ]/g, '');
  if (letters.length && latin.length / letters.length < 0.6) return true;
  const words = text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  const romance = words.filter((w) => ROMANCE.has(w)).length;
  return words.length > 0 && romance / words.length > 0.08;
}

/* ------------------------------------------------------------------ data */

interface BotRecord {
  slug: string;
  name: string;
  description: string | null;
  linkStatus: string;
  official?: { title?: string; description?: string; fetchedAt?: string };
}

interface JobRecord {
  slug: string;
  publish: boolean;
  bots: Array<{ botSlug: string }>;
}

const readDir = <T>(dir: string): T[] =>
  readdirSync(join(ROOT, dir))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(ROOT, dir, f), 'utf8')) as T);

const bots = readDir<BotRecord>('data/bots');
const jobs = readDir<JobRecord>('data/jobs').filter((j) => j.publish);

const jobsByBot = new Map<string, string[]>();
for (const job of jobs)
  for (const { botSlug } of job.bots) jobsByBot.set(botSlug, [...(jobsByBot.get(botSlug) ?? []), job.slug]);

/** The official title without its " by <creator>" suffix. */
const bareTitle = (title = '') => title.replace(/\s+by\s+\S[^|]*$/i, '').trim();

/* ---------------------------------------------------------- the pairs */

type Method = 'keyword' | 'llm';

interface Pair {
  botSlug: string;
  name: string;
  jobs: string[];
  summary: string;
  creatorText: string;
  officialTitle: string;
  fingerprint: string;
  score: number;
  nameScore: number;
  shared: string[];
  readable: boolean;
  keywordFlag: boolean;
  reasons: string[];
  llm?: { consistent: boolean; reason: string };
}

const pairs: Pair[] = [];
for (const bot of bots) {
  // A listing with no summary, no quote, or a dead link shows nothing to compare.
  if (!bot.description || !bot.official?.description || bot.linkStatus === 'dead') continue;

  const officialTitle = bot.official.title ?? '';
  const creatorText = `${bareTitle(officialTitle)}. ${bot.official.description}`.trim();
  const readable = !isNotEnglish(bot.official.description);

  const { score, shared } = overlap(tokens(bot.description), tokens(creatorText));
  const nameTokens = tokens(bot.name);
  const titleTokens = tokens(bareTitle(officialTitle));
  // No title, or a name with no content words, is not evidence of anything.
  const nameScore = nameTokens.size && titleTokens.size ? overlap(nameTokens, titleTokens).score : 1;

  const reasons: string[] = [];
  if (readable && score < MIN_OVERLAP) reasons.push(`summary and creator text share almost no words (${score.toFixed(3)})`);
  if (readable && nameScore === 0 && score < MIN_OVERLAP_NAME_MISMATCH)
    reasons.push(`name "${bot.name}" shares no word with the official title "${officialTitle}"`);

  pairs.push({
    botSlug: bot.slug,
    name: bot.name,
    jobs: jobsByBot.get(bot.slug) ?? [],
    summary: bot.description,
    creatorText,
    officialTitle,
    fingerprint: createHash('sha256').update(`${bot.description}\n${creatorText}`).digest('hex').slice(0, 12),
    score: Number(score.toFixed(3)),
    nameScore: Number(nameScore.toFixed(3)),
    shared,
    readable,
    keywordFlag: reasons.length > 0,
    reasons,
  });
}

/* ------------------------------------------------------- the Claude pass */

const JUDGE_SYSTEM = `You check a directory of Grok Bots for listings whose two descriptions are about different bots.

Each item has our summary of a bot and the creator's own description (often cut off mid-sentence, and possibly
in another language). Our summary is deliberately worded differently, so different wording, a different level of
detail, or caveats the creator did not mention are all fine. Judge only this: could both texts describe the same bot?

Say "consistent": false only when they describe clearly different products or jobs (for example a scheduling
assistant versus a tool that audits other bots). When unsure, say true.

Reply with a JSON array only, one object per item, no prose:
[{"id": "<id>", "consistent": true|false, "reason": "<one short sentence>"}]`;

async function judge(toJudge: Pair[]): Promise<{ input: number; output: number }> {
  // The repo's shared client: it explains a missing key and identity-linked keys.
  const { makeClient, parseJsonArray, textOf, explainAuthError } = await import('./lib/llm.mjs');
  const client: Anthropic = makeClient();
  const usage = { input: 0, output: 0 };
  const BATCH = 10;

  for (let i = 0; i < toJudge.length; i += BATCH) {
    const batch = toJudge.slice(i, i + BATCH);
    const payload = batch.map((p) => ({ id: p.botSlug, our_summary: p.summary, creator_description: p.creatorText }));
    let response: Anthropic.Message;
    try {
      response = await client.messages.create({
        model: MODEL,
        max_tokens: 4000,
        // A yes/no judgement per pair, not a reasoning problem.
        output_config: { effort: 'low' },
        system: JUDGE_SYSTEM,
        messages: [{ role: 'user', content: JSON.stringify(payload, null, 2) }],
      });
    } catch (err) {
      const hint = explainAuthError(err);
      if (hint) {
        console.error(hint);
        process.exit(1);
      }
      console.error(`  ! batch ${i / BATCH + 1} failed: ${(err as Error).message} — keeping the keyword verdicts`);
      continue;
    }
    usage.input += response.usage.input_tokens;
    usage.output += response.usage.output_tokens;
    if (response.stop_reason === 'refusal') {
      console.error(`  ! batch ${i / BATCH + 1} was declined — keeping the keyword verdicts`);
      continue;
    }

    const rows = parseJsonArray(textOf(response)) as Array<{ id?: unknown; consistent?: unknown; reason?: unknown }> | null;
    if (!rows) {
      console.error(`  ! batch ${i / BATCH + 1}: unparseable response — keeping the keyword verdicts`);
      continue;
    }
    for (const row of rows) {
      const pair = batch.find((p) => p.botSlug === row.id);
      if (!pair || typeof row.consistent !== 'boolean') continue;
      pair.llm = { consistent: row.consistent, reason: String(row.reason ?? '') };
    }
  }
  return usage;
}

if (LLM) {
  // --llm: what the keywords flagged, plus what they could not read at all.
  const toJudge = LLM_ALL ? pairs : pairs.filter((p) => p.keywordFlag || !p.readable);
  console.log(`→ asking ${MODEL} about ${toJudge.length} pair${toJudge.length === 1 ? '' : 's'}`);
  const usage = await judge(toJudge);
  console.log(`  ${usage.input.toLocaleString()} tokens in · ${usage.output.toLocaleString()} out`);
}

/* ----------------------------------------------------------- the verdict */

const flagged = pairs.filter((p) => (p.llm ? !p.llm.consistent : p.keywordFlag));
const method = (p: Pair): Method => (p.llm ? 'llm' : 'keyword');

interface Mismatch {
  botId: string;
  name: string;
  jobs: string[];
  score: number;
  nameScore: number;
  method: Method;
  reasons: string[];
  summary: string;
  creatorText: string;
  fingerprint: string;
}

const mismatches: Mismatch[] = flagged
  .sort((a, b) => a.score - b.score || a.botSlug.localeCompare(b.botSlug))
  .map((p) => ({
    botId: p.botSlug,
    name: p.name,
    jobs: p.jobs,
    score: p.score,
    nameScore: p.nameScore,
    method: method(p),
    reasons: p.llm ? [`${MODEL}: ${p.llm.reason}`, ...p.reasons] : p.reasons,
    summary: p.summary,
    creatorText: p.creatorText,
    fingerprint: p.fingerprint,
  }));

interface BaselineEntry {
  botId: string;
  fingerprint: string;
  note: string;
}
const baseline: BaselineEntry[] = existsSync(BASELINE_PATH)
  ? (JSON.parse(readFileSync(BASELINE_PATH, 'utf8')).accepted ?? [])
  : [];
const accepted = new Set(baseline.map((b) => `${b.botId}:${b.fingerprint}`));
const isNew = (m: Mismatch) => !accepted.has(`${m.botId}:${m.fingerprint}`);
const fresh = mismatches.filter(isNew);

const unreadable = pairs.filter((p) => !p.readable && !p.llm).length;

writeFileSync(
  REPORT_PATH,
  JSON.stringify(
    {
      checked: pairs.length,
      // Not English, so the keyword check could not compare them. --llm reads them.
      uncheckedNotEnglish: unreadable,
      thresholds: { minOverlap: MIN_OVERLAP, minOverlapWhenNameMismatch: MIN_OVERLAP_NAME_MISMATCH },
      llm: LLM ? { model: MODEL, scope: LLM_ALL ? 'all' : 'flagged-and-unreadable' } : null,
      mismatches: mismatches.map((m) => ({ ...m, new: isNew(m) })),
    },
    null,
    2
  ) + '\n'
);

if (UPDATE_BASELINE) {
  const keep = new Map(baseline.map((b) => [`${b.botId}:${b.fingerprint}`, b]));
  const next = mismatches.map(
    (m) => keep.get(`${m.botId}:${m.fingerprint}`) ?? { botId: m.botId, fingerprint: m.fingerprint, note: 'TODO: why this is accepted' }
  );
  writeFileSync(BASELINE_PATH, JSON.stringify({ accepted: next }, null, 2) + '\n');
  console.log(`✓ baseline now holds ${next.length} accepted mismatch${next.length === 1 ? '' : 'es'}`);
}

console.log(
  `\n${pairs.length} listings checked · ${mismatches.length} mismatch${mismatches.length === 1 ? '' : 'es'}` +
    ` (${fresh.length} new) · ${unreadable} not in English, unchecked${LLM ? '' : ' (try --llm)'}`
);
for (const m of mismatches) {
  console.log(`\n${isNew(m) ? 'NEW ' : '    '}${m.botId}  score ${m.score}  ${m.jobs.length ? `on ${m.jobs.join(', ')}` : 'not on a job'}`);
  for (const r of m.reasons) console.log(`       ${r}`);
}
console.log(`\nReport: ${REPORT_PATH.replace(ROOT + '/', '')}`);

if (CI && fresh.length && !UPDATE_BASELINE) {
  console.error(
    `\n${fresh.length} new mismatch${fresh.length === 1 ? '' : 'es'}. Fix the summary (or the record, if the share link now` +
      ` points at a different bot), or accept it with --update-baseline and say why in its note.`
  );
  process.exit(1);
}
