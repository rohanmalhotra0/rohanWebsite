import { ArrowUpRight, Clock3, Github, Linkedin } from 'lucide-react';
import { Container, Section, SectionHeader } from '@/components/primitives/Section';
import { profile } from '@/data/portfolioData';
import { useNewYorkTime } from './clock';
import Gallery from './Gallery';
import GitHubActivity from './GitHubActivity.jsx';

function LocalTime() {
  const time = useNewYorkTime();
  return (
    <p className="flex items-center gap-2 text-sm text-muted md:justify-end">
      <Clock3 className="size-4" aria-hidden="true" />
      {profile.location}
      {time && <time dateTime={time.iso} className="font-medium text-fg">{time.label}</time>}
    </p>
  );
}

function ProfileLink({ href, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-2 transition-colors hover:text-accent-strong"
    >
      {children}
      <ArrowUpRight className="size-4 text-subtle" aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export default function About() {
  return (
    <Section id="about">
      <Container>
        <SectionHeader title="About" aside={<LocalTime />} className="max-md:flex max-md:flex-wrap max-md:items-center max-md:justify-between max-md:gap-3" />
        <div className="mt-6 grid items-center gap-7 sm:mt-9 md:grid-cols-2 md:gap-10 lg:gap-16">
          <Gallery className="md:col-start-2 md:row-start-1" />

          <div className="min-w-0 md:col-start-1 md:row-start-1">
            <p className="max-w-[33ch] text-pretty text-[clamp(1.375rem,2.1vw,1.875rem)] leading-[1.3] font-medium tracking-[-0.035em] text-fg">
              I learn by building. To understand computer vision, I taught a robot to find a toy.
              For prediction markets, I built a hedging model.
            </p>
            <p className="mt-5 max-w-[54ch] text-pretty text-base leading-[1.65] text-muted lg:text-[17px]">
              I’m in my last year at NYU Courant, studying math and computer science.
              Most of my work is in finance and robotics. The hard part is keeping
              every other idea from turning into another side project.
            </p>

            <div className="mt-6 flex flex-wrap items-start gap-x-6 border-t border-line pt-3 text-[15px] font-medium">
              <ProfileLink href={profile.github}>
                <Github className="size-[18px]" aria-hidden="true" />
                GitHub
              </ProfileLink>
              <ProfileLink href={profile.linkedin}>
                <Linkedin className="size-[18px]" aria-hidden="true" />
                LinkedIn
              </ProfileLink>
            </div>
            <GitHubActivity />
          </div>
        </div>
      </Container>
    </Section>
  );
}
