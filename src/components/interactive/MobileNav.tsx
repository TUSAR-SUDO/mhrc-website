import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, Phone, X } from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
}

interface PhoneRow {
  label: string;
  display: string;
  tel: string;
}

interface Props {
  items: NavItem[];
  currentPath: string;
  phones: PhoneRow[];
  address: string;
}

type TextSize = 'small' | 'normal' | 'large';
const SIZE_KEY = 'mhrc-text-size';
const SIZE_OPTIONS: { value: TextSize; label: string; aria: string }[] = [
  { value: 'small', label: 'A−', aria: 'Smaller text' },
  { value: 'normal', label: 'A', aria: 'Normal text size' },
  { value: 'large', label: 'A+', aria: 'Larger text' },
];

function isTextSize(value: string | null): value is TextSize {
  return value === 'small' || value === 'normal' || value === 'large';
}

function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3 w-3 shrink-0" fill="currentColor">
      <path d="M12 1.2c.72 5.62 4.98 9.88 10.6 10.6v.4c-5.62.72-9.88 4.98-10.6 10.6h-.4c-.72-5.62-4.98-9.88-10.6-10.6v-.4c5.62-.72 9.88-4.98 10.6-10.6h.4Z" />
    </svg>
  );
}

export default function MobileNav({ items, currentPath, phones, address }: Props) {
  const [open, setOpen] = useState(false);
  const [textSize, setTextSize] = useState<TextSize>('normal');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(SIZE_KEY);
    if (isTextSize(saved)) setTextSize(saved);
  }, []);

  function applySize(next: TextSize) {
    setTextSize(next);
    document.documentElement.dataset.textSize = next;
    try {
      window.localStorage.setItem(SIZE_KEY, next);
    } catch {
      /* storage may be blocked; the page still scales for this visit */
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1380px)');
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="min-[1380px]:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-brand-black/15 px-2.5 text-[0.9rem] font-semibold text-brand-black transition-colors hover:border-brand-black/35 hover:bg-brand-peach min-[360px]:gap-2 min-[360px]:px-3.5"
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
        <span className="hidden min-[360px]:inline">Menu</span>
      </button>

      {open && (
        <div
          id="mobile-nav-panel"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-50 overflow-y-auto bg-brand-peach motion-safe:animate-[panel-in_0.25s_ease-out]"
        >
          <div className="mx-auto flex min-h-full max-w-[84rem] flex-col px-4 pb-28 sm:px-6">
            <div className="flex h-[4.5rem] shrink-0 items-center justify-between border-b border-brand-black/10">
              <span className="leading-none">
                <span className="block font-display text-[1.2rem] font-semibold tracking-tight text-brand-black">
                  Moon Eye Hospital
                </span>
                <span className="eyebrow mt-1.5 block text-[0.75rem] tracking-[0.1em] text-brand-black/70">&amp; Research Centre</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-brand-black/15 bg-brand-white px-3.5 text-[0.9rem] font-semibold text-brand-black transition-colors hover:border-brand-black/35"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Close
              </button>
            </div>

            <nav aria-label="Mobile" className="mt-4">
              <ul className="border-t border-brand-black/10">
                {items.map((item) => {
                  const active = currentPath === item.href;
                  return (
                    <li key={item.href} className="border-b border-brand-black/10">
                      <a
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className="group flex items-center justify-between gap-4 py-3.5 font-display text-[1.55rem] leading-none font-medium tracking-tight text-brand-black"
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={
                              active
                                ? 'text-brand-yellow'
                                : 'text-brand-yellow/0 transition-colors group-hover:text-brand-yellow'
                            }
                          >
                            <Star />
                          </span>
                          <span className={active ? 'italic' : undefined}>{item.label}</span>
                        </span>
                        <ArrowRight
                          className="h-5 w-5 text-brand-black/70 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-brand-black"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-6 flex items-center justify-between gap-4">
              <span className="text-[0.9rem] font-semibold text-brand-black/70">Text size</span>
              <div
                role="group"
                aria-label="Text size"
                className="inline-flex items-center rounded-full border border-brand-black/15 bg-brand-white p-0.5"
              >
                {SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => applySize(opt.value)}
                    aria-label={opt.aria}
                    aria-pressed={textSize === opt.value}
                    className={`min-h-8 min-w-9 rounded-full px-2 text-[0.8rem] font-semibold transition-colors ${
                      textSize === opt.value
                        ? 'bg-brand-black text-brand-white'
                        : 'text-brand-black/65 hover:bg-brand-peach hover:text-brand-black'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {phones.map((phone) => (
                <a
                  key={phone.tel}
                  href={`tel:${phone.tel}`}
                  className="inline-flex items-center gap-2 rounded-full border border-brand-black/15 bg-brand-white px-4 py-2 text-[0.95rem] font-semibold text-brand-black"
                >
                  <Phone className="h-4 w-4 text-brand-blue-deep" aria-hidden="true" />
                  {phone.display}
                </a>
              ))}
            </div>
            <p className="mt-4 text-[0.95rem] leading-snug text-brand-black/65">{address}</p>
            <a
              href="/contact"
              onClick={() => setOpen(false)}
              className="group mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-black px-6 py-3 text-base font-semibold text-brand-white transition-colors hover:bg-brand-yellow hover:text-brand-black"
            >
              Book OPD Appointment
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
