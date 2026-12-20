import { lazy, Suspense, useState } from 'react';
import { assetUrl } from '@/data/portfolioData';
import {
  ArrowRight,
  BookOpen,
  Bone,
  Box,
  Expand,
  Hand,
  Music2,
  Play,
  ScanLine,
} from 'lucide-react';
import useMediaQuery from '@/hooks/useMediaQuery';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import SpinHint from './SpinHint';
import useRobotScene from './useRobotScene';
import useRobotLab from './useRobotLab';
import LabHeader from './LabHeader';
import './lab.css';

// Keep the scene usable if a guide chunk is unavailable after a deploy.
const LabGuide = lazy(() =>
  import('./LabGuide').catch(() => ({
    default: function OfflineGuide({ lab }) {
      return (
        <button type="button" className="lab-start" onClick={lab.finish}>
          Guide unavailable · Back to Spot
        </button>
      );
    },
  }))
);

const LIVE_LABEL =
  'Interactive four-legged robot. Drag to spin, tap the robot to wave, or move the toy to play fetch.';
const STILL_LABEL = 'A four-legged robot with an arm, standing on a lab floor.';
// The poster fills the stage width on phones and about 55vw from lg up; an
// 800px copy covers 1x screens and most phones below 2x. Keep in sync with
// the preload in index.html.
const POSTER_SIZES = '(min-width: 1024px) 55vw, 100vw';
const posterSrcSet = (theme) =>
  `${assetUrl(`img/hero/robot-${theme}-800.webp?v=3`)} 800w, ${assetUrl(`img/hero/robot-${theme}.webp?v=3`)} 1600w`;

/**
 * The robot stage: a poster still that paints immediately, cross-faded to
 * the live three.js scene once its chunk has loaded and drawn a frame.
 */
export default function RobotStage() {
  const { theme } = useTheme();
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const stage = useRobotScene({ reducedMotion: reduced });
  const [posterFailed, setPosterFailed] = useState(false);
  const { live, status, canRun } = stage;
  const lab = useRobotLab(stage);
  const busy = status !== 'idle';
  const guiding = lab.step > 0;
  const commands = [
    {
      label: 'Fetch',
      icon: Bone,
      run: stage.throwToy,
      active: busy && !['waving', 'dancing', 'scanning'].includes(status),
    },
    { label: 'Wave', icon: Hand, run: stage.wave, active: status === 'waving' },
    { label: 'Dance', icon: Music2, run: stage.dance, active: status === 'dancing' },
  ];

  if (lab.active)
    commands.push({
      label: 'Scan',
      icon: ScanLine,
      run: stage.scan,
      active: status === 'scanning',
    });

  return (
    <div className="robot-stage">
      {lab.active && <div className="robot-spacer" aria-hidden="true" />}
      <div
        ref={lab.root}
        className={lab.active ? 'robot-lab' : 'robot-standard'}
        data-theme={lab.active ? 'dark' : undefined}
        data-room={lab.active ? lab.room : undefined}
        data-guiding={guiding || undefined}
        role={lab.active ? 'dialog' : undefined}
        aria-modal={lab.active || undefined}
        aria-label={lab.active ? 'Spot interactive 3D demo' : undefined}
      >
        {lab.active && <LabHeader lab={lab} status={status} />}
        <div className="robot-view">
          <div role="img" aria-label={live ? LIVE_LABEL : STILL_LABEL} className="absolute inset-0">
            {posterFailed ? null : (
              <img
                ref={stage.posterRef}
                src={assetUrl(`img/hero/robot-${theme}.webp?v=3`)}
                srcSet={posterSrcSet(theme)}
                sizes={POSTER_SIZES}
                alt=""
                width={1600}
                height={1600}
                fetchPriority="high"
                draggable={false}
                onError={() => setPosterFailed(true)}
                // The poster is the scene's first frame, sized like the camera
                // frames it (square, cropped at most 28% on wide stages). It
                // stays opaque under the canvas while that fades in, then drops
                // out, so the swap never ghosts.
                className={cn(
                  'absolute left-1/2 top-1/2 size-[min(100cqw,138.9cqh)] max-w-none -translate-x-1/2 -translate-y-1/2 select-none transition-opacity duration-0',
                  live && 'opacity-0 delay-300'
                )}
              />
            )}
            <div
              ref={stage.hostRef}
              className={cn(
                'absolute inset-0 opacity-0 transition-opacity duration-250 ease-out',
                live && 'opacity-100'
              )}
            />
          </div>

          {/* Grab handle that the scene keeps over the toy while it lies on the
            floor (shown and positioned by the scene). Only this small area
            blocks touch scrolling, so dragging the toy works on phones. */}
          <div
            ref={stage.handleRef}
            aria-hidden="true"
            className="absolute left-0 top-0 hidden size-11 cursor-grab touch-none rounded-full pointer-coarse:size-16"
          />

          {/* Inset for the robot's camera: the canvas draws its view into this
            rect and fades it in (opacity set by the scene) only during a
            fetch. Phones skip it; the stage is too short to share. */}
          <div
            ref={stage.frameRef}
            aria-hidden="true"
            className="robot-feed pointer-events-none absolute top-6 right-[5%] h-[99px] w-[176px] opacity-0 transition-opacity duration-300 ease-linear max-lg:hidden xl:h-[117px] xl:w-[208px]"
          >
            <div className="absolute inset-0 overflow-hidden rounded-lg ring-1 ring-inset ring-fg/10">
              <div
                ref={stage.boxRef}
                className="absolute left-0 top-0 rounded-[3px] border border-accent opacity-0"
              >
                <span className="absolute left-0 top-0 rounded-br-[3px] bg-accent px-1 font-mono text-[9px] leading-[14px] text-accent-ink">
                  toy
                </span>
              </div>
            </div>
            <p
              ref={stage.hudRef}
              className="absolute right-0 top-full mt-1 whitespace-nowrap font-mono text-[10px] leading-4 text-subtle lg:text-[11px]"
            >
              cam0 · simulated · idle
            </p>
          </div>

          {guiding && (
            <div
              ref={stage.markerRef}
              className="lab-marker"
              data-detect={lab.step === 2 || undefined}
              aria-hidden="true"
            >
              {lab.step === 2 && <i />}
              <span>{['', 'Toy', 'Detection', 'Camera', 'Target'][lab.step]}</span>
            </div>
          )}
          {live && !lab.active && <SpinHint hidden={busy || stage.touched} />}
          <p className="sr-only" aria-live="polite">
            {stage.message}
          </p>
        </div>

        {guiding && (
          <Suspense
            fallback={
              <button className="lab-start" type="button" onClick={lab.finish}>
                Cancel guide
              </button>
            }
          >
            <LabGuide lab={lab} stage={stage} />
          </Suspense>
        )}
        <div
          className="robot-nav"
          hidden={guiding}
          ref={stage.controlsRef}
          role="group"
          aria-label="Robot controls"
        >
          {stage.unavailable ? (
            <a
              className="inline-flex min-h-11 items-center gap-2 text-sm text-muted"
              href="#experience"
            >
              <Box size={17} aria-hidden="true" /> My robotics work
            </a>
          ) : canRun ? (
            <div className="robot-actions">
              <button type="button" onClick={stage.runDemo}>
                <Play size={16} fill="currentColor" aria-hidden="true" /> Play with the robot
              </button>
            </div>
          ) : (
            <div className="robot-actions" aria-busy={!live}>
              {commands.map(({ label, icon, run, active }) => {
                const Icon = icon;
                return (
                  <button
                    key={label}
                    type="button"
                    disabled={!live || (busy && label !== 'Fetch')}
                    onClick={run}
                    data-busy={active}
                  >
                    <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
              <span hidden={lab.active} className="robot-expand">
                <span className="robot-divider" aria-hidden="true" />
                <button
                  type="button"
                  ref={lab.expand}
                  className="expand-action"
                  disabled={!live}
                  onClick={lab.enter}
                  aria-haspopup="dialog"
                  aria-label="Explore rooms in full-screen 3D view"
                  title="Explore 3D rooms"
                >
                  <Expand size={16} aria-hidden="true" />
                  <span>Explore</span>
                </button>
              </span>
            </div>
          )}
          {lab.active && (
            <button className="lab-start" type="button" ref={lab.start} onClick={() => lab.goTo(1)}>
              <BookOpen size={17} aria-hidden="true" />
              How I built it
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
