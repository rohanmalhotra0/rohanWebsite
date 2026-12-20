import { useLayoutEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Cpu,
  Layers,
  RefreshCw,
  X,
} from 'lucide-react';
import './guide.css';

const steps = [
  {
    title: 'Label the toy',
    body: 'At IBM, I labeled 898 images by hand. I drew a box around each dog toy so the model could learn what to look for and where to find it.',
  },
  {
    title: 'Train the detector',
    body: 'I trained YOLO11 to draw its own boxes. Precision measures how often a detection was right. Recall measures how many toys it found.',
  },
  {
    title: 'Keep the camera running',
    body: 'I used Python and OpenCV to read frames from Spot. Lock-free queues let the camera thread keep taking frames while another thread ran YOLO11.',
  },
  {
    title: 'Bring the toy back',
    body: 'I sent detections to the Spot SDK over gRPC. At IBM DevCon, I showed a real Boston Dynamics Spot finding and retrieving a toy.',
  },
];

// Diagrams explain the real pipeline. The last panel follows the state
// machine of this 3D simulation, without running inference in the browser.
function Labels() {
  return (
    <svg className="guide-labels" viewBox="0 0 304 88" aria-hidden="true" fill="none">
      <defs>
        <g id="guide-bone">
          <path
            d="M-15-3 H15 C13-12 26-11 22 0 C26 11 13 12 15 3 H-15 C-13 12-26 11-22 0 C-26-11-13-12-15-3"
            fill="#ff965c"
          />
          <path d="M-18-5 V-1 H18" stroke="#ffccb0" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      </defs>
      {[
        [-18, 34, 43, 32],
        [3, 46, 51, 25],
        [34, 53, 51, 37],
      ].map(([angle, x, w, h], i) => (
        <g key={angle} transform={`translate(${i * 104}, 4)`}>
          <rect x="1" y="2" width="94" height="74" rx="7" stroke="#ffffff26" fill="#ffffff08" />
          <path d="M2 55L94 26 M2 35L94 6 M2 75L94 46 M25 3L50 75 M58 3L83 75" stroke="#ffffff0f" />
          <g transform={`translate(${x},${i === 1 ? 36 : 46})`}>
            <use href="#guide-bone" transform={`rotate(${angle})`} />
            <rect x={-w / 2} y={-h / 2} width={w} height={h} stroke="currentColor" rx="1" />
            <rect x={-w / 2} y={-h / 2 - 13} width="24" height="13" fill="currentColor" rx="2" />
            <text
              x={-w / 2 + 3}
              y={-h / 2 - 3.5}
              fontFamily="monospace"
              fontSize="10"
              fill="#071626"
            >
              toy
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

function Results() {
  return (
    <dl className="guide-results">
      {[
        ['mAP@50', '99.5%'],
        ['Precision', '99.4%'],
        ['Recall', '99.4%'],
      ].map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Threads() {
  return (
    <ol className="guide-flow">
      {[
        [Camera, 'OpenCV'],
        [Layers, 'Queue'],
        [Cpu, 'YOLO11'],
      ].map(([icon, label]) => {
        const Icon = icon;
        return (
          <li key={label}>
            <Icon size={22} aria-hidden="true" />
            {label}
          </li>
        );
      })}
    </ol>
  );
}

const sequence = [
  ['Detect', ['track']],
  ['Walk', ['approach']],
  ['Grasp', ['reach', 'lift', 'dance']],
  ['Return', ['return', 'present']],
];

function Motion({ stage }) {
  const active = sequence.findIndex(([, states]) => states.includes(stage.phase));
  const done = stage.phase === 'idle';
  return (
    <div className="guide-motion">
      <ol className="guide-flow" aria-label="Simulated fetch">
        {sequence.map(([label], index) => (
          <li
            key={label}
            data-lit={done || index <= active}
            aria-current={index === active ? 'step' : undefined}
          >
            <i />
            {label}
          </li>
        ))}
      </ol>
      <button type="button" disabled={!done} onClick={stage.throwToy}>
        {done && <RefreshCw size={14} aria-hidden="true" />}
        {done ? 'Replay simulation' : 'Simulating fetch'}
      </button>
    </div>
  );
}

const diagrams = [Labels, Results, Threads, Motion];

export default function LabGuide({ lab, stage }) {
  const { step, finish, goTo } = lab;
  const { title, body } = steps[step - 1];
  const Visual = diagrams[step - 1];
  const titleRef = useRef(null);
  useLayoutEffect(() => {
    titleRef.current.focus({ preventScroll: true });
  }, [step]);

  return (
    <section className="lab-guide" aria-label="How I built it">
      <div className="guide-head">
        <span>How I built it</span>
        <span className="guide-count">
          {step} / {steps.length}
        </span>
        <button type="button" onClick={finish} aria-label="Close guide">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="guide-progress" aria-hidden="true">
        {steps.map(({ title }, index) => (
          <i key={title} data-lit={index < step} />
        ))}
      </div>
      <div className="guide-copy" key={step}>
        <h3 className="guide-title" tabIndex={-1} ref={titleRef}>
          <span className="sr-only">
            Step {step} of {steps.length}.{' '}
          </span>
          {title}
        </h3>
        <p>{body}</p>
        <div className="guide-visual">
          <Visual stage={stage} />
        </div>
      </div>
      <div className="guide-footer">
        <button
          type="button"
          aria-label="Previous step"
          onClick={() => goTo(step - 1)}
          disabled={step === 1}
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        {step === steps.length && (
          <a href="#project/spot-vision" onClick={lab.toProject}>
            Project <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
        <button
          className="guide-next"
          type="button"
          onClick={() => (step === steps.length ? finish() : goTo(step + 1))}
        >
          {step === steps.length ? (
            <>
              Done <Check size={16} aria-hidden="true" />
            </>
          ) : (
            <>
              {step === 3 ? 'Run fetch' : 'Next'} <ArrowRight size={16} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
