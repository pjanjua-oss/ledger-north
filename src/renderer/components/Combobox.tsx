import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';

export interface ComboboxOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface ComboboxProps {
  options: ComboboxOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  allowClear?: boolean;
}

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  { options, value, onChange, placeholder = 'Search…', allowClear = true },
  forwardedRef,
) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options.slice(0, 50);
    return options
      .filter((o) => o.label.toLowerCase().includes(term) || o.value.toLowerCase().includes(term))
      .slice(0, 50);
  }, [options, query]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [filtered]);

  function commitHighlighted() {
    const option = filtered[highlightedIndex];
    if (option) onChange(option.value);
    setOpen(false);
  }

  return (
    <div className="relative" ref={containerRef}>
      <input
        ref={forwardedRef}
        type="text"
        className="w-full rounded border border-gray-300 px-2 py-1 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        placeholder={placeholder}
        value={open ? query : selected ? `${selected.value} — ${selected.label}` : ''}
        onFocus={() => {
          setOpen(true);
          setQuery('');
        }}
        onChange={(e) => setQuery(e.target.value)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightedIndex((i) => Math.min(i + 1, filtered.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightedIndex((i) => Math.max(i - 1, 0));
          } else if (e.key === 'Enter') {
            // Consumed here (and not allowed to bubble) so a row-level "Enter adds a new line"
            // handler doesn't also fire on the same keystroke that's just picking an account.
            e.preventDefault();
            e.stopPropagation();
            commitHighlighted();
          } else if (e.key === 'Tab' && filtered.length > 0) {
            // Tab both selects the highlighted match AND continues on to the next field, so typing
            // an account name and tabbing away works like a spreadsheet — no mouse click needed.
            commitHighlighted();
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
      />
      {open && (
        <div className="absolute z-20 mt-1 max-h-64 w-full min-w-[16rem] overflow-y-auto rounded border border-gray-200 bg-white shadow-lg">
          {allowClear && value !== null && (
            <button
              type="button"
              className="block w-full px-3 py-1.5 text-left text-sm text-gray-500 hover:bg-gray-50"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(null);
                setOpen(false);
              }}
            >
              Clear selection
            </button>
          )}
          {filtered.length === 0 && <div className="px-3 py-2 text-sm text-gray-400">No matches</div>}
          {filtered.map((option, i) => (
            <button
              key={option.value}
              type="button"
              className={`block w-full px-3 py-1.5 text-left text-sm hover:bg-brand-50 ${
                option.value === value ? 'font-medium' : ''
              } ${i === highlightedIndex ? 'bg-brand-100' : option.value === value ? 'bg-brand-50' : ''}`}
              onMouseEnter={() => setHighlightedIndex(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(option.value);
                setOpen(false);
              }}
            >
              <div>
                <span className="text-gray-500">{option.value}</span> — {option.label}
              </div>
              {option.sublabel && <div className="text-xs text-gray-400">{option.sublabel}</div>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
