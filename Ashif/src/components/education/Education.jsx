import { Plus } from 'lucide-react';
import { Container, Section, SectionHeader } from '@/components/primitives/Section';
import { education, skillGroups } from '@/data/portfolioData';

function Disclosure({ title, children }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex min-h-14 list-none items-center justify-between gap-4 text-base font-medium transition-colors hover:text-accent-strong [&::-webkit-details-marker]:hidden">
        {title}
        <Plus
          aria-hidden="true"
          className="size-5 text-muted transition-transform duration-200 group-open:rotate-45"
        />
      </summary>
      <div className="pb-5 text-[15px] leading-6">{children}</div>
    </details>
  );
}

export default function Education() {
  const { school, college, degree, minor, gpa, gpaScale, dates, location, logoUrl,
    accelerated, graduateCourse, coursework } = education;

  return (
    <Section id="education">
      <Container>
        <SectionHeader title="Education" />
        <div className="mt-8 grid gap-6 sm:mt-10 md:grid-cols-[4fr_7fr] md:gap-10 lg:gap-16">
          <div className="flex items-start gap-4">
            <img
              src={logoUrl}
              alt=""
              width="100"
              height="100"
              loading="lazy"
              decoding="async"
              className="size-12 shrink-0 rounded-xl object-cover lg:size-14"
            />
            <div>
              <h3 className="text-xl leading-tight font-semibold tracking-tight">{school}</h3>
              <p className="mt-1 max-w-[28ch] text-pretty text-[15px] leading-5 text-muted">{college}</p>
              <p className="mt-3 flex flex-wrap gap-x-2 gap-y-0.5 text-sm text-muted">
                <span>{location}</span>
                <span className="hidden min-[380px]:max-md:inline lg:inline" aria-hidden="true">·</span>
                <span className="basis-full min-[380px]:max-md:basis-auto lg:basis-auto">{dates}</span>
              </p>
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-balance text-[clamp(1.375rem,2.15vw,1.875rem)] leading-tight font-medium tracking-[-0.035em]">
              {degree}
            </p>
            <p className="mt-2 text-[15px] leading-6 text-muted">
              {minor}
              {gpa && <span className="whitespace-nowrap"> · GPA {gpa}{gpaScale && ` / ${gpaScale}`}</span>}
            </p>
            {accelerated && <p className="text-[15px] leading-6 text-muted">{accelerated}</p>}

            <div className="mt-5 border-t border-line">
              {(coursework?.length > 0 || graduateCourse) && (
                <Disclosure title="Coursework">
                  {graduateCourse && (
                    <div className="mb-4">
                      <h4 className="font-medium">Graduate course</h4>
                      <p className="text-muted">{graduateCourse.title}</p>
                      {graduateCourse.description && <p className="text-muted">{graduateCourse.description}</p>}
                    </div>
                  )}
                  <ul className="gap-x-6 text-muted sm:columns-2">
                    {coursework?.map((course) => (
                      <li key={course} className="break-inside-avoid">{course}</li>
                    ))}
                  </ul>
                </Disclosure>
              )}
              {skillGroups?.length > 0 && (
                <Disclosure title="Languages and tools">
                  <dl className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                    {skillGroups.map(({ label, items }) => (
                      <div key={label}>
                        <dt className="font-medium">{label}</dt>
                        <dd className="mt-1 text-pretty text-muted">{items.join(', ')}</dd>
                      </div>
                    ))}
                  </dl>
                </Disclosure>
              )}
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
