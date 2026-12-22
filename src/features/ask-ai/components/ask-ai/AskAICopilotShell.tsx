'use client';
import dynamic from 'next/dynamic';
import { AskAILauncher } from './AskAILauncher';
import { AskAIErrorBoundary } from './AskAIErrorBoundary';
import { PromptInputProvider } from '@/features/ask-ai/components/ai-elements/prompt-input';
import { useAskAIStore } from '@/features/ask-ai/ask-ai-store';

/**
 * The panel (message renderer incl. streamdown/katex/shiki) is the heaviest
 * part of the copilot. It is loaded on first open instead of at page load —
 * once mounted it stays mounted so chat history survives close/reopen.
 */
const AskAIPanel = dynamic(() => import('./AskAIPanel').then((m) => m.AskAIPanel), { ssr: false });

function AskAIPanelOnce() {
  const hasEverOpened = useAskAIStore((s) => s.hasEverOpened);
  if (!hasEverOpened) return null;
  return <AskAIPanel />;
}

export function AskAICopilotShell() {
  return (
    <div data-print-hide>
      <AskAIErrorBoundary>
        <PromptInputProvider>
          <AskAILauncher />
          <AskAIPanelOnce />
        </PromptInputProvider>
      </AskAIErrorBoundary>
    </div>
  );
}
