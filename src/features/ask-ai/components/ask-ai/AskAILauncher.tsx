'use client';
import { useEffect, useRef, useState } from 'react';
import { useAskAIStore } from '@/features/ask-ai/ask-ai-store';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/context/LanguageContext';
import { CloudIcon } from './CloudIcons';

const DISMISSED_KEY = 'tanos-launcher-dismissed';

const COPY = {
  es: {
    open: 'Abrir Tanos AI (Alt+T)',
    hide: 'Ocultar asistente Tanos',
    show: 'Mostrar asistente Tanos',
  },
  en: {
    open: 'Open Tanos AI (Alt+T)',
    hide: 'Hide Tanos assistant',
    show: 'Show Tanos assistant',
  },
};

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeDismissed(value: boolean): void {
  try {
    if (value) window.localStorage.setItem(DISMISSED_KEY, '1');
    else window.localStorage.removeItem(DISMISSED_KEY);
  } catch {
    // Storage blocked: keep the in-memory state.
  }
}

export function AskAILauncher() {
  const { isOpen, setIsOpen } = useAskAIStore();
  const { language } = useLanguage();
  const text = COPY[language];
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(isOpen);
  const [hidden, setHidden] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (readDismissed()) setDismissed(true);
  }, []);

  useEffect(() => {
    const justClosed = wasOpen.current && !isOpen;
    wasOpen.current = isOpen;
    if (!justClosed) return;
    const timer = window.setTimeout(() => buttonRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 80) {
        setHidden(false);
      } else if (y > lastY) {
        if (document.activeElement === buttonRef.current) buttonRef.current?.blur();
        setHidden(true);
      } else if (y < lastY) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === 't') {
        event.preventDefault();
        setDismissed(false);
        writeDismissed(false);
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setIsOpen]);

  const dismiss = () => {
    setDismissed(true);
    writeDismissed(true);
  };

  const restore = () => {
    setDismissed(false);
    writeDismissed(false);
  };

  if (dismissed) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <button
          type="button"
          onClick={restore}
          className="rounded-full border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] shadow-lg hover:border-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          {text.show}
        </button>
      </div>
    );
  }

  return (
    <div className="group fixed bottom-6 right-6 z-50 flex items-center gap-2">
      <span
        aria-hidden="true"
        className="pointer-events-none hidden rounded-md border border-[var(--surface-border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:block"
      >
        {text.open}
      </span>
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: hidden ? 0 : 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`relative ${hidden ? 'pointer-events-none' : 'pointer-events-auto'}`}
            aria-hidden={hidden}
          >
            <Button
              ref={buttonRef}
              size="icon"
              aria-label="Tanos AI"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              title={text.open}
              tabIndex={hidden ? -1 : 0}
              className="w-14 h-14 rounded-full shadow-2xl bg-orange-500 hover:bg-orange-600 border-0 relative overflow-hidden"
              onClick={() => setIsOpen(true)}
            >
              <CloudIcon className="w-10 h-10" />
            </Button>
            <button
              type="button"
              tabIndex={hidden ? -1 : 0}
              aria-label={text.hide}
              onClick={dismiss}
              className="absolute -left-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--surface-border)] bg-[var(--surface)] text-xs leading-none text-[var(--text-secondary)] shadow hover:border-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <span aria-hidden="true">×</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}