import React, { useState, useEffect, useRef } from 'react';

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  r: number;
  opacity: number;
  color: string;
}

const RAY_Y = [138, 162, 186, 210, 234];
const CATARACT_ENDPOINTS: [number, number][] = [
  [526, 98],
  [556, 140],
  [566, 186],
  [556, 232],
  [526, 274],
];

// Deterministic burst angles for crisp radial spark bursts
const CLEAR_BURST_ANGLES = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2);
const SCATTER_BURST_ANGLES = [-0.72, -0.48, -0.26, -0.08, 0.08, 0.26, 0.48, 0.72, -0.60, -0.35, 0.35, 0.60];

export default function EyeFocusSimulator() {
  const [mode, setMode] = useState<'cataract' | 'clear'>('clear');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [phase, setPhase] = useState<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);

  const isClear = mode === 'clear';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isPlaying || prefersReduced) return;

    const step = (ts: number) => {
      if (!lastRef.current) lastRef.current = ts;
      const dt = Math.min(0.05, (ts - lastRef.current) / 1000);
      lastRef.current = ts;
      // Deterministic periodic cycle [0, 1) every 2.4 seconds
      setPhase((prev) => (prev + dt / 2.4) % 1);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [isPlaying]);

  // Compute deterministic photon positions along each ray (2 staggered pulses per ray)
  const photons: BurstParticle[] = [];
  let pid = 0;
  RAY_Y.forEach((y0, rayIdx) => {
    [0, 0.5].forEach((offset) => {
      const t = (phase + offset + rayIdx * 0.035) % 1;
      // Segment 1: incoming parallel ray (x: 42 -> 318) over t in [0, 0.44]
      if (t < 0.44) {
        const u = t / 0.44;
        photons.push({
          id: pid++,
          x: 42 + u * (318 - 42),
          y: y0,
          r: 4.2,
          opacity: Math.sin(u * Math.PI) * 0.95 + 0.05,
          color: '#F6BC01',
        });
      } else {
        // Segment 2: post-lens trajectory over t in [0.44, 1.0]
        const u = (t - 0.44) / 0.56;
        const [ex, ey] = isClear ? [564, 186] : CATARACT_ENDPOINTS[rayIdx];
        photons.push({
          id: pid++,
          x: 326 + u * (ex - 326),
          y: y0 + u * (ey - y0),
          r: isClear ? 4.4 - u * 1.1 : 4.2 + u * 2.2,
          opacity: isClear ? 0.95 : (1 - u * 0.65) * 0.85,
          color: isClear ? '#FFD23F' : '#E3A43B',
        });
      }
    });
  });

  // Deterministic radial bursting particles
  const burstParticles: BurstParticle[] = [];
  if (isClear) {
    // Crisp golden clarity starburst at the retinal focal point (564, 186)
    [0, 0.5].forEach((waveOffset) => {
      const bt = (phase + waveOffset) % 1;
      CLEAR_BURST_ANGLES.forEach((ang, idx) => {
        const speed = 18 + (idx % 3) * 14;
        const dist = bt * speed;
        const fade = Math.sin(bt * Math.PI);
        burstParticles.push({
          id: pid++,
          x: 564 + Math.cos(ang) * dist,
          y: 186 + Math.sin(ang) * dist,
          r: (1 - bt * 0.55) * (idx % 2 === 0 ? 3.4 : 2.2),
          opacity: fade * 0.92,
          color: idx % 3 === 0 ? '#FFFFFF' : '#F6BC01',
        });
      });
    });
  } else {
    // Diffused amber scatter-burst particles spraying from the clouded lens (334, 186)
    [0, 0.5].forEach((waveOffset) => {
      const bt = (phase + waveOffset) % 1;
      SCATTER_BURST_ANGLES.forEach((ang, idx) => {
        const dist = 16 + bt * (165 + (idx % 3) * 35);
        const fade = Math.sin(bt * Math.PI);
        burstParticles.push({
          id: pid++,
          x: 334 + Math.cos(ang) * dist,
          y: 186 + Math.sin(ang) * dist,
          r: 2.6 + bt * 3.2,
          opacity: fade * 0.62,
          color: idx % 2 === 0 ? '#F6BC01' : '#DF9E3A',
        });
      });
    });
  }

  const ringRadius1 = 8 + ((phase) % 1) * 28;
  const ringOpacity1 = Math.sin((phase % 1) * Math.PI) * 0.7;
  const ringRadius2 = 8 + ((phase + 0.5) % 1) * 28;
  const ringOpacity2 = Math.sin(((phase + 0.5) % 1) * Math.PI) * 0.7;

  return (
    <div className="w-full max-w-4xl mx-auto rounded-[28px] bg-white border border-[#D8E6F0] shadow-[0_10px_34px_rgba(14,110,158,0.08)] overflow-hidden">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 bg-gradient-to-r from-[#FDF5E8] via-[#FFFBF3] to-[#F3FAFE] border-b border-[#F2DEC0]">
        <div>
          <p className="text-[0.75rem] sm:text-[0.75rem] font-bold uppercase tracking-[0.12em] text-[#0E6E9E]">
            Interactive Optical Simulator
          </p>
          <h3 className="text-[1.08rem] sm:text-xl font-bold text-[#181A1F] mt-0.5 leading-snug">
            How Light Focuses Inside the Eye
          </h3>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div
            className="grid w-full grid-cols-2 gap-1 rounded-full bg-white p-1 border border-[#D8E6F0] sm:flex sm:w-auto sm:items-center"
            role="tablist"
            aria-label="Lens state"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isClear}
              onClick={() => setMode('cataract')}
              className={`px-3 py-1.5 rounded-full text-[0.78rem] sm:px-4 sm:text-sm font-semibold whitespace-nowrap transition-all min-h-[42px] ${
                !isClear ? 'bg-[#F6BC01] text-[#181A1F] shadow-sm' : 'text-[#181A1F]/75 hover:text-[#181A1F]'
              }`}
            >
              Cataract Lens
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isClear}
              onClick={() => setMode('clear')}
              className={`px-3 py-1.5 rounded-full text-[0.78rem] sm:px-4 sm:text-sm font-semibold whitespace-nowrap transition-all min-h-[42px] ${
                isClear ? 'bg-[#0E6E9E] text-white shadow-sm' : 'text-[#181A1F]/75 hover:text-[#181A1F]'
              }`}
            >
              Clear IOL Lens
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-pressed={!isPlaying}
            className="w-full px-3.5 py-1.5 rounded-full text-[0.8rem] sm:w-auto sm:text-sm font-semibold bg-white text-[#181A1F] border border-[#D8E6F0] hover:border-[#1BA4E3] min-h-[40px]"
          >
            {isPlaying ? 'Pause Simulation' : 'Play Simulation'}
          </button>
        </div>
      </div>

      {/* Crisp Labeled Optical Stage — 100% visible with zero horizontal scroll on all screens */}
      <div className="p-3 sm:p-6 bg-gradient-to-b from-white to-[#F9FCFF]">
        <div className="w-full overflow-hidden">
        <svg
          viewBox="0 0 760 390"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-auto block"
          role="img"
          aria-label={
            isClear
              ? 'Labeled animated eye diagram showing golden light particles focusing sharply through a clear intraocular lens onto a single bright focal point on the retina.'
              : 'Labeled animated eye diagram showing golden light particles scattering outward through a clouded cataract lens into diffuse glare on the retina.'
          }
        >
          <defs>
            <radialGradient id="v2-vit-clear" cx="56%" cy="50%" r="56%">
              <stop offset="0%" stopColor="#FAFDFF" />
              <stop offset="70%" stopColor="#E6F5FD" />
              <stop offset="100%" stopColor="#C9E9FA" />
            </radialGradient>
            <radialGradient id="v2-vit-haze" cx="46%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#FFF9EB" />
              <stop offset="68%" stopColor="#FBEBD0" />
              <stop offset="100%" stopColor="#F2D7AC" />
            </radialGradient>
            <radialGradient id="v2-lens-cat" cx="46%" cy="44%" r="56%">
              <stop offset="0%" stopColor="#FFF6D6" />
              <stop offset="55%" stopColor="#E2B971" />
              <stop offset="100%" stopColor="#B88438" />
            </radialGradient>
            <linearGradient id="v2-lens-iol" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#B4EEFF" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#1BA4E3" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#0E6E9E" stopOpacity="0.92" />
            </linearGradient>
            <radialGradient id="v2-focal-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="32%" stopColor="#F6BC01" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#F6BC01" stopOpacity="0" />
            </radialGradient>
            <filter id="v2-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Eye Anatomy Cross-Section */}
          <path
            d="M282 112 C246 122 232 152 232 186 C232 220 246 250 282 260 C318 298 372 320 434 320 C516 320 580 274 594 214 L670 234 L678 204 L602 184 C604 170 602 156 598 142 C578 84 514 52 434 52 C372 52 318 74 282 112 Z"
            fill="#F3F9FD"
            stroke="#181A1F"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Cornea Glass Highlight */}
          <path d="M242 152 C246 132 260 120 276 116" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />

          {/* Retina Inner Chamber */}
          <path
            d="M300 122 C332 88 380 70 434 70 C510 70 568 116 578 184 C568 254 510 302 434 302 C380 302 332 284 300 250 Z"
            fill={isClear ? 'url(#v2-vit-clear)' : 'url(#v2-vit-haze)'}
            stroke="#E59866"
            strokeWidth="5.5"
          />

          {/* Optic Nerve Channel */}
          <path d="M582 182 L672 214" stroke="#F6BC01" strokeWidth="9" strokeLinecap="round" opacity="0.72" />

          {/* Iris Top & Bottom */}
          <path d="M286 116 Q304 138 304 154 L288 154 Q284 136 274 122 Z" fill="#0E6E9E" />
          <path d="M286 256 Q304 234 304 218 L288 218 Q284 236 274 250 Z" fill="#0E6E9E" />

          {/* Incoming Light Guide Lines */}
          <g stroke="#F6BC01" strokeWidth="2.2" strokeOpacity="0.45" strokeLinecap="round">
            {RAY_Y.map((y0) => (
              <line key={y0} x1="42" y1={y0} x2="318" y2={y0} />
            ))}
          </g>

          {/* Post-Lens Guide Lines + Lens Body */}
          {!isClear ? (
            <g>
              <g stroke="#DF9E3A" strokeWidth="2.2" strokeOpacity="0.48" strokeLinecap="round">
                {RAY_Y.map((y0, idx) => (
                  <line key={y0} x1="334" y1={y0} x2={CATARACT_ENDPOINTS[idx][0]} y2={CATARACT_ENDPOINTS[idx][1]} />
                ))}
              </g>
              {/* Clouded Natural Lens */}
              <ellipse cx="324" cy="186" rx="22" ry="50" fill="url(#v2-lens-cat)" stroke="#8E6022" strokeWidth="2.4" />
              <ellipse cx="320" cy="184" rx="12" ry="26" fill="#FFF4CC" opacity="0.45" />
              {/* Diffuse Hazy Glare Band on Retina */}
              <ellipse cx="554" cy="186" rx="22" ry="76" fill="#F6BC01" opacity="0.22" />
            </g>
          ) : (
            <g>
              <g stroke="#F6BC01" strokeWidth="2.4" strokeOpacity="0.62" strokeLinecap="round">
                {RAY_Y.map((y0) => (
                  <line key={y0} x1="334" y1={y0} x2="564" y2="186" />
                ))}
              </g>
              {/* Subtle IOL Haptic Loops */}
              <path d="M324 136 C334 116 352 116 354 130" fill="none" stroke="#1BA4E3" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M324 236 C334 256 352 256 354 242" fill="none" stroke="#1BA4E3" strokeWidth="3.2" strokeLinecap="round" />
              {/* Crystal-Clear IOL */}
              <ellipse cx="324" cy="186" rx="18" ry="48" fill="url(#v2-lens-iol)" stroke="#0E6E9E" strokeWidth="2.4" />
              <ellipse cx="318" cy="168" rx="4.5" ry="15" fill="#FFFFFF" opacity="0.72" />
              {/* Expanding Concentric Clarity Rings */}
              <circle cx="564" cy="186" r={ringRadius1} fill="none" stroke="#F6BC01" strokeWidth="2" opacity={ringOpacity1} />
              <circle cx="564" cy="186" r={ringRadius2} fill="none" stroke="#1BA4E3" strokeWidth="1.6" opacity={ringOpacity2 * 0.75} />
              {/* Sharp Focal Halo */}
              <circle cx="564" cy="186" r="26" fill="url(#v2-focal-halo)" />
              <circle cx="564" cy="186" r="5.5" fill="#FFFFFF" stroke="#F6BC01" strokeWidth="2.2" />
            </g>
          )}

          {/* Deterministic Traveling Light Photons */}
          <g filter="url(#v2-glow)">
            {photons.map((p) => (
              <circle key={p.id} cx={p.x} cy={p.y} r={p.r} fill={p.color} opacity={p.opacity} />
            ))}
          </g>

          {/* Deterministic Bursting Clarity / Scatter Particles */}
          <g filter="url(#v2-glow)">
            {burstParticles.map((p) => (
              <circle key={p.id} cx={p.x} cy={p.y} r={p.r} fill={p.color} opacity={p.opacity} />
            ))}
          </g>

          {/* ===== DESKTOP: CRISP ANATOMICAL CALLOUT LABELS ===== */}
          <g fontFamily="Karla, system-ui, sans-serif" className="hidden lg:inline">
            {/* 1. Incoming Light */}
            <rect x="26" y="82" width="128" height="28" rx="14" fill="#FDF5E8" stroke="#F2DEC0" strokeWidth="1.4" />
            <text x="90" y="100" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#181A1F">Incoming Light</text>
            <line x1="90" y1="110" x2="90" y2="132" stroke="#D9A31E" strokeWidth="1.5" strokeDasharray="3 3" />

            {/* 2. Cornea */}
            <line x1="242" y1="138" x2="205" y2="54" stroke="#0E6E9E" strokeWidth="1.5" />
            <circle cx="242" cy="138" r="3.5" fill="#0E6E9E" />
            <rect x="150" y="26" width="96" height="28" rx="14" fill="#FFFFFF" stroke="#D8E6F0" strokeWidth="1.5" />
            <text x="198" y="44" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#0E6E9E">Cornea</text>

            {/* 3. Lens (Dynamic Label) */}
            <line x1="324" y1="134" x2="354" y2="54" stroke={isClear ? '#0E6E9E' : '#B88438'} strokeWidth="1.5" />
            <circle cx="324" cy="134" r="3.5" fill={isClear ? '#0E6E9E' : '#B88438'} />
            <rect
              x="294"
              y="22"
              width="156"
              height="30"
              rx="15"
              fill={isClear ? '#0E6E9E' : '#F6BC01'}
            />
            <text x="372" y="41" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={isClear ? '#FFFFFF' : '#181A1F'}>
              {isClear ? 'Clear IOL Lens' : 'Clouded Cataract Lens'}
            </text>

            {/* 4. Retina Focus / Glare (Dynamic Label) */}
            <line x1="564" y1="158" x2="610" y2="68" stroke="#0E6E9E" strokeWidth="1.5" />
            <circle cx="564" cy="158" r="3.5" fill="#0E6E9E" />
            <rect x="556" y="34" width="180" height="32" rx="16" fill="#FFFFFF" stroke="#1BA4E3" strokeWidth="1.8" />
            <text x="646" y="54" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#0E6E9E">
              {isClear ? 'Sharp Retinal Focus' : 'Scattered Hazy Glare'}
            </text>

            {/* 5. Optic Nerve (Bottom Right) */}
            <line x1="636" y1="224" x2="646" y2="296" stroke="#0E6E9E" strokeWidth="1.5" />
            <circle cx="636" cy="224" r="3.5" fill="#0E6E9E" />
            <rect x="578" y="298" width="136" height="28" rx="14" fill="#FFFFFF" stroke="#D8E6F0" strokeWidth="1.5" />
            <text x="646" y="316" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#181A1F">Optic Nerve</text>

            {/* 6. Retina Lining (Bottom Center) */}
            <line x1="454" y1="302" x2="454" y2="342" stroke="#E59866" strokeWidth="1.6" />
            <circle cx="454" cy="302" r="3.5" fill="#E59866" />
            <rect x="386" y="342" width="136" height="28" rx="14" fill="#FDF5E8" stroke="#F2DEC0" strokeWidth="1.4" />
            <text x="454" y="360" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#181A1F">Retina Layer</text>
          </g>

          {/* ===== MOBILE & TABLET: LARGE CRISP NUMBERED PINS (1-6, zero sideways scroll) ===== */}
          <g fontFamily="Karla, system-ui, sans-serif" className="lg:hidden" aria-hidden="true">
            {/* 1. Incoming Light */}
            <circle cx="96" cy="100" r="22" fill="#FDF5E8" stroke="#F6BC01" strokeWidth="3.5" />
            <text x="96" y="108" textAnchor="middle" fontSize="22" fontWeight="800" fill="#181A1F">1</text>

            {/* 2. Cornea */}
            <circle cx="222" cy="96" r="22" fill="#FFFFFF" stroke="#0E6E9E" strokeWidth="3.5" />
            <text x="222" y="104" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0E6E9E">2</text>

            {/* 3. Lens (Dynamic Color) */}
            <circle cx="332" cy="68" r="24" fill={isClear ? '#0E6E9E' : '#F6BC01'} stroke="#FFFFFF" strokeWidth="3" />
            <text x="332" y="76" textAnchor="middle" fontSize="22" fontWeight="800" fill={isClear ? '#FFFFFF' : '#181A1F'}>3</text>

            {/* 4. Focus / Glare */}
            <circle cx="576" cy="92" r="24" fill="#1BA4E3" stroke="#FFFFFF" strokeWidth="3" />
            <text x="576" y="100" textAnchor="middle" fontSize="22" fontWeight="800" fill="#FFFFFF">4</text>

            {/* 5. Retina Layer */}
            <circle cx="454" cy="342" r="22" fill="#FDF5E8" stroke="#E59866" strokeWidth="3.5" />
            <text x="454" y="350" textAnchor="middle" fontSize="22" fontWeight="800" fill="#181A1F">5</text>

            {/* 6. Optic Nerve */}
            <circle cx="648" cy="276" r="22" fill="#FFFFFF" stroke="#0E6E9E" strokeWidth="3.5" />
            <text x="648" y="284" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0E6E9E">6</text>
          </g>
        </svg>
        </div>

        {/* Mobile & Tablet Symmetrical 2x3 Legend Grid (replaces sideways scroll) */}
        <ul className="mt-3 grid grid-cols-2 gap-2 lg:hidden" aria-label="Diagram labels">
          {[
            { num: '1', label: 'Incoming Light', tone: 'bg-[#FDF5E8] text-[#181A1F] border-[#F6BC01]' },
            { num: '2', label: 'Cornea', tone: 'bg-white text-[#0E6E9E] border-[#0E6E9E]' },
            {
              num: '3',
              label: isClear ? 'Clear IOL Lens' : 'Clouded Cataract',
              tone: isClear ? 'bg-[#0E6E9E] text-white border-[#0E6E9E]' : 'bg-[#F6BC01] text-[#181A1F] border-[#F6BC01]',
            },
            {
              num: '4',
              label: isClear ? 'Sharp Focus' : 'Hazy Glare',
              tone: 'bg-[#1BA4E3] text-[#181A1F] border-[#1BA4E3]',
            },
            { num: '5', label: 'Retina Layer', tone: 'bg-[#FDF5E8] text-[#181A1F] border-[#E59866]' },
            { num: '6', label: 'Optic Nerve', tone: 'bg-white text-[#0E6E9E] border-[#0E6E9E]' },
          ].map((item) => (
            <li
              key={item.num}
              className="flex items-center gap-2 rounded-xl border border-[#E5EDF4] bg-white px-2.5 py-2 text-[0.78rem] leading-tight font-semibold text-[#181A1F]"
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[0.75rem] font-extrabold ${item.tone}`}
              >
                {item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Plain-English Status Footer */}
      <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#F8FCFF] border-t border-[#D8E6F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-sm sm:text-base font-semibold text-[#181A1F]">
          {isClear
            ? 'Clear IOL Lens: Light particles converge cleanly to a sharp, glowing point on the retina.'
            : 'Cataract Lens: Cloudiness bursts and scatters incoming light, creating blur and halos.'}
        </p>
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
            isClear ? 'bg-[#EBF7FD] text-[#0E6E9E]' : 'bg-[#FDF5E8] text-[#8E6022]'
          }`}
        >
          {isClear ? 'Sharp Retinal Focus' : 'Diffused Light Scatter'}
        </span>
      </div>
    </div>
  );
}
