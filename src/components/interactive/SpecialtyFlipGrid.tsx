import { ArrowRight, Phone, RotateCw } from 'lucide-react';
import { PerspectiveFlipCard } from '@components/ui/PerspectiveFlipCard';

export interface SpecialtyCardItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  highlights: string[];
  note: string;
  ctaLabel: string;
  ctaHref: string;
  isEmergency?: boolean;
  chips?: string[];
}

interface Props {
  items: SpecialtyCardItem[];
}

export default function SpecialtyFlipGrid({ items }: Props) {
  return (
    <ul
      aria-label="Eye care specialties"
      className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => {
        const featured = item.id === 'cataract';
        return (
          <li
            key={item.id}
            className={
              featured
                ? 'w-[86%] shrink-0 snap-start sm:col-span-2 sm:w-auto'
                : 'w-[86%] shrink-0 snap-start sm:w-auto'
            }
          >
            <PerspectiveFlipCard
              className={featured ? 'h-[375px] w-full sm:h-[310px]' : 'h-[330px] w-full sm:h-[305px]'}
              frontClassName={
                featured
                  ? 'border-[#A9D4EC] bg-[linear-gradient(155deg,#FFFFFF_0%,#ECF7FD_48%,#DDF0FA_100%)] shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_5px_0_rgba(169,212,236,0.55),0_16px_32px_-20px_rgba(14,110,158,0.34)] transition-all duration-300 group-hover/p-card:border-[#1BA4E3] group-hover/p-card:shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_6px_0_rgba(27,164,227,0.35),0_22px_38px_-18px_rgba(14,110,158,0.38)]'
                  : 'border-[#BDDCEF] bg-[linear-gradient(155deg,#FFFFFF_0%,#F2F9FD_52%,#E3F2FA_100%)] shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_4px_0_rgba(189,220,239,0.5),0_14px_28px_-20px_rgba(14,110,158,0.28)] transition-all duration-300 group-hover/p-card:border-[#1BA4E3] group-hover/p-card:shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_5px_0_rgba(27,164,227,0.3),0_20px_36px_-18px_rgba(14,110,158,0.34)]'
              }
              frontLabel={`${item.title}. Click or press Enter to view clinical details and procedures.`}
              backLabel={`${item.title} clinical details open. Click or press Escape to flip back.`}
              front={() => (
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] p-5 sm:p-6">
                  {/* Subtle cerulean 3D micro-texture */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-70"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(14, 110, 158, 0.085) 1px, transparent 1px), linear-gradient(125deg, rgba(255,255,255,0.55) 0%, transparent 42%)',
                      backgroundSize: '14px 14px, 100% 100%',
                    }}
                  />
                  {/* Soft cerulean top specular bevel */}
                  <span
                    aria-hidden="true"
                    className={
                      featured
                        ? 'pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0E6E9E] via-[#1BA4E3] to-[#F6BC01]'
                        : 'pointer-events-none absolute inset-x-6 top-0 h-[2.5px] origin-left scale-x-100 rounded-full bg-gradient-to-r from-[#1BA4E3]/70 via-[#0E6E9E]/35 to-transparent transition-all duration-300 group-hover/p-card:from-[#1BA4E3] group-hover/p-card:to-[#F6BC01]'
                    }
                  />
                  {/* Subtle corner light wash */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-[#1BA4E3]/10 blur-2xl"
                  />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-4">
                      <img
                        src={item.icon}
                        width={48}
                        height={48}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-12 shrink-0 drop-shadow-[0_6px_12px_rgba(14,110,158,0.18)] transition-transform duration-300 group-hover/p-card:-translate-y-0.5"
                      />
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#BBDCEF] bg-white/95 px-2.5 py-1 text-[0.75rem] font-semibold text-[#0E6E9E] shadow-[0_2px_6px_-3px_rgba(14,110,158,0.28)]">
                        <RotateCw className="h-3 w-3 transition-transform duration-300 group-hover/p-card:rotate-90" aria-hidden="true" />
                        Details
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-[1.35rem] leading-tight font-semibold tracking-tight text-[#181A1F] transition-colors duration-200 group-hover/p-card:text-[#0E6E9E] sm:text-[1.45rem]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[0.94rem] leading-relaxed text-[#181A1F]/80">
                      {item.description}
                    </p>
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#1BA4E3]/15 pt-3.5">
                    {featured && item.chips ? (
                      <div className="flex flex-wrap gap-1.5">
                        {item.chips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full border border-[#B8DAEE] bg-white/95 px-2.5 py-0.5 text-[0.75rem] font-semibold text-[#0E6E9E] shadow-[0_1px_2px_rgba(14,110,158,0.08)]"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[0.78rem] font-semibold text-[#0E6E9E]">
                        Tap for procedures
                      </span>
                    )}
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#0E6E9E] transition-transform duration-300 group-hover/p-card:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              )}
              back={({ flip }) => (
                <div className="flex h-full flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[0.75rem] font-bold tracking-[0.14em] text-[#F6BC01] uppercase">
                          Clinical Scope
                        </p>
                        <h3 className="mt-0.5 font-display text-[1.12rem] leading-tight font-semibold text-white sm:text-[1.2rem]">
                          {item.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        data-no-flip
                        onClick={(e) => {
                          e.stopPropagation();
                          flip();
                        }}
                        aria-label={`Flip ${item.title} card back`}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition-colors hover:bg-white hover:text-[#0E6E9E]"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {item.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="rounded-lg border border-white/20 bg-white/14 px-2.5 py-1 text-[0.75rem] leading-snug font-semibold text-white"
                        >
                          {hl}
                        </li>
                      ))}
                    </ul>

                    <p className="mt-2.5 text-[0.75rem] leading-snug text-white/90">
                      {item.note}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <a
                      href={item.ctaHref}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#F6BC01] px-4 py-2 text-[0.8rem] font-bold text-[#181A1F] shadow-md transition-colors hover:bg-white"
                    >
                      {item.isEmergency && <Phone className="h-3.5 w-3.5" aria-hidden="true" />}
                      {item.ctaLabel}
                      {!item.isEmergency && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    </a>
                    <button
                      type="button"
                      data-no-flip
                      onClick={(e) => {
                        e.stopPropagation();
                        flip();
                      }}
                      className="inline-flex min-h-11 items-center px-1 text-[0.75rem] font-semibold text-white/85 underline underline-offset-4 transition-colors hover:text-[#F6BC01]"
                    >
                      Flip back
                    </button>
                  </div>
                </div>
              )}
            />
          </li>
        );
      })}
    </ul>
  );
}
