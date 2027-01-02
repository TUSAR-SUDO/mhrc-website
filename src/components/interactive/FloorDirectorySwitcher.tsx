import * as React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Activity,
  Building2,
  ClipboardList,
  FlaskConical,
  HeartPulse,
  Hospital,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Utensils,
} from 'lucide-react';

export interface FloorArea {
  name: string;
  full?: string;
}

export interface FloorItem {
  floor: string;
  areas: FloorArea[];
}

interface Props {
  floors: FloorItem[];
}

const spring = { type: 'spring' as const, stiffness: 380, damping: 32 };

function getAreaIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes('reception')) return Building2;
  if (n.includes('opd')) return Stethoscope;
  if (n.includes('sample')) return FlaskConical;
  if (n.includes('diagnostic')) return Activity;
  if (n.includes('ot')) return HeartPulse;
  if (n.includes('cssd')) return ShieldCheck;
  if (n.includes('mrd')) return ClipboardList;
  if (n.includes('ward')) return Hospital;
  if (n.includes('laundry')) return Sparkles;
  if (n.includes('dining')) return Utensils;
  return Building2;
}

export default function FloorDirectorySwitcher({ floors }: Props) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const current = floors[activeIdx] ?? floors[0];

  if (!current) return null;

  return (
    <MotionConfig reducedMotion="user">
      <div>
        {/* Animated Segmented Floor Toggle */}
        <div
          role="tablist"
          aria-label="Hospital floors"
          className="grid grid-cols-2 gap-1.5 rounded-full border border-[#F2DEC0] bg-white p-1.5 shadow-[0_6px_18px_-12px_rgba(14,110,158,0.25)]"
        >
          {floors.map((floor, idx) => {
            const active = idx === activeIdx;
            const subtitle = idx === 0 ? 'OPD, OT & Lab' : 'Ward & Dining';
            return (
              <button
                key={floor.floor}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`relative flex min-h-12 flex-col items-center justify-center rounded-full px-3 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] ${
                  active ? 'text-white' : 'text-[#181A1F] hover:text-[#0E6E9E]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="floor-active-pill"
                    transition={spring}
                    className="absolute inset-0 rounded-full bg-[#0E6E9E] shadow-[0_8px_18px_-8px_rgba(14,110,158,0.55)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 font-display text-[0.95rem] leading-none font-semibold">
                  {floor.floor}
                </span>
                <span
                  className={`relative z-10 mt-1 text-[0.75rem] leading-none font-semibold ${
                    active ? 'text-[#FDF5E8]' : 'text-[#181A1F]/60'
                  }`}
                >
                  {subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Animated Floor Department Tiles */}
        <AnimatePresence mode="wait">
          <motion.ul
            key={current.floor}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            {current.areas.map((area, i) => {
              const Icon = getAreaIcon(area.name);
              return (
                <motion.li
                  key={area.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.035, duration: 0.22 }}
                  className="group flex items-start gap-3 rounded-xl border border-[#F2DEC0]/80 bg-white/90 px-3.5 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1BA4E3]/55 hover:bg-white hover:shadow-[0_10px_22px_-16px_rgba(14,110,158,0.3)]"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF7FC] text-[#0E6E9E] transition-colors duration-200 group-hover:bg-[#0E6E9E] group-hover:text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.94rem] leading-snug font-semibold text-[#181A1F]">
                      {area.name}
                    </span>
                    {area.full && (
                      <span className="mt-0.5 block text-[0.76rem] leading-snug text-[#181A1F]/65">
                        {area.full}
                      </span>
                    )}
                  </span>
                </motion.li>
              );
            })}
          </motion.ul>
        </AnimatePresence>

        <p className="mt-4 text-[0.8rem] font-medium text-[#181A1F]/65">
          Showing <strong className="font-semibold text-[#0E6E9E]">{current.areas.length}</strong> departments on the{' '}
          {current.floor.toLowerCase()}.
        </p>
      </div>
    </MotionConfig>
  );
}
