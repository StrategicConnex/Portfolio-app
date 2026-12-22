'use client';
import { useEffect, useRef, useState } from 'react';
import { useAskAIStore } from '@/features/ask-ai/ask-ai-store';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CloudIcon } from './CloudIcons';

export function AskAILauncher() {
  const { isOpen, setIsOpen } = useAskAIStore();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 80) {
        setHidden(false);
      } else if (y > lastY + 10) {
        if (document.activeElement === buttonRef.current) buttonRef.current?.blur();
        setHidden(true);
      } else if (y < lastY - 10) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ opacity: hidden ? 0 : 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={hidden ? 'pointer-events-none' : 'pointer-events-auto'}
            aria-hidden={hidden}
          >
            <Button
              ref={buttonRef}
              size="icon"
              aria-label="Tanos AI"
              tabIndex={hidden ? -1 : 0}
              className="w-14 h-14 rounded-full shadow-2xl bg-orange-500 hover:bg-orange-600 border-0 relative overflow-hidden"
              onClick={() => setIsOpen(true)}
            >
              <CloudIcon className="w-10 h-10" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}