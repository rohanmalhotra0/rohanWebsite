// Each photo has smaller copies next to it, <name>-<width>.webp, made from
// source-images/me at the same framing. The original file is the largest size.
export const VARIANT_WIDTHS = [400, 600, 900];

/** srcset with every generated width below the original, then the original. */
export function srcSetFor(photo) {
  return [
    ...VARIANT_WIDTHS.filter((width) => width < photo.width).map(
      (width) => `${photo.src.replace(/\.webp$/, `-${width}.webp`)} ${width}w`
    ),
    `${photo.src} ${photo.width}w`,
  ].join(', ');
}

