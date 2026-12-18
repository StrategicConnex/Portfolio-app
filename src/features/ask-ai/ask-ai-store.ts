import { create } from 'zustand';
import { DEFAULT_PERSONA, type CopilotPersona } from '@/features/ask-ai/lib/prompt/persona';

interface AskAIState {
  isOpen: boolean;
  /** Sticky flag: the panel chunk loads on first open and stays mounted. */
  hasEverOpened: boolean;
  mode: 'ask' | 'analyze' | 'osint' | 'services' | 'contact';
  /** Response persona chosen in the header (general by default). */
  persona: CopilotPersona;
  setIsOpen: (isOpen: boolean) => void;
  setMode: (mode: 'ask' | 'analyze' | 'osint' | 'services' | 'contact') => void;
  setPersona: (persona: CopilotPersona) => void;
  /** One-shot prompt to auto-send when the copilot opens next; cleared after send. */
  pendingPrompt: string | null;
  setPendingPrompt: (pendingPrompt: string | null) => void;
}

export const useAskAIStore = create<AskAIState>((set) => ({
  isOpen: false,
  hasEverOpened: false,
  mode: 'ask',
  persona: DEFAULT_PERSONA,
  setIsOpen: (isOpen) => set((s) => ({ isOpen, hasEverOpened: s.hasEverOpened || isOpen })),
  setMode: (mode) => set({ mode }),
  setPersona: (persona) => set({ persona }),
  pendingPrompt: null,
  setPendingPrompt: (pendingPrompt) => set({ pendingPrompt }),
}));
