import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowRight, ChevronDown, Menu, Phone, X } from 'lucide-react';

interface ServiceLink {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  href: string;
}

interface DoctorRow {
  name: string;
  days: string;
}

interface PhoneRow {
  label: string;
  display: string;
  tel: string;
}

interface Props {
  currentPath: string;
  logoUrl: string;
  logoWidth: number;
  logoHeight: number;
  hospitalName: string;
  shortName: string;
  emergency: PhoneRow;
  reception: PhoneRow;
  services: ServiceLink[];
  doctors: DoctorRow[];
  servicesHref: string;
  doctorsHref: string;
  locationHref: string;
  address: string;
}

type TextSize = 'small' | 'normal' | 'large';
type MenuId = 'services' | 'doctors' | null;

const SIZE_KEY = 'mhrc-text-size';
const SIZE_OPTIONS: { value: TextSize; label: string; aria: string }[] = [
  { value: 'small', label: 'A−', aria: 'Smaller text' },
  { value: 'normal', label: 'A', aria: 'Normal text size' },
  { value: 'large', label: 'A+', aria: 'Larger text' },
];

const EXTRA_LINKS = [
  { label: 'Cashless Schemes', href: '/schemes' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Patient Guide', href: '/patient-guide' },
];

function isTextSize(value: string | null): value is TextSize {
  return value === 'small' || value === 'normal' || value === 'large';
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2';
const navBase = `group relative inline-flex items-center gap-1 py-2 text-[14.5px] font-medium whitespace-nowrap transition-colors duration-200 hover:text-[#0E6E9E] ${focusRing}`;
const navUnderline =
  'pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left rounded-full bg-[#1BA4E3] transition-transform duration-300';
const ctaCls = `group relative inline-flex min-h-11 items-center gap-1.5 overflow-hidden rounded-full bg-[#0E6E9E] px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-white shadow-[0_6px_18px_rgba(14,110,158,0.24)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0B5E8A] hover:shadow-[0_10px_24px_rgba(27,164,227,0.34)] sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[13px] xl:px-5 xl:text-[14px] ${focusRing}`;
const ctaSheen =
  'pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden';
const dropdownCard =
  'rounded-2xl border border-[#E5EDF4] bg-white p-4 shadow-[0_20px_50px_rgba(14,110,158,0.12)]';
const dropdownFooter = `mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#F2DEC0] bg-[#FDF5E8] px-4 py-2.5 text-[13px] font-semibold text-[#0E6E9E] transition-colors hover:border-[#F6BC01] ${focusRing}`;

function GoldPulseDot() {
  return (
    <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
      <span className="absolute inline-flex h-full w-full rounded-full bg-[#F6BC01] opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#F6BC01]" />
    </span>
  );
}

function TextSizePills({
  value,
  onChange,
  variant,
}: {
  value: TextSize;
  onChange: (next: TextSize) => void;
  variant: 'compact' | 'drawer';
}) {
  const compact = variant === 'compact';
  return (
    <div
      role="group"
      aria-label="Text size"
      className={`inline-flex shrink-0 items-center rounded-full border border-[#E5EDF4] p-0.5 ${
        compact ? 'bg-white/90' : 'bg-white'
      }`}
    >
      {SIZE_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          aria-label={opt.aria}
          aria-pressed={value === opt.value}
          className={`rounded-full leading-none font-semibold transition-colors duration-200 ${focusRing} ${
            compact ? 'min-h-6 min-w-7 px-2 text-[12px]' : 'min-h-9 min-w-11 px-3 text-[13px]'
          } ${
            value === opt.value
              ? 'bg-[#0E6E9E] text-white shadow-[0_2px_8px_rgba(14,110,158,0.25)]'
              : 'text-[#181A1F] hover:bg-[#EDF7FC] hover:text-[#0E6E9E]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export default function SiteHeader({
  currentPath,
  logoUrl,
  logoWidth,
  logoHeight,
  hospitalName,
  shortName,
  emergency,
  reception,
  services,
  doctors,
  servicesHref,
  doctorsHref,
  locationHref,
  address,
}: Props) {
  const [compact, setCompact] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [openMenu, setOpenMenu] = useState<MenuId>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [textSize, setTextSize] = useState<TextSize>('normal');

  const navRef = useRef<HTMLElement>(null);
  const servicesBtnRef = useRef<HTMLButtonElement>(null);
  const doctorsBtnRef = useRef<HTMLButtonElement>(null);
  const servicesPanelRef = useRef<HTMLDivElement>(null);
  const doctorsPanelRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(SIZE_KEY);
    if (isTextSize(saved)) {
      setTextSize(saved);
      document.documentElement.dataset.textSize = saved;
    }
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
    const onScroll = () => {
      const y = window.scrollY;
      setCompact(y > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [openMenu]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setDrawerOpen(false);
        setOpenMenu(null);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  function closeMenu(refocus = false) {
    const current = openMenu;
    setOpenMenu(null);
    if (!refocus) return;
    if (current === 'services') servicesBtnRef.current?.focus();
    if (current === 'doctors') doctorsBtnRef.current?.focus();
  }

  function openDropdownOnArrow(event: ReactKeyboardEvent<HTMLButtonElement>, id: Exclude<MenuId, null>) {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setOpenMenu(id);
    window.requestAnimationFrame(() => {
      const panel = id === 'services' ? servicesPanelRef.current : doctorsPanelRef.current;
      panel?.querySelector<HTMLElement>('a, button')?.focus();
    });
  }

  function onNavKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && openMenu) {
      event.stopPropagation();
      closeMenu(true);
    }
  }

  function closeDrawer() {
    setDrawerOpen(false);
    window.requestAnimationFrame(() => menuBtnRef.current?.focus());
  }

  function closeDrawerFromLink() {
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector<HTMLElement>('[data-drawer-close]')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  const servicesActive = openMenu === 'services' || currentPath === '/services';
  const doctorsActive = openMenu === 'doctors' || currentPath === '/doctors';
  const aboutActive = currentPath === '/about';

  return (
    <>
      {/* Tier 1: slim utility and emergency strip (desktop) */}
      <div className="hidden border-b border-[#F2DEC0] bg-[#FDF5E8] text-[12.5px] text-[#181A1F] lg:block">
        <div className="mx-auto flex h-9 max-w-[84rem] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <GoldPulseDot />
            <span className="flex items-center gap-2">
              <span className="font-semibold">NABH Accredited</span>
              <span className="text-[#181A1F]/40" aria-hidden="true">
                ·
              </span>
              <span>ABPMJAY–GJAY Cashless Empaneled</span>
              <span className="text-[#181A1F]/40" aria-hidden="true">
                ·
              </span>
              <a
                href={locationHref}
                className={`rounded-sm underline-offset-2 transition-colors hover:text-[#0E6E9E] hover:underline ${focusRing}`}
              >
                Old Town, Bhubaneswar
              </a>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <a
              href={`tel:${emergency.tel}`}
              className={`flex items-center gap-2 rounded-full border border-[#F2DEC0] bg-white px-3 py-0.5 font-medium transition-all duration-200 hover:-translate-y-px hover:border-[#F6BC01] hover:shadow-[0_2px_10px_rgba(246,188,1,0.22)] ${focusRing}`}
            >
              <GoldPulseDot />
              <span>24/7 Eye Trauma:</span>
              <span className="font-bold">+91 70779 59324</span>
            </a>
            <TextSizePills value={textSize} onChange={applySize} variant="compact" />
          </div>
        </div>
      </div>

      {/* Tier 2: sticky frosted-glass navigation bar */}
      <header
        className={`sticky top-0 z-50 border-b border-[#E5EDF4] backdrop-blur-xl transition-[background-color,box-shadow] duration-300 ${
          compact
            ? 'bg-white/[0.88] shadow-[0_8px_30px_rgba(14,110,158,0.08)]'
            : 'bg-white/[0.92]'
        }`}
      >
        <div
          className={`mx-auto flex max-w-[84rem] items-center justify-between gap-2 px-3 transition-[height] duration-300 sm:px-6 lg:px-4 xl:px-6 ${
            compact ? 'h-[64px]' : 'h-[74px]'
          }`}
        >
          {/* Brand lockup */}
          <a
            href="/"
            aria-label={`${hospitalName} — Home`}
            className={`group flex shrink-0 items-center gap-2 rounded-full sm:gap-3 ${focusRing}`}
          >
            <img
              src={logoUrl}
              alt={`${shortName} circular emblem`}
              width={logoWidth}
              height={logoHeight}
              className="h-11 w-11 rounded-full transition-all duration-300 group-hover:scale-105 group-hover:shadow-[0_0_0_3px_rgba(27,164,227,0.18)]"
            />
            <span className="hidden leading-none sm:block">
              <span className="block font-display text-[19px] font-semibold tracking-tight text-[#181A1F]">
                Moon Eye Hospital
              </span>
              <span className="mt-1.5 block text-[10px] font-semibold tracking-[0.22em] whitespace-nowrap text-[#0E6E9E] uppercase">
                &amp; Research Centre
              </span>
            </span>
          </a>

          {/* Desktop navigation */}
          <nav
            ref={navRef}
            aria-label="Main"
            onKeyDown={onNavKeyDown}
            className="hidden items-center gap-x-3.5 lg:flex xl:gap-x-7"
          >
            <a
              href="/about"
              aria-current={aboutActive ? 'page' : undefined}
              className={`${navBase} ${aboutActive ? 'text-[#0E6E9E]' : 'text-[#181A1F]'}`}
            >
              About
              <span
                aria-hidden="true"
                className={`${navUnderline} ${aboutActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
              />
            </a>

            {/* Services mega-dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('services')}
              onMouseLeave={() => setOpenMenu((cur) => (cur === 'services' ? null : cur))}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setOpenMenu((cur) => (cur === 'services' ? null : cur));
                }
              }}
            >
              <button
                ref={servicesBtnRef}
                type="button"
                aria-haspopup="true"
                aria-expanded={openMenu === 'services'}
                aria-controls="services-menu"
                onClick={() => setOpenMenu((cur) => (cur === 'services' ? null : 'services'))}
                onKeyDown={(event) => openDropdownOnArrow(event, 'services')}
                className={`${navBase} ${servicesActive ? 'text-[#0E6E9E]' : 'text-[#181A1F]'}`}
              >
                Services
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#0E6E9E] transition-transform duration-200 ${
                    openMenu === 'services' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
                <span
                  aria-hidden="true"
                  className={`${navUnderline} ${servicesActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                />
              </button>

              {openMenu === 'services' && (
                <div
                  id="services-menu"
                  ref={servicesPanelRef}
                  className="absolute top-full left-1/2 z-50 w-[580px] -translate-x-1/2 pt-3 origin-top motion-safe:animate-[panel-in_0.26s_cubic-bezier(0.16,1,0.3,1)]"
                >
                  <div className={dropdownCard}>
                    <ul className="grid grid-cols-2 gap-1.5">
                      {services.map((service) => (
                        <li key={service.id}>
                          <a
                            href={service.href}
                            onClick={() => setOpenMenu(null)}
                            className={`group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 hover:bg-[#FDF5E8] ${focusRing}`}
                          >
                            <img
                              src={service.icon}
                              width={32}
                              height={32}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105"
                            />
                            <span className="min-w-0">
                              <span className="block font-display text-[15px] leading-tight font-semibold text-[#181A1F] transition-colors duration-150 group-hover:text-[#0E6E9E]">
                                {service.title}
                              </span>
                              <span className="mt-1 block truncate text-[12.5px] leading-none text-[#181A1F]/70">
                                {service.subtitle}
                              </span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                    <a href={servicesHref} onClick={() => setOpenMenu(null)} className={`group ${dropdownFooter}`}>
                      Explore all clinical specialties
                      <ArrowRight
                        className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Doctors quick schedule dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('doctors')}
              onMouseLeave={() => setOpenMenu((cur) => (cur === 'doctors' ? null : cur))}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setOpenMenu((cur) => (cur === 'doctors' ? null : cur));
                }
              }}
            >
              <button
                ref={doctorsBtnRef}
                type="button"
                aria-haspopup="true"
                aria-expanded={openMenu === 'doctors'}
                aria-controls="doctors-menu"
                onClick={() => setOpenMenu((cur) => (cur === 'doctors' ? null : 'doctors'))}
                onKeyDown={(event) => openDropdownOnArrow(event, 'doctors')}
                className={`${navBase} ${doctorsActive ? 'text-[#0E6E9E]' : 'text-[#181A1F]'}`}
              >
                Doctors &amp; OPD
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#0E6E9E] transition-transform duration-200 ${
                    openMenu === 'doctors' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
                <span
                  aria-hidden="true"
                  className={`${navUnderline} ${doctorsActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                />
              </button>

              {openMenu === 'doctors' && (
                <div
                  id="doctors-menu"
                  ref={doctorsPanelRef}
                  className="absolute top-full left-1/2 z-50 w-[340px] -translate-x-1/2 pt-3 origin-top motion-safe:animate-[panel-in_0.26s_cubic-bezier(0.16,1,0.3,1)]"
                >
                  <div className={`${dropdownCard} bg-white/95 backdrop-blur-xl`}>
                    <ul className="space-y-0.5">
                      {doctors.map((doctor) => (
                        <li
                          key={doctor.name}
                          className="flex items-baseline justify-between gap-4 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-[#FDF5E8]/60"
                        >
                          <span className="text-[13.5px] leading-snug font-medium text-[#181A1F]">
                            {doctor.name}
                          </span>
                          <span className="shrink-0 text-[12px] font-semibold whitespace-nowrap text-[#0E6E9E]">
                            {doctor.days}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 px-2.5 text-[12px] text-[#181A1F]/70 italic">OPD schedule subject to change</p>
                    <a href={doctorsHref} onClick={() => setOpenMenu(null)} className={`group ${dropdownFooter}`}>
                      View weekly OPD schedule
                      <ArrowRight
                        className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {EXTRA_LINKS.map((item) => {
              const active = currentPath === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`${navBase} ${active ? 'text-[#0E6E9E]' : 'text-[#181A1F]'}`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`${navUnderline} ${active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-2.5">
            <a
              href={`tel:${reception.tel}`}
              aria-label={`Call reception ${reception.display}`}
              title={`Call reception ${reception.display}`}
              className={`group hidden items-center gap-2 rounded-full lg:inline-flex ${focusRing}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EDF7FC] text-[#0E6E9E] transition-all duration-200 group-hover:bg-[#0E6E9E] group-hover:text-white group-hover:ring-4 group-hover:ring-[#1BA4E3]/15">
                <Phone className="h-4 w-4 transition-transform duration-200 group-hover:rotate-6" aria-hidden="true" />
              </span>
              <span className="hidden text-left leading-tight xl:block">
                <span className="block text-[12px] font-semibold tracking-[0.1em] text-[#0E6E9E] uppercase">
                  Reception
                </span>
                <span className="block text-[13px] font-medium text-[#181A1F] transition-colors duration-200 group-hover:text-[#0E6E9E]">
                  {reception.display}
                </span>
              </span>
            </a>

            <a href="/contact" className={ctaCls}>
              <span aria-hidden="true" className={ctaSheen} />
              <span className="relative z-10">Book OPD</span>
              <ArrowRight
                className="relative z-10 h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1 sm:h-4 sm:w-4"
                aria-hidden="true"
              />
            </a>

            <button
              ref={menuBtnRef}
              type="button"
              aria-label="Open site menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-drawer"
              onClick={() => setDrawerOpen(true)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#D8E6F0] px-3.5 py-1.5 text-sm font-medium text-[#181A1F] transition-colors hover:border-[#1BA4E3] hover:text-[#0E6E9E] lg:hidden ${focusRing}`}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              Menu
            </button>
          </div>
        </div>
        {/* Scroll progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[#1BA4E3] via-[#0E6E9E] to-[#F6BC01] transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Site menu">
          <div
            className="absolute inset-0 bg-[#181A1F]/40 backdrop-blur-[2px] motion-safe:animate-[backdrop-in_0.25s_ease-out]"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <div
            id="mobile-drawer"
            ref={drawerRef}
            className="absolute inset-y-0 right-0 flex w-full max-w-[22rem] flex-col overflow-y-auto bg-white shadow-[-24px_0_60px_rgba(14,110,158,0.18)] motion-safe:animate-[drawer-in_0.3s_cubic-bezier(0.16,1,0.3,1)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E5EDF4] bg-white/95 px-5 py-3.5 backdrop-blur-xl">
              <span className="flex items-center gap-2.5">
                <img
                  src={logoUrl}
                  alt=""
                  aria-hidden="true"
                  width={logoWidth}
                  height={logoHeight}
                  className="h-9 w-9 rounded-full"
                />
                <span className="leading-none">
                  <span className="block font-display text-[16px] font-semibold tracking-tight text-[#181A1F]">
                    Moon Eye Hospital
                  </span>
                  <span className="mt-1 block text-[10px] font-semibold tracking-[0.2em] text-[#0E6E9E] uppercase">
                    &amp; Research Centre
                  </span>
                </span>
              </span>
              <button
                type="button"
                data-drawer-close
                onClick={closeDrawer}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#D8E6F0] px-3.5 py-1.5 text-[13px] font-medium text-[#181A1F] transition-colors hover:border-[#1BA4E3] hover:text-[#0E6E9E] ${focusRing}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Close
              </button>
            </div>

            <div className="flex-1 px-5 pt-4 pb-8">
              {/* Trust and location */}
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#181A1F]">
                <GoldPulseDot />
                <span className="font-semibold">NABH Accredited</span>
                <span className="text-[#181A1F]/40" aria-hidden="true">
                  ·
                </span>
                <span>ABPMJAY–GJAY Cashless Empaneled</span>
              </p>
              <a
                href={locationHref}
                onClick={closeDrawerFromLink}
                className={`mt-1 inline-flex items-center gap-1 rounded-sm text-[12.5px] font-medium text-[#0E6E9E] underline decoration-[#1BA4E3] underline-offset-4 ${focusRing}`}
              >
                Old Town, Bhubaneswar
              </a>

              {/* Emergency and reception call cards */}
              <div className="mt-4 space-y-2.5">
                <a
                  href={`tel:${emergency.tel}`}
                  onClick={closeDrawerFromLink}
                  className={`group flex items-center justify-between gap-3 rounded-2xl bg-[#0E6E9E] px-4 py-3.5 text-white transition-colors duration-200 hover:bg-[#1BA4E3] hover:text-[#181A1F] ${focusRing}`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15"
                      aria-hidden="true"
                    >
                      <Phone className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.1em] text-[#FDF5E8] uppercase transition-colors duration-200 group-hover:text-[#181A1F]">
                        <GoldPulseDot />
                        24/7 Eye Trauma
                      </span>
                      <span className="mt-1 block text-[17px] leading-none font-bold">{emergency.display}</span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={`tel:${reception.tel}`}
                  onClick={closeDrawerFromLink}
                  className={`flex items-center justify-center gap-2.5 rounded-2xl border border-[#F2DEC0] bg-white px-4 py-3 text-[15px] font-semibold text-[#181A1F] transition-colors duration-200 hover:border-[#F6BC01] hover:bg-[#FDF5E8] ${focusRing}`}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EDF7FC] text-[#0E6E9E]"
                    aria-hidden="true"
                  >
                    <Phone className="h-4 w-4" />
                  </span>
                  Reception: {reception.display}
                </a>
              </div>

              {/* Navigation links with Services accordion */}
              <nav aria-label="Mobile" className="mt-5 border-t border-[#E5EDF4]">
                <ul>
                  <li className="border-b border-[#E5EDF4]">
                    <a
                      href="/"
                      onClick={closeDrawerFromLink}
                      aria-current={currentPath === '/' ? 'page' : undefined}
                      className={`flex items-center justify-between gap-3 rounded-sm py-3 font-display text-[19px] leading-none font-medium text-[#181A1F] transition-colors hover:text-[#0E6E9E] ${focusRing}`}
                    >
                      Home
                      <ArrowRight className="h-4 w-4 text-[#0E6E9E]" aria-hidden="true" />
                    </a>
                  </li>
                  <li className="border-b border-[#E5EDF4]">
                    <a
                      href="/about"
                      onClick={closeDrawerFromLink}
                      aria-current={currentPath === '/about' ? 'page' : undefined}
                      className={`flex items-center justify-between gap-3 rounded-sm py-3 font-display text-[19px] leading-none font-medium text-[#181A1F] transition-colors hover:text-[#0E6E9E] ${focusRing}`}
                    >
                      About
                      <ArrowRight className="h-4 w-4 text-[#0E6E9E]" aria-hidden="true" />
                    </a>
                  </li>
                  <li className="border-b border-[#E5EDF4]">
                    <button
                      type="button"
                      aria-expanded={servicesOpen}
                      aria-controls="mobile-services-list"
                      onClick={() => setServicesOpen((value) => !value)}
                      className={`flex w-full items-center justify-between gap-3 rounded-sm py-3 text-left font-display text-[19px] leading-none font-medium text-[#181A1F] transition-colors hover:text-[#0E6E9E] ${focusRing}`}
                    >
                      Services
                      <ChevronDown
                        className={`h-5 w-5 text-[#0E6E9E] transition-transform duration-200 ${
                          servicesOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {servicesOpen && (
                      <ul
                        id="mobile-services-list"
                        className="mb-2 grid gap-0.5 motion-safe:animate-[panel-in_0.2s_ease-out]"
                      >
                        {services.map((service) => (
                          <li key={service.id}>
                            <a
                              href={service.href}
                              onClick={closeDrawerFromLink}
                              className={`flex items-center gap-3 rounded-xl px-1.5 py-2 transition-colors hover:bg-[#FDF5E8] ${focusRing}`}
                            >
                              <img
                                src={service.icon}
                                width={32}
                                height={32}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                decoding="async"
                                className="h-8 w-8 shrink-0"
                              />
                              <span className="min-w-0">
                                <span className="block font-display text-[15px] leading-tight font-semibold text-[#181A1F]">
                                  {service.title}
                                </span>
                                <span className="mt-0.5 block truncate text-[12px] leading-none text-[#181A1F]/70">
                                  {service.subtitle}
                                </span>
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                  <li className="border-b border-[#E5EDF4]">
                    <a
                      href={doctorsHref}
                      onClick={closeDrawerFromLink}
                      className={`flex items-center justify-between gap-3 rounded-sm py-3 font-display text-[19px] leading-none font-medium text-[#181A1F] transition-colors hover:text-[#0E6E9E] ${focusRing}`}
                    >
                      Doctors &amp; OPD
                      <ArrowRight className="h-4 w-4 text-[#0E6E9E]" aria-hidden="true" />
                    </a>
                  </li>
                  {EXTRA_LINKS.map((item) => (
                    <li key={item.href} className="border-b border-[#E5EDF4]">
                      <a
                        href={item.href}
                        onClick={closeDrawerFromLink}
                        aria-current={currentPath === item.href ? 'page' : undefined}
                        className={`flex items-center justify-between gap-3 rounded-sm py-3 font-display text-[19px] leading-none font-medium text-[#181A1F] transition-colors hover:text-[#0E6E9E] ${focusRing}`}
                      >
                        {item.label}
                        <ArrowRight className="h-4 w-4 text-[#0E6E9E]" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="mt-6 flex items-center justify-between gap-4">
                <span className="text-[14px] font-semibold text-[#181A1F]">Text size</span>
                <TextSizePills value={textSize} onChange={applySize} variant="drawer" />
              </div>

              <a
                href="/contact"
                onClick={closeDrawerFromLink}
                className={`mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0E6E9E] px-6 py-3 text-base font-semibold text-white shadow-[0_8px_22px_rgba(14,110,158,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1BA4E3] hover:text-[#181A1F] ${focusRing}`}
              >
                Book OPD Appointment
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="mt-4 text-[13px] leading-relaxed text-[#181A1F]/70">{address}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
