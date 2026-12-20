import { useLayoutEffect, useRef } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  FileText,
  GraduationCap,
  Mail,
  MessageCircle,
  UserRound,
  X,
} from 'lucide-react';
import { profile } from '@/data/portfolioData';
import { focusChat } from '@/lib/events';
import { useScrollLock } from './hooks';
import { ICON_BUTTON } from './styles';

const LINKS = [
  ['about', 'About me', UserRound],
  ['education', 'Education', GraduationCap],
  ['research', 'Research papers', BookOpen],
  ['/resume', 'Résumé', FileText],
  ['contact', 'Contact', Mail],
];

export default function MobileMenu({ open, onClose, onNavigate }) {
  const sheet = useRef(null);
  const origin = useRef(null);
  useScrollLock(open);

  useLayoutEffect(() => {
    const el = sheet.current;
    if (!open) return;
    el.showModal();
    return () => el.close();
  }, [open]);

  return (
    <dialog
      ref={sheet}
      id="mobile-menu"
      aria-label="More"
      data-nav-dialog=""
      className="mobile-sheet"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === sheet.current) onClose();
      }}
    >
      <div className="sheet-inner">
        <div
          className="sheet-handle"
          aria-hidden="true"
          onPointerDown={(event) => {
            origin.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (origin.current == null) return;
            const dy = Math.max(0, event.clientY - origin.current);
            sheet.current.style.translate = '0 ' + dy + 'px';
          }}
          onPointerCancel={() => {
            origin.current = null;
            sheet.current.style.translate = '';
          }}
          onPointerUp={(event) => {
            if (origin.current != null && event.clientY - origin.current > 60) onClose();
            origin.current = null;
            sheet.current.style.translate = '';
          }}
        />
        <div className="mb-3 flex items-center justify-between pl-2">
          <h2 className="text-[25px] font-semibold tracking-tight">More</h2>
          <button className={ICON_BUTTON} type="button" onClick={onClose} aria-label="Close menu">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="More destinations">
          {LINKS.map(([id, label, icon]) => {
            const Icon = icon;
            return (
              <a
                key={id}
                href={'#' + id}
                onClick={() => {
                  onClose();
                  onNavigate(id);
                }}
              >
                <Icon aria-hidden="true" />
                {label}
                <ChevronRight aria-hidden="true" />
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onClose();
              requestAnimationFrame(() => focusChat());
            }}
          >
            <MessageCircle aria-hidden="true" />
            Ask RohanGPT
            <ArrowUpRight aria-hidden="true" />
          </button>
        </nav>
        <div className="mt-3 flex justify-evenly text-sm font-medium text-accent-strong">
          <a
            href={profile.github}
            className="inline-flex min-h-11 items-center"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a
            href={profile.linkedin}
            className="inline-flex min-h-11 items-center"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn
          </a>
          <a href={`mailto:${profile.email}`} className="inline-flex min-h-11 items-center">
            Email
          </a>
        </div>
      </div>
    </dialog>
  );
}
