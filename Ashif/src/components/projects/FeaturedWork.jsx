import { memo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { imageSize, projectHash, shouldOpenHere } from './projectData';
import refrax from './Refrax.svg';
import nightShift from './NightShift.svg';

// Concise captions for browsing. The original screenshots and full write-ups
// stay in the viewer, including for projects with illustrated covers.
const captions = {
  'epm-wizard': 'Build Oracle forms in plain English',
  'spot-vision': 'Real-time object retrieval at IBM',
  refrax: '3D market data and numerical models',
  casen: 'Consulting interviews with a voice coach',
  nightshift: 'Automated job applications and tracking',
  'epm-interactive-guide': 'A hands-on guide to financial planning',
};

const covers = {
  'epm-wizard': {
    backdrop: 'bg-[#2258f7]',
    frame: 'w-[85%] -rotate-[5deg] shadow-2xl rounded-[3cqw] overflow-hidden',
  },
  'spot-vision': { backdrop: 'bg-[#efece8]', frame: 'w-full' },
  refrax: { src: refrax, frame: 'w-full' },
  casen: {
    backdrop: 'bg-[#f2e9d3]',
    frame: 'w-[55%] aspect-[1.11] -rotate-[6deg] overflow-hidden shadow-xl',
    image: 'w-[265%] max-w-none -translate-x-[53.2%] -translate-y-[20%]',
  },
  nightshift: { src: nightShift, frame: 'w-full' },
  'epm-interactive-guide': {
    backdrop: 'bg-[#c9e5ef]',
    frame:
      'w-[86%] translate-y-[12%] rounded-t-[2.5cqw] ring-[0.85cqw] ring-[#20293b] shadow-xl overflow-hidden',
  },
};

function Cover({ project }) {
  const { width, height } = imageSize(project);
  const cover = covers[project.slug] || {};
  return (
    <div
      aria-hidden="true"
      className={cn(
        '@container relative grid aspect-[8/5] w-full place-items-center overflow-hidden rounded-[18px] bg-surface-2 after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-fg/5 after:ring-inset dark:after:ring-fg/10',
        cover.backdrop
      )}
    >
      <div className="grid size-full place-items-center transition-transform duration-500 ease-out-expo group-hover:scale-[1.04] group-active:scale-[0.98]">
        <div className={cover.frame}>
          <img
            src={cover.src || project.imageUrl}
            alt=""
            width={cover.src ? 640 : width}
            height={cover.src ? 400 : height}
            loading="lazy"
            decoding="async"
            draggable="false"
            className={cn('block w-full', cover.image)}
          />
        </div>
      </div>
      {project.slug === 'spot-vision' && (
        <svg className="absolute inset-0 size-full" viewBox="0 0 640 400" fill="none">
          <path
            d="M90 66V24h42M90 334v42h42M550 66V24h-42m42 310v42h-42"
            stroke="#2053f1"
            strokeWidth="4"
          />
          <path d="M302 200h36m-18-18v36" stroke="#fff" strokeWidth="3" />
        </svg>
      )}
    </div>
  );
}

const FeaturedCard = memo(function FeaturedCard({ project, index, onOpen, onPreload }) {
  return (
    <li className="min-w-0 snap-start" data-project-card={project.slug}>
      <a
        className="group block rounded-[18px]"
        href={projectHash(project.slug)}
        aria-haspopup="dialog"
        data-project-trigger={`card:${project.slug}`}
        onPointerEnter={onPreload}
        onFocus={onPreload}
        onClick={(event) => {
          if (!shouldOpenHere(event)) return;
          event.preventDefault();
          onOpen(index, event.currentTarget);
        }}
      >
        <Cover project={project} />
        <div className="mt-4 flex items-start justify-between gap-3">
          <h3 className="text-xl leading-tight font-semibold tracking-[-0.035em] text-balance transition-colors group-hover:text-accent-strong lg:text-[22px]">
            {project.title}
          </h3>
          <ArrowUpRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="mt-0.5 size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>
        <p className="mt-1.5 text-[15px] leading-snug text-pretty text-muted">
          {captions[project.slug] || project.description}
        </p>
      </a>
    </li>
  );
});

function FeaturedWork({ projects, onOpen, onPreload }) {
  const track = useRef(null);
  const [active, setActive] = useState(0);

  // A native horizontal scroller on phones. Progress follows trackpad and touch
  // scrolling as well as the accessible previous/next buttons.
  const updateIndex = (event) => {
    const list = event.currentTarget;
    const step = list.scrollWidth - list.clientWidth;
    if (step <= 0) return;
    const position = Math.max(0, Math.min(1, list.scrollLeft / step));
    setActive(Math.round(position * (projects.length - 1)));
  };

  const move = (delta) => {
    const list = track.current;
    const left = ((list.scrollWidth - list.clientWidth) * (active + delta)) / (projects.length - 1);
    list.scrollTo({
      left,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  };

  return (
    <>
      <ul
        ref={track}
        aria-label="Featured projects"
        onScroll={updateIndex}
        className="-mx-2 grid snap-x snap-mandatory scroll-px-2 auto-cols-[100%] grid-flow-col gap-4 overflow-x-auto overscroll-x-contain p-2 [scrollbar-width:none] sm:mx-0 sm:grid-flow-row sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:p-0 lg:grid-cols-3 lg:gap-x-7 [&::-webkit-scrollbar]:hidden"
      >
        {projects.map((project, index) => (
          <FeaturedCard
            key={project.slug}
            project={project}
            index={index}
            onOpen={onOpen}
            onPreload={onPreload}
          />
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between max-[360px]:mt-0 sm:hidden">
        <div className="flex gap-[5px]">
          {projects.map(({ slug }, index) => (
            <span
              key={slug}
              className={cn(
                'h-[6px] rounded-full transition-all duration-200',
                active === index ? 'w-5 bg-accent' : 'w-[6px] bg-line-strong'
              )}
            />
          ))}
          <p role="status" className="sr-only">
            {active + 1} of {projects.length}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Previous featured project"
            disabled={!active}
            onClick={() => move(-1)}
            className="grid size-11 place-items-center rounded-full border border-line-strong disabled:opacity-35"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next featured project"
            disabled={active === projects.length - 1}
            onClick={() => move(1)}
            className="grid size-11 place-items-center rounded-full border border-line-strong disabled:opacity-35"
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}

export default memo(FeaturedWork);
