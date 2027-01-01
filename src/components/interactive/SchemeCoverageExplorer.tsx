import * as React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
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

export default function SchemeCoverageExplorer({
  coveredSurgeries,
  packageInclusions,
  documentsRequired,
  emergencyDisplay,
  emergencyTel,
}: Props) {
  const [tierId, setTierId] = React.useState<TierId>('family');
  const activeTier = TIERS.find((t) => t.id === tierId) ?? TIERS[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-6 rounded-[1.5rem] border border-[#D8E6F0] bg-white/92 p-4 shadow-[0_18px_40px_-28px_rgba(14,110,158,0.25)] backdrop-blur-sm sm:p-6">
        {/* 3-Tab Eligibility Selector */}
        <div
          role="tablist"
          aria-label="Select cashless coverage tier"
          className="grid grid-cols-3 gap-1 rounded-full border border-[#D8E6F0] bg-[#F5FAFD] p-1 sm:gap-1.5"
        >
          {TIERS.map((tier) => {
            const active = tier.id === tierId;
            return (
              <button
                key={tier.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTierId(tier.id)}
                className={`relative flex min-h-11 flex-col items-center justify-center rounded-full px-2 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] sm:flex-row sm:gap-1.5 sm:px-4 ${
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
                <span className="relative z-10 text-[0.78rem] leading-none font-bold sm:text-[0.86rem]">
                  {tier.short}
                </span>
                <span
                  className={`relative z-10 mt-0.5 text-[0.68rem] leading-none font-semibold sm:mt-0 sm:rounded-full sm:px-2 sm:py-0.5 ${
                    active ? 'text-[#F6BC01] sm:bg-white/15 sm:text-[#F6BC01]' : 'text-[#0E6E9E] sm:bg-[#EDF7FC]'
                  }`}
                >
                  {tier.amount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Coverage Detail */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTier.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#F2DEC0] bg-[#FDF5E8]/75 p-4">
              <div className="min-w-0 flex-1">
                <p className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold tracking-[0.12em] text-[#0E6E9E] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />
                  {activeTier.badge}
                </p>
                <p className="mt-1.5 font-display text-[1.28rem] leading-tight font-semibold text-[#181A1F] sm:text-[1.45rem]">
                  {activeTier.headline}
                </p>
                <p className="mt-1.5 text-[0.9rem] leading-relaxed text-[#181A1F]/75">
                  {activeTier.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0E6E9E] px-3 py-1.5 text-[0.78rem] font-bold text-white">
                <Users className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />
                {activeTier.amount}
              </span>
            </div>

            {/* Covered Surgeries & Package Inclusions */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5EDF4] bg-[#F5FAFD] p-3.5">
                <p className="text-[0.72rem] font-bold tracking-[0.1em] text-[#0E6E9E] uppercase">
                  Covered Eye Surgeries
                </p>
                <ul className="mt-2.5 space-y-2">
                  {coveredSurgeries.map((s) => (
                    <li key={s.category} className="flex items-start gap-2 text-[0.84rem] leading-snug text-[#181A1F]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E6E9E]" aria-hidden="true" />
                      <span>
                        <strong className="font-semibold">{s.category}:</strong>{' '}
                        <span className="text-[#181A1F]/72">{s.details}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#E5EDF4] bg-[#F5FAFD] p-3.5">
                <p className="text-[0.72rem] font-bold tracking-[0.1em] text-[#0E6E9E] uppercase">
                  What Is Included
                </p>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                  {packageInclusions.map((inc) => (
                    <li key={inc.label} className="rounded-lg border border-[#D8E6F0] bg-white px-2.5 py-2">
                      <p className="text-[0.78rem] font-bold text-[#0E6E9E]">{inc.label}</p>
                      <p className="mt-0.5 text-[0.72rem] leading-snug text-[#181A1F]/70">{inc.details}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Required Documents Pills */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[0.76rem] font-bold text-[#181A1F]/75">
                <FileText className="h-3.5 w-3.5 text-[#0E6E9E]" aria-hidden="true" />
                Bring:
              </span>
              {documentsRequired.map((doc) => (
                <span
                  key={doc.id}
                  title={doc.details}
                  className="rounded-full border border-[#F2DEC0] bg-[#FDF5E8] px-2.5 py-1 text-[0.74rem] font-semibold text-[#181A1F]"
                >
                  {doc.label}
                </span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#E5EDF4] pt-4">
          <a
            href="/schemes"
            className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0E6E9E] px-5 py-2.5 text-[0.9rem] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(14,110,158,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0B5E8A]"
          >
            Check full eligibility
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </a>
          <a
            href={`tel:${emergencyTel}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#D8E6F0] bg-white px-4 py-2.5 text-[0.88rem] font-semibold text-[#181A1F] transition-colors hover:border-[#1BA4E3] hover:text-[#0E6E9E]"
          >
            <Phone className="h-4 w-4 text-[#0E6E9E]" aria-hidden="true" />
            Call {emergencyDisplay}
          </a>
        </div>
      </div>
    </MotionConfig>
  );
}
