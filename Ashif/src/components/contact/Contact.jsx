import { ArrowUpRight, ArrowRight, Download, Github, Linkedin, FileText } from 'lucide-react';
import { Container, Section, SectionHeader } from '@/components/primitives/Section';
import { profile } from '@/data/portfolioData';
import ContactForm from './ContactForm';
import EmailLine from './EmailLine';

const LINKS = [
  { label: 'LinkedIn', href: profile.linkedin, external: true, icon: Linkedin },
  { label: 'GitHub', href: profile.github, external: true, icon: Github },
  { label: 'View résumé', href: '#/resume', icon: FileText },
];

function ContactLinks() {
  return (
    <ul className="mt-6 grid max-w-md grid-cols-2 border-t border-line md:block">
      {LINKS.map((item) => {
        const { label, href, icon: Icon, external } = item;
        return (
          <li key={label} className="flex items-center gap-4 border-b border-line last:col-span-2 max-md:first:pr-5 max-md:nth-2:pl-3">
            <a
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
              className="group flex min-h-[3.25rem] grow items-center gap-3 text-[15px] font-medium transition-colors hover:text-accent-strong"
            >
              <Icon className="size-[18px]" aria-hidden="true" />
              {label}
              {external ? (
                <>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="ml-auto size-[18px] text-subtle transition-[translate,color] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-strong"
                  />
                  <span className="sr-only"> (opens in a new tab)</span>
                </>
              ) : <ArrowRight aria-hidden="true" className="size-4 text-subtle" />}
            </a>
            {!external && (
              <a
                href={profile.resumeUrl}
                download
                aria-label="Download résumé as PDF"
                className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent-strong hover:underline"
              >
                PDF
                <Download className="size-4" aria-hidden="true" />
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Contact() {
  return (
    <Section id="contact">
      <Container>
        <SectionHeader title="Contact" />
        <div className="mt-6 grid gap-9 sm:mt-9 md:grid-cols-[5fr_6fr] md:gap-12 lg:gap-20">
          <div className="min-w-0">
            <EmailLine />
            <p className="mt-3 max-w-[45ch] text-pretty text-base leading-relaxed text-muted">
              I’m interested in applied AI, robotics, quantitative systems and developer tools.
              If our work overlaps, I’d love to hear from you.
            </p>
            <ContactLinks />
          </div>
          <ContactForm />
        </div>
      </Container>
    </Section>
  );
}
