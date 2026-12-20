import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFocusTrap, useModalFocus, useScrollLock } from '@/components/nav/hooks';

const rooms = ['park', 'office', 'lab'];

function linkedRoom() {
  if (typeof window === 'undefined' || window.location.hash) return null;
  const room = new URLSearchParams(window.location.search).get('room');
  return rooms.includes(room) ? room : null;
}

// Expand the existing canvas in place. A second WebGL context would require
// another shader compilation, geometry upload and environment bake.
export default function useRobotLab({
  live,
  setImmersive,
  setEnvironment,
  setGuide,
  setCloseUp,
  resetView,
  throwToy,
}) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const expand = useRef(null);
  const exit = useRef(null);
  const start = useRef(null);
  const [selected, select] = useState(() => linkedRoom() || 'park');
  const [room, setRoom] = useState('lab');
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [step, setStep] = useState(0);
  const close = useCallback(() => {
    setOpen(false);
    setStep(0);
    setZoom(false);
    setRoom('lab');
    setFailed(false);
  }, []);
  const active = open && live;
  useScrollLock(active);
  useFocusTrap(root, active);
  const restore = useModalFocus(active, {
    initialRef: exit,
    containerRef: root,
    returnRef: expand,
  });

  useLayoutEffect(() => {
    if (!active) return;
    setImmersive(true);
    const color = document.querySelector('meta[name="theme-color"]');
    const old = color.content;
    color.content = '#0d1016';

    // Keep the rest of the document out of VoiceOver and keyboard navigation.
    const siblings = [];
    for (let el = root.current; el && el !== document.body; el = el.parentElement) {
      for (const other of el.parentElement.children) {
        if (
          other === el ||
          other.inert ||
          !(other instanceof HTMLElement) ||
          other.tagName === 'SCRIPT'
        )
          continue;
        other.inert = true;
        siblings.push(other);
      }
    }
    return () => {
      siblings.forEach((el) => {
        el.inert = false;
      });
      color.content = old;
      setImmersive(false);
    };
  }, [active, setImmersive]);

  // Ignore a stale import after a second tap, exit or context loss.
  useLayoutEffect(() => {
    if (!active) return;
    let current = true;
    setFailed(false);
    setEnvironment(selected).then((ok) => {
      if (!current) return;
      if (ok) {
        setRoom(selected);
        setZoom(false);
      } else setFailed(true);
    });
    return () => {
      current = false;
    };
  }, [active, selected, setEnvironment]);

  useLayoutEffect(() => {
    if (active) setGuide(step);
  }, [active, step, setGuide]);

  const finish = useCallback(() => {
    setStep(0);
    requestAnimationFrame(() => start.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!active) return;
    const key = (event) => {
      if (event.key === 'Escape') (step ? finish : close)();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [active, close, step, finish]);

  useEffect(() => {
    if (!live) {
      close();
      return;
    }
    // A direct link opens once, still respecting the manual WebGL opt-in.
    if (linkedRoom()) {
      setOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState(window.history.state, '', url);
    }
  }, [live, close]);

  return {
    root,
    start,
    expand,
    step,
    room,
    selected,
    select,
    failed,
    zoom,
    finish,
    goTo: (page) => {
      setStep(page);
      if (page === 4) throwToy();
    },
    reset: () => {
      setZoom(false);
      resetView();
    },
    toggleZoom: () => {
      setCloseUp(!zoom);
      setZoom(!zoom);
    },
    exit,
    active,
    close,
    enter: () => setOpen(true),
    toProject: () => {
      restore.current = false;
      close();
    },
  };
}
