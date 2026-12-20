import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Button from '@/components/primitives/Button';
import { TechList } from '@/components/primitives/Tag';
import { cn } from '@/lib/utils';
import { imageSize, projectLinks, projectMeta } from './projectData';
import { lockScroll, preloadImage } from './viewerDom';
import './viewer.css';

function Slide({ project, titleId, onHome }) {
  const { width, height } = imageSize(project);
  const links = projectLinks(project);
  const spot = project.slug === 'spot-vision';
  return (
    <article
      className={cn(
        'grid items-center gap-5 px-5 pt-2 sm:gap-8 sm:p-7 sm:pt-3',
        !links.length && !spot && 'pb-[max(2rem,env(safe-area-inset-bottom))]',
        project.imageUrl && 'lg:grid-cols-[1.45fr_1fr] lg:gap-10 lg:px-9 lg:pb-9'
      )}
    >
      {project.imageUrl && (
        <div className="grid aspect-[8/5] place-items-center overflow-hidden rounded-2xl bg-surface-2">
          <img
            src={project.imageUrl}
            alt={project.imageAlt || ''}
            width={width}
            height={height}
            draggable="false"
            className="size-full min-h-0 select-none object-contain"
          />
        </div>
      )}
      <div>
        <p className="text-sm text-subtle">{projectMeta(project)}</p>
        <h2
          id={titleId}
          className="type-heading mt-2 text-[28px] leading-[1.1] text-balance sm:text-4xl"
        >
          {project.title}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-pretty">{project.description}</p>
        {project.longDescription && (
          <p className="mt-3 text-[15px] leading-relaxed text-pretty text-muted">
            {project.longDescription}
          </p>
        )}
        <TechList items={project.tags} className="mt-4" />
        {(links.length > 0 || spot) && (
          <div className="project-actions mt-6 flex flex-wrap gap-2">
            {links.map((link, index) => (
              <Button
                key={link.kind}
                href={link.href}
                variant={index === 0 ? 'primary' : 'secondary'}
                size="md"
              >
                {link.label}
                <ArrowUpRight aria-hidden="true" className="size-4" />
                <span className="sr-only"> (opens in a new tab)</span>
              </Button>
            ))}
            {spot && (
              <Button type="button" onClick={onHome}>
                Try the robot <ArrowUpRight aria-hidden="true" className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function IconButton({ label, shortcut, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-keyshortcuts={shortcut}
      title={label}
      onClick={onClick}
      className="inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-fg/[0.06] active:bg-fg/10"
    >
      {children}
    </button>
  );
}

function Sheet({ viewer, onNavigate, onClose, titleId, onHome }) {
  const { list, index, dir, step } = viewer;
  const project = list[index];
  const sheet = useRef(null);
  const swipe = useRef(null);
  const dragY = useRef(null);
  const count = list.length;

  useEffect(() => {
    preloadImage(list[(index + 1) % count].imageUrl);
    preloadImage(list[(index - 1 + count) % count].imageUrl);
  }, [list, index, count]);

  // Leave vertical scrolling, edge-back gestures and pinch zoom to Safari.
  const beginSwipe = (event) => {
    const touch = event.touches[0];
    swipe.current =
      event.touches.length === 1 && touch.clientX > 28 && touch.clientX < innerWidth - 28
        ? touch
        : null;
  };
  const endSwipe = (event) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) > Math.max(56, 1.8 * Math.abs(dy))) onNavigate(dx > 0 ? -1 : 1);
  };

  const settleSheet = (event) => {
    if (dragY.current === null) return;
    const offset = event.clientY - dragY.current;
    dragY.current = null;
    sheet.current.style.removeProperty('translate');
    sheet.current.style.removeProperty('transition');
    if (event.type === 'pointerup' && offset > 80) onClose();
  };

  return (
    <div
      ref={sheet}
      className={cn(
        'project-sheet flex max-h-[calc(100dvh_-_max(1.5rem,env(safe-area-inset-top)))] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] bg-surface shadow-2xl transition-[translate] duration-200 sm:max-h-[calc(100dvh_-_3rem)] sm:rounded-[26px]',
        project.imageUrl && 'lg:max-w-[72rem]'
      )}
    >
      <div
        className="flex shrink-0 touch-none items-center gap-2 pt-3 pb-1 pr-2 pl-5 select-none sm:py-2 sm:pr-4 sm:pl-7"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.target.closest('button') || window.innerWidth >= 640)
            return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragY.current = event.clientY;
          sheet.current.style.transition = 'none';
        }}
        onPointerMove={(event) => {
          if (dragY.current === null || !event.isPrimary) return;
          sheet.current.style.translate = `0 ${Math.max(0, event.clientY - dragY.current)}px`;
        }}
        onPointerUp={settleSheet}
        onPointerCancel={settleSheet}
      >
        <p className="mr-auto text-sm font-medium text-muted">
          {index + 1} of {count}
        </p>
        <span
          aria-hidden="true"
          className="absolute top-1.5 left-1/2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-line-strong sm:hidden"
        />
        <div className="flex items-center">
          {count > 1 && (
            <>
              <IconButton
                label="Previous project"
                shortcut="ArrowLeft"
                onClick={() => onNavigate(-1)}
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
              </IconButton>
              <IconButton label="Next project" shortcut="ArrowRight" onClick={() => onNavigate(1)}>
                <ChevronRight aria-hidden="true" className="size-5" />
              </IconButton>
              <span aria-hidden="true" className="mx-2 h-5 w-px bg-line" />
            </>
          )}
          <IconButton label="Close" shortcut="Escape" onClick={() => onClose()}>
            <X aria-hidden="true" className="size-5" />
          </IconButton>
        </div>
      </div>
      <p className="sr-only" role="status">
        {step > 0 && `${project.title}, ${index + 1} of ${count}`}
      </p>
      <div
        key={project.slug}
        className="min-h-0 overflow-y-auto overscroll-contain"
        onTouchStart={beginSwipe}
        onTouchEnd={endSwipe}
        onTouchCancel={() => {
          swipe.current = null;
        }}
      >
        <div className={step ? 'project-slide' : ''} style={{ '--direction': dir }}>
          <Slide project={project} titleId={titleId} onHome={onHome} />
        </div>
      </div>
    </div>
  );
}

/** Native dialog owns inertness, focus trapping and Escape. */
export default function ProjectViewer({ viewer, onNavigate, onClose, returnFocusRef }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const home = useRef(false);
  const open = Boolean(viewer);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    const unlock = lockScroll();
    return () => {
      unlock();
      dialog.close();
      delete dialog.dataset.closing;
      const target = home.current ? document.getElementById('top') : returnFocusRef.current;
      returnFocusRef.current = null;
      if (target?.isConnected) {
        const focusTarget = home.current
          ? target.querySelector('.robot-stage button:not(:disabled)')
          : target;
        focusTarget?.focus({ preventScroll: true });
        target.scrollIntoView({
          behavior: 'instant',
          block: home.current ? 'start' : 'nearest',
          inline: 'center',
        });
      }
      home.current = false;
    };
  }, [open, returnFocusRef]);

  const dismiss = () => {
    const dialog = dialogRef.current;
    if (!dialog.open || dialog.dataset.closing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !dialog.animate) {
      onClose(false, home.current);
      return;
    }
    dialog.dataset.closing = 'true';
    const fade = dialog.animate({ opacity: [1, 0] }, { duration: 150, easing: 'ease-out' });
    fade.onfinish = () => {
      if (dialog.dataset.closing) onClose(false, home.current);
    };
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          onNavigate(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
      tabIndex={-1}
      className="project-dialog fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-end justify-items-center overflow-hidden overscroll-contain border-0 bg-transparent p-0 text-fg outline-none backdrop:bg-[#070d1d]/45 open:grid sm:items-center sm:p-6"
    >
      {viewer && (
        <Sheet
          viewer={viewer}
          titleId={titleId}
          onNavigate={onNavigate}
          onClose={dismiss}
          onHome={() => {
            home.current = true;
            dismiss();
          }}
        />
      )}
    </dialog>
  );
}
