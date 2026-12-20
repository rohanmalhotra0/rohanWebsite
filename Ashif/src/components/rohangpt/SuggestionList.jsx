import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SUGGESTIONS } from './prompts';

export default function SuggestionList({ onAsk, className }) {
  return (
    <ul aria-label="Suggested questions" className={cn('border-t border-line', className)}>
      {SUGGESTIONS.map((question) => (
        <li key={question} className="border-b border-line">
          <button
            type="button"
            onClick={() => onAsk(question)}
            className="group flex min-h-[3.25rem] w-full items-center justify-between gap-4 py-3 text-left text-[15px] leading-6 font-medium text-fg transition-colors hover:text-accent-strong"
          >
            <span className="text-pretty">{question}</span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-subtle transition-colors group-hover:text-accent-strong"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
