import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { profile } from '@/data/portfolioData';

// The build year is shared by the prerender and the hydrated client.
const YEAR = import.meta.env.VITE_BUILD_YEAR;

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="container-page flex flex-wrap items-center justify-between gap-x-4 py-4 text-sm text-muted sm:gap-x-8 sm:py-5">
        <p className="mr-auto w-full max-sm:mb-1 sm:w-auto">© {YEAR} {profile.name}</p>
        <a
          href={profile.siteRepo}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center gap-1 transition-colors hover:text-accent-strong"
        >
          Site source
          <ArrowUpRight aria-hidden="true" className="size-4" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <a
          href="#top"
          className="flex min-h-11 items-center gap-2 font-medium text-fg transition-colors hover:text-accent-strong"
        >
          Back to top
          <ArrowUp aria-hidden="true" className="size-4" />
        </a>
      </div>
    </footer>
  );
}
