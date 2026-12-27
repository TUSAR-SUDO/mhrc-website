import { useEffect, useState } from 'react';

type TextSize = 'small' | 'normal' | 'large';

const STORAGE_KEY = 'mhrc-text-size';

const OPTIONS: { value: TextSize; label: string; aria: string }[] = [
  { value: 'small', label: 'A−', aria: 'Smaller text' },
  { value: 'normal', label: 'A', aria: 'Normal text size' },
  { value: 'large', label: 'A+', aria: 'Larger text' },
];

function isTextSize(value: string | null): value is TextSize {
  return value === 'small' || value === 'normal' || value === 'large';
}

export default function TextSizeToggle() {
  const [size, setSize] = useState<TextSize>('normal');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isTextSize(saved)) {
      setSize(saved);
      document.documentElement.dataset.textSize = saved;
    }
  }, []);

  function apply(next: TextSize) {
    setSize(next);
    document.documentElement.dataset.textSize = next;
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  return (
    <div
      role="group"
      aria-label="Text size"
      className="inline-flex shrink-0 items-center rounded-full border border-brand-black/15 p-0.5"
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => apply(opt.value)}
          aria-label={opt.aria}
          aria-pressed={size === opt.value}
          className={`min-h-8 min-w-8 rounded-full px-2 text-[0.8rem] font-semibold transition-colors ${
            size === opt.value
              ? 'bg-brand-black text-brand-white'
              : 'text-brand-black/65 hover:bg-brand-peach hover:text-brand-black'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
