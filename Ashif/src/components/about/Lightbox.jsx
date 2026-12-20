import { useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useScrollLock } from '@/components/nav/hooks';
import Button from '@/components/primitives/Button';
import { srcSetFor } from './images';

/** A native modal, with arrow keys, a photo strip and one-finger swipes. */
export default function Lightbox({ photos, view, onNavigate, onClose }) {
  const dialogRef = useRef(null);
  const imageRef = useRef(null);
  const drag = useRef(null);
  const open = Boolean(view);
  useScrollLock(open);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useLayoutEffect(() => {
    if (!view || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const slide = imageRef.current?.animate?.(
      [{ opacity: 0.3, translate: `${view.direction * 48}px` }, { opacity: 1, translate: '0' }],
      { duration: 210, easing: 'cubic-bezier(.16,1,.3,1)' }
    );
    return () => slide?.cancel();
  }, [view]);

  const index = view?.index ?? 0;
  const photo = photos[index];
  const close = () => dialogRef.current.close();

  function handleKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    onNavigate(event.key === 'ArrowRight' ? 1 : -1);
  }

  function beginDrag(event) {
    if (!event.isPrimary || event.button !== 0 || window.visualViewport?.scale > 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      outside: event.target === event.currentTarget,
    };
  }

  function move(event) {
    if (!event.isPrimary || !drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    imageRef.current.style.translate = Math.abs(dx) > Math.abs(dy)
      ? `${dx * 0.6}px`
      : `0 ${Math.max(0, dy) * 0.6}px`;
  }

  function endDrag(event) {
    const start = drag.current;
    if (!start || !event.isPrimary) return;
    drag.current = null;
    imageRef.current.style.translate = '';
    if (event.type === 'pointercancel') return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const threshold = event.timeStamp - start.time < 220 ? 24 : 56;
    if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy)) {
      onNavigate(dx < 0 ? 1 : -1);
    } else if (dy > 70 || (start.outside && Math.hypot(dx, dy) < 8)) {
      close();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      data-theme="dark"
      aria-label="Photos"
      onClose={onClose}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-bg p-0 text-fg backdrop:bg-bg"
    >
      {open && (
        <div className="flex size-full flex-col px-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <p aria-hidden="true" className="pl-1 text-sm text-muted">
              {index + 1} / {photos.length}
            </p>
            <Button variant="ghost" aria-label="Close photos" onClick={close} className="size-11 p-0">
              <X aria-hidden="true" className="size-5" />
            </Button>
          </div>

          <div
            className="flex min-h-0 flex-1 touch-pinch-zoom items-center justify-center py-3"
            onPointerDown={beginDrag}
            onPointerMove={move}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <img
              ref={imageRef}
              key={photo.id}
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              draggable={false}
              className="h-auto max-h-full w-auto min-w-0 max-w-full rounded-xl object-contain select-none"
            />
          </div>

          <div className="mx-auto grid w-full max-w-2xl grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-6">
            <Button variant="secondary" aria-label="Previous photo" onClick={() => onNavigate(-1)} className="size-11 p-0">
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Button>
            <div className="min-w-0 text-center">
              <p className="text-[15px] leading-6 font-medium text-fg">{photo.label}</p>
              {photo.caption && (
                <p className="mx-auto max-w-md text-balance text-[13px] leading-5 text-muted">
                  {photo.caption}
                </p>
              )}
            </div>
            <Button variant="secondary" aria-label="Next photo" onClick={() => onNavigate(1)} className="size-11 p-0">
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
          </div>

          <div aria-label="All photos" role="group" className="mt-3 flex justify-center [@media(height<34rem)]:hidden">
            {photos.map((item, target) => (
              <button
                key={item.id}
                aria-label={`Show photo ${target + 1}, ${item.label}`}
                aria-current={target === index ? 'true' : undefined}
                className="group grid size-11 place-items-center sm:size-14"
                type="button"
                onClick={() => onNavigate(Math.sign(target - index), target)}
              >
                <img
                  src={item.src}
                  srcSet={srcSetFor(item)}
                  sizes="44px"
                  alt=""
                  width={item.width}
                  height={item.height}
                  draggable={false}
                  className="size-9 rounded-lg object-cover opacity-55 transition-[opacity,scale] group-hover:opacity-100 group-aria-current:scale-105 group-aria-current:opacity-100 group-aria-current:ring-2 group-aria-current:ring-fg sm:size-11"
                />
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            Photo {index + 1} of {photos.length}. {photo.alt}
          </p>
        </div>
      )}
    </dialog>
  );
}
