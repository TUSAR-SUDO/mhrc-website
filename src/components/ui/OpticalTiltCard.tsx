import * as React from 'react';

interface Props {
  children: React.ReactNode;
  className?: string;
  glareColor?: string;
  maxTilt?: number;
}

/**
 * Optical-Glass 3D Micro-Tilt & Specular Glare Wrapper
 * Automatically disables on touch devices (`pointer: coarse`) and `prefers-reduced-motion`.
 */
export default function OpticalTiltCard({
  children,
  className = '',
  glareColor = 'rgba(246, 188, 1, 0.16)',
  maxTilt = 4.5,
}: Props) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [style, setStyle] = React.useState<React.CSSProperties>({});
  const [glare, setGlare] = React.useState<{ x: number; y: number; opacity: number }>({
    x: 50,
    y: 50,
    opacity: 0,
  });
  const enabledRef = React.useRef(false);

  React.useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    enabledRef.current = finePointer && !reduce;
  }, []);

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!enabledRef.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * (maxTilt * 2);
    const ry = (px - 0.5) * (maxTilt * 2);

    setStyle({
      transform: `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -2px, 0)`,
      transition: 'transform 120ms ease-out',
    });
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  }

  function onPointerLeave() {
    setStyle({
      transform: 'perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)',
      transition: 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
    });
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  }

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={style}
      className={`relative will-change-transform ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(280px circle at ${glare.x}% ${glare.y}%, ${glareColor}, transparent 68%)`,
        }}
      />
      {children}
    </div>
  );
}
