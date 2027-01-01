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
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => {
        const featured = item.id === 'cataract';
        return (
          <li key={item.id} className={featured ? 'sm:col-span-2' : ''}>
            <PerspectiveFlipCard
              className={featured ? 'h-[300px] w-full sm:h-[268px]' : 'h-[296px] w-full sm:h-[282px]'}
              frontClassName={
                featured
                  ? 'border-[#F2DEC0] bg-gradient-to-br from-[#FDF5E8]/85 via-white to-white shadow-[0_14px_34px_-24px_rgba(14,110,158,0.22)] transition-shadow duration-300 group-hover/p-card:border-[#F6BC01] group-hover/p-card:shadow-[0_22px_44px_-22px_rgba(14,110,158,0.28)]'
                  : 'border-[#E5EDF4] bg-white shadow-[0_12px_28px_-24px_rgba(14,110,158,0.2)] transition-shadow duration-300 group-hover/p-card:border-[#1BA4E3]/60 group-hover/p-card:shadow-[0_22px_44px_-22px_rgba(14,110,158,0.28)]'
              }
              frontLabel={`${item.title}. Click or press Enter to view clinical details and procedures.`}
              backLabel={`${item.title} clinical details open. Click or press Escape to flip back.`}
              front={() => (
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] p-5 sm:p-6 [transform-style:preserve-3d]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-[3px] origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#1BA4E3] to-[#F6BC01] transition-transform duration-300 group-hover/p-card:scale-x-100"
                  />
                  <div className="[transform-style:preserve-3d]">
                    <div className="flex items-start justify-between gap-4 [transform:translateZ(36px)]">
                      <img
                        src={item.icon}
                        width={48}
                        height={48}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-12 shrink-0 transition-transform duration-300 group-hover/p-card:-translate-y-0.5 group-hover/p-card:scale-105"
                      />
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#D8E6F0] bg-[#F5FAFD] px-2.5 py-1 text-[0.7rem] font-semibold text-[#0E6E9E]">
                        <RotateCw className="h-3 w-3 transition-transform duration-300 group-hover/p-card:rotate-90" aria-hidden="true" />
                        Details
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-[1.35rem] leading-tight font-medium tracking-tight text-[#181A1F] [transform:translateZ(26px)] transition-colors duration-200 group-hover/p-card:text-[#0E6E9E] sm:text-[1.45rem]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[0.94rem] leading-relaxed text-[#181A1F]/72 [transform:translateZ(20px)]">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 [transform:translateZ(22px)]">
                    {featured && item.chips ? (
                      <div className="flex flex-wrap gap-1.5">
                        {item.chips.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full border border-[#F2DEC0] bg-white px-2.5 py-0.5 text-[0.76rem] font-semibold text-[#181A1F]"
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
                <div className="flex h-full flex-col justify-between p-5 sm:p-6 [transform-style:preserve-3d]">
                  <div className="[transform-style:preserve-3d]">
                    <div className="flex items-start justify-between gap-2 [transform:translateZ(30px)]">
                      <div className="min-w-0">
                        <p className="text-[0.68rem] font-bold tracking-[0.14em] text-[#F6BC01] uppercase">
                          Clinical Scope
                        </p>
                        <h3 className="mt-0.5 font-display text-[1.15rem] leading-tight font-semibold text-white sm:text-[1.22rem]">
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
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition-colors hover:bg-white hover:text-[#0E6E9E]"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <ul className="mt-3 flex flex-wrap gap-1.5 [transform:translateZ(40px)]">
                      {item.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="rounded-full border border-white/20 bg-white/14 px-2.5 py-1 text-[0.73rem] leading-none font-semibold text-white backdrop-blur-sm"
                        >
                          {hl}
                        </li>
                      ))}
                    </ul>

                    <p className="mt-3 text-[0.78rem] leading-relaxed text-white/85 [transform:translateZ(20px)]">
                      {item.note}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 [transform:translateZ(32px)]">
                    <a
                      href={item.ctaHref}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#F6BC01] px-4 py-2 text-[0.82rem] font-bold text-[#181A1F] shadow-md transition-colors hover:bg-white"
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
                      className="text-[0.76rem] font-semibold text-white/85 underline underline-offset-4 transition-colors hover:text-[#F6BC01]"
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
