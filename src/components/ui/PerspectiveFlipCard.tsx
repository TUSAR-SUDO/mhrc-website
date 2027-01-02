import * as React from 'react';

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export interface PerspectiveFlipCardProps {
  className?: string;
  innerClassName?: string;
  frontClassName?: string;
  backClassName?: string;
  frontLabel: string;
  backLabel: string;
  flipped?: boolean;
  onFlippedChange?: (next: boolean) => void;
  front: (controls: { flip: () => void; flipped: boolean }) => React.ReactNode;
  back: (controls: { flip: () => void; flipped: boolean }) => React.ReactNode;
}

/**
 * Click/tap/keyboard-accessible 3D Perspective Flip Card
 * Keeps crisp flat rasterization on each face (no nested translateZ text blur)
 * while preserving the smooth 3D Y-axis flip, touch access, and `prefers-reduced-motion`.
 */
export function PerspectiveFlipCard({
  className,
  innerClassName,
  frontClassName,
  backClassName,
  frontLabel,
  backLabel,
  flipped: controlledFlipped,
  onFlippedChange,
  front,
  back,
}: PerspectiveFlipCardProps) {
  const [internalFlipped, setInternalFlipped] = React.useState(false);
  const flipped = controlledFlipped ?? internalFlipped;

  const setFlipped = React.useCallback(
    (next: boolean) => {
      if (controlledFlipped === undefined) setInternalFlipped(next);
      onFlippedChange?.(next);
    },
    [controlledFlipped, onFlippedChange],
  );

  const toggle = React.useCallback(() => setFlipped(!flipped), [flipped, setFlipped]);

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('a, button[data-no-flip]')) return;
    toggle();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    } else if (e.key === 'Escape' && flipped) {
      e.preventDefault();
      setFlipped(false);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={flipped}
      aria-label={flipped ? backLabel : frontLabel}
      onClick={handleContainerClick}
      onKeyDown={handleKeyDown}
      className={cx(
        'group/p-card relative cursor-pointer rounded-[1.75rem] [perspective:2000px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2',
        className,
      )}
    >
      <div
        className={cx(
          'relative h-full w-full rounded-[1.75rem] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d] motion-reduce:transition-none',
          flipped ? '[transform:rotateY(180deg)]' : '',
          innerClassName,
        )}
      >
        {/* Front Face */}
        <div
          aria-hidden={flipped}
          className={cx(
            'absolute inset-0 size-full overflow-hidden rounded-[1.75rem] border border-[#C6E1F2] bg-white text-[#181A1F] [backface-visibility:hidden] [-webkit-backface-visibility:hidden] transition-opacity duration-300',
            flipped ? 'pointer-events-none opacity-0 delay-150' : 'opacity-100',
            frontClassName,
          )}
        >
          <div className="size-full">
            {front({ flip: toggle, flipped })}
          </div>
        </div>

        {/* Back Face */}
        <div
          aria-hidden={!flipped}
          className={cx(
            'absolute inset-0 size-full overflow-hidden rounded-[1.75rem] border border-[#0E6E9E] bg-gradient-to-br from-[#0E6E9E] via-[#0E6E9E] to-[#0B5E8A] text-white [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [transform:rotateY(180deg)] shadow-[0_20px_40px_-24px_rgba(14,110,158,0.45)] transition-opacity duration-300',
            flipped ? 'opacity-100' : 'pointer-events-none opacity-0',
            backClassName,
          )}
        >
          <div className="size-full">
            {back({ flip: toggle, flipped })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PerspectiveFlipCard;
