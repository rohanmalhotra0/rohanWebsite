import { useEffect, useLayoutEffect, useRef } from 'react';
import { useRohanGPTChat } from '@/services/rohangptService';
import useMediaQuery from '@/hooks/useMediaQuery';
import { AssistantMessage, Greeting, TypingIndicator, UserMessage } from './ChatMessage';
import Composer from './Composer';
import { GREETING } from './prompts';
import SuggestionList from './SuggestionList';
import useStickToBottom from './useStickToBottom';
import { TYPEWRITER_CSS } from './useTypewriter';

export default function ChatPanel({ request }) {
  const { messages, loading, error, sendMessage, retry, reset } = useRohanGPTChat();
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  const finePointer = useMediaQuery('(pointer: fine)');
  const hasMessages = messages.length > 0;
  const { scrollToBottom, revealReply } = useStickToBottom(scrollRef, contentRef, hasMessages);
  const last = messages[messages.length - 1];

  // One prompt per explicit open. On phones the keyboard stays out of the
  // way so suggested questions and replies are immediately readable.
  useEffect(() => {
    if (!request) return;
    const frame = requestAnimationFrame(() => {
      if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true });
      if (request.prompt) sendMessage(request.prompt);
    });
    return () => cancelAnimationFrame(frame);
  }, [request, sendMessage]);

  useLayoutEffect(() => {
    if (!last) {
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return;
    }
    if (last.role === 'user') scrollToBottom();
    else revealReply(contentRef.current?.querySelector(`[data-message-id="${last.id}"]`));
  }, [last, scrollToBottom, revealReply]);

  const clear = () => {
    reset();
    (finePointer ? inputRef.current : scrollRef.current)?.focus({ preventScroll: true });
  };

  return (
    <>
      <style href="rohangpt-typewriter" precedence="default">
        {TYPEWRITER_CSS}
      </style>
      <div
        ref={scrollRef}
        role="region"
        aria-label="Conversation"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin] focus-visible:outline-offset-[-2px]"
      >
        <div ref={contentRef} className="flex min-h-full flex-col px-5 py-5 sm:px-6">
          {!hasMessages && (
            <>
              <Greeting>{GREETING}</Greeting>
              <SuggestionList
                onAsk={(prompt) => {
                  sendMessage(prompt);
                  (finePointer ? inputRef.current : scrollRef.current)?.focus({ preventScroll: true });
                }}
                className="mt-5"
              />
            </>
          )}
          <div role="log" aria-live="polite" aria-label="Messages" className="flex flex-col">
            {messages.map((message) =>
              message.role === 'user' ? (
                <UserMessage key={message.id} message={message} />
              ) : (
                <AssistantMessage key={message.id} message={message} />
              )
            )}
            {loading && <TypingIndicator />}
          </div>
        </div>
      </div>

      <Composer
        inputRef={inputRef}
        busy={loading}
        onSend={sendMessage}
        error={error}
        onRetry={retry}
        onClear={hasMessages ? clear : null}
      />
    </>
  );
}
