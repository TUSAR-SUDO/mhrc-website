import React, { useState, useRef } from 'react';

interface VisionClaritySliderProps {
  /** Path to any crisp daylight photo (e.g., MHRC exterior or sunlit reading scene) */
  imageSrc: string;
  imageAlt?: string;
}

export default function VisionClaritySlider({
  imageSrc,
  imageAlt = 'Interactive comparison showing hazy cataract vision versus clear restored sight after IOL surgery',
}: VisionClaritySliderProps) {
  const [split, setSplit] = useState<number>(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    setSplit(Math.round(pct));
  };

  return (
    <div className="w-full max-w-4xl mx-auto rounded-[28px] bg-white border border-[#D8E6F0] shadow-[0_10px_34px_rgba(14,110,158,0.08)] overflow-hidden">
      {/* Header & Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 bg-gradient-to-r from-[#FDF5E8] via-[#FFFBF3] to-[#F3FAFE] border-b border-[#F2DEC0]">
        <div>
          <p className="text-[0.75rem] sm:text-[0.75rem] font-bold uppercase tracking-[0.12em] text-[#0E6E9E]">
            Interactive Patient Vision Preview
          </p>
          <h3 className="text-[1.08rem] sm:text-xl font-bold text-[#181A1F] mt-0.5 leading-snug">
            See the Difference: Cataract Haze vs. Clear IOL Vision
          </h3>
        </div>
        <div className="grid w-full grid-cols-3 items-center gap-1 bg-white/90 p-1 rounded-full border border-[#D8E6F0] sm:flex sm:w-auto sm:gap-1.5" role="group" aria-label="Vision comparison presets">
          {[
            { label: 'Cataract Haze', short: 'Cataract', val: 84, active: split >= 70 },
            { label: '50 / 50', short: '50 / 50', val: 50, active: split > 30 && split < 70 },
            { label: 'Clear IOL', short: 'Clear IOL', val: 16, active: split <= 30 },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => setSplit(btn.val)}
              aria-pressed={btn.active}
              className={`px-2 py-1.5 text-[0.76rem] sm:px-3.5 sm:text-sm font-semibold whitespace-nowrap rounded-full transition-all min-h-11 ${
                btn.active
                  ? 'bg-[#0E6E9E] text-white shadow-sm'
                  : 'text-[#181A1F]/75 hover:text-[#181A1F]'
              }`}
            >
              <span className="sm:hidden">{btn.short}</span>
              <span className="hidden sm:inline">{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Comparison Viewport */}
      <div
        ref={containerRef}
        className="relative w-full aspect-[16/9] select-none overflow-hidden cursor-ew-resize touch-none bg-[#181A1F]"
        onPointerDown={(e) => {
          setIsDragging(true);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (isDragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
      >
        {/* Right Layer: Crystal-Clear Restored Vision */}
        <img src={imageSrc} alt={imageAlt} draggable={false} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />

        {/* Left Clipped Layer: Cataract Haze + Warm Glare */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          aria-hidden="true"
        >
          <img
            src={imageSrc}
            alt=""
            draggable={false}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover scale-[1.02]"
            style={{ filter: 'blur(4.8px) sepia(0.34) saturate(0.70) brightness(1.08) contrast(0.84)' }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 38% 34%, rgba(255, 244, 214, 0.44) 0%, rgba(246, 224, 170, 0.16) 48%, rgba(253, 245, 232, 0.14) 100%)',
            }}
          />
        </div>

        {/* Clean High-Contrast Labels */}
        <div className="hidden sm:block absolute top-4 left-4 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-[#181A1F]/80 text-[#FDF5E8] backdrop-blur-md border border-white/15 pointer-events-none">
          Clouded Cataract Vision
        </div>
        <div className="hidden sm:block absolute top-4 right-4 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-[#0E6E9E]/90 text-white backdrop-blur-md border border-white/20 pointer-events-none">
          Clear IOL Vision
        </div>

        {/* Frosted Optical Lens Handle */}
        <div
          className="absolute top-0 bottom-0 w-[2px] bg-white/95 shadow-[0_0_16px_rgba(24,26,31,0.55)] pointer-events-none"
          style={{ left: `${split}%` }}
        >
          <div className="slider-thumb-glow absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-white/95 border-[3px] border-[#1BA4E3] shadow-[0_6px_22px_rgba(14,110,158,0.38)] flex items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M8.5 7L4 12L8.5 17" stroke="#0E6E9E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M15.5 7L20 12L15.5 17" stroke="#0E6E9E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Mobile side labels (kept outside the image so they never cover the handle) */}
      <div className="grid grid-cols-2 gap-2 px-4 py-3 bg-white border-t border-[#D8E6F0] sm:hidden">
        <span className="inline-flex items-center justify-center rounded-full bg-[#181A1F] px-2.5 py-1.5 text-[0.75rem] font-bold text-[#FDF5E8]">
          Left: Cataract Haze
        </span>
        <span className="inline-flex items-center justify-center rounded-full bg-[#0E6E9E] px-2.5 py-1.5 text-[0.75rem] font-bold text-white">
          Right: Clear IOL
        </span>
      </div>

      {/* Keyboard Accessible Range Slider */}
      <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-white border-t border-[#D8E6F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <label className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-[#181A1F]">
          <span className="whitespace-nowrap text-[#0E6E9E] font-bold">Drag or slide:</span>
          <input
            type="range"
            min={4}
            max={96}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            aria-label="Compare cataract haze with clear IOL vision"
            className="min-w-[9rem] flex-1 accent-[#1BA4E3] h-11 cursor-pointer"
          />
        </label>
        <p className="text-xs text-[#181A1F]/75">
          Illustrative simulation only. Consult an MHRC specialist for an individual eye evaluation.
        </p>
      </div>
    </div>
  );
}
