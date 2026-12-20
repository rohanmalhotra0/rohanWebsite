// Data helpers and constants for the Projects section. Kept out of the .jsx
// files so React Fast Refresh keeps working.
import { projects } from '@/data/portfolioData';

// Lead with robotics and visualization, followed by tools for learning and work.
const order = [
  'spot-vision',
  'refrax',
  'epm-wizard',
  'casen',
  'nightshift',
  'epm-interactive-guide',
];
const rank = (slug) => (order.includes(slug) ? order.indexOf(slug) : order.length);
export const featuredProjects = projects
  .filter((project) => project.featured)
  .sort((a, b) => rank(a.slug) - rank(b.slug));

// Natural pixel sizes of the covers in public/img/projects, keyed by file name.
// They reserve each image's box before it loads.
const IMAGE_SIZES = {
  'autism-research': [1400, 1057],
  casen: [1265, 712],
  'epm-interactive-guide': [1400, 875],
  'epm-wizard': [1400, 736],
  gavindle: [1400, 1119],
  greensticker: [1400, 1258],
  'linear-generator': [539, 463],
  nightshift: [1265, 712],
  refrax: [858, 732],
  'spot-vision': [1320, 825],
};

export function imageSize(project) {
  const file = String(project.imageUrl || '')
    .split(/[?#]/)[0]
    .split('/')
    .pop()
    .replace(/\.\w+$/, '');
  const [width, height] = IMAGE_SIZES[file] ?? [1200, 750];
  return { width, height };
}

/** "AI & systems · 2026", or just the category when the year is unknown. */
export const projectMeta = (project) =>
  [project.category, project.year].filter(Boolean).join(' · ');

// A repoUrl that points at a GitHub profile rather than a repository is not a
// project's source, so it is not shown as one.
const isProfileUrl = (url) => /^https?:\/\/github\.com\/[^/]+\/?$/i.test(url || '');

/** The project's outbound links that actually exist. */
export function projectLinks(project) {
  const links = [];
  if (project.liveUrl) links.push({ kind: 'live', href: project.liveUrl, label: 'Open site' });
  if (project.repoUrl && !isProfileUrl(project.repoUrl)) {
    links.push({ kind: 'repo', href: project.repoUrl, label: 'Source' });
  }
  return links;
}

const normalize = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const searchText = new Map(
  projects.map((p) => [
    p.slug,
    normalize(
      [p.title, p.description, p.longDescription, p.category, p.year, ...(p.tags || [])].join(' ')
    ),
  ])
);

/** True when every word of `query` appears in the project details. */
export function matchesQuery(project, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const haystack = searchText.get(project.slug) ?? '';
  return terms.every((term) => haystack.includes(term));
}

/**
 * Filter options: "All", then categories ordered by size (ties by first
 * appearance) so they never reorder. Counts follow the current search.
 */
export function categoryOptions(all, matching) {
  const order = [];
  const totals = new Map();
  for (const p of all) {
    if (!totals.has(p.category)) order.push(p.category);
    totals.set(p.category, (totals.get(p.category) || 0) + 1);
  }
  order.sort((a, b) => totals.get(b) - totals.get(a));

  const counts = new Map();
  for (const p of matching) counts.set(p.category, (counts.get(p.category) || 0) + 1);

  return [
    { value: 'all', label: 'All', count: matching.length },
    ...order.map((name) => ({ value: name, label: name, count: counts.get(name) || 0 })),
  ];
}

// Deep links: #project/<slug>. App owns #/resume; plain #section anchors are
// left alone.
const HASH = /^#project\/([a-z0-9-]+)$/i;

export const projectHash = (slug) => `#project/${slug}`;

export const findProject = (slug) => projects.find((p) => p.slug === slug) ?? null;

/** The slug in a `#project/<slug>` hash, if it names a real project. */
export function slugFromHash(hash) {
  const match = HASH.exec(hash || '');
  return match && findProject(match[1]) ? match[1] : null;
}

// A modified click on a project link still opens a tab or window as usual.
export const shouldOpenHere = (event) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
