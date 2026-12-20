import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, MessageCircle, X } from 'lucide-react';
import { useScrollLock } from '@/components/nav/hooks';
import Button from '@/components/primitives/Button';
import { Container, Section } from '@/components/primitives/Section';
import { FOCUS_CHAT } from '@/lib/events';
import './chat.css';

const isChatHash = () => ['#rohangpt', '#chat'].includes(window.location.hash);
const loadChat = () => import('./ChatPanel');
const ChatPanel = lazy(() =>
  loadChat().catch(() => ({
    default: () => (
      <p role="alert" className="m-auto max-w-xs p-5 text-center text-muted">
        Chat couldn’t load. Please check your connection or <a className="link" href="#contact">send me a message</a>.
      </p>
    ),
  }))
);

function preload() {
  loadChat().catch(() => {});
}

export default function RohanGPT() {
  const dialog = useRef(null);
  const origin = useRef(null);
  const [request, setRequest] = useState(null);
  const [visited, setVisited] = useState(false);
  const open = request !== null;
  useScrollLock(open);

  const start = useCallback((prompt = '') => {
    setVisited(true);
    setRequest({ prompt });
  }, []);

  useEffect(() => {
    let frame;
    const onChat = (event) => {
      const prompt = event.detail?.prompt;
      // Let the command palette release its focus trap before opening.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => start(typeof prompt === 'string' ? prompt.trim() : ''));
    };
    const syncHash = () => {
      if (isChatHash()) start();
      else setRequest(null);
    };
    if (isChatHash()) start();
    window.addEventListener('hashchange', syncHash);
    window.addEventListener(FOCUS_CHAT, onChat);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener(FOCUS_CHAT, onChat);
    };
  }, [start]);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!open) {
      node.close();
      return;
    }
    if (!node.open) node.showModal();

    // On iOS, the keyboard both shrinks and pans the visible viewport.
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      node.toggleAttribute('data-compact', viewport.height < 315);
      node.style.setProperty('--chat-height', `${viewport.height}px`);
      node.style.setProperty('--chat-top', `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [open]);

  function endDrag(event) {
    if (origin.current === null || !event.isPrimary) return;
    const distance = event.clientY - origin.current;
    origin.current = null;
    dialog.current.style.translate = '';
    if (event.type === 'pointerup' && distance > 65) finish();
  }

  function finish() {
    setRequest(null);
    // Repeating the same Chat link must open the sheet again.
    if (isChatHash()) {
      history.replaceState(history.state, '', window.location.pathname + window.location.search);
    }
  }

  return (
    <Section id="rohangpt" className="bg-surface py-8 sm:py-10">
      <Container className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center sm:gap-10">
        <div>
          <h2 className="text-2xl leading-tight font-semibold tracking-[-0.035em] text-fg sm:text-[1.75rem]">
            Ask about my work
          </h2>
          <p className="mt-1.5 text-pretty text-[15px] leading-6 text-muted">
            RohanGPT answers questions from my résumé and project notes.
          </p>
        </div>
        <Button
          onPointerEnter={preload}
          onFocus={preload}
          onClick={() => start()}
          aria-haspopup="dialog"
          variant="secondary"
          size="lg"
          className="shrink-0"
        >
          <MessageCircle className="size-[18px] text-accent-strong" aria-hidden="true" />
          Open chat
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Button>
      </Container>

      <dialog
        ref={dialog}
        aria-labelledby="chat-title"
        className="portfolio-chat"
        onCancel={(event) => {
          event.preventDefault();
          finish();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) finish();
        }}
      >
        <div className="flex h-full flex-col bg-surface">
          <div
            className="chat-titlebar relative flex shrink-0 items-center justify-between gap-4 border-b border-line py-2 pr-3 pl-5"
            onPointerDown={(event) => {
              if (!event.isPrimary || event.pointerType === 'mouse' || event.target.closest('button')) return;
              origin.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!event.isPrimary || origin.current === null) return;
              dialog.current.style.translate = `0 ${Math.max(0, event.clientY - origin.current)}px`;
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <h2 id="chat-title" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
              <MessageCircle className="size-5 text-accent-strong" aria-hidden="true" />
              RohanGPT
            </h2>
            <Button aria-label="Close chat" onClick={finish} variant="ghost" className="size-11 p-0">
              <X className="size-5" aria-hidden="true" />
            </Button>
          </div>
          {/* Keep the conversation and any unsent draft between visits. */}
          {visited && (
            <Suspense fallback={<p role="status" className="m-auto text-muted">Opening chat…</p>}>
              <ChatPanel request={request} />
            </Suspense>
          )}
        </div>
      </dialog>
    </Section>
  );
}
