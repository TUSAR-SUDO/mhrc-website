import * as React from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Award } from 'lucide-react';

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
  const containerRef = React.useRef<HTMLDivElement>(null);
  const stepRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [manualLock, setManualLock] = React.useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 78%', 'end 52%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  // Automatically step 01 -> 05 as visitor scrolls down naturally
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (manualLock || steps.length < 2) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const idx = Math.min(steps.length - 1, Math.max(0, Math.floor(latest * steps.length)));
    if (idx !== activeIdx) setActiveIdx(idx);
  });

  const active = steps[activeIdx] ?? steps[0];
  const progressPct = steps.length > 1 ? (activeIdx / (steps.length - 1)) * 100 : 100;
  const isFinal = activeIdx === steps.length - 1;

  function selectStep(idx: number) {
    setManualLock(true);
    setActiveIdx(idx);
  }

  function onStepKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = idx + 1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = idx - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = steps.length - 1;
    if (next === null) return;
    event.preventDefault();
    const wrapped = ((next % steps.length) + steps.length) % steps.length;
    selectStep(wrapped);
    stepRefs.current[wrapped]?.focus();
  }

  if (!active) return null;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={containerRef}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-[1.8rem] leading-tight font-medium tracking-tight text-[#181A1F] sm:text-[2.2rem]">
              {title}
            </h3>
            <p className="mt-1 text-[0.82rem] font-medium text-[#181A1F]/65 sm:hidden">
              Scroll to progress through every certification milestone
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[0.78rem] font-bold tabular-nums transition-colors duration-300 ${
              isFinal
                ? 'border-[#F6BC01] bg-[#FDF5E8] text-[#0E6E9E] shadow-[0_0_0_4px_rgba(246,188,1,0.2)]'
                : 'border-[#F2DEC0] bg-white text-[#0E6E9E]'
            }`}
          >
            {isFinal && <Award className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />}
            {isFinal ? 'NABH Certified ✓' : `Step ${activeIdx + 1} of ${steps.length}`}
          </span>
        </div>

        {/* Desktop & Tablet Horizontal Scroll-Synced Progress Track */}
        <div className="relative mt-8 hidden sm:block">
          <div
            aria-hidden="true"
            className="absolute top-[1.375rem] right-[1.5rem] left-[1.5rem] h-1 rounded-full bg-[#F2DEC0]"
          />
          <motion.div
            aria-hidden="true"
            className="absolute top-[1.375rem] left-[1.5rem] h-1 origin-left rounded-full bg-gradient-to-r from-[#1BA4E3] via-[#0E6E9E] to-[#F6BC01]"
            style={{
              width: 'calc(100% - 3rem)',
              scaleX: manualLock ? progressPct / 100 : smoothProgress,
            }}
            animate={manualLock ? { scaleX: progressPct / 100 } : undefined}
            transition={{ type: 'spring', stiffness: 180, damping: 28 }}
          />

          <ol className="relative grid grid-cols-5 gap-4" role="tablist" aria-label={title}>
            {steps.map((s, idx) => {
              const isActive = idx === activeIdx;
              const isDone = idx < activeIdx || (isFinal && idx === activeIdx);
              return (
                <li key={s.step} role="none" className="flex flex-col items-center text-center">
                  <button
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Step ${s.step} of ${steps.length}: ${s.title}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => selectStep(idx)}
                    onKeyDown={(event) => onStepKeyDown(event, idx)}
                    className={`group relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 font-display text-[1rem] font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2 ${
                      isActive
                        ? 'scale-110 border-[#F6BC01] bg-[#0E6E9E] text-white shadow-[0_0_0_7px_rgba(246,188,1,0.25)]'
                        : isDone
                          ? 'border-[#0E6E9E] bg-[#0E6E9E] text-white hover:scale-105'
                          : 'border-[#D8E6F0] bg-white text-[#0E6E9E] hover:scale-105 hover:border-[#1BA4E3]'
                    }`}
                  >
                    {idx < activeIdx ? (
                      <Check className="h-4 w-4 text-[#F6BC01]" strokeWidth={2.8} aria-hidden="true" />
                    ) : (
                      s.step
                    )}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => selectStep(idx)}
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

        {/* Mobile Vertical Scroll-Synced Connected Timeline Accordion */}
        <div className="relative mt-6 sm:hidden">
          {/* Base cream track */}
          <span
            aria-hidden="true"
            className="absolute top-6 bottom-6 left-[1.95rem] w-[3px] rounded-full bg-[#F2DEC0]"
          />
          {/* Smooth scroll-filled cerulean-to-gold track */}
          <motion.span
            aria-hidden="true"
            style={{ scaleY: manualLock ? progressPct / 100 : smoothProgress }}
            animate={manualLock ? { scaleY: progressPct / 100 } : undefined}
            transition={{ type: 'spring', stiffness: 180, damping: 28 }}
            className="absolute top-6 bottom-6 left-[1.95rem] w-[3px] origin-top rounded-full bg-gradient-to-b from-[#1BA4E3] via-[#0E6E9E] to-[#F6BC01]"
          />

          <ol className="relative space-y-2.5" aria-label={title}>
            {steps.map((s, idx) => {
              const isActive = idx === activeIdx;
              const isDone = idx < activeIdx;
              const isCertified = isFinal && idx === activeIdx;
              return (
                <li key={s.step} className="relative">
                  <button
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => selectStep(idx)}
                    className={`relative z-10 flex w-full items-start gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-300 ${
                      isCertified
                        ? 'border-[#F6BC01] bg-gradient-to-r from-[#FDF5E8] via-white to-[#EDF7FC]/60 shadow-[0_14px_32px_-16px_rgba(246,188,1,0.45)]'
                        : isActive
                          ? 'border-[#0E6E9E]/50 bg-white shadow-[0_14px_30px_-20px_rgba(14,110,158,0.34)]'
                          : isDone
                            ? 'border-[#F2DEC0] bg-[#FDF5E8]/80'
                            : 'border-[#E5EDF4] bg-white/80'
                    }`}
                  >
                    <motion.span
                      animate={isActive ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                      transition={{ duration: 0.4 }}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-display text-[0.85rem] font-semibold transition-colors duration-300 ${
                        isActive
                          ? 'border-[#F6BC01] bg-[#0E6E9E] text-white shadow-[0_0_0_5px_rgba(246,188,1,0.22)]'
                          : isDone
                            ? 'border-[#0E6E9E] bg-[#0E6E9E] text-white'
                            : 'border-[#D8E6F0] bg-white text-[#0E6E9E]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4 text-[#F6BC01]" strokeWidth={2.8} aria-hidden="true" />
                      ) : (
                        s.step
                      )}
                    </motion.span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display text-[1.08rem] leading-tight font-semibold transition-colors ${
                            isActive ? 'text-[#0E6E9E]' : 'text-[#181A1F]'
                          }`}
                        >
                          {s.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[0.75rem] font-bold tracking-[0.08em] uppercase ${
                            isCertified
                              ? 'bg-[#F6BC01] text-[#181A1F]'
                              : isActive
                                ? 'bg-[#EDF7FC] text-[#0E6E9E]'
                                : isDone
                                  ? 'bg-[#FDF5E8] text-[#8E6022]'
                                  : 'text-[#181A1F]/45'
                          }`}
                        >
                          {isCertified ? 'Certified' : isActive ? 'Active' : isDone ? 'Done' : 'Step ' + s.step}
                        </span>
                      </span>
                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.span
                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                            animate={{ opacity: 1, height: 'auto', marginTop: 6 }}
                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="block overflow-hidden text-[0.88rem] leading-relaxed text-[#181A1F]/78"
                          >
                            {s.description}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Desktop & Tablet Animated Detail Spotlight Panel */}
        <div
          className={`mt-7 hidden overflow-hidden rounded-[1.75rem] border bg-white p-7 shadow-[0_18px_40px_-28px_rgba(14,110,158,0.22)] transition-colors duration-300 sm:block ${
            isFinal ? 'border-[#F6BC01] bg-gradient-to-r from-[#FDF5E8]/70 via-white to-[#EDF7FC]/60' : 'border-[#D8E6F0]'
          }`}
        >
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
                  <p className="text-[0.75rem] font-bold tracking-[0.12em] text-[#0E6E9E] uppercase">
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
                  onClick={() => selectStep(Math.max(0, activeIdx - 1))}
                  disabled={activeIdx === 0}
                  aria-label="Previous certification step"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#D8E6F0] bg-[#F5FAFD] text-[#0E6E9E] transition-colors hover:border-[#1BA4E3] hover:bg-[#0E6E9E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => selectStep(Math.min(steps.length - 1, activeIdx + 1))}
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
