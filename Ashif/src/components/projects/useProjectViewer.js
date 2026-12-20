import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { projects } from '@/data/portfolioData';
import { featuredProjects, findProject, projectHash, slugFromHash } from './projectData';
import { findTrigger } from './viewerDom';
import { loadViewer } from './viewerLoader';

/**
 * Each viewer session gets one history entry, regardless of how many projects
 * are visited. Back closes the sheet and restores the selected gallery or list.
 */
export function useProjectViewer(setArchive) {
  const [viewer, setViewer] = useState(null);
  const [viewerLoaded, setViewerLoaded] = useState(false);
  const viewerRef = useRef(null);
  const returnFocusRef = useRef(null);
  const pushedRef = useRef(false);
  const restoreRef = useRef(null);

  useLayoutEffect(() => {
    viewerRef.current = viewer;
    if (viewer?.origin === 'link' && !viewer.step) {
      const project = viewer.list[viewer.index];
      findTrigger(project.featured ? 'card' : 'row', project.slug)?.scrollIntoView({
        block: 'center',
        inline: 'center',
        behavior: 'instant',
      });
    }
  });

  const preloadViewer = useCallback(() => {
    loadViewer().then(
      () => setViewerLoaded(true),
      () => {} // retry on the next focus or tap
    );
  }, []);

  const open = useCallback(
    (list, index, origin, { opener = null } = {}) => {
      const project = list[index];
      if (!project) return;

      if (origin !== 'link') {
        restoreRef.current ??= window.history.scrollRestoration;
        window.history.scrollRestoration = 'manual';
        window.history.pushState(window.history.state, '', projectHash(project.slug));
        pushedRef.current = true;
      } else {
        setArchive(!project.featured);
      }

      preloadViewer();
      setViewer({ list, index, origin, opener, dir: 1, step: 0 });
    },
    [preloadViewer, setArchive]
  );

  const openLink = useCallback(
    (slug) => {
      const project = findProject(slug);
      const list = project.featured ? featuredProjects : projects;
      open(list, list.indexOf(project), 'link');
    },
    [open]
  );

  const navigate = useCallback((dir) => {
    const current = viewerRef.current;
    if (!current || current.list.length < 2) return;
    const count = current.list.length;
    const index = (current.index + dir + count) % count;
    window.history.replaceState(window.history.state, '', projectHash(current.list[index].slug));
    setViewer({ ...current, index, dir, step: current.step + 1 });
  }, []);

  // The currently visible card can change while swiping inside the sheet.
  // Keep the horizontal strip at the same project on return.
  const close = useCallback((fromHistory = false, home = false) => {
    const current = viewerRef.current;
    if (!current) return;
    const project = current.list[current.index];
    returnFocusRef.current =
      current.origin === 'archive'
        ? current.opener
        : (findTrigger('card', project.slug) ?? findTrigger('row', project.slug) ?? current.opener);

    if (home) {
      window.history.replaceState(window.history.state, '', '#top');
      if (restoreRef.current) window.history.scrollRestoration = restoreRef.current;
      restoreRef.current = null;
    } else if (!fromHistory) {
      if (pushedRef.current) {
        window.history.back();
      } else if (slugFromHash(window.location.hash)) {
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname + window.location.search
        );
      }
    }
    pushedRef.current = false;
    setViewer(null);
  }, []);

  useLayoutEffect(() => {
    const slug = slugFromHash(window.location.hash);
    if (slug) openLink(slug);
  }, [openLink]);

  useEffect(() => {
    const onHashChange = () => {
      const slug = slugFromHash(window.location.hash);
      if (slug) {
        openLink(slug);
      } else {
        close(true);
        if (restoreRef.current) {
          window.history.scrollRestoration = restoreRef.current;
          restoreRef.current = null;
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      if (restoreRef.current) window.history.scrollRestoration = restoreRef.current;
    };
  }, [close, openLink]);

  return { viewer, viewerLoaded, preloadViewer, open, navigate, close, returnFocusRef };
}
