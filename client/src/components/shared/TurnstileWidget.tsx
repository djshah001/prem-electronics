import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { useAtomValue } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import { themeAtom } from '../../store/themeAtom';

interface TurnstileWidgetProps {
  onTokenChange: (token: string) => void;
  resetKey?: number;
  className?: string;
}

export function TurnstileWidget({ onTokenChange, resetKey = 0, className }: TurnstileWidgetProps) {
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? '';
  const theme = useAtomValue(themeAtom);
  const widgetRef = useRef<TurnstileInstance | undefined>(undefined);
  const onTokenChangeRef = useRef(onTokenChange);
  const [errorResetKey, setErrorResetKey] = useState<number | null>(null);
  const hasError = errorResetKey === resetKey;

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (resetKey === 0) return;
    widgetRef.current?.reset();
    onTokenChangeRef.current('');
  }, [resetKey]);

  if (!siteKey) {
    return (
      <div className={className}>
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-600 dark:text-amber-400">
          Security verification is not configured (`VITE_TURNSTILE_SITE_KEY` is missing).
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <Turnstile
        ref={widgetRef}
        siteKey={siteKey}
        options={{ theme }}
        onSuccess={(token) => {
          setErrorResetKey(null);
          onTokenChangeRef.current(token);
        }}
        onExpire={() => {
          onTokenChangeRef.current('');
        }}
        onError={() => {
          setErrorResetKey(resetKey);
          onTokenChangeRef.current('');
        }}
      />
      {hasError && (
        <p className="mt-1.5 text-xs text-destructive">
          Security check could not complete. Please retry the verification widget.
        </p>
      )}
    </div>
  );
}
