import { useEffect, useState } from 'react';

interface CurrencyInputProps {
  valueCents: number;
  onChange: (cents: number) => void;
  className?: string;
  placeholder?: string;
}

function centsToText(cents: number): string {
  return cents === 0 ? '' : (cents / 100).toFixed(2);
}

export function CurrencyInput({ valueCents, onChange, className = '', placeholder }: CurrencyInputProps) {
  const [text, setText] = useState(centsToText(valueCents));

  useEffect(() => {
    setText(centsToText(valueCents));
  }, [valueCents]);

  return (
    <input
      type="text"
      inputMode="decimal"
      className={`w-full rounded border border-gray-300 px-2 py-1 text-right tabular-nums focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 ${className}`}
      placeholder={placeholder ?? '0.00'}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const parsed = Number.parseFloat(text.replace(/,/g, ''));
        const cents = Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
        onChange(cents);
        setText(centsToText(cents));
      }}
    />
  );
}
