import * as React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

export interface JourneyStep {
  step: string;
  title: string;
  description: string;
}

interface Props {
  title: string;
  steps: JourneyStep[];
}

export default function InteractiveQualityStepper({ title, steps }: Props) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const active = steps[activeIdx] ?? steps[0];
  const progressPct = steps.length > 1 ? (activeIdx / (steps.length - 1)) * 100 : 100;

  if (!active) return null;

  return (
    <MotionConfig reducedMotion="user">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h3 className="font-display text-[1.8rem] leading-tight font-medium tracking-tight text-[#181A1F] sm:text-[2.2rem]">
            {title}
          </h3>
          <p className="rounded-full border border-[#F2DEC0] bg-white px-3.5 py-1 text-[0.78rem] font-bold text-[#0E6E9E] tabular-nums">
            Step {activeIdx + 1} of {steps.length}
          </p>
        </div>

        {/* Desktop & Tablet Horizontal Progress Track */}
        <div className="relative mt-8 hidden sm:block">
          <div
            aria-hidden="true"
            className="absolute top-[1.375rem] right-[1.5rem] left-[1.5rem] h-1 rounded-full bg-[#F2DEC0]"
          />
          <motion.div
            aria-hidden="true"
            className="absolute top-[1.375rem] left-[1.5rem] h-1 origin-left rounded-full bg-gradient-to-r from-[#1BA4E3] via-[#0E6E9E] to-[#F6BC01]"
            style={{ width: `calc((100% - 3rem) * ${progressPct / 100})` }}
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
            animate={{ width: `calc((100% - 3rem) * ${progressPct / 100})` }}
          />

          <ol className="relative grid grid-cols-5 gap-4" role="tablist" aria-label={title}>
            {steps.map((s, idx) => {
              const isActive = idx === activeIdx;
              const isDone = idx < activeIdx;
              return (
                <li key={s.step} className="flex flex-col items-center text-center">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIdx(idx)}
                    className={`group relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 font-display text-[1rem] font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2 ${
                      isActive
                        ? 'scale-110 border-[#F6BC01] bg-[#0E6E9E] text-white shadow-[0_0_0_6px_rgba(246,188,1,0.22)]'
                        : isDone
                          ? 'border-[#0E6E9E] bg-[#0E6E9E] text-white hover:scale-105'
                          : 'border-[#D8E6F0] bg-white text-[#0E6E9E] hover:border-[#1BA4E3] hover:scale-105'
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4 text-[#F6BC01]" strokeWidth={2.8} aria-hidden="true" /> : s.step}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`mt-3 font-display text-[1.02rem] leading-tight font-semibold transition-colors ${
                      isActive ? 'text-[#0E6E9E]' : 'text-[#181A1F]/70 hover:text-[#0E6E9E]'
                    }`}
                  >
                    {s.title}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Mobile Compact Horizontal Step Pills */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2 sm:hidden" role="tablist" aria-label={title}>
          {steps.map((s, idx) => {
            const isActive = idx === activeIdx;
            const isDone = idx < activeIdx;
            return (
              <button
                key={s.step}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIdx(idx)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.78rem] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-[#0E6E9E] bg-[#0E6E9E] text-white shadow-sm'
                    : isDone
                      ? 'border-[#F6BC01] bg-[#FDF5E8] text-[#181A1F]'
                      : 'border-[#D8E6F0] bg-white text-[#181A1F]/75'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[0.68rem] font-bold ${
                    isActive
                      ? 'bg-[#F6BC01] text-[#181A1F]'
                      : isDone
                        ? 'bg-[#0E6E9E] text-white'
                        : 'bg-[#EDF7FC] text-[#0E6E9E]'
                  }`}
                >
                  {isDone ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> : s.step}
                </span>
                {s.title}
              </button>
            );
          })}
        </div>

        {/* Animated Detail Spotlight Panel */}
        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-[#D8E6F0] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(14,110,158,0.22)] sm:mt-7 sm:p-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#F6BC01] bg-[#0E6E9E] font-display text-xl font-semibold text-white shadow-[0_10px_22px_-8px_rgba(14,110,158,0.5)]">
                  {active.step}
                </span>
                <div>
                  <p className="text-[0.72rem] font-bold tracking-[0.12em] text-[#0E6E9E] uppercase">
                    Certification Milestone
                  </p>
                  <h4 className="mt-1 font-display text-[1.45rem] leading-tight font-semibold text-[#181A1F]">
                    {active.title}
                  </h4>
                  <p className="mt-1.5 max-w-xl text-[0.98rem] leading-relaxed text-[#181A1F]/75">
                    {active.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  disabled={activeIdx === 0}
                  aria-label="Previous certification step"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D8E6F0] bg-[#F5FAFD] text-[#0E6E9E] transition-colors hover:border-[#1BA4E3] hover:bg-[#0E6E9E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.min(steps.length - 1, i + 1))}
                  disabled={activeIdx === steps.length - 1}
                  aria-label="Next certification step"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#0E6E9E] bg-[#0E6E9E] text-white transition-colors hover:bg-[#0B5E8A] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
