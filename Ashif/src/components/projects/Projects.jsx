import { lazy, Suspense, useCallback, useState } from 'react';
import { Container, Section, SectionHeader } from '@/components/primitives/Section';
import { projects } from '@/data/portfolioData';
import { cn } from '@/lib/utils';
import FeaturedWork from './FeaturedWork';
import ProjectArchive from './ProjectArchive';
import { featuredProjects } from './projectData';
import { useProjectViewer } from './useProjectViewer';
import { lazyViewer } from './viewerLoader';

const ProjectViewer = lazy(lazyViewer);

function ViewSwitch({ archive, setArchive }) {
  return (
    <div
      role="group"
      aria-label="Project view"
      className="inline-flex rounded-full bg-fg/[0.06] p-1"
    >
      {['Featured', `All ${projects.length}`].map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={archive === Boolean(index)}
          aria-controls="projects-list"
          onClick={() => setArchive(Boolean(index))}
          className={cn(
            'relative min-h-9 rounded-full px-3 text-[13px] font-medium transition-colors before:absolute before:-inset-y-1 before:inset-x-0 sm:px-5 sm:text-sm',
            archive === Boolean(index)
              ? 'bg-surface text-fg shadow-sm ring-1 ring-fg/5 dark:bg-surface-2'
              : 'text-muted hover:text-fg'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function Projects() {
  const [archive, setArchive] = useState(false);
  const { viewer, viewerLoaded, preloadViewer, open, navigate, close, returnFocusRef } =
    useProjectViewer(setArchive);

  const openFeatured = useCallback(
    (index, opener) => open(featuredProjects, index, 'featured', { opener }),
    [open]
  );
  const openFromArchive = useCallback(
    (list, index, opener) => open(list, index, 'archive', { opener }),
    [open]
  );

  return (
    <Section id="projects" className="max-[360px]:pt-7">
      <Container>
        <SectionHeader
          title="Projects"
          className="flex flex-wrap items-center justify-between gap-2"
          aside={<ViewSwitch archive={archive} setArchive={setArchive} />}
        />
        <div id="projects-list" className="mt-7 max-[360px]:mt-3 sm:mt-10">
          {archive ? (
            <ProjectArchive
              projects={projects}
              onOpen={openFromArchive}
              onPreload={preloadViewer}
            />
          ) : (
            <FeaturedWork
              projects={featuredProjects}
              onOpen={openFeatured}
              onPreload={preloadViewer}
            />
          )}
        </div>
      </Container>

      {viewerLoaded && (
        <Suspense fallback={null}>
          <ProjectViewer
            viewer={viewer}
            onNavigate={navigate}
            onClose={close}
            returnFocusRef={returnFocusRef}
          />
        </Suspense>
      )}
    </Section>
  );
}
