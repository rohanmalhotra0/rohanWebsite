import { education, profile } from '@/data/portfolioData';
import { contacts, employers, publications, resumeProjects, skills } from './resumeData';

function Link({ href, children }) {
  if (!href) return children;
  const external = href.startsWith('https:');
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
    >
      {children}
    </a>
  );
}

function Row({ right, children, italic = false }) {
  return (
    <div className={italic ? 'rv-row rv-sub' : 'rv-row'}>
      {children}
      <span className="rv-meta">{right}</span>
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section className="rv-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

function Header() {
  return (
    <header className="rv-head">
      <h1 id="rv-name">{profile.name}</h1>
      <p className="rv-contact">
        {contacts.map(({ label, href, mobile }, index) => (
          <span key={label}>
            {index > 0 && (
              <span className="rv-pipe" aria-hidden="true">
                {' | '}
              </span>
            )}
            <Link href={href}>
              {mobile ? (
                <>
                  <span className="rv-full">{label}</span>
                  <span className="rv-short">{mobile}</span>
                </>
              ) : (
                label
              )}
            </Link>
          </span>
        ))}
      </p>
    </header>
  );
}

function EducationSection() {
  return (
    <Section id="rv-education" title="Education">
      <div className="rv-entry">
        <Row right={education.location}>
          <h3>
            {education.school}, {education.college}
          </h3>
        </Row>
        <Row right={`Expected ${profile.graduation}`} italic>
          <p>B.A. in Mathematics and Computer Science (Double Major)</p>
        </Row>
        <p className="rv-school-details">
          <strong>
            GPA {education.gpa}/{education.gpaScale}
          </strong>
          <span>Accelerated three-year degree</span>
          <span>Graduate course in {education.graduateCourse.title}</span>
        </p>
      </div>
    </Section>
  );
}

function ExperienceSection() {
  return (
    <Section id="rv-experience" title="Experience">
      {employers.map(({ company, location, roles }) => (
        <div className="rv-entry" key={company}>
          <Row right={location}>
            <h3>{company}</h3>
          </Row>
          {roles.map(({ role, date, bullets }) => (
            <div key={role} className="rv-role">
              <Row right={date} italic>
                <h4>{role}</h4>
              </Row>
              <ul>
                {bullets.map((bullet) => {
                  const [text, result, rest] = bullet.split('**');
                  return (
                    <li key={text}>
                      {text}
                      {result && <strong>{result}</strong>}
                      {rest}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </Section>
  );
}

function ProjectsSection() {
  return (
    <Section id="rv-projects" title="Projects">
      {resumeProjects.map(({ title, stack, date, link, bullet }) => (
        <div key={title} className="rv-entry">
          <Row right={date}>
            <h3>
              <Link href={link}>{title}</Link>
              <span className="rv-stack">{stack}</span>
            </h3>
          </Row>
          <ul>
            <li>{bullet}</li>
          </ul>
        </div>
      ))}
    </Section>
  );
}

function PublicationsSection() {
  return (
    <Section id="rv-publications" title="Publications">
      {publications.map(({ title, year, externalUrl, authors, venue }) => (
        <div key={title} className="rv-entry">
          <Row right={year}>
            <h3>
              <Link href={externalUrl}>{title}</Link>
              <span className="rv-stack">
                {authors}, {venue}
              </span>
            </h3>
          </Row>
        </div>
      ))}
    </Section>
  );
}

function SkillsSection() {
  return (
    <Section id="rv-skills" title="Technical Skills">
      <dl className="rv-entry">
        {skills.map(([label, items]) => (
          <div key={label}>
            <dt>{label}</dt> <dd>{items}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export default function ResumePaper() {
  return (
    <article className="rv-paper" aria-labelledby="rv-name">
      <Header />
      <EducationSection />
      <ExperienceSection />
      <ProjectsSection />
      <PublicationsSection />
      <SkillsSection />
    </article>
  );
}
