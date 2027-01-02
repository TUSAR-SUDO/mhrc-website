import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './PhotorealEyeShowcase.css';

type Phase = 'cataract' | 'iol';

interface Props {
  eyeSrc: string;
}

const CYCLE_SECONDS = 14; // 7s cataract + 7s clear IOL
const START_ELAPSED = 7.6; // opens on the clear IOL phase
const IMG_ASPECT = 16 / 9;
const SPRITE_SIZE = 64;

interface Pt {
  x: number;
  y: number;
}

interface MappedFrame {
  w: number;
  h: number;
  ox: number;
  oy: number;
  sw: number;
  sh: number;
  beamStart: Pt;
  corneaApex: Pt;
  pupilHalfH: number;
  lensCenter: Pt;
  lensRX: number;
  lensRY: number;
  fovea: Pt;
  opticStart: Pt;
  opticEnd: Pt;
}

interface Photon {
  t: number;
  lane: number;
  speed: number;
  size: number;
  tier: number;
  scatterY: number;
  scatterCurve: number;
  drop: number;
  phase: number;
}

interface NervePulse {
  t: number;
  offset: number;
  speed: number;
  size: number;
}

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface StageBox {
  w: number;
  h: number;
  ox: number;
  oy: number;
}

interface EyeEngine {
  elapsed: number;
  mix: number;
  phase: Phase;
  playing: boolean;
  reduced: boolean;
  inView: boolean;
  visible: boolean;
  rafId: number;
  lastTs: number;
  disposed: boolean;
  imgReady: boolean;
  lastTrans: number;
  start: () => void;
  stop: () => void;
  jump: (target: Phase) => void;
}

type Accent = 'gold' | 'light' | 'neutral';

interface CalloutDef {
  id: string;
  anchor: [number, number];
  target: [number, number];
  dir: 1 | -1;
  title: string;
  sub: string;
  accent: Accent;
}

interface LaidOutCallout extends CalloutDef {
  ax: number;
  ay: number;
  ex: number;
  ey: number;
  sx: number;
  color: string;
}

const LABEL_COLORS: Record<Accent, string> = {
  gold: '#F6BC01',
  light: '#8CE5FF',
  neutral: '#E8F4FB',
};

const LEGEND_DOTS: Record<Accent, string> = {
  gold: '#F6BC01',
  light: '#1BA4E3',
  neutral: '#0E6E9E',
};

function getCallouts(phase: Phase): CalloutDef[] {
  const cat = phase === 'cataract';
  return [
    {
      id: '01',
      anchor: [0.11, 0.56],
      target: [0.06, 0.78],
      dir: 1,
      title: 'Incoming Light',
      sub: 'Parallel Photon Stream',
      accent: 'gold',
    },
    {
      id: '02',
      anchor: [0.258, 0.34],
      target: [0.19, 0.16],
      dir: -1,
      title: 'Cornea',
      sub: 'Refractive Glass Dome',
      accent: 'neutral',
    },
    {
      id: '03',
      anchor: [0.356, 0.36],
      target: [0.31, 0.08],
      dir: -1,
      title: cat ? 'Cataract Lens' : 'Clear IOL Lens',
      sub: cat ? 'Clouded Protein Scatter' : 'Crystal Acrylic Implant',
      accent: cat ? 'gold' : 'light',
    },
    {
      id: '04',
      anchor: [0.692, 0.49],
      target: [0.76, 0.24],
      dir: 1,
      title: cat ? 'Scattered Focus' : 'Sharp Foveal Focus',
      sub: cat ? 'Diffused Retinal Haze' : 'Pin-Sharp Convergence',
      accent: cat ? 'gold' : 'light',
    },
    {
      id: '05',
      anchor: [0.55, 0.86],
      target: [0.47, 0.94],
      dir: -1,
      title: 'Retina Layer',
      sub: 'Vascular Photoreceptors',
      accent: 'neutral',
    },
    {
      id: '06',
      anchor: [0.75, 0.66],
      target: [0.79, 0.85],
      dir: 1,
      title: 'Optic Nerve',
      sub: cat ? 'Attenuated Signal' : 'Neural Signal to Brain',
      accent: cat ? 'gold' : 'light',
    },
  ];
}

function layoutCallouts(box: StageBox, phase: Phase): LaidOutCallout[] {
  const shelf = 22;
  const pad = 12;
  const chipW = 176;
  const chipHalf = 30;

  return getCallouts(phase).map((d) => {
    const ax = d.anchor[0] * box.w;
    const ay = d.anchor[1] * box.h;
    const minEx = pad + (d.dir < 0 ? chipW + shelf : 0);
    const maxEx = box.w - pad - (d.dir > 0 ? chipW + shelf : 0);
    const ex = Math.min(Math.max(d.target[0] * box.w, minEx), Math.max(minEx, maxEx));
    const ey = Math.min(Math.max(d.target[1] * box.h, chipHalf + 8), box.h - chipHalf - 8);
    const sx = ex + d.dir * shelf;
    return { ...d, ax, ay, ex, ey, sx, color: LABEL_COLORS[d.accent] };
  });
}

function getMappedFrame(w: number, h: number, elapsed: number): MappedFrame {
  let drawW = w;
  let drawH = w / IMG_ASPECT;
  if (drawH > h) {
    drawH = h;
    drawW = h * IMG_ASPECT;
  }
  const scaleBreath = 1 + Math.sin(elapsed * 0.28) * 0.01;
  const breathX = Math.sin(elapsed * 0.46) * drawW * 0.006;
  const breathY = Math.cos(elapsed * 0.34) * drawH * 0.006;
  const sw = drawW * scaleBreath;
  const sh = drawH * scaleBreath;
  const ox = (w - sw) * 0.5 + breathX;
  const oy = (h - sh) * 0.5 + breathY;
  const pt = (u: number, v: number): Pt => ({ x: ox + u * sw, y: oy + v * sh });

  return {
    w,
    h,
    ox,
    oy,
    sw,
    sh,
    beamStart: pt(0.015, 0.5),
    corneaApex: pt(0.242, 0.5),
    pupilHalfH: sh * 0.088,
    lensCenter: pt(0.356, 0.502),
    lensRX: sw * 0.043,
    lensRY: sh * 0.148,
    fovea: pt(0.692, 0.505),
    opticStart: pt(0.686, 0.612),
    opticEnd: pt(0.802, 0.682),
  };
}

interface PhotonPoint {
  x: number;
  y: number;
  stage: 0 | 1 | 2;
}

function evalPhoton(
  f: MappedFrame,
  lane: number,
  t: number,
  scatterY: number,
  scatterCurve: number,
  mix: number
): PhotonPoint {
  const y0 = f.beamStart.y + lane * f.pupilHalfH * 0.94;
  const yLens = f.lensCenter.y + lane * f.pupilHalfH * 0.78;
  const maxScatter = f.sh * 0.23 * mix;
  const yTarget = f.fovea.y + scatterY * maxScatter + lane * f.sh * 0.05 * mix;
  const dyNorm = (yTarget - f.fovea.y) / (f.sh * 0.34);
  const xTarget = f.fovea.x - dyNorm * dyNorm * (f.sw * 0.045);

  if (t < 0.34) {
    const u = t / 0.34;
    return { x: f.beamStart.x + (f.corneaApex.x - f.beamStart.x) * u, y: y0, stage: 0 };
  }
  if (t < 0.5) {
    const u = (t - 0.34) / 0.16;
    return {
      x: f.corneaApex.x + (f.lensCenter.x - f.corneaApex.x) * u,
      y: y0 + (yLens - y0) * u,
      stage: 1,
    };
  }
  const u = (t - 0.5) / 0.5;
  const deflection = Math.sin(u * Math.PI) * scatterY * f.sh * 0.035 * mix * scatterCurve;
  return {
    x: f.lensCenter.x + (xTarget - f.lensCenter.x) * u,
    y: yLens + (yTarget - yLens) * u + deflection,
    stage: 2,
  };
}

function makeGlowSprite(stops: Array<[number, string]>): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_SIZE;
  c.height = SPRITE_SIZE;
  const x = c.getContext('2d');
  if (x) {
    const r = SPRITE_SIZE / 2;
    const grad = x.createRadialGradient(r, r, 0, r, r, r);
    for (const [offset, color] of stops) grad.addColorStop(offset, color);
    x.fillStyle = grad;
    x.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  }
  return c;
}

function createCataractCloudTexture(): HTMLCanvasElement {
  const size = 180;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const o = off.getContext('2d');
  if (o) {
    for (let i = 0; i < 120; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 6 + Math.random() * 24;
      const g = o.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, Math.random() > 0.4 ? 'rgba(255, 240, 196, 0.36)' : 'rgba(246, 188, 1, 0.28)');
      g.addColorStop(1, 'rgba(246, 188, 1, 0)');
      o.fillStyle = g;
      o.beginPath();
      o.arc(x, y, r, 0, Math.PI * 2);
      o.fill();
    }
  }
  return off;
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
      <rect x="2.5" y="1.5" width="3" height="11" rx="1" />
      <rect x="8.5" y="1.5" width="3" height="11" rx="1" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
      <path d="M4 2.2v9.6L12.2 7 4 2.2Z" />
    </svg>
  );
}

export default function PhotorealEyeShowcase({ eyeSrc }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const transRef = useRef<HTMLSpanElement>(null);
  const transMobileRef = useRef<HTMLSpanElement>(null);
  const engineRef = useRef<EyeEngine | null>(null);
  const playingRef = useRef(true);
  const boxRef = useRef<StageBox>({ w: 0, h: 0, ox: 0, oy: 0 });

  const [phase, setPhase] = useState<Phase>('iol');
  const [playing, setPlaying] = useState(true);
  const [box, setBox] = useState<StageBox>({ w: 0, h: 0, ox: 0, oy: 0 });

  const legend = useMemo(() => getCallouts(phase), [phase]);
  const callouts = useMemo(() => (box.w > 0 ? layoutCallouts(box, phase) : []), [box, phase]);

  const jumpTo = useCallback((target: Phase) => {
    engineRef.current?.jump(target);
  }, []);

  const togglePlay = () => {
    const next = !playingRef.current;
    playingRef.current = next;
    setPlaying(next);
    const engine = engineRef.current;
    if (engine) {
      engine.playing = next;
      if (next) engine.start();
      else engine.stop();
    }
  };

  // Keep overlay locked to the breathing eye after a layout change (static / reduced-motion frame).
  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!overlay || !canvas || !engine || box.w <= 0) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const f = getMappedFrame(rect.width, rect.height, engine.elapsed);
    const s = f.sw / box.w;
    const tx = f.ox - box.ox - (box.w * (1 - s)) / 2;
    const ty = f.oy - box.oy - (box.h * (1 - s)) / 2;
    overlay.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
  }, [box]);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const compact = window.matchMedia('(max-width: 640px)').matches;
    const PHOTON_COUNT = compact ? 340 : 640;
    const NERVE_COUNT = 42;
    const DUST_COUNT = 72;

    const photonSprite = makeGlowSprite([
      [0, 'rgba(255, 255, 248, 1)'],
      [0.38, 'rgba(255, 214, 112, 0.76)'],
      [1, 'rgba(235, 154, 36, 0)'],
    ]);
    const nerveGold = makeGlowSprite([
      [0, 'rgba(255, 255, 250, 1)'],
      [0.4, 'rgba(240, 190, 103, 0.8)'],
      [1, 'rgba(240, 190, 103, 0)'],
    ]);
    const nerveSky = makeGlowSprite([
      [0, 'rgba(255, 255, 250, 1)'],
      [0.4, 'rgba(140, 229, 255, 0.85)'],
      [1, 'rgba(140, 229, 255, 0)'],
    ]);
    const cataractTex = createCataractCloudTexture();
    let cataractPat: CanvasPattern | null = null;

    const photons: Photon[] = [];
    const nervePulses: NervePulse[] = [];
    const studioDust: Dust[] = [];

    const makePhoton = (initialT: number): Photon => {
      const tier = Math.random();
      const laneBand = Math.floor(Math.random() * 9);
      const lane = (laneBand - 4) / 4 + (Math.random() - 0.5) * 0.25;
      return {
        t: initialT,
        lane: Math.max(-1, Math.min(1, lane)),
        speed: 0.23 + Math.random() * 0.22,
        size:
          tier < 0.55
            ? 1.1 + Math.random() * 1.4
            : tier < 0.85
              ? 2.0 + Math.random() * 1.6
              : 0.65 + Math.random() * 0.65,
        tier,
        scatterY: (Math.random() - 0.5) * 2.1,
        scatterCurve: 0.35 + Math.random() * 0.65,
        drop: Math.random(),
        phase: Math.random() * Math.PI * 2,
      };
    };

    for (let i = 0; i < PHOTON_COUNT; i++) photons.push(makePhoton(Math.random()));
    for (let i = 0; i < NERVE_COUNT; i++) {
      nervePulses.push({
        t: Math.random(),
        offset: (Math.random() - 0.5) * 0.016,
        speed: 0.42 + Math.random() * 0.42,
        size: 1.4 + Math.random() * 2.1,
      });
    }
    for (let i = 0; i < DUST_COUNT; i++) {
      studioDust.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.35) * 0.01,
        vy: (Math.random() - 0.5) * 0.008,
        size: 0.55 + Math.random() * 1.35,
        alpha: 0.05 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const engine: EyeEngine = {
      elapsed: mq.matches ? 10.5 : START_ELAPSED,
      mix: 0,
      phase: 'iol',
      playing: !mq.matches,
      reduced: mq.matches,
      inView: true,
      visible: !document.hidden,
      rafId: 0,
      lastTs: 0,
      disposed: false,
      imgReady: false,
      lastTrans: -1,
      start: () => startLoop(),
      stop: () => stopLoop(),
      jump: (target) => jumpInternal(target),
    };
    engineRef.current = engine;
    playingRef.current = engine.playing;
    setPlaying(engine.playing);

    const eyeImg = new Image();
    eyeImg.decoding = 'async';
    eyeImg.onload = () => {
      engine.imgReady = true;
      if (!engine.rafId) drawStatic();
      if (engine.playing) engine.start();
    };
    eyeImg.src = eyeSrc;
    if (eyeImg.complete && eyeImg.naturalWidth > 0) engine.imgReady = true;

    function canRun() {
      return !engine.disposed && engine.playing && engine.inView && engine.visible;
    }

    function updateReadouts(cyclePos: number, mix: number) {
      const isIOL = cyclePos >= 0.5;
      const local = isIOL ? (cyclePos - 0.5) / 0.5 : cyclePos / 0.5;
      if (barRef.current) {
        barRef.current.style.width = `${(local * 100).toFixed(1)}%`;
        barRef.current.style.backgroundColor = isIOL ? '#8CE5FF' : '#F6BC01';
      }
      const trans = Math.round(98 - mix * 52);
      if (trans !== engine.lastTrans) {
        engine.lastTrans = trans;
        if (transRef.current) transRef.current.textContent = `${trans}%`;
        if (transMobileRef.current) transMobileRef.current.textContent = `${trans}%`;
      }
      const next: Phase = isIOL ? 'iol' : 'cataract';
      if (next !== engine.phase) {
        engine.phase = next;
        setPhase(next);
      }
    }

    function stepParticles(dt: number) {
      const mix = engine.mix;
      for (let i = 0; i < photons.length; i++) {
        const p = photons[i];
        const inLens = p.t > 0.46 && p.t < 0.56;
        p.t += p.speed * (inLens ? 1 - mix * 0.38 : 1) * dt;
        if (p.t >= 1) photons[i] = makePhoton(0);
      }
      const nerveScale = 1 - mix * 0.4;
      for (let i = 0; i < nervePulses.length; i++) {
        const n = nervePulses[i];
        n.t += n.speed * nerveScale * dt;
        if (n.t >= 1) {
          n.t = 0;
          n.offset = (Math.random() - 0.5) * 0.016;
        }
      }
      for (let i = 0; i < studioDust.length; i++) {
        const d = studioDust[i];
        d.x = (d.x + d.vx * dt + 1) % 1;
        d.y = (d.y + d.vy * dt + 1) % 1;
      }
    }

    function drawLensOverlay(f: MappedFrame, mix: number) {
      const { lensCenter, lensRX, lensRY } = f;
      ctx.save();

      // Clear IOL phase: light cerulean crystal rim glow + C-loop haptics
      if (mix < 0.96) {
        ctx.save();
        ctx.globalAlpha = 1 - mix;
        ctx.globalCompositeOperation = 'lighter';

        const iolRim = ctx.createRadialGradient(
          lensCenter.x - lensRX * 0.2,
          lensCenter.y - lensRY * 0.2,
          lensRX * 0.2,
          lensCenter.x,
          lensCenter.y,
          lensRY * 1.05
        );
        iolRim.addColorStop(0, 'rgba(205, 244, 255, 0.16)');
        iolRim.addColorStop(0.7, 'rgba(27, 164, 227, 0.26)');
        iolRim.addColorStop(1, 'rgba(27, 164, 227, 0)');
        ctx.fillStyle = iolRim;
        ctx.beginPath();
        ctx.ellipse(lensCenter.x, lensCenter.y, lensRX * 1.12, lensRY * 1.04, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(150, 232, 255, 0.9)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(lensCenter.x + lensRX * 0.2, lensCenter.y + side * lensRY * 0.82);
          ctx.bezierCurveTo(
            lensCenter.x + lensRX * 1.3,
            lensCenter.y + side * lensRY * 1.18,
            lensCenter.x + lensRX * 2.1,
            lensCenter.y + side * lensRY * 0.95,
            lensCenter.x + lensRX * 1.5,
            lensCenter.y + side * lensRY * 0.72
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // Cataract phase: amber-ivory opalescent clouding + internal scatter bloom
      if (mix > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(lensCenter.x, lensCenter.y, lensRX * 1.02, lensRY * 0.98, 0, 0, Math.PI * 2);
        ctx.clip();

        const catGrad = ctx.createRadialGradient(
          lensCenter.x - lensRX * 0.1,
          lensCenter.y,
          lensRX * 0.08,
          lensCenter.x,
          lensCenter.y,
          lensRY * 1.05
        );
        catGrad.addColorStop(0, `rgba(255, 240, 194, ${mix * 0.84})`);
        catGrad.addColorStop(0.5, `rgba(218, 146, 42, ${mix * 0.78})`);
        catGrad.addColorStop(1, `rgba(128, 68, 12, ${mix * 0.65})`);
        ctx.fillStyle = catGrad;
        ctx.fillRect(lensCenter.x - lensRX * 1.2, lensCenter.y - lensRY * 1.2, lensRX * 2.4, lensRY * 2.4);

        if (!cataractPat) cataractPat = ctx.createPattern(cataractTex, 'repeat');
        if (cataractPat) {
          ctx.globalAlpha = mix * 0.92;
          ctx.fillStyle = cataractPat;
          ctx.fillRect(lensCenter.x - lensRX * 1.2, lensCenter.y - lensRY * 1.2, lensRX * 2.4, lensRY * 2.4);
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        const mist = ctx.createRadialGradient(lensCenter.x, lensCenter.y, 2, lensCenter.x, lensCenter.y, lensRY * 0.95);
        mist.addColorStop(0, `rgba(255, 232, 168, ${mix * 0.52})`);
        mist.addColorStop(1, 'rgba(240, 170, 52, 0)');
        ctx.fillStyle = mist;
        ctx.fillRect(lensCenter.x - lensRX * 1.2, lensCenter.y - lensRY * 1.2, lensRX * 2.4, lensRY * 2.4);

        ctx.restore();
      }

      ctx.restore();
    }

    function drawVolumetric(f: MappedFrame, mix: number) {
      const { beamStart, corneaApex, lensCenter, fovea, pupilHalfH, sh, sw } = f;
      const elapsed = engine.elapsed;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Incoming volumetric light shaft
      const inGrad = ctx.createLinearGradient(beamStart.x, beamStart.y, lensCenter.x, lensCenter.y);
      inGrad.addColorStop(0, 'rgba(255, 224, 144, 0)');
      inGrad.addColorStop(0.42, 'rgba(255, 218, 130, 0.085)');
      inGrad.addColorStop(1, 'rgba(255, 236, 178, 0.17)');
      ctx.fillStyle = inGrad;
      ctx.beginPath();
      ctx.moveTo(beamStart.x, beamStart.y - pupilHalfH);
      ctx.lineTo(corneaApex.x, corneaApex.y - pupilHalfH);
      ctx.lineTo(lensCenter.x, lensCenter.y - pupilHalfH * 0.78);
      ctx.lineTo(lensCenter.x, lensCenter.y + pupilHalfH * 0.78);
      ctx.lineTo(corneaApex.x, corneaApex.y + pupilHalfH);
      ctx.lineTo(beamStart.x, beamStart.y + pupilHalfH);
      ctx.closePath();
      ctx.fill();

      // 2. Post-lens converging cone (IOL) or diffused scatter fan (cataract)
      const spreadHalf = sh * (0.008 + mix * 0.21);
      const coneGrad = ctx.createLinearGradient(lensCenter.x, lensCenter.y, fovea.x, fovea.y);
      coneGrad.addColorStop(0, `rgba(255, 232, 165, ${0.22 - mix * 0.08})`);
      coneGrad.addColorStop(0.68, `rgba(248, 200, 96, ${0.14 - mix * 0.06})`);
      coneGrad.addColorStop(1, `rgba(255, 246, 206, ${0.34 - mix * 0.25})`);
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(lensCenter.x, lensCenter.y - pupilHalfH * 0.78);
      ctx.lineTo(fovea.x - sw * 0.015 * mix, fovea.y - spreadHalf);
      ctx.lineTo(fovea.x - sw * 0.015 * mix, fovea.y + spreadHalf);
      ctx.lineTo(lensCenter.x, lensCenter.y + pupilHalfH * 0.78);
      ctx.closePath();
      ctx.fill();

      // 3. Nine fine refracted ray filaments
      for (let i = -4; i <= 4; i++) {
        const lane = i / 4;
        const y0 = beamStart.y + lane * pupilHalfH * 0.9;
        const yLens = lensCenter.y + lane * pupilHalfH * 0.76;

        ctx.beginPath();
        ctx.moveTo(beamStart.x, y0);
        ctx.lineTo(corneaApex.x, y0);
        ctx.lineTo(lensCenter.x, yLens);
        ctx.strokeStyle = 'rgba(255, 224, 142, 0.24)';
        ctx.lineWidth = 1.0;
        ctx.stroke();

        if (mix < 0.08) {
          ctx.beginPath();
          ctx.moveTo(lensCenter.x, yLens);
          ctx.lineTo(fovea.x, fovea.y);
          ctx.strokeStyle = 'rgba(255, 234, 168, 0.34)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else {
          for (const s of [-1, 1]) {
            const sy = fovea.y + (lane * 0.22 + s * 0.42) * sh * 0.32 * mix;
            ctx.beginPath();
            ctx.moveTo(lensCenter.x, yLens);
            ctx.lineTo(fovea.x - sw * 0.015, sy);
            ctx.strokeStyle = `rgba(246, 186, 72, ${0.18 - mix * 0.07})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }
      }

      // 4. Luminous photon particles with light trails (sprite-cached glow)
      for (let i = 0; i < photons.length; i++) {
        const p = photons[i];
        if (p.t > 0.52 && p.drop < mix * 0.4) continue;

        const pos = evalPhoton(f, p.lane, p.t, p.scatterY, p.scatterCurve, mix);
        const prev = evalPhoton(f, p.lane, Math.max(0, p.t - 0.028), p.scatterY, p.scatterCurve, mix);

        let alpha = 1;
        if (p.t < 0.09) alpha = p.t / 0.09;
        if (p.t > 0.92) alpha = (1 - p.t) / 0.08;
        if (pos.stage === 2) alpha *= 1 - mix * 0.36;
        alpha *= 0.74 + 0.26 * Math.sin(elapsed * 7.5 + p.phase);

        if (p.tier < 0.72) {
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.strokeStyle = `rgba(255, 224, 140, ${alpha * 0.44})`;
          ctx.lineWidth = p.size * 0.68;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        const haloR = p.size * (pos.stage === 2 && mix > 0.3 ? 2.8 : 2.0);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.drawImage(photonSprite, pos.x - haloR, pos.y - haloR, haloR * 2, haloR * 2);
      }
      ctx.globalAlpha = 1;

      // 5. Foveal caustic starburst (IOL) vs. diffused retinal glare wash (cataract)
      const pulse = 1 + Math.sin(elapsed * 4.6) * 0.1;
      if (mix < 0.85) {
        const sharp = 1 - mix;
        const flareR = sh * 0.095 * pulse;
        const fg = ctx.createRadialGradient(fovea.x, fovea.y, 0, fovea.x, fovea.y, flareR);
        fg.addColorStop(0, `rgba(255, 255, 252, ${sharp})`);
        fg.addColorStop(0.22, `rgba(255, 242, 178, ${sharp * 0.92})`);
        fg.addColorStop(0.55, `rgba(242, 170, 52, ${sharp * 0.45})`);
        fg.addColorStop(1, 'rgba(242, 170, 52, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fovea.x, fovea.y, flareR, 0, Math.PI * 2);
        ctx.fill();

        const ringP = (elapsed * 0.85) % 1;
        ctx.strokeStyle = `rgba(255, 246, 200, ${(1 - ringP) * sharp * 0.6})`;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.arc(fovea.x, fovea.y, sh * (0.015 + ringP * 0.075), 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 254, 238, ${sharp * 0.65})`;
        ctx.lineWidth = 1.25;
        const sl = sh * 0.07 * pulse;
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(fovea.x - Math.cos(ang) * sl, fovea.y - Math.sin(ang) * sl);
          ctx.lineTo(fovea.x + Math.cos(ang) * sl, fovea.y + Math.sin(ang) * sl);
          ctx.stroke();
        }
      }

      if (mix > 0.04) {
        const blurR = sh * (0.14 + mix * 0.19);
        const bg = ctx.createRadialGradient(
          fovea.x - sw * 0.02,
          fovea.y,
          sh * 0.015,
          fovea.x - sw * 0.02,
          fovea.y,
          blurR
        );
        bg.addColorStop(0, `rgba(255, 224, 148, ${0.42 * mix})`);
        bg.addColorStop(0.55, `rgba(232, 152, 42, ${0.24 * mix})`);
        bg.addColorStop(1, 'rgba(180, 92, 16, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(fovea.x - sw * 0.02, fovea.y, blurR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Neural impulses along the optic nerve (sprite-cached glow)
      const sigStrength = 1 - mix * 0.65;
      const dx = f.opticEnd.x - f.opticStart.x;
      const dy = f.opticEnd.y - f.opticStart.y;
      const nerveSprite = mix > 0.5 ? nerveGold : nerveSky;
      for (let i = 0; i < nervePulses.length; i++) {
        const n = nervePulses[i];
        const px = f.opticStart.x + dx * n.t;
        const py = f.opticStart.y + dy * n.t + n.offset * f.sh;
        const a = Math.sin(n.t * Math.PI) * sigStrength;
        if (a <= 0.02) continue;

        const r = n.size * 3.4;
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.drawImage(nerveSprite, px - r, py - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    }

    function drawDust(w: number, h: number) {
      ctx.save();
      for (let i = 0; i < studioDust.length; i++) {
        const d = studioDust[i];
        const shimmer = 0.6 + 0.4 * Math.sin(engine.elapsed * 1.9 + d.phase);
        ctx.fillStyle = `rgba(220, 240, 255, ${d.alpha * shimmer})`;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function updateOverlayTransform(f: MappedFrame) {
      const overlay = overlayRef.current;
      const base = boxRef.current;
      if (!overlay || base.w <= 0) return;
      const s = f.sw / base.w;
      const tx = f.ox - base.ox - (base.w * (1 - s)) / 2;
      const ty = f.oy - base.oy - (base.h * (1 - s)) / 2;
      overlay.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
    }

    function drawScene() {
      if (engine.disposed || !engine.imgReady) return;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w < 2 || h < 2) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(w * dpr);
      const th = Math.round(h * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const f = getMappedFrame(w, h, engine.elapsed);
      const mix = engine.mix;

      // 1. Deep-cerulean studio backdrop
      const bg = ctx.createRadialGradient(w * 0.55, h * 0.46, 0, w * 0.55, h * 0.46, Math.max(w, h) * 0.8);
      bg.addColorStop(0, '#14648f');
      bg.addColorStop(0.42, '#0b4162');
      bg.addColorStop(0.78, '#062435');
      bg.addColorStop(1, '#04121c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Soft cerulean halo behind the eye + photoreal eye cutaway
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hx = f.ox + f.sw * 0.42;
      const hy = f.oy + f.sh * 0.5;
      const halo = ctx.createRadialGradient(hx, hy, f.sw * 0.06, hx, hy, f.sw * 0.46);
      halo.addColorStop(0, 'rgba(27, 164, 227, 0.32)');
      halo.addColorStop(0.55, 'rgba(27, 164, 227, 0.11)');
      halo.addColorStop(1, 'rgba(27, 164, 227, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      ctx.drawImage(eyeImg, f.ox, f.oy, f.sw, f.sh);

      // 3. Lens morph, volumetric optics and ambient dust
      drawLensOverlay(f, mix);
      drawVolumetric(f, mix);
      drawDust(w, h);
      updateOverlayTransform(f);
    }

    function drawStatic() {
      const cp = (((engine.elapsed % CYCLE_SECONDS) + CYCLE_SECONDS) % CYCLE_SECONDS) / CYCLE_SECONDS;
      updateReadouts(cp, engine.mix);
      if (!engine.rafId) drawScene();
    }

    function startLoop() {
      if (engine.disposed || engine.rafId || !canRun()) return;
      engine.lastTs = 0;
      engine.rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (engine.rafId) {
        cancelAnimationFrame(engine.rafId);
        engine.rafId = 0;
      }
    }

    function tick(ts: number) {
      engine.rafId = 0;
      if (!canRun()) return;
      if (!engine.lastTs) engine.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - engine.lastTs) / 1000));
      engine.lastTs = ts;

      engine.elapsed += dt;
      const cyclePos = (engine.elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;
      const targetMix = cyclePos < 0.5 ? 1 : 0;
      engine.mix += (targetMix - engine.mix) * Math.min(1, dt * 2.5);

      updateReadouts(cyclePos, engine.mix);
      stepParticles(dt);
      drawScene();
      if (canRun()) engine.rafId = requestAnimationFrame(tick);
    }

    function jumpInternal(target: Phase) {
      if (canRun()) {
        // Jump to the start of the requested phase; the loop eases the lens morph.
        engine.elapsed = target === 'cataract' ? 0.05 : 7.05;
        engine.lastTs = 0;
        if (!engine.rafId) startLoop();
      } else {
        // Paused or reduced motion: switch instantly and redraw one static frame.
        engine.elapsed = target === 'cataract' ? 3.5 : 10.5;
        engine.mix = target === 'cataract' ? 1 : 0;
        engine.lastTs = 0;
        engine.lastTrans = -1;
        drawStatic();
      }
    }

    function measure() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      let dw = rect.width;
      let dh = rect.width / IMG_ASPECT;
      if (dh > rect.height) {
        dh = rect.height;
        dw = rect.height * IMG_ASPECT;
      }
      const next: StageBox = { w: dw, h: dh, ox: (rect.width - dw) / 2, oy: (rect.height - dh) / 2 };
      const prev = boxRef.current;
      if (
        Math.abs(prev.w - next.w) < 0.5 &&
        Math.abs(prev.h - next.h) < 0.5 &&
        Math.abs(prev.ox - next.ox) < 0.5 &&
        Math.abs(prev.oy - next.oy) < 0.5
      ) {
        return;
      }
      boxRef.current = next;
      setBox(next);
    }

    const onReducedChange = () => {
      engine.reduced = mq.matches;
      if (mq.matches && engine.playing) {
        engine.playing = false;
        playingRef.current = false;
        setPlaying(false);
        engine.stop();
        const cp = (engine.elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;
        const isIOL = cp >= 0.5;
        engine.elapsed = isIOL ? 10.5 : 3.5;
        engine.mix = isIOL ? 0 : 1;
        engine.lastTrans = -1;
        drawStatic();
      }
    };

    const onVisibility = () => {
      engine.visible = !document.hidden;
      if (engine.visible) engine.start();
      else engine.stop();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        engine.inView = entry ? entry.isIntersecting : true;
        if (engine.inView) {
          engine.lastTs = 0;
          engine.start();
        } else {
          engine.stop();
        }
      },
      { threshold: 0.06 }
    );
    io.observe(root);

    const ro = new ResizeObserver(() => {
      measure();
      engine.lastTs = 0;
      if (!engine.rafId) drawStatic();
    });
    ro.observe(canvas);

    document.addEventListener('visibilitychange', onVisibility);
    mq.addEventListener('change', onReducedChange);

    measure();
    if (engine.imgReady) drawStatic();
    if (engine.playing) engine.start();

    return () => {
      engine.disposed = true;
      stopLoop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onReducedChange);
      if (engineRef.current === engine) engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eyeSrc]);

  const focusClass = phase === 'iol' ? 'text-[#A9ECFF]' : 'text-[#FFD65C]';
  const focusText = phase === 'iol' ? 'Pin-Sharp' : 'Scattered Haze';

  return (
    <div ref={rootRef} className="mhrc-eye">
      <article className="mhrc-eye-frame overflow-hidden rounded-[1.5rem] sm:rounded-[1.75rem]">
        {/* Light studio header */}
        <header className="mhrc-eye-header px-4 py-4 sm:px-7 sm:py-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="mhrc-eye-font-body text-[12px] font-bold tracking-[0.16em] text-[#0E6E9E] uppercase">
              Optical Precision Showcase
            </p>
            <div className="mhrc-eye-font-body inline-flex items-center gap-2 rounded-full border border-[#C2DFF0] bg-white px-3 py-1 text-[12px] font-semibold tracking-[0.1em] text-[#0E6E9E] uppercase">
              <span className="mhrc-eye-live-beacon h-1.5 w-1.5 rounded-full bg-[#1BA4E3]" aria-hidden="true" />
              <span>Photoreal · Live</span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2.5 md:flex-row md:items-end">
            <h3 className="mhrc-eye-font-display text-[1.7rem] leading-[1.08] font-medium tracking-tight text-[#181A1F] sm:text-[2.2rem]">
              How Light Focuses <em className="font-light text-[#0E6E9E]">Inside the Eye</em>
            </h3>
            <p className="mhrc-eye-font-body max-w-sm text-[0.86rem] leading-relaxed text-[#181A1F]/70 md:text-right">
              Photorealistic anatomical view comparing clouded cataract light scatter with crystal-clear IOL focus.
            </p>
          </div>
        </header>

        <p className="sr-only">
          Interactive photorealistic eye cutaway. Parallel light rays enter through the cornea and reach the lens. In
          the cataract phase, the clouded lens scatters the light into a diffuse haze on the retina. In the clear IOL
          phase, an intraocular lens focuses the light to a sharp point on the fovea, and signals travel along the optic
          nerve. Labelled structures: incoming light, cornea, lens or IOL, fovea, retina layer and optic nerve. Use the
          phase buttons to switch views.
        </p>

        {/* Deep-cerulean photoreal stage */}
        <div className="mhrc-eye-stage">
          {/* Phase controls and telemetry */}
          <div className="relative z-10 flex flex-col gap-2.5 px-3.5 pt-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pt-4">
            <div role="group" aria-label="Optical phase" className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2">
              <button
                type="button"
                className={`mhrc-eye-pill ${phase === 'cataract' ? 'is-cataract' : ''}`}
                aria-pressed={phase === 'cataract'}
                onClick={() => jumpTo('cataract')}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F6BC01]" aria-hidden="true" />
                <span>01 · Cataract</span>
              </button>
              <span className="mhrc-eye-font-body hidden text-xs text-white/60 sm:inline" aria-hidden="true">
                &rarr;
              </span>
              <button
                type="button"
                className={`mhrc-eye-pill ${phase === 'iol' ? 'is-iol' : ''}`}
                aria-pressed={phase === 'iol'}
                onClick={() => jumpTo('iol')}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8CE5FF]" aria-hidden="true" />
                <span>02 · Clear IOL</span>
              </button>
            </div>

            <div className="mhrc-eye-font-body hidden items-center gap-4 text-[12px] font-medium tracking-[0.06em] text-white/80 uppercase md:flex">
              <div>
                <span className="mr-1.5 text-white/75">Transmission</span>
                <span ref={transRef} className="font-bold text-white tabular-nums">
                  98%
                </span>
              </div>
              <span className="text-white/35" aria-hidden="true">
                |
              </span>
              <div>
                <span className="mr-1.5 text-white/75">Foveal Focus</span>
                <span className={`font-bold ${focusClass}`}>{focusText}</span>
              </div>
            </div>
          </div>

          {/* Canvas wrap: poster (SSR / no JS) + canvas + grid overlay + accessible callout labels */}
          <div className="mhrc-eye-canvas-wrap relative z-[3] h-[250px] sm:h-[380px] md:h-[470px] xl:h-[580px]">
            <img
              className="mhrc-eye-poster"
              src={eyeSrc}
              alt=""
              width={1344}
              height={756}
              decoding="async"
              loading="lazy"
              draggable={false}
            />
            <canvas
              ref={canvasRef}
              className="mhrc-eye-canvas"
              role="img"
              aria-label="Photorealistic eye cutaway: light enters the cornea, scatters through a cataract lens or focuses sharply through a clear IOL onto the fovea, then travels along the optic nerve."
            />
            <div className="mhrc-eye-grid" aria-hidden="true" />
            {box.w > 0 && (
              <div
                ref={overlayRef}
                className="mhrc-eye-overlay"
                aria-hidden="true"
                style={{ left: `${box.ox}px`, top: `${box.oy}px`, width: `${box.w}px`, height: `${box.h}px` }}
              >
                <svg
                  className="mhrc-eye-leaders"
                  viewBox={`0 0 ${box.w} ${box.h}`}
                  preserveAspectRatio="none"
                  focusable="false"
                  aria-hidden="true"
                >
                  {callouts.map((c) => (
                    <g key={c.id} style={{ color: c.color }}>
                      <polyline
                        points={`${c.ax.toFixed(1)},${c.ay.toFixed(1)} ${c.ex.toFixed(1)},${c.ey.toFixed(1)} ${c.sx.toFixed(1)},${c.ey.toFixed(1)}`}
                        fill="none"
                        stroke="currentColor"
                        strokeOpacity="0.72"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <circle cx={c.ax} cy={c.ay} r="6" fill="currentColor" fillOpacity="0.26" />
                      <circle cx={c.ax} cy={c.ay} r="2.6" fill="#ffffff" stroke="currentColor" strokeWidth="1.3" />
                    </g>
                  ))}
                </svg>
                {callouts.map((c) => (
                  <div
                    key={c.id}
                    className="mhrc-eye-label"
                    style={
                      c.dir > 0
                        ? { left: `${c.sx}px`, top: `${c.ey}px` }
                        : { right: `${box.w - c.sx}px`, top: `${c.ey}px` }
                    }
                  >
                    <div className="mhrc-eye-label-title">
                      <span className="mhrc-eye-label-idx" style={{ color: c.color }}>
                        {c.id}
                      </span>
                      <span>{c.title}</span>
                    </div>
                    <div className="mhrc-eye-label-sub">{c.sub}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cycle progress + compact mobile telemetry */}
          <div className="relative z-10 px-4 pb-4 sm:px-6">
            <div className="mhrc-eye-font-body mb-1.5 flex items-center justify-between gap-3 text-[12px] font-semibold tracking-[0.1em] text-white/85 uppercase">
              <span>{phase === 'iol' ? 'Clear IOL Restoration' : 'Clouded Cataract Lens'}</span>
              <span className="shrink-0 text-white tabular-nums">{phase === 'iol' ? '02 / 02' : '01 / 02'}</span>
            </div>
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
              <div ref={barRef} className="h-full rounded-full bg-[#8CE5FF]" style={{ width: '0%' }} />
            </div>
            <div className="mhrc-eye-font-body mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-medium tracking-[0.06em] text-white/80 uppercase md:hidden">
              <span>
                Transmission{' '}
                <span ref={transMobileRef} className="font-bold text-white tabular-nums">
                  98%
                </span>
              </span>
              <span className="text-white/35" aria-hidden="true">
                |
              </span>
              <span>
                Foveal Focus <span className={`font-bold ${focusClass}`}>{focusText}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Anatomy key for screens below the callout breakpoint */}
        <div className="mhrc-eye-legend px-4 py-4 sm:px-7 xl:hidden">
          <p className="mhrc-eye-legend-head mhrc-eye-font-body">Anatomy Key</p>
          <ul className="mhrc-eye-legend-grid mhrc-eye-font-body">
            {legend.map((c) => (
              <li key={c.id} className="mhrc-eye-legend-item">
                <span
                  className="mhrc-eye-legend-dot"
                  style={{ backgroundColor: LEGEND_DOTS[c.accent] }}
                  aria-hidden="true"
                />
                <span>
                  <span className="mhrc-eye-legend-title">
                    <span className="mhrc-eye-legend-idx">{c.id}</span>
                    {c.title}
                  </span>
                  <span className="mhrc-eye-legend-sub">{c.sub}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Fixed-height crossfade narrative */}
        <footer className="mhrc-eye-footer px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex flex-col justify-between gap-3.5 md:flex-row md:items-center md:gap-6">
            <div className="mhrc-eye-crossfade-grid min-w-0 flex-1">
              <div className="mhrc-eye-crossfade-panel" data-phase-panel="iol" data-active={phase === 'iol'}>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#1BA4E3]" aria-hidden="true" />
                  <span className="mhrc-eye-font-body text-[12px] font-bold tracking-[0.14em] text-[#0E6E9E] uppercase">
                    After Treatment · Clear IOL Implant
                  </span>
                </div>
                <p className="mhrc-eye-font-display text-[1.02rem] leading-[1.42] text-[#181A1F] sm:text-[1.12rem]">
                  A precision-engineered intraocular lens restores optical transparency, guiding incoming photons to a
                  single radiant focal point on the fovea for crisp, glare-free vision.
                </p>
              </div>

              <div className="mhrc-eye-crossfade-panel" data-phase-panel="cataract" data-active={phase === 'cataract'}>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#F6BC01]" aria-hidden="true" />
                  <span className="mhrc-eye-font-body text-[12px] font-bold tracking-[0.14em] text-[#8F6500] uppercase">
                    Before Treatment · Cataract Lens
                  </span>
                </div>
                <p className="mhrc-eye-font-display text-[1.02rem] leading-[1.42] text-[#181A1F] sm:text-[1.12rem]">
                  Clouded protein aggregates scatter incoming photons inside the natural lens, diffusing retinal focus
                  into hazy glare and muted contrast.
                </p>
              </div>
            </div>

            <div className="mhrc-eye-crossfade-grid shrink-0 self-start md:self-center">
              <div
                className="mhrc-eye-crossfade-panel mhrc-eye-font-body inline-flex items-center justify-center gap-2 rounded-full border border-[#B5D8EE] bg-white px-4 py-2 text-[12px] font-bold tracking-[0.12em] text-[#0E6E9E] uppercase"
                data-phase-stamp="iol"
                data-active={phase === 'iol'}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#1BA4E3]" aria-hidden="true" />
                <span>Sharp Retinal Focus</span>
              </div>

              <div
                className="mhrc-eye-crossfade-panel mhrc-eye-font-body inline-flex items-center justify-center gap-2 rounded-full border border-[#F2D37A] bg-[#FDF5E8] px-4 py-2 text-[12px] font-bold tracking-[0.12em] text-[#8F6500] uppercase"
                data-phase-stamp="cataract"
                data-active={phase === 'cataract'}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#F6BC01]" aria-hidden="true" />
                <span>Diffused Retinal Haze</span>
              </div>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}
