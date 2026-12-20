import { profile, projects, research, workExperience } from '@/data/portfolioData';

// These are the public résumé contacts, which differ from the website's inbox.
const displayUrl = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export const contacts = [
  { label: profile.location },
  { label: '973-713-3741', href: 'tel:+19737133741' },
  { label: 'ram9952@nyu.edu', href: 'mailto:ram9952@nyu.edu' },
  ...[profile.website, profile.linkedin, profile.github].map((href) => ({
    href,
    label: displayUrl(href),
    mobile: href === profile.linkedin ? 'LinkedIn' : href === profile.github ? 'GitHub' : null,
  })),
];

// One-page copy from the portfolio and resumes/src/content.py. Keep employer,
// place and date changes in sync with portfolioData. **...** marks one result.
const highlights = {
  'Applications Developer Intern': [
    'Fine-tuned Qwen-Coder-32B to generate Oracle EPM forms and rules, raising accuracy **from 36.7% to 95.0%**.',
    'Built an on-premises RAG assistant with MCP tools to convert finance requests into reviewable Oracle EPM JSON.',
    'Developed **13-day rolling cash forecasts** in Oracle EPM and trained an XGBoost model to predict cash flow.',
  ],
  'Robotics Engineer Intern': [
    'Trained YOLO11 on 898 hand-labeled images, achieving **99.5% mAP@50** with 99.4% precision and 99.4% recall.',
    'Enabled autonomous toy retrieval on Boston Dynamics Spot using OpenCV, gRPC and lock-free inference queues.',
    'Presented Spot at **IBM DevCon** and open-sourced the code. IBM sales and client success teams adopted the demo.',
  ],
  'Quantitative Developer': [
    'Built a C++ hedging engine that translated prediction market contract prices into real-time exposure estimates.',
    'Co-authored a study using a Poisson model and Monte Carlo simulation to assess hedges against job loss.',
    'Combined FRED and BLS data in a Python and Next.js tool to compare hedge costs and recommend contract sizes.',
  ],
  'Machine Learning Intern': [
    'Trained and deployed PyTorch models on **500,000+ multimodal records** across Azure and AWS.',
    'Combined 10+ data sources and built Power BI dashboards tracking **20+ real-time KPIs** for global operations teams.',
  ],
  'Aerospace Researcher': [
    'Wrote C imaging tests for ContentCube, a CubeSat deployed from the **International Space Station** in 2025.',
    'Simulated concurrent imaging workloads to isolate race conditions and memory bugs before launch.',
  ],
  'Data Engineering Intern': [
    'Standardized and validated 20,000+ SQL records, cutting data preparation time by **15%**.',
    'Engineered 12 features that improved model accuracy by **10%**. Automated eligibility reporting in Excel.',
  ],
};

const dateRange = (date) => date.replace(' – ', ' - ');

export const employers = [];
for (const job of workExperience) {
  if (!highlights[job.role]) continue;
  const previous = employers.at(-1);
  if (previous?.company !== job.company) {
    employers.push({ company: job.company, location: job.location, roles: [] });
  }
  employers.at(-1).roles.push({
    role: job.imageLabel === 'IBM Consulting' ? `${job.role}, IBM Consulting` : job.role,
    date: dateRange(job.date),
    bullets: highlights[job.role],
  });
}

export const publications = research.filter((paper) => paper.externalUrl);

const selected = [
  {
    slug: 'refrax',
    date: 'Jun 2025 - Feb 2026',
    stack: 'C++, Next.js, TypeScript, PostgreSQL',
    bullet:
      'Wrote parallel C++ engines to calculate option Greeks and portfolio exposure and simulate profit and loss.',
  },
  {
    slug: 'casen',
    name: 'Casen',
    bullet:
      'Created a consulting prep platform with voice-based mock interviews, vocabulary drills and case frameworks.',
  },
  {
    slug: 'nightshift',
    bullet:
      'Automated job searches, form completion and email verification with Playwright and logged every application.',
  },
  {
    slug: 'epm-wizard',
    bullet:
      'Designed a review workflow for generating, approving and deploying Oracle EPM forms and rules from plain English.',
  },
];

export const resumeProjects = selected.flatMap((item) => {
  const project = projects.find((p) => p.slug === item.slug);
  if (!project) return [];
  return [
    {
      title: item.name ?? project.title,
      stack: item.stack ?? project.tags.join(', '),
      date: item.date ?? project.year,
      link: project.liveUrl || project.repoUrl,
      bullet: item.bullet,
    },
  ];
});

export const skills = [
  ['Languages', 'Python, C++, C, Java, SQL, TypeScript, Rust, R, MATLAB, Groovy'],
  [
    'Machine learning & data',
    'PyTorch, YOLO11, OpenCV, XGBoost, scikit-learn, LoRA, NumPy, pandas, SciPy, Power BI',
  ],
  [
    'Systems & cloud',
    'Linux, Docker, Kubernetes, AWS, Azure, PostgreSQL, gRPC, WebSockets, React, Next.js, FastAPI',
  ],
  ['Financial systems', 'Oracle EPM Cloud, Oracle Integration Cloud, EPM Automate, Excel macros'],
];
