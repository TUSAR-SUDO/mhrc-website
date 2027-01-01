import * as React from 'react';
import { ArrowRight, CalendarDays, Clock, Phone, RotateCw, ShieldCheck } from 'lucide-react';
import { PerspectiveFlipCard } from '@components/ui/PerspectiveFlipCard';

export interface DoctorCardItem {
  slug: string;
  name: string;
  scheduleAlias: string;
  qualifications: string;
  specialty: string;
  experience: string;
  opdDays: string[];
}

interface Props {
  doctors: DoctorCardItem[];
  receptionDisplay: string;
  receptionTel: string;
}

function initials(name: string): string {
  return name
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function DoctorFlipGrid({ doctors, receptionDisplay, receptionTel }: Props) {
  const [today, setToday] = React.useState<string>('');

  React.useEffect(() => {
    const weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
      new Date().getDay()
    ];
    setToday(weekday);
  }, []);

  return (
    <>
      <p
        className="mt-6 flex items-center justify-between text-[0.78rem] font-semibold text-[#0E6E9E] sm:hidden"
        aria-hidden="true"
      >
        <span>Swipe specialists · Tap any card to flip</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </p>

      <ul className="-mx-4 mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
        {doctors.map((doc) => {
          const isToday = today !== '' && doc.opdDays.includes(today);
          return (
            <li
              key={doc.slug}
              className="w-[84%] shrink-0 snap-center sm:w-auto"
            >
              <PerspectiveFlipCard
                className="h-[340px] w-full sm:h-[350px]"
                frontClassName={
                  isToday
                    ? 'border-[#F6BC01] ring-2 ring-[#F6BC01]/55 shadow-[0_18px_40px_-26px_rgba(14,110,158,0.28)] transition-shadow duration-300 group-hover/p-card:shadow-[0_24px_48px_-24px_rgba(14,110,158,0.34)]'
                    : 'shadow-[0_12px_30px_-24px_rgba(14,110,158,0.2)] transition-shadow duration-300 group-hover/p-card:border-[#1BA4E3]/60 group-hover/p-card:shadow-[0_24px_48px_-24px_rgba(14,110,158,0.3)]'
                }
                frontLabel={`${doc.name}, ${doc.specialty}. Click or press Enter to view OPD schedule and booking options.`}
                backLabel={`${doc.name} OPD schedule open. Click or press Escape to flip back.`}
                front={() => (
                  <div className="flex h-full flex-col justify-between p-5 sm:p-6 [transform-style:preserve-3d]">
                    <div className="[transform-style:preserve-3d]">
                      <div className="flex items-center gap-3.5 [transform:translateZ(35px)]">
                        <span
                          aria-hidden="true"
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#1BA4E3] bg-[#EDF7FC] font-display text-lg font-semibold text-[#0E6E9E] transition-all duration-300 group-hover/p-card:scale-105 group-hover/p-card:border-[#F6BC01] group-hover/p-card:bg-[#FDF5E8] group-hover/p-card:text-[#181A1F]"
                        >
                          {initials(doc.name)}
                        </span>
                        <div className="min-w-0">
                          {isToday && (
                            <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#F2DEC0] bg-[#FDF5E8] px-2.5 py-0.5 text-[10.5px] font-bold tracking-[0.08em] text-[#0E6E9E] uppercase">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#F6BC01]" aria-hidden="true" />
                              OPD Today
                            </span>
                          )}
                          <h3 className="font-display text-[1.22rem] leading-tight font-semibold tracking-tight text-[#181A1F]">
                            {doc.name}
                          </h3>
                          {doc.scheduleAlias !== doc.name && (
                            <p className="mt-0.5 text-[0.76rem] text-[#181A1F]/65">
                              Also listed as {doc.scheduleAlias}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 border-t border-[#E5EDF4] pt-4 [transform:translateZ(25px)]">
                        <p className="text-[0.98rem] font-semibold text-[#181A1F]">{doc.specialty}</p>
                        <p className="mt-1 text-[0.9rem] text-[#181A1F]/68">
                          {doc.qualifications} · {doc.experience}
                        </p>
                      </div>

                      <div className="mt-4 [transform:translateZ(25px)]">
                        <p className="text-[0.8rem] text-[#181A1F]/65">OPD days (may change)</p>
                        <p className="mt-0.5 font-display text-[1.1rem] leading-snug font-semibold text-[#0E6E9E]">
                          {doc.opdDays.join(' & ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#E5EDF4] pt-3.5 text-[0.8rem] font-semibold text-[#0E6E9E] [transform:translateZ(20px)]">
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCw className="h-3.5 w-3.5 transition-transform duration-300 group-hover/p-card:rotate-90" aria-hidden="true" />
                        Tap for OPD &amp; booking
                      </span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/p-card:translate-x-1" aria-hidden="true" />
                    </div>
                  </div>
                )}
                back={({ flip }) => (
                  <div className="flex h-full flex-col justify-between p-5 sm:p-6 [transform-style:preserve-3d]">
                    <div className="[transform-style:preserve-3d]">
                      <div className="flex items-start justify-between gap-2 [transform:translateZ(30px)]">
                        <div className="min-w-0">
                          <p className="text-[0.68rem] font-bold tracking-[0.14em] text-[#F6BC01] uppercase">
                            Specialist Profile
                          </p>
                          <h3 className="mt-1 font-display text-[1.15rem] leading-tight font-semibold text-white">
                            {doc.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          data-no-flip
                          onClick={(e) => {
                            e.stopPropagation();
                            flip();
                          }}
                          aria-label={`Flip ${doc.name} card back`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition-colors hover:bg-white hover:text-[#0E6E9E]"
                        >
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* 3D Floating Depth Chips */}
                      <div className="mt-4 grid grid-cols-2 gap-2.5 [transform-style:preserve-3d]">
                        <div className="rounded-xl border border-white/20 bg-white/12 p-3 [transform:translateZ(42px)] backdrop-blur-sm">
                          <Clock className="h-4 w-4 text-[#F6BC01]" aria-hidden="true" />
                          <p className="mt-1.5 text-[0.68rem] font-semibold tracking-[0.06em] text-white/75 uppercase">
                            OPD Days
                          </p>
                          <p className="mt-0.5 text-[0.86rem] leading-tight font-bold text-white">
                            {doc.opdDays.join(' & ')}
                          </p>
                        </div>

                        <div className="rounded-xl border border-white/20 bg-white/12 p-3 [transform:translateZ(50px)] backdrop-blur-sm">
                          <ShieldCheck className="h-4 w-4 text-[#F6BC01]" aria-hidden="true" />
                          <p className="mt-1.5 text-[0.68rem] font-semibold tracking-[0.06em] text-white/75 uppercase">
                            Experience
                          </p>
                          <p className="mt-0.5 text-[0.86rem] leading-tight font-bold text-white">
                            {doc.experience}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3.5 text-[0.78rem] leading-relaxed text-white/85 [transform:translateZ(20px)]">
                        {doc.qualifications} · {doc.specialty}. Schedule subject to change — please call to confirm availability.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 [transform:translateZ(35px)]">
                      <a
                        href={`/contact?doctor=${doc.slug}`}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#F6BC01] px-4 py-2 text-[0.84rem] font-bold text-[#181A1F] shadow-md transition-colors hover:bg-white"
                      >
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        Book with Doctor
                      </a>
                      <a
                        href={`tel:${receptionTel}`}
                        className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-[0.78rem] font-semibold text-white transition-colors hover:bg-white/20"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        Reception: {receptionDisplay}
                      </a>
                    </div>
                  </div>
                )}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
