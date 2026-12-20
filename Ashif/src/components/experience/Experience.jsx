import { ArrowUpRight } from 'lucide-react';
import { Container, Section, SectionHeader } from '@/components/primitives/Section';
import { workExperience } from '@/data/portfolioData';
import Role from './Role';

export default function Experience() {
  return (
    <Section id="experience">
      <Container>
        <SectionHeader
          title="Experience"
          className="flex flex-wrap items-center justify-between gap-2"
          aside={
            <a
              href="#/resume"
              className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-accent-strong hover:underline"
            >
              Résumé <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          }
        />
        <ol className="mt-7 divide-y divide-line border-y border-line sm:mt-10">
          {workExperience.map((role) => (
            <li key={role.company + role.role}>
              <Role role={role} />
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
