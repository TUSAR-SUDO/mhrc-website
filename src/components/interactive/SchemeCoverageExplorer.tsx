import * as React from 'react';
import { AnimatePresence, MotionConfig, motion, useInView } from 'framer-motion';
import { ArrowRight, CheckCircle2, FileText, Phone, ShieldCheck, Users } from 'lucide-react';

interface CoveredSurgery {
  category: string;
  details: string;
}

interface PackageInclusion {
  label: string;
  details: string;
}

interface DocumentItem {
  id: string;
  label: string;
  details: string;
}

interface Props {
  coveredSurgeries: CoveredSurgery[];
  packageInclusions: PackageInclusion[];
  documentsRequired: DocumentItem[];
  emergencyDisplay: string;
  emergencyTel: string;
}

type TierId = 'family' | 'women' | 'senior';

const TIERS: Array<{
  id: TierId;
  short: string;
  amount: string;
  headline: string;
  description: string;
  badge: string;
}> = [
  {
    id: 'family',
    short: 'Family',
    amount: '₹5 Lakh',
    headline: '₹5 lakh cashless cover per family, per year',
    description:
      'Accepts the converged Ayushman Bharat PM-JAY & Odisha GJAY card for covered eye procedures, as per government scheme norms.',
    badge: 'Base Family Cover',
  },
  {
    id: 'women',
    short: 'Women',
    amount: '+₹5 Lakh',
    headline: 'Additional ₹5 lakh cover for women members',
    description:
      'Under Odisha GJAY norms, women members of eligible families receive an additional ₹5 lakh cashless coverage per year.',
    badge: 'Enhanced Women Cover',
  },
  {
    id: 'senior',
    short: 'Seniors 70+',
    amount: '+₹5 Lakh',
    headline: '₹5 lakh cover for senior citizens aged 70+',
    description:
      'Dedicated ₹5 lakh cashless health coverage for senior citizens aged 70 years and above, subject to government scheme norms.',
    badge: 'Senior Citizen Cover',
  },
];

const spring = { type: 'spring' as const, stiffness: 380, damping: 32 };
const COVER_COUNT = 5;

export default function SchemeCoverageExplorer({
  coveredSurgeries,
  packageInclusions,
  documentsRequired,
  emergencyDisplay,
  emergencyTel,
}: Props) {
  const [tierId, setTierId] = React.useState<TierId>('family');
  const [coverCount, setCoverCount] = React.useState(COVER_COUNT);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const inView = useInView(cardRef, { once: true, amount: 0.25 });

  const activeTier = TIERS.find((t) => t.id === tierId) ?? TIERS[0];
  const displayAmount = activeTier.amount.replace(/\d+/, String(coverCount));

  // Count the scheme cover amount up once, when the explorer first scrolls into view.
  React.useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCoverCount(COVER_COUNT);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 1000;
    setCoverCount(0);
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCoverCount(Math.round(COVER_COUNT * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView]);

  const selectTierAt = (index: number, moveFocus = false) => {
    const wrapped = ((index % TIERS.length) + TIERS.length) % TIERS.length;
    setTierId(TIERS[wrapped].id);
    if (moveFocus) tabRefs.current[wrapped]?.focus();
  };

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index + 1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = TIERS.length - 1;
    if (next === null) return;
    event.preventDefault();
    selectTierAt(next, true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={cardRef}
        className="mt-4 rounded-[1.25rem] border border-[#D8E6F0] bg-white/95 p-3.5 shadow-[0_16px_36px_-26px_rgba(14,110,158,0.25)] backdrop-blur-sm sm:mt-6 sm:rounded-[1.5rem] sm:p-6"
      >
        {/* 3-Tab Eligibility Selector */}
        <div
          role="tablist"
          aria-label="Select cashless coverage tier"
          className="grid grid-cols-3 gap-1 rounded-full border border-[#D8E6F0] bg-[#F5FAFD] p-1 sm:gap-1.5"
        >
          {TIERS.map((tier, index) => {
            const active = tier.id === tierId;
            return (
              <button
                key={tier.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`scheme-tab-${tier.id}`}
                aria-selected={active}
                aria-controls="scheme-panel"
                aria-label={`${tier.short} coverage: ${tier.amount}`}
                tabIndex={active ? 0 : -1}
                onClick={() => selectTierAt(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={`relative flex min-h-11 flex-col items-center justify-center rounded-full px-1.5 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] sm:flex-row sm:gap-1.5 sm:px-4 ${
                  active ? 'text-white' : 'text-[#181A1F] hover:text-[#0E6E9E]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scheme-active-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-full bg-[#0E6E9E] shadow-[0_8px_18px_-8px_rgba(14,110,158,0.55)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 text-[0.75rem] leading-tight font-bold sm:text-[0.86rem] sm:leading-none">
                  {tier.short}
                </span>
                <span
                  className={`relative z-10 hidden text-[0.75rem] leading-none font-semibold sm:mt-0 sm:inline sm:rounded-full sm:px-2 sm:py-0.5 ${
                    active ? 'text-white sm:bg-white/15' : 'text-[#0E6E9E] sm:bg-[#EDF7FC]'
                  }`}
                >
                  {tier.amount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Coverage Detail */}
        <motion.div
          layout
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="mt-3.5 sm:mt-5"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTier.id}
              id="scheme-panel"
              role="tabpanel"
              aria-labelledby={`scheme-tab-${activeTier.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="rounded-xl border border-[#F2DEC0] bg-[#FDF5E8]/80 p-3 sm:rounded-2xl sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-[0.75rem] font-bold tracking-[0.1em] text-[#0E6E9E] uppercase sm:text-[0.75rem]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#F6BC01]" aria-hidden="true" />
                    {activeTier.badge}
                  </p>
                  <span
                    aria-label={`Scheme cover: ${activeTier.amount}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0E6E9E] px-2.5 py-1 text-[0.75rem] font-bold text-white tabular-nums sm:px-3 sm:text-[0.78rem]"
                  >
                    <Users className="h-3 w-3 text-[#F6BC01] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                    <span aria-hidden="true">{displayAmount}</span>
                  </span>
                </div>
                <p className="mt-1.5 font-display text-[1.12rem] leading-tight font-semibold text-[#181A1F] sm:text-[1.45rem]">
                  {activeTier.headline}
                </p>
                <p className="mt-1 text-[0.8rem] leading-snug text-[#181A1F]/75 sm:text-[0.9rem] sm:leading-relaxed">
                  {activeTier.description}
                </p>
              </div>

              {/* Side-by-side Covered Surgeries & Package Inclusions */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:mt-4 sm:grid-cols-2 sm:gap-3">
                <div className="rounded-xl border border-[#E5EDF4] bg-[#F5FAFD] p-3 sm:p-3.5">
                  <p className="text-[0.75rem] font-bold tracking-[0.1em] text-[#0E6E9E] uppercase sm:text-[0.75rem]">
                    Covered Surgeries
                  </p>
                  <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:mt-2.5 sm:gap-2">
                    {coveredSurgeries.map((s) => (
                      <li key={s.category} className="flex items-start gap-1.5 text-[0.78rem] leading-snug text-[#181A1F] sm:text-[0.84rem]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E6E9E]" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold">{s.category}:</strong>{' '}
                          <span className="text-[#181A1F]/72">{s.details}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E5EDF4] bg-[#F5FAFD] p-3 sm:p-3.5">
                  <p className="text-[0.75rem] font-bold tracking-[0.1em] text-[#0E6E9E] uppercase sm:text-[0.75rem]">
                    Included in Package
                  </p>
                  <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:mt-2.5 sm:gap-2">
                    {packageInclusions.map((inc) => (
                      <li key={inc.label} className="rounded-lg border border-[#D8E6F0] bg-white px-2 py-1.5 sm:px-2.5 sm:py-2">
                        <p className="text-[0.75rem] leading-tight font-bold text-[#0E6E9E] sm:text-[0.78rem]">{inc.label}</p>
                        <p className="mt-0.5 text-[0.75rem] leading-tight text-[#181A1F]/70 sm:text-[0.75rem]">{inc.details}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Required Documents Pills */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-3.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 text-[0.75rem] font-bold text-[#181A1F]/75 sm:text-[0.76rem]">
                  <FileText className="h-3.5 w-3.5 text-[#0E6E9E]" aria-hidden="true" />
                  Bring:
                </span>
                {documentsRequired.map((doc) => (
                  <span
                    key={doc.id}
                    title={doc.details}
                    className="rounded-full border border-[#F2DEC0] bg-[#FDF5E8] px-2 py-0.5 text-[0.75rem] font-semibold text-[#181A1F] sm:px-2.5 sm:py-1 sm:text-[0.75rem]"
                  >
                    {doc.label}
                  </span>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Side-by-side Actions on Mobile */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#E5EDF4] pt-3.5 sm:mt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-3 sm:pt-4">
          <a
            href="/schemes"
            className="group inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#0E6E9E] px-3 py-2 text-[0.8rem] font-semibold whitespace-nowrap text-white shadow-[0_8px_20px_-6px_rgba(14,110,158,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0B5E8A] sm:gap-2 sm:px-5 sm:py-2.5 sm:text-[0.9rem]"
          >
            <span>Eligibility</span>
            <span className="hidden sm:inline">Details</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 sm:h-4 sm:w-4" aria-hidden="true" />
          </a>
          <a
            href={`tel:${emergencyTel}`}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#D8E6F0] bg-white px-3 py-2 text-[0.78rem] font-semibold whitespace-nowrap text-[#181A1F] transition-colors hover:border-[#1BA4E3] hover:text-[#0E6E9E] sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[0.88rem]"
          >
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#0E6E9E] sm:h-4 sm:w-4" aria-hidden="true" />
            <span>Call Now</span>
            <span className="hidden sm:inline">{emergencyDisplay}</span>
          </a>
        </div>
      </div>
    </MotionConfig>
  );
}
