import { useEffect, useState } from 'react';
import { loadActivity } from './githubActivity.js';

/** Read the session cache or fetch once the About section is within a screen. */
export default function useGitHubActivity(ref) {
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return;

    let active = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        loadActivity().then((value) => {
          if (active) setActivity(value);
        });
      },
      { rootMargin: '100% 0px' }
    );
    observer.observe(element.closest('section') ?? element);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [ref]);

  return activity;
}
