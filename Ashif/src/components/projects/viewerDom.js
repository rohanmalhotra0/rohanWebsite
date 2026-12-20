// Small DOM helpers for the project viewer.

/**
 * Locks page scroll while the viewer is open and returns the unlock function.
 * The scrollbar's gutter is kept so nothing on the page shifts sideways.
 */
export function lockScroll() {
  const html = document.documentElement;
  const previous = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
  if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable';
  html.style.overflow = 'hidden';
  return () => {
    html.style.overflow = previous.overflow;
    html.style.scrollbarGutter = previous.gutter;
  };
}

/** The link that opens a project: `kind` is 'card' (featured) or 'row' (archive). */
export const findTrigger = (kind, slug) =>
  document.querySelector(`[data-project-trigger="${kind}:${slug}"]`);

const preloaded = new Set();

/** Starts loading an image so it is decoded by the time it is shown. */
export function preloadImage(src) {
  if (!src || preloaded.has(src)) return;
  preloaded.add(src);
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
}
