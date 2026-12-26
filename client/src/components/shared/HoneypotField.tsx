import type { ChangeEvent } from 'react';

interface HoneypotFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Hidden anti-bot honeypot field. Must remain empty for legitimate users.
 * Positioned off-screen without `display: none` so automated form fillers still see it
 * without affecting layout.
 */
export function HoneypotField({ value, onChange }: HoneypotFieldProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  return (
    <input
      type="text"
      name="website"
      value={value}
      onChange={handleChange}
      autoComplete="off"
      tabIndex={-1}
      aria-hidden="true"
      className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0"
    />
  );
}
