#!/usr/bin/env node
/**
 * Re-check every tool fact against the vendor page it was taken from.
 *
 * Each price, feature and industry claim in data/tools/ carries the vendor's
 * own words (`quote`) and the page they were on (`source`). This fetches each
 * source page and checks the quote is still there. A quote that has gone means
 * the fact may no longer be true: the vendor changed its pricing, renamed a
 * plan, or dropped a feature. Those are reported for a person to re-research;
 * nothing is rewritten automatically.
 *
 * Pages are fetched through DataForSEO's content parser rather than directly,
 * because it renders JavaScript and works from sandboxes that block vendor
 * sites. About $0.0015 a page. See docs/data-sourcing.md.
 *
 *   node scripts/verify-tools.mjs                  check everything
 *   node scripts/verify-tools.mjs --older-than=60  only evidence last checked 60+ days ago
 *   node scripts/verify-tools.mjs --write          also bump checkedAt on quotes still found
 *
 * Needs DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD. In a Claude Code cloud
 * session the proxy injects the real credential, so any placeholder works:
 *   NODE_USE_ENV_PROXY=1 DATAFORSEO_LOGIN=proxy DATAFORSEO_PASSWORD=injected node scripts/verify-tools.mjs
 *
 * NODE_USE_ENV_PROXY=1 makes Node's built-in fetch use the sandbox proxy; without it
 * every fetch fails as "fetch failed", which reads as every page being unreachable.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS_DIR = join(ROOT, 'data', 'tools');
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  })
);
const WRITE = Boolean(args.write);
const OLDER_THAN = args['older-than'] ? Number(args['older-than']) : 0;
const TODAY = new Date().toISOString().slice(0, 10);

const red = (s) => `\x1b[31m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;

const login = process.env.DATAFORSEO_LOGIN;
const password = process.env.DATAFORSEO_PASSWORD;
if (!login || !password) {
  console.error('Set DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD (placeholders work in a cloud session; see the header).');
  process.exit(2);
}
const AUTH = `Basic ${Buffer.from(`${login}:${password}`).toString('base64')}`;

/** The same normalisation the research step used: case, spacing, curly quotes and dashes. */
const norm = (s) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

function collectText(node, out) {
  if (Array.isArray(node)) node.forEach((n) => collectText(n, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'text' && typeof v === 'string') out.push(v);
      else collectText(v, out);
    }
  }
  return out;
}

async function fetchPage(url) {
  const res = await fetch('https://api.dataforseo.com/v3/on_page/content_parsing/live', {
    method: 'POST',
    headers: { authorization: AUTH, 'content-type': 'application/json' },
    body: JSON.stringify([{ url, enable_javascript: true }]),
  });
  const data = await res.json().catch(() => ({}));
  const task = data.tasks?.[0];
  if (data.status_code !== 20000 || task?.status_code !== 20000)
    throw new Error(`${task?.status_code ?? data.status_code ?? res.status} ${task?.status_message ?? data.status_message ?? ''}`);
  const item = task.result?.[0]?.items?.[0];
  if (!item) throw new Error(`no content (crawl status ${JSON.stringify(task.result?.[0]?.crawl_status)})`);
  return norm(collectText(item.page_content ?? {}, []).join(' '));
}

const daysSince = (iso) => (Date.parse(TODAY) - Date.parse(iso)) / 86_400_000;

const files = (await readdir(TOOLS_DIR).catch(() => [])).filter((f) => f.endsWith('.json'));
const tools = await Promise.all(
  files.map(async (f) => ({ file: f, record: JSON.parse(await readFile(join(TOOLS_DIR, f), 'utf8')) }))
);

/** Every piece of evidence, with a way to write its date back. */
const evidence = tools.flatMap(({ file, record }) =>
  [
    ['pricing', record.pricing],
    ...(record.facts ?? []).map((f, i) => [`facts[${i}]`, f]),
    ...(record.industries ?? []).map((f, i) => [`industries[${i}]`, f]),
  ]
    .filter(([, ev]) => ev && daysSince(ev.checkedAt) >= OLDER_THAN)
    .map(([where, ev]) => ({ file, where, ev }))
);

const urls = [...new Set(evidence.map((e) => e.ev.source))];
console.log(dim(`${evidence.length} facts across ${urls.length} pages in ${tools.length} tools`));

const pages = new Map();
for (const url of urls) {
  try {
    pages.set(url, await fetchPage(url));
  } catch (err) {
    pages.set(url, err);
  }
}

let missing = 0;
for (const { file, where, ev } of evidence) {
  const page = pages.get(ev.source);
  if (page instanceof Error) {
    missing++;
    console.log(`${red('UNREACHABLE')} ${file} ${where}: ${ev.source} (${page.message})`);
  } else if (!page.includes(norm(ev.quote))) {
    missing++;
    console.log(`${red('GONE')}        ${file} ${where}: "${ev.quote.slice(0, 70)}…" no longer on ${ev.source}`);
  } else if (WRITE) {
    ev.checkedAt = TODAY;
  }
}

if (WRITE) {
  for (const { file, record } of tools) await writeFile(join(TOOLS_DIR, file), JSON.stringify(record, null, 2) + '\n');
}

console.log(missing ? red(`${missing} fact(s) need re-checking by a person`) : green('✓ every quote is still on its page'));
process.exit(missing ? 1 : 0);
