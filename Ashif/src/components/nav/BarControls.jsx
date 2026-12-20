import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PALETTE_SHORTCUT_ARIA } from './platform';
import { ICON_BUTTON } from './styles';

export function Wordmark({ onClick, className }) {
  return (
    <a
      href="#top"
      onClick={onClick}
      aria-label="Rohan Malhotra, home"
      className={cn('brand-mark inline-flex h-11 items-center', className)}
    >
      <svg viewBox="0 0 64 32" fill="currentColor" aria-hidden="true">
        <g transform="translate(6 2) skewX(-11)">
          <path
            fillRule="evenodd"
            d="M0 28V0h13.5C21 0 24 3.9 24 9.2c0 4.2-2.3 7.5-6.3 8.8L25 28h-9.2l-6.1-9H8v9zM8 6.7v6h5c2 0 3.1-1.3 3.1-3S15 6.7 13 6.7z"
          />
          <path d="M25.5 28V0h8.4l7 12.3L47.7 0h8.4v28h-7.7V12.2l-7.2 12.3h-1L33 12.2V28z" />
        </g>
      </svg>
    </a>
  );
}

export function SearchButton({ onClick, onIntent }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={onIntent}
      onFocus={onIntent}
      aria-label="Search"
      title="Search (⌘K or Ctrl+K)"
      aria-haspopup="dialog"
      aria-keyshortcuts={PALETTE_SHORTCUT_ARIA}
      className={ICON_BUTTON}
    >
      <Search size={19} strokeWidth={1.9} aria-hidden="true" />
    </button>
  );
}
