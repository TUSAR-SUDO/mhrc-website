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

export interface RosterDay {
  day: string;
  short: string;
  doctorSlug: string;
}

interface Props {
  doctors: DoctorCardItem[];
  roster?: RosterDay[];
  receptionDisplay: string;
  receptionTel: string;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function initials(name: string): string {
  return name
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function surname(name: string): string {
  return name.replace(/^Dr\.\s*/, '').split(/\s+/).slice(-1)[0] ?? name;
}

export default function DoctorFlipGrid({ doctors, roster = [], receptionDisplay, receptionTel }: Props) {
  const [today, setToday] = React.useState<string>('');
  const [selectedDay, setSelectedDay] = React.useState<string | null>(null);
  const [activeSlide, setActiveSlide] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    setToday(WEEKDAYS[new Date().getDay()] ?? '');
  }, []);

  const visibleDoctors = selectedDay ? doctors.filter((doc) => doc.opdDays.includes(selectedDay)) : doctors;
  const selectedEntry = selectedDay ? roster.find((entry) => entry.day === selectedDay) : null;
  const selectedDoctor = selectedEntry ? doctors.find((doc) => doc.slug === selectedEntry.doctorSlug) : null;

  React.useEffect(() => {
    setActiveSlide(0);
    listRef.current?.scrollTo({ left: 0 });
  }, [selectedDay]);

  const handleScroll = () => {
    const el = listRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.offsetWidth + 16;
    const next = Math.max(0, Math.min(visibleDoctors.length - 1, Math.round(el.scrollLeft / step)));
    setActiveSlide((current) => (current === next ? current : next));
  };

  const goToSlide = (index: number) => {
    const el = listRef.current;
    const item = el?.children[index] as HTMLElement | undefined;
    if (!el || !item) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target =
      el.scrollLeft +
      (item.getBoundingClientRect().left - el.getBoundingClientRect().left) -
      (el.clientWidth - item.clientWidth) / 2;
    el.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <>
      {/* OPD week selector: built from the weekly roster */}
      <div className="mt-6 sm:mt-8">
        <p className="text-[0.8rem] font-bold tracking-[0.14em] text-[#0E6E9E] uppercase">OPD this week</p>
        <div
          role="group"
          aria-label="Filter doctors by OPD day"
          className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            onClick={() => setSelectedDay(null)}
            aria-pressed={selectedDay === null}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-[0.85rem] font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2 ${
              selectedDay === null
                ? 'border-[#0E6E9E] bg-[#0E6E9E] text-white'
                : 'border-[#E5EDF4] bg-white text-[#181A1F] hover:border-[#1BA4E3] hover:text-[#0E6E9E]'
            }`}
          >
            All days
          </button>

          {roster.map((entry) => {
            const isSelected = selectedDay === entry.day;
            const isToday = today === entry.day;
            const doc = doctors.find((d) => d.slug === entry.doctorSlug);
            return (
              <button
                key={entry.day}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : entry.day)}
                aria-pressed={isSelected}
                aria-label={`${entry.day}${isToday ? ' (today)' : ''}: ${doc ? doc.name : 'OPD'}${isSelected ? ', selected' : ''}`}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.85rem] font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2 ${
                  isSelected
                    ? 'border-[#0E6E9E] bg-[#0E6E9E] text-white shadow-[0_8px_18px_-10px_rgba(14,110,158,0.55)]'
                    : isToday
                      ? 'border-[#F6BC01] bg-[#FDF5E8] text-[#181A1F] hover:border-[#0E6E9E]'
                      : 'border-[#E5EDF4] bg-white text-[#181A1F] hover:border-[#1BA4E3] hover:text-[#0E6E9E]'
                }`}
              >
                {isToday && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F6BC01]" aria-hidden="true" />}
                <span>{entry.short}</span>
                {doc && (
                  <span
                    className={`text-[0.75rem] font-medium ${
                      isSelected ? 'text-white/80' : 'text-[#181A1F]/65'
                    }`}
                  >
                    Dr. {surname(doc.name)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p
          role="status"
          aria-live="polite"
          className="mt-3 min-h-6 text-[0.9rem] leading-snug font-medium text-[#181A1F]/75"
        >
          {selectedDoctor && selectedEntry ? (
            <>
              <span className="font-semibold text-[#0E6E9E]">{selectedEntry.day}</span> OPD: {selectedDoctor.name}
              {' · '}
              {selectedDoctor.specialty}.
            </>
          ) : (
            <>Showing all {doctors.length} specialists. Pick a day to see that day&apos;s OPD.</>
          )}
        </p>
      </div>

      <p
        className="mt-4 flex items-center justify-between text-[0.78rem] font-semibold text-[#0E6E9E] sm:hidden"
        aria-hidden="true"
      >
        <span>Swipe specialists · Tap any card to flip</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </p>

      <ul
        ref={listRef}
        onScroll={handleScroll}
        aria-label="Doctors and OPD schedule"
        className="-mx-4 mt-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {visibleDoctors.map((doc) => {
          const isToday = today !== '' && doc.opdDays.includes(today);
          return (
            <li key={doc.slug} className="w-[84%] shrink-0 snap-center sm:w-auto">
              <PerspectiveFlipCard
                className="h-[410px] w-full sm:h-[395px]"
                frontClassName={
                  isToday
                    ? 'border-[#F6BC01] ring-2 ring-[#F6BC01]/55 shadow-[0_18px_40px_-26px_rgba(14,110,158,0.28)] transition-shadow duration-300 group-hover/p-card:shadow-[0_24px_48px_-24px_rgba(14,110,158,0.34)]'
                    : 'shadow-[0_12px_30px_-24px_rgba(14,110,158,0.2)] transition-shadow duration-300 group-hover/p-card:border-[#1BA4E3]/60 group-hover/p-card:shadow-[0_24px_48px_-24px_rgba(14,110,158,0.3)]'
                }
                frontLabel={`${doc.name}, ${doc.specialty}. Click or press Enter to view OPD schedule and booking options.`}
                backLabel={`${doc.name} OPD schedule open. Click or press Escape to flip back.`}
                front={() => (
                  <div className="flex h-full flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center gap-3.5">
                        <span
                          aria-hidden="true"
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#1BA4E3] bg-[#EDF7FC] font-display text-lg font-semibold text-[#0E6E9E] transition-all duration-300 group-hover/p-card:scale-105 group-hover/p-card:border-[#F6BC01] group-hover/p-card:bg-[#FDF5E8] group-hover/p-card:text-[#181A1F]"
                        >
                          {initials(doc.name)}
                        </span>
                        <div className="min-w-0">
                          {isToday && (
                            <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#F2DEC0] bg-[#FDF5E8] px-2.5 py-0.5 text-[12px] font-bold tracking-[0.08em] text-[#0E6E9E] uppercase">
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

                      <div className="mt-5 border-t border-[#E5EDF4] pt-4">
                        <p className="text-[0.98rem] font-semibold text-[#181A1F]">{doc.specialty}</p>
                        <p className="mt-1 text-[0.9rem] text-[#181A1F]/68">
                          {doc.qualifications} · {doc.experience}
                        </p>
                      </div>

                      <div className="mt-4">
                        <p className="text-[0.8rem] text-[#181A1F]/65">OPD days (may change)</p>
                        <p className="mt-0.5 font-display text-[1.1rem] leading-snug font-semibold text-[#0E6E9E]">
                          {doc.opdDays.join(' & ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#E5EDF4] pt-3.5 text-[0.8rem] font-semibold text-[#0E6E9E]">
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCw className="h-3.5 w-3.5 transition-transform duration-300 group-hover/p-card:rotate-90" aria-hidden="true" />
                        Tap for OPD &amp; booking
                      </span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/p-card:translate-x-1" aria-hidden="true" />
                    </div>
                  </div>
                )}
                back={({ flip }) => (
                  <div className="flex h-full flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[0.75rem] font-bold tracking-[0.14em] text-[#F6BC01] uppercase">
                            Specialist Profile
                          </p>
                          <h3 className="mt-0.5 font-display text-[1.1rem] leading-tight font-semibold text-white sm:text-[1.15rem]">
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
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition-colors hover:bg-white hover:text-[#0E6E9E]"
                        >
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Crisp Info Chips */}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-white/20 bg-white/12 p-2.5">
                          <Clock className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />
                          <p className="mt-1 text-[0.75rem] font-semibold tracking-[0.06em] text-white/75 uppercase">
                            OPD Days
                          </p>
                          <p className="mt-0.5 text-[0.82rem] leading-tight font-bold text-white">
                            {doc.opdDays.join(' & ')}
                          </p>
                        </div>

                        <div className="rounded-xl border border-white/20 bg-white/12 p-2.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />
                          <p className="mt-1 text-[0.75rem] font-semibold tracking-[0.06em] text-white/75 uppercase">
                            Experience
                          </p>
                          <p className="mt-0.5 text-[0.82rem] leading-tight font-bold text-white">
                            {doc.experience}
                          </p>
                        </div>
                      </div>

                      <p className="mt-2 text-[0.75rem] leading-snug text-white/85">
                        {doc.qualifications} · {doc.specialty}. Schedule subject to change — call to confirm.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 pt-1.5">
                      <a
                        href={`/contact?doctor=${doc.slug}`}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#F6BC01] px-4 py-2 text-[0.82rem] font-bold text-[#181A1F] shadow-md transition-colors hover:bg-white"
                      >
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        Book with Doctor
                      </a>
                      <a
                        href={`tel:${receptionTel}`}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-[0.75rem] font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/20"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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

      {/* Mobile carousel dot indicators */}
      {visibleDoctors.length > 1 && (
        <div className="-mt-1 flex items-center justify-center sm:hidden">
          {visibleDoctors.map((doc, i) => (
            <button
              key={doc.slug}
              type="button"
              onClick={() => goToSlide(i)}
              aria-label={`Show ${doc.name}`}
              aria-current={activeSlide === i ? 'true' : undefined}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2"
            >
              <span
                aria-hidden="true"
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeSlide === i ? 'w-6 bg-[#0E6E9E]' : 'w-2 bg-[#0E6E9E]/30'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
