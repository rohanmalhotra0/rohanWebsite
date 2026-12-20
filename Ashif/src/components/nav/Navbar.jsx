import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Ellipsis, House, Layers, UserRound } from 'lucide-react';
import { sections } from '@/data/portfolioData';
import useMediaQuery from '@/hooks/useMediaQuery';
import { SearchButton, Wordmark } from './BarControls';
import MobileMenu from './MobileMenu';
import ThemeToggle from './ThemeToggle';
import { usePaletteHotkeys, usePalettePreload, useScrolled, useScrollSpy } from './hooks';
import { loadPalette } from './loadPalette';
import { goToSection, isPlainClick } from './navigation';
import './navigation.css';

const SECTION_IDS = sections.map(({ id }) => id);
const PRIMARY = [
  { id: 'top', label: 'Home' },
  ...sections.filter(({ id }) => ['projects', 'experience', 'research', 'about'].includes(id)),
];
const TABS = [
  ['top', 'Home', House],
  ['projects', 'Projects', Layers],
  ['experience', 'Work', BriefcaseBusiness],
  ['about', 'About', UserRound],
];

export default function Navbar() {
  const scrolled = useScrolled(10);
  const { active, lockTo } = useScrollSpy(SECTION_IDS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [Palette, setPaletteComponent] = useState(null);
  const isDesktop = useMediaQuery('(min-width: 64rem)');

  const preloadPalette = useCallback(() => {
    loadPalette().then(
      (module) => setPaletteComponent(() => module.default),
      () => setPaletteOpen(false)
    );
  }, []);
  usePalettePreload(preloadPalette);
  const setPalette = useCallback(
    (next) => {
      preloadPalette();
      setMenuOpen(false);
      setPaletteOpen(next);
    },
    [preloadPalette]
  );
  usePaletteHotkeys(setPalette);
  useEffect(() => {
    if (isDesktop) setMenuOpen(false);
  }, [isDesktop]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const navigateTo = useCallback(
    (id) => {
      lockTo(id);
      goToSection(id);
    },
    [lockTo]
  );
  const onAnchorClick = (id) => (event) => {
    if (isPlainClick(event)) lockTo(id);
  };

  const current = active === 'education' ? 'about' : (active ?? 'top');
  const selected = (id) => (current === id ? 'location' : undefined);
  const moreActive = !TABS.some(([id]) => id === current);
  return (
    <>
      <header className="site-header" data-scrolled={scrolled}>
        <div className="container-page header-inner">
          <Wordmark onClick={onAnchorClick('top')} />
          <nav aria-label="Primary" className="nav-track">
            {PRIMARY.map(({ id, label }) => (
              <a key={id} href={'#' + id} aria-current={selected(id)} onClick={onAnchorClick(id)}>
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center justify-self-end">
            <SearchButton
              onIntent={preloadPalette}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                setPalette(true);
              }}
            />
            <ThemeToggle />
            <a
              className="nav-contact"
              href="#contact"
              aria-current={selected('contact')}
              onClick={onAnchorClick('contact')}
            >
              Contact <ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>
      <nav className="tab-dock" aria-label="Primary" hidden={paletteOpen}>
        {TABS.map(([id, label, icon]) => {
          const Icon = icon;
          return (
            <a key={id} href={'#' + id} aria-current={selected(id)} onClick={onAnchorClick(id)}>
              <Icon aria-hidden="true" />
              {label}
            </a>
          );
        })}
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setMenuOpen(true);
          }}
          aria-label="More"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          data-active={moreActive}
        >
          <Ellipsis aria-hidden="true" />
          More
        </button>
      </nav>
      <MobileMenu open={menuOpen && !isDesktop} onClose={closeMenu} onNavigate={lockTo} />
      {Palette && <Palette open={paletteOpen} onClose={closePalette} onNavigate={navigateTo} />}
    </>
  );
}
