import { ArrowDown, FileText, Github, Linkedin, Mail } from 'lucide-react';
import { profile } from '@/data/portfolioData';
import Button from '@/components/primitives/Button';
import RobotStage from './RobotStage';
import './hero.css';

const [first, last] = profile.name.split(' ');
const LINKS = [
  { label: 'GitHub', href: profile.github, icon: Github, external: true },
  { label: 'LinkedIn', href: profile.linkedin, icon: Linkedin, external: true },
  { label: 'Email', href: `mailto:${profile.email}`, icon: Mail },
];

function Location() {
  return (
    <p className="hero-location">
      <svg
        viewBox="0 0 68 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path
          pathLength="1"
          d="M1 26h4v-8h4v-5h4v10h3V10h1.6V7H19V1v6h1.4v3H22v12h3v-7h5v5h3V9l4-3v16h3v-8h1.7v-3h1.5V5v6h1.5v3H46v9h3v-8h5v5h4v-3h4v9h5"
        />
      </svg>
      {profile.location}
    </p>
  );
}

export default function Hero() {
  return (
    <section id="top" className="hero" aria-labelledby="hero-name">
      <div className="container-page hero-layout">
        <div className="hero-bio">
          <Location />
          <h1 id="hero-name">
            {first} <br />
            {last}
            <span aria-hidden="true" />
          </h1>
          <p className="hero-intro">
            I study math and CS at <a href="#education">NYU Courant</a>. At{' '}
            <a href="#project/spot-vision">IBM</a>, I built this fetch demo on a real Spot robot. My
            work at <a href="#research">Kalshi</a> focused on hedging income risk.
          </p>
          <div className="hero-actions">
            <Button size="lg" variant="accent" href="#projects">
              View projects <ArrowDown size={18} aria-hidden="true" />
            </Button>
            <Button size="lg" variant="secondary" href="#/resume">
              <FileText size={17} strokeWidth={1.8} aria-hidden="true" /> Résumé
            </Button>
          </div>
          <ul className="hero-social">
            {LINKS.map(({ href, label, external, icon }) => {
              const Icon = icon;
              return (
                <li key={label}>
                  <a
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noreferrer' : undefined}
                  >
                    <Icon size={17} strokeWidth={1.9} aria-hidden="true" /> {label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <RobotStage />
      </div>
    </section>
  );
}
