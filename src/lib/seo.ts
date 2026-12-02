import { SITE, FRAMEWORK, urls } from '@/config';
import { jobDates, type Job, type Bot } from '@/lib/data';

const abs = (path: string) => new URL(path, SITE.url).href;

/**
 * A BreadcrumbList.
 *
 * `path` is REQUIRED, and that is the whole point of this signature. It used to
 * be optional, so a crumb could be passed as a bare label and silently emit a
 * ListItem with no `item` — which is what job pages did with the category, and
 * what Search Console reported as: Missing field "item" (in "itemListElement").
 * It was a critical error on every job page, which is most of the site.
 *
 * Google tolerates the omission only on the final crumb, and relying on that
 * means the type cannot tell a safe omission from an unsafe one. Requiring a
 * URL everywhere removes the category of mistake instead of the instance, and
 * costs nothing: a crumb with nothing to point at is a crumb that should be
 * text on the page rather than a link in the markup.
 *
 * If you find yourself wanting a pathless crumb, drop it from the trail.
 */
export function breadcrumbs(trail: Array<{ name: string; path: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

export function websiteNode() {
  return {
    '@type': 'WebSite',
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: abs(`${urls.search()}?q={search_term_string}`) },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function jobPageNode(job: Job, botCount: number) {
  // From the data, never the clock: see jobDates(). A missing date is omitted
  // rather than filled in.
  const { published, modified } = jobDates(job);
  return {
    '@type': 'WebPage',
    name: job.title,
    url: abs(urls.job(job.slug)),
    description: job.searchIntent,
    ...(published ? { datePublished: published } : {}),
    ...(modified ? { dateModified: modified } : {}),
    // The intro is the original editorial that justifies the page existing, so
    // it is what we declare as the primary content.
    primaryImageOfPage: undefined,
    mainEntity: {
      '@type': 'ItemList',
      name: `${FRAMEWORK} candidates for ${job.title}`,
      numberOfItems: botCount,
    },
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
  };
}

/**
 * FAQPage from what a job page already answers.
 *
 * Only emitted where the page genuinely contains the answer — the intro is
 * hand-written editorial about what the job involves and what to check, so the
 * markup describes real content rather than inventing questions to qualify for
 * a rich result.
 */
export function jobFaqNode(job: Job, botCount: number) {
  const first = job.intro.split(/(?<=\.)\s+/).slice(0, 3).join(' ');

  // The task phrasing where a job has been renamed to a role noun, so the
  // question reads the way somebody would actually ask it: "what does the chief
  // of staff job involve", not "what does ai chief of staff involve".
  const task = (job.taskTitle ?? job.title).toLowerCase();

  const qa: Array<[string, string]> = [
    [`What does the ${task} job involve?`, first],
  ];

  if (botCount > 0) {
    qa.push([
      `Is there a ${FRAMEWORK} for ${task}?`,
      `Yes — we put ${botCount} forward for this job, each with the reasoning for why it fits and the caveat that comes with it. Every listing is checked against its official x.ai page.`,
    ]);
  } else {
    qa.push([
      `Is there a ${FRAMEWORK} for ${task}?`,
      `Not yet. We have not found one good enough to recommend, so this stays listed as an open job rather than being filled with something that does not do the work.`,
    ]);
  }

  return {
    '@type': 'FAQPage',
    mainEntity: qa.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

export function collectionNode(opts: {
  name: string;
  path: string;
  description: string;
  items: Array<{ name: string; path: string }>;
}) {
  return {
    '@type': 'CollectionPage',
    name: opts.name,
    url: abs(opts.path),
    description: opts.description,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.slice(0, 100).map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: item.name,
        url: abs(item.path),
      })),
    },
  };
}

/**
 * A bot page. Modelled as a WebPage about a SoftwareApplication rather than as
 * the application itself — we are the directory, not the publisher, and the
 * install route belongs to the creator.
 */
export function botPageNode(bot: Bot) {
  return {
    '@type': 'WebPage',
    name: bot.name,
    url: abs(urls.bot(bot.slug)),
    description: bot.description ?? undefined,
    mainEntity: {
      '@type': 'SoftwareApplication',
      name: bot.name,
      applicationCategory: 'BusinessApplication',
      url: bot.grokShareUrl,
      author: {
        '@type': 'Person',
        name: bot.creator.handle ? `@${bot.creator.handle}` : bot.creator.name,
        ...(bot.creator.url ? { url: bot.creator.url } : {}),
      },
      // No aggregateRating and no review: we have no user reviews, and an
      // internal score presented as one would be an invented rating.
    },
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
  };
}
