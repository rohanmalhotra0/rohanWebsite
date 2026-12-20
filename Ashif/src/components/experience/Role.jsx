import { ChevronDown } from 'lucide-react';
import { TechList } from '@/components/primitives/Tag';
import CompanyLogo from './CompanyLogo';

export default function Role({ role }) {
  return (
    <details className="group">
      <summary className="grid cursor-pointer list-none grid-cols-[auto_1fr_auto] items-center gap-x-3 py-5 sm:gap-x-5 sm:py-6 md:grid-cols-[auto_1fr_1.3fr_auto_auto] [&::-webkit-details-marker]:hidden">
        <CompanyLogo
          company={role.company}
          src={role.imageUrl}
          className="row-span-3 size-11 rounded-[13px] md:row-span-1 md:size-12"
        />
        <h3 className="text-lg leading-tight font-semibold tracking-[-0.03em] text-balance transition-colors group-open:text-accent-strong group-hover:text-accent-strong sm:text-xl">
          {role.company}
        </h3>
        <span className="col-start-2 mt-1 text-[15px] leading-snug text-balance text-muted md:col-start-auto md:mt-0 md:text-base">
          {role.role}
        </span>
        <span className="col-start-2 mt-1 text-[13px] text-subtle md:col-start-auto md:mt-0 md:text-right md:text-sm">
          {role.date}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="col-start-3 row-span-3 row-start-1 size-5 text-subtle transition-transform duration-200 group-open:rotate-180 md:col-start-auto md:row-span-1 md:row-start-auto md:ml-4"
        />
      </summary>
      <div className="grid gap-4 pb-7 md:ml-[4.25rem] md:grid-cols-[1fr_2fr] md:gap-8 md:pb-9">
        <div>
          <p className="text-sm text-subtle">{role.location}</p>
          {role.metric && (
            <p className="mt-4 max-w-xs text-sm text-pretty text-muted">
              <strong className="type-heading mb-1 block text-[1.625rem] text-accent-strong">
                {role.metric.value}
              </strong>
              {role.metric.label}
            </p>
          )}
        </div>
        <div className="max-w-[42rem]">
          <p className="text-base leading-relaxed text-pretty">{role.summary}</p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-pretty text-muted marker:text-line-strong">
            {role.highlights.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <TechList className="mt-4" items={role.tags} />
        </div>
      </div>
    </details>
  );
}
