'use client';

import { useEffect, type ReactNode } from 'react';
import { initPosthog } from '@/lib/observability/posthog';
import {
  readConsent,
  subscribeConsent,
  type ConsentState,
} from '@/lib/consent';

interface ObservabilityProviderProps {
  children: ReactNode;
}

export function ObservabilityProvider({ children }: ObservabilityProviderProps) {
  useEffect(() => {
    // PostHog is non-essential analytics: it must not load before an explicit
    // consent decision (`unknown` counts as denied). Accepting from the banner
    // starts it without a reload. Error logging is a plain console/json sink
    // (Vercel logs) with no third-party SDK.
    let posthogStarted = false;
    const maybeStartPosthog = (state: ConsentState) => {
      if (state !== 'granted' || posthogStarted) return;
      posthogStarted = true;
      initPosthog();
    };
    maybeStartPosthog(readConsent());
    const unsubscribe = subscribeConsent(maybeStartPosthog);

    const handleError = (event: PromiseRejectionEvent) => {
      console.error('[unhandledrejection]', event.reason);
    };
    window.addEventListener('unhandledrejection', handleError);
    return () => {
      unsubscribe();
      window.removeEventListener('unhandledrejection', handleError);
    };
  }, []);

  return <>{children}</>;
}
