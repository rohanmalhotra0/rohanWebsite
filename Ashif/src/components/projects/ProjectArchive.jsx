import { memo, useId, useState } from 'react';
import { ArrowUpRight, ChevronDown, Github, Search, X } from 'lucide-react';
import {
  categoryOptions,
  matchesQuery,
  projectHash,
  projectLinks,
  projectMeta,
  shouldOpenHere,
} from './projectData';

function ArchiveRow({ project, onOpen }) {
  return (
    <li className="group relative grid min-h-[72px] grid-cols-[1fr_auto] items-center gap-x-3 py-3 md:grid-cols-[1.5fr_1fr_6rem] md:gap-x-6 lg:grid-cols-[1.3fr_0.85fr_1.3fr_6rem]">
      <div>
        <a
          href={projectHash(project.slug)}
          aria-haspopup="dialog"
          data-project-trigger={`row:${project.slug}`}
          onClick={(event) => {
            if (!shouldOpenHere(event)) return;
            event.preventDefault();
            onOpen(event.currentTarget);
          }}
          className="text-[15px] leading-tight font-semibold tracking-[-0.015em] transition-colors outline-none after:absolute after:inset-y-0 after:-inset-x-2 after:rounded-lg group-hover:text-accent-strong focus-visible:after:outline-2 focus-visible:after:outline-accent-strong sm:text-base"
        >
          {project.title}
        </a>
        <p className="mt-1 text-[13px] text-subtle md:hidden">{projectMeta(project)}</p>
      </div>
      <p className="hidden text-sm text-muted md:block">{projectMeta(project)}</p>
      <p className="hidden text-[13px] leading-5 text-subtle lg:block">
        {project.tags.join(' · ')}
      </p>
      <div className="flex justify-end">
        {projectLinks(project).map((link) => {
          const Icon = link.kind === 'repo' ? Github : ArrowUpRight;
          return (
            <a
              key={link.kind}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              title={link.label}
              aria-label={`${link.label} for ${project.title} (opens in new tab)`}
              className="relative inline-flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
            >
              <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
            </a>
          );
        })}
      </div>
    </li>
  );
}

function ProjectArchive({ projects, onOpen, onPreload }) {
  const searchId = useId();
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const searched = projects.filter((p) => matchesQuery(p, query));
  const options = categoryOptions(projects, searched);
  const results = category === 'all' ? searched : searched.filter((p) => p.category === category);
  const filtering = category !== 'all' || query.trim() !== '';

  return (
    <div id="projects-archive">
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search projects
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-subtle"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search title or tool"
            autoComplete="off"
            spellCheck="false"
            enterKeyHint="search"
            className="h-12 w-full rounded-[14px] bg-surface pr-11 pl-11 text-base text-fg ring-1 ring-line placeholder:text-subtle focus:ring-accent-strong [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                document.getElementById(searchId)?.focus();
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-subtle hover:text-fg"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
        <label className="relative block">
          <span className="sr-only">Filter by category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-12 w-full cursor-pointer appearance-none rounded-[14px] bg-surface pr-10 pl-4 text-base text-fg ring-1 ring-line"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.value === 'all' ? 'All categories' : option.label} ({option.count})
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-subtle"
          />
        </label>
      </div>
      <div className="mt-3 flex min-h-11 items-center justify-between">
        <p className="text-sm text-subtle" role="status">
          {results.length
            ? `${results.length} ${results.length === 1 ? 'project' : 'projects'}`
            : 'No matching projects'}
        </p>
        {filtering && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="min-h-11 text-sm font-medium text-accent-strong hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
      <ul
        className="divide-y divide-line border-y border-line"
        onPointerEnter={onPreload}
        onFocus={onPreload}
      >
        {results.map((project, index) => (
          <ArchiveRow
            key={project.slug}
            project={project}
            onOpen={(opener) => onOpen(results, index, opener)}
          />
        ))}
      </ul>
    </div>
  );
}

export default memo(ProjectArchive);
