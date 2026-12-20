/**
 * Research thumbnails ship as `name.webp` (1200px wide) with `name-600.webp`
 * and `name-900.webp` beside it in public/img/research/.
 */
const VARIANT_WIDTHS = [600, 900];
const FULL_WIDTH = 1200;

export const thumbnailSrcSet = (url) => {
  if (!/\.webp$/.test(url ?? '')) return undefined;
  return [
    ...VARIANT_WIDTHS.map((width) => `${url.replace(/\.webp$/, `-${width}.webp`)} ${width}w`),
    `${url} ${FULL_WIDTH}w`,
  ].join(', ');
};

// 59% of a third of the page on desktop, a small inset thumbnail on phones.
export const THUMBNAIL_SIZES = '(min-width: 1280px) 224px, (min-width: 768px) 18vw, 15vw';

/** If a size variant is missing, drop srcset so the browser falls back to `src`. */
export const dropSrcSetOnError = (event) => {
  const image = event.currentTarget;
  if (image.hasAttribute('srcset')) image.removeAttribute('srcset');
};
