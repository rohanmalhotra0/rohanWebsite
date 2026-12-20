import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Images } from 'lucide-react';
import { photos } from '@/data/portfolioData';
import { cn } from '@/lib/utils';
import { srcSetFor } from './images';

// The full album follows the order of the three visible photographs.
const coverIds = ['portrait', 'paragliding', 'basketball'];
const album = [
  ...coverIds.map((id) => photos.find((photo) => photo.id === id)).filter(Boolean),
  ...photos.filter(({ id }) => !coverIds.includes(id)),
];
const cover = album.slice(0, 3);
function OpenOriginal({ photos, view }) {
  useEffect(() => {
    if (view) window.location.assign(photos[view.index].src);
  }, [photos, view]);
  return null;
}

const Lightbox = lazy(() => import('./Lightbox').catch(() => ({ default: OpenOriginal })));

export default function Gallery({ className }) {
  const [view, setView] = useState(null);
  const [viewerWanted, setViewerWanted] = useState(false);
  const list = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    if (viewerWanted || !list.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setViewerWanted(true);
      },
      { rootMargin: '240px' }
    );
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [viewerWanted]);

  function open(event, index) {
    opener.current = event.currentTarget;
    setViewerWanted(true);
    setView({ index, direction: 0 });
  }

  function navigate(direction, target) {
    setView((current) =>
      current && {
        index: target ?? (current.index + direction + album.length) % album.length,
        direction,
      }
    );
  }

  function close() {
    setView(null);
    opener.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <div
        ref={list}
        role="group"
        aria-label="Photo album"
        className={cn(
          'grid aspect-[1.32] w-full grid-cols-[1.46fr_1fr] grid-rows-2 gap-2 sm:gap-3 md:aspect-[1.1] lg:aspect-[1.32]',
          className
        )}
      >
        {cover.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            aria-haspopup="dialog"
            aria-label={`View ${album.length} photos, starting with ${photo.alt}`}
            onClick={(event) => open(event, index)}
            onPointerEnter={() => setViewerWanted(true)}
            onFocus={() => setViewerWanted(true)}
            className="group relative min-h-0 cursor-zoom-in overflow-hidden rounded-2xl bg-surface-2 first:row-span-2"
          >
            <img
              src={photo.src}
              srcSet={srcSetFor(photo)}
              sizes={index === 0
                ? '(min-width: 1280px) 330px, (min-width: 768px) 27vw, 55vw'
                : '(min-width: 1280px) 228px, (min-width: 768px) 18vw, 38vw'}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
              className={cn(
                'size-full object-cover transition-transform duration-500 ease-out-expo motion-safe:group-hover:scale-[1.045]',
                photo.id === 'basketball' && 'object-[50%_32%]',
                photo.id === 'portrait' && 'object-[50%_35%]'
              )}
            />
            {index === 2 && (
              <span className="absolute right-2 bottom-2 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-medium text-white backdrop-blur-sm sm:right-3 sm:bottom-3 sm:text-sm">
                <Images aria-hidden="true" className="size-4" />
                {album.length} photos
              </span>
            )}
          </button>
        ))}
      </div>
      {viewerWanted && (
        <Suspense fallback={null}>
          <Lightbox photos={album} view={view} onNavigate={navigate} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
