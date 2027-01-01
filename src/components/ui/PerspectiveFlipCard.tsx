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
 * Adapted from card-14 (`perspective: 2000px`, `preserve-3d`, `translateZ` depth)
 * for touch devices, keyboard users, and `prefers-reduced-motion`.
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
            'absolute inset-0 size-full rounded-[1.75rem] border border-[#D8E6F0] bg-white text-[#181A1F] [backface-visibility:hidden] [transform-style:preserve-3d] motion-reduce:transition-opacity',
            flipped ? 'pointer-events-none motion-reduce:opacity-0' : 'motion-reduce:opacity-100',
            frontClassName,
          )}
        >
          <div className="size-full [transform-style:preserve-3d]">
            {front({ flip: toggle, flipped })}
          </div>
        </div>

        {/* Back Face */}
        <div
          aria-hidden={!flipped}
          className={cx(
            'absolute inset-0 size-full rounded-[1.75rem] border border-[#0E6E9E] bg-gradient-to-br from-[#0E6E9E] via-[#0E6E9E] to-[#0B5E8A] text-white [backface-visibility:hidden] [transform:rotateY(180deg)] [transform-style:preserve-3d] shadow-[0_24px_48px_-24px_rgba(14,110,158,0.5)] motion-reduce:transition-opacity',
            flipped ? 'motion-reduce:opacity-100' : 'pointer-events-none motion-reduce:opacity-0',
            backClassName,
          )}
        >
          <div className="size-full [transform-style:preserve-3d]">
            {back({ flip: toggle, flipped })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PerspectiveFlipCard;
