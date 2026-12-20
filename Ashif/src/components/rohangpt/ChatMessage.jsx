import { useMemo, useRef } from 'react';
import useMediaQuery from '@/hooks/useMediaQuery';
import Markdown from './Markdown.jsx';
import { parseMarkdown } from './markdown.js';
import useTypewriter from './useTypewriter';

export function Greeting({ children }) {
  return <p className="text-pretty text-[15px] leading-relaxed text-muted">{children}</p>;
}

export function AssistantMessage({ message }) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const blocks = useMemo(() => parseMarkdown(message.content), [message.content]);
  const textRef = useRef(null);
  useTypewriter(textRef, message.source === 'live' && !reduceMotion);

  return (
    <div
      data-message-id={message.id}
      data-role="assistant"
      data-source={message.source}
      className="mt-4 min-w-0 max-w-[62ch] text-[15px] leading-[1.65] text-fg"
    >
      <span className="sr-only">Portfolio assistant </span>
      <Markdown ref={textRef} blocks={blocks} className="[overflow-wrap:anywhere]" />
    </div>
  );
}

export function UserMessage({ message }) {
  return (
    <div
      data-message-id={message.id}
      data-role="user"
      className="mt-6 max-w-[90%] self-end rounded-[1.375rem] rounded-br-md bg-accent px-4 py-2.5 text-accent-ink first:mt-0"
    >
      <p className="text-[15px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]">
        <span className="sr-only">You </span>
        {message.content}
      </p>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div data-role="typing" className="mt-4 text-sm text-subtle motion-safe:animate-pulse">
      Thinking…
    </div>
  );
}
