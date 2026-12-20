import { useEffect, useRef } from 'react';

// Keep SSR and keyboard navigation instantly readable. Animate only elements
// below the initial viewport, and start just before they scroll into view.
export default function Reveal({ as = 'div', delay = 0, y = 10, children, ...props }) {
  const Element = as;
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (
      !node ||
      !window.IntersectionObserver ||
      !node.animate ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      node.getBoundingClientRect().top < window.innerHeight
    )
      return;
    let animation;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (node.matches(':focus-within')) return;
        animation = node.animate(
          [
            { opacity: 0.68, transform: `translateY(${y}px)` },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 320,
            delay: delay * 1000,
            easing: 'cubic-bezier(.2,.7,.1,1)',
            fill: 'backwards',
          }
        );
      },
      { rootMargin: '36px' }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, [delay, y]);
  return (
    <Element ref={ref} data-reveal="" {...props}>
      {children}
    </Element>
  );
}
