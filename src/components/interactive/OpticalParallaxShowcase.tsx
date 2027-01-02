import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

interface Props {
  opticalCenterpieceUrl: string;
  modernOtUrl: string;
  hospitalBuildingUrl: string;
  prismSphereUrl: string;
}

const FEATURES = [
  'NABH Entry-Level Certified',
  'Sterile Micro-Incision OT',
  'Same-Day Diagnostics',
];

export default function OpticalParallaxShowcase({
  opticalCenterpieceUrl,
  modernOtUrl,
  hospitalBuildingUrl,
  prismSphereUrl,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const card = cardRef.current;
    if (!card) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: true,
        defaults: { duration: 0.55, ease: 'power3.out' },
      });

      tl.to(card.querySelectorAll('[data-card-layer="1"]'), { y: 18, scale: 1.04 }, 0)
        .to(card.querySelectorAll('[data-card-layer="2-left"]'), { y: 14, x: -4 }, 0)
        .to(card.querySelectorAll('[data-card-layer="2-right"]'), { y: -10, x: 4 }, 0)
        .to(card.querySelectorAll('[data-card-layer="3"]'), { y: 8 }, 0)
        .to(card.querySelectorAll('[data-card-layer="4"]'), { y: -12, rotation: 6 }, 0)
        .to(
          card.querySelectorAll('[data-card-features]'),
          { opacity: 1, y: 0, height: 'auto', marginTop: 16, duration: 0.4 },
          0.08,
        );

      tlRef.current = tl;
    }, cardRef);

    return () => {
      ctx.revert();
      tlRef.current = null;
    };
  }, []);

  function activate() {
    setActive(true);
    tlRef.current?.play();
  }

  function deactivate() {
    setActive(false);
    tlRef.current?.reverse();
  }

  return (
    <section
      aria-label="Clinical precision and optical depth showcase"
      className="border-t border-[#D8E6F0] bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[84rem] px-4 sm:px-6">
        <div
          ref={cardRef}
          tabIndex={0}
          onMouseEnter={activate}
          onMouseLeave={deactivate}
          onFocus={activate}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              deactivate();
            }
          }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) return;
            if (active) deactivate();
            else activate();
          }}
          className="relative overflow-hidden rounded-[2rem] border border-[#D8E6F0] bg-gradient-to-br from-white via-[#F5FAFD] to-[#EDF7FC] px-6 py-12 shadow-[0_24px_55px_-30px_rgba(14,110,158,0.22)] transition-colors duration-300 hover:border-[#1BA4E3]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] sm:px-10 sm:py-16"
        >
          {/* Layer 1: Optical iris backdrop + concentric clinical rings */}
          <div
            data-card-layer="1"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
          >
            <div className="relative h-[22rem] w-[22rem] overflow-hidden rounded-full opacity-20 ring-1 ring-[#1BA4E3]/30 sm:h-[30rem] sm:w-[30rem]">
              <img
                src={opticalCenterpieceUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-[#EDF7FC]/90" />
            </div>
            <svg
              className="absolute h-[28rem] w-[28rem] text-[#1BA4E3]/20 sm:h-[36rem] sm:w-[36rem]"
              viewBox="0 0 400 400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <circle cx="200" cy="200" r="192" strokeDasharray="3 8" />
              <circle cx="200" cy="200" r="150" />
            </svg>
          </div>

          {/* Layer 2: Mid-depth clinical facility cards */}
          <div
            data-card-layer="2-left"
            aria-hidden="true"
            className="pointer-events-none absolute top-8 left-6 hidden w-48 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_20px_40px_-22px_rgba(14,110,158,0.35)] md:block lg:left-10 lg:w-56 will-change-transform"
          >
            <img
              src={modernOtUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full object-cover"
            />
            <p className="px-3 py-2 text-[0.75rem] font-semibold text-[#0E6E9E]">Sterile Operation Theatre</p>
          </div>

          <div
            data-card-layer="2-right"
            aria-hidden="true"
            className="pointer-events-none absolute right-6 bottom-8 hidden w-48 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_20px_40px_-22px_rgba(14,110,158,0.35)] md:block lg:right-10 lg:w-56 will-change-transform"
          >
            <img
              src={hospitalBuildingUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full object-cover"
            />
            <p className="px-3 py-2 text-[0.75rem] font-semibold text-[#0E6E9E]">Old Town, Bhubaneswar</p>
          </div>

          {/* Layer 3: Center focal card + hover-revealed features */}
          <div
            data-card-layer="3"
            className="relative z-10 mx-auto max-w-xl rounded-[1.75rem] border border-[#D8E6F0] bg-white/92 px-5 py-7 text-center shadow-[0_22px_50px_-28px_rgba(14,110,158,0.28)] backdrop-blur-md will-change-transform sm:px-9 sm:py-10"
          >
            {/* Mobile & small tablet visual pair (desktop uses floating Layers 2) */}
            <div className="mb-5 grid grid-cols-2 gap-2.5 md:hidden">
              <div className="overflow-hidden rounded-xl border border-[#D8E6F0] bg-white shadow-sm">
                <img
                  src={modernOtUrl}
                  alt="Sterile ophthalmic operation theatre"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
                <p className="px-2 py-1.5 text-[0.75rem] font-semibold text-[#0E6E9E]">Sterile OT</p>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#D8E6F0] bg-white shadow-sm">
                <img
                  src={hospitalBuildingUrl}
                  alt="Moon Eye Hospital building in Old Town"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
                <p className="px-2 py-1.5 text-[0.75rem] font-semibold text-[#0E6E9E]">Old Town Campus</p>
              </div>
            </div>

            <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-[#F2DEC0] bg-[#FDF5E8] px-3.5 py-1 text-[#0E6E9E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />
              Hover to Explore · NABH Standards
            </p>
            <h2 className="mt-4 font-display text-3xl leading-[1.06] font-medium tracking-tight text-[#181A1F] sm:text-4xl">
              Clarity, <em className="font-light text-[#0E6E9E]">Layer by Layer</em>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[0.98rem] leading-[1.65] text-[#181A1F]/75">
              From high-precision slit-lamp diagnostics to sterile micro-incision surgery, every layer of care is built
              for safety and lasting vision.
            </p>

            {/* Hover-revealed feature pills */}
            <ul
              data-card-features
              className="flex flex-wrap items-center justify-center gap-2 overflow-hidden opacity-0 motion-reduce:mt-4 motion-reduce:h-auto motion-reduce:opacity-100"
              style={{ height: 0, transform: 'translateY(-6px)' }}
            >
              {FEATURES.map((feat) => (
                <li
                  key={feat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E6F0] bg-[#F5FAFD] px-3 py-1 text-[0.78rem] font-semibold text-[#0E6E9E]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#F6BC01]" aria-hidden="true" />
                  {feat}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="/contact"
                className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0E6E9E] px-6 py-2.5 text-[0.92rem] font-semibold text-white shadow-[0_10px_24px_-6px_rgba(14,110,158,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0B5E8A]"
              >
                Book OPD Consultation
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
              <a
                href="#nabh-journey"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#D8E6F0] bg-white px-5 py-2.5 text-[0.92rem] font-semibold text-[#181A1F] transition-colors hover:border-[#1BA4E3] hover:text-[#0E6E9E]"
              >
                See NABH Quality Steps
              </a>
            </div>
          </div>

          {/* Layer 4: Foreground floating 3D optical prism */}
          <div
            data-card-layer="4"
            aria-hidden="true"
            className="pointer-events-none absolute top-6 right-8 z-20 hidden sm:block will-change-transform"
          >
            <img
              src={prismSphereUrl}
              alt=""
              width="80"
              height="80"
              loading="lazy"
              decoding="async"
              className="h-16 w-16 object-contain mix-blend-multiply brightness-[1.04] contrast-[1.03] [mask-image:radial-gradient(closest-side,black_76%,transparent_100%)] lg:h-20 lg:w-20"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
