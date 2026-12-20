import { ArrowUpRight, FileText } from 'lucide-react';
import { Container, Section, SectionHeader } from '@/components/primitives/Section';
import { research } from '@/data/portfolioData';
import { cn } from '@/lib/utils';
import { dropSrcSetOnError, THUMBNAIL_SIZES, thumbnailSrcSet } from './thumbnail';

export default function Research() {
  return (
    <Section id="research">
      <Container>
        <SectionHeader title="Research" />
        <ul className="mt-7 grid divide-y divide-line border-y border-line sm:mt-10 md:grid-cols-3 md:gap-6 md:divide-y-0 md:border-0 lg:gap-8">
          {research.map((paper, index) => (
            <Paper key={paper.title} paper={paper} index={index} />
          ))}
        </ul>
      </Container>
    </Section>
  );
}

const paperColors = [
  'bg-[#dce6fb] dark:bg-[#2a3a60]',
  'bg-[#dbebe7] dark:bg-[#203b3a]',
  'bg-[#e9e4f5] dark:bg-[#393456]',
];

function Paper({ paper, index }) {
  const venue = paper.venue || paper.keywords?.join(', ');
  return (
    <li className="grid grid-cols-[23%_1fr] items-start gap-x-4 py-6 sm:gap-x-6 md:flex md:flex-col md:py-0">
      <a href={paper.liveUrl} target="_blank" rel="noreferrer" className="group contents">
        {/* Fan the two sheets apart on focus, keeping the scans themselves unaltered. */}
        <div
          className={cn(
            'relative grid aspect-[4/5] w-full place-items-center overflow-hidden rounded-xl md:aspect-[1.9] md:rounded-[18px]',
            paperColors[index % paperColors.length]
          )}
        >
          <span className="absolute top-[17%] w-[70%] -rotate-[7deg] rounded-[2px] bg-white shadow-md transition-transform duration-500 ease-out-expo group-hover:-rotate-[11deg] group-focus-visible:-rotate-[11deg] md:w-[59%]">
            <img
              src={paper.imageUrl}
              srcSet={thumbnailSrcSet(paper.imageUrl)}
              sizes={THUMBNAIL_SIZES}
              onError={dropSrcSetOnError}
              alt=""
              width="600"
              height="400"
              loading="lazy"
              decoding="async"
              className="aspect-[3/4] w-full origin-bottom translate-x-[-4%] rotate-[11deg] rounded-[2px] bg-white object-contain object-top p-[5%] shadow-lg transition-transform duration-500 ease-out-expo group-hover:-translate-y-[6%] group-hover:rotate-[17deg] group-focus-visible:-translate-y-[6%] group-focus-visible:rotate-[17deg] dark:brightness-90"
            />
          </span>
        </div>
        <div className="md:mt-5">
          <p className="text-[13px] font-medium text-subtle">
            {[paper.year, venue].filter(Boolean).join(' · ')}
          </p>
          <h3 className="mt-1.5 text-lg leading-tight font-semibold tracking-[-0.03em] text-pretty transition-colors group-hover:text-accent-strong group-focus-visible:underline md:text-[22px]">
            {paper.title}
            {paper.subtitle && (
              <span className="mt-1.5 block text-sm leading-snug font-normal tracking-normal text-muted">
                {paper.subtitle}
              </span>
            )}
            <span className="sr-only"> (PDF, opens in a new tab)</span>
          </h3>
        </div>
      </a>
      <div className="col-span-2 mt-3 grow">
        <p className="text-[13px] leading-5 text-subtle">{paper.authors}</p>
        <p className="mt-2.5 text-[15px] leading-6 text-pretty text-muted">{paper.description}</p>
      </div>
      <div className="col-span-2 mt-2 -mb-3 flex flex-wrap gap-x-5 md:mt-4">
        <a
          href={paper.liveUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent-strong hover:underline"
        >
          <FileText className="size-4" aria-hidden="true" />
          Read PDF <span className="sr-only">{paper.title} (opens in a new tab)</span>
        </a>
        {paper.externalUrl && (
          <a
            href={paper.externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-fg hover:underline"
          >
            VTechWorks <ArrowUpRight aria-hidden="true" className="size-4" />
            <span className="sr-only">{paper.title} (opens in a new tab)</span>
          </a>
        )}
      </div>
    </li>
  );
}
