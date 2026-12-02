#!/usr/bin/env node
/**
 * Fills `publishedAt` on job records from git history.
 *
 *   node scripts/backfill-job-dates.mjs          # dry run: prints what it would set
 *   node scripts/backfill-job-dates.mjs --write  # writes the missing ones
 *
 * WHY GIT, AND WHY STORED.
 *
 * A job record carries no date of its own, and the only honest answer to "when
 * was this page first published" is the commit that first put it on main with
 * `publish: true` — a push to main is a deploy (see CLAUDE.md). Nothing else in
 * the data says it: a bot's `firstSeenAt` is when a catalogue listed the bot,
 * not when we wrote a job page about it.
 *
 * It is computed here and stored in the record rather than read from git at
 * build time, because the build cannot see git: the Docker image excludes
 * `.git`, and CI checks out a single commit. A date derived at build time would
 * silently become the build date, which is exactly the thing that must never
 * be published as one.
 *
 * Rules:
 *  - Never overwrites a `publishedAt` that is already set. Once published, the
 *    date is a fact; a later rename or edit does not change it.
 *  - Follows renames (`git log --follow`), so a job that moved URL keeps its
 *    original date. The 301 in redirects.ts carries the page across too.
 *  - Uses the committer date: on this repo's squash-merged history that is the
 *    moment it landed on main, which is the moment it deployed.
 *  - A job with no committed `publish: true` version (new, uncommitted, or
 *    still a draft) is left without a date. The page then omits the property
 *    rather than guessing. The weekly refresh runs this with --write, so a new
 *    job picks its date up the Monday after it merges.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const JOBS_DIR = 'data/jobs';
const write = process.argv.includes('--write');

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
  console.error('This is a shallow clone, so first-commit dates would be wrong. Fetch full history (fetch-depth: 0).');
  process.exit(1);
}

/**
 * When job pages first existed: the commit that added the job page route
 * (`jobs/[slug].astro` under src/pages, wherever it lived at the time).
 */
const routeAdded = (() => {
  const log = git('log', '--diff-filter=A', '--name-only', '--format=@@%cs', '--', 'src/pages');
  let date = null;
  let found = null;
  for (const line of log.split('\n')) {
    if (line.startsWith('@@')) date = line.slice(2);
    else if (/(^|\/)jobs\/\[slug\]\.astro$/.test(line.trim())) found = date; // newest first, so keep the last match
  }
  if (!found) throw new Error('could not find the commit that added the job page route');
  return found;
})();

/** The committer date (YYYY-MM-DD) of the first commit where this job was published. */
function firstPublished(file) {
  // One line per commit, followed by the path the file had in that commit (it
  // differs before a rename). Newest first: `--reverse` cannot be combined
  // with `--follow` (git stops following at the rename), so reverse here.
  const log = git('log', '--follow', '--name-only', '--format=@@%H %cs', '--', file);
  const commits = [];
  for (const line of log.split('\n')) {
    if (line.startsWith('@@')) {
      const [sha, date] = line.slice(2).split(' ');
      commits.push({ sha, date, path: null });
    } else if (line.trim() && commits.length && !commits.at(-1).path) {
      commits.at(-1).path = line.trim();
    }
  }
  for (const { sha, date, path } of commits.reverse()) {
    if (!path) continue;
    let record;
    try {
      record = JSON.parse(git('show', `${sha}:${path}`));
    } catch {
      continue; // deleted in this commit, or not valid JSON at that point
    }
    // A record committed before the job page route existed was not a page
    // anyone could visit yet (the schema commit shipped two example jobs).
    if (record.publish === true) return date < routeAdded ? routeAdded : date;
  }
  return null;
}

let changed = 0;
for (const name of readdirSync(JOBS_DIR).filter((f) => f.endsWith('.json')).sort()) {
  const file = join(JOBS_DIR, name);
  const raw = readFileSync(file, 'utf8');
  const job = JSON.parse(raw);
  if (job.publishedAt) continue;

  const date = firstPublished(file);
  if (!date) {
    console.log(`${job.slug}: no committed published version yet, left without a date`);
    continue;
  }
  console.log(`${job.slug}: publishedAt ${date}`);
  changed++;
  if (!write) continue;

  // Insert after `publish` so the two read together, keeping the rest of the
  // record's key order (and therefore the diff) as it was.
  const out = {};
  for (const [k, v] of Object.entries(job)) {
    out[k] = v;
    if (k === 'publish') out.publishedAt = date;
  }
  if (!('publishedAt' in out)) out.publishedAt = date;
  writeFileSync(file, JSON.stringify(out, null, 2) + (raw.endsWith('\n') ? '\n' : ''));
}

console.log(`\n${changed} job${changed === 1 ? '' : 's'} ${write ? 'updated' : 'would be updated (dry run; pass --write)'}.`);
