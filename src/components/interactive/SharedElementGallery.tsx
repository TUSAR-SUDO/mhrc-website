import * as React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface GalleryCategory {
  id: string;
  label: string;
}

export interface GalleryItemData {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: string;
  categoryLabel?: string;
  width?: number;
  height?: number;
  isPlaceholder?: boolean;
}

interface GalleryContextType {
  selectedImage: GalleryItemData | null;
  setSelectedImage: (image: GalleryItemData | null, triggerEl?: HTMLButtonElement | null) => void;
  items: GalleryItemData[];
  categoryMap: Record<string, string>;
}

const GalleryContext = React.createContext<GalleryContextType | null>(null);

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

const spring = {
  type: 'spring' as const,
  stiffness: 350,
  damping: 35,
  mass: 1,
};

/**
 * Root Gallery Provider
 * Manages expanded image state, keyboard navigation, body scroll lock, and renders the modal.
 */
export function Gallery({
  children,
  items = [],
  categoryMap = {},
}: {
  children: React.ReactNode;
  items?: GalleryItemData[];
  categoryMap?: Record<string, string>;
}) {
  const [selectedImage, setSelectedState] = React.useState<GalleryItemData | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);

  const setSelectedImage = React.useCallback(
    (image: GalleryItemData | null, triggerEl?: HTMLButtonElement | null) => {
      if (triggerEl) {
        triggerRef.current = triggerEl;
      }
      setSelectedState(image);
      if (image === null && triggerRef.current) {
        const el = triggerRef.current;
        window.requestAnimationFrame(() => el.focus());
      }
    },
    [],
  );

  // Keyboard: Escape closes, Left/Right cycles through active items
  React.useEffect(() => {
    if (!selectedImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedImage(null);
        return;
      }
      if (!items.length) return;
      const idx = items.findIndex((it) => it.id === selectedImage.id);
      if (idx === -1) return;
      if (e.key === 'ArrowRight') {
        setSelectedState(items[(idx + 1) % items.length]);
      } else if (e.key === 'ArrowLeft') {
        setSelectedState(items[(idx - 1 + items.length) % items.length]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, items, setSelectedImage]);

  // Lock body scroll when modal is open
  React.useEffect(() => {
    if (!selectedImage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedImage]);

  return (
    <MotionConfig reducedMotion="user">
      <GalleryContext.Provider value={{ selectedImage, setSelectedImage, items, categoryMap }}>
        {children}
        <GalleryModal />
      </GalleryContext.Provider>
    </MotionConfig>
  );
}

/**
 * Responsive Masonry Grid
 */
export function GalleryGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('columns-2 gap-2.5 sm:gap-4 md:columns-3 lg:columns-4', className)}>
      {children}
    </div>
  );
}

/**
 * Individual Gallery Image Thumbnail
 */
export function GalleryImage({
  item,
  className,
}: {
  item: GalleryItemData;
  className?: string;
}) {
  const context = React.useContext(GalleryContext);
  if (!context) throw new Error('GalleryImage must be used within a Gallery');

  const label = item.categoryLabel ?? context.categoryMap[item.category] ?? item.category;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={cx('mb-2.5 break-inside-avoid sm:mb-4', className)}
    >
      <motion.button
        type="button"
        whileHover="hover"
        whileTap="tap"
        onClick={(e) => context.setSelectedImage(item, e.currentTarget)}
        aria-label={`View photo: ${item.title}`}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[#E5EDF4] bg-white text-left shadow-[0_12px_28px_-22px_rgba(14,110,158,0.28)] transition-colors duration-200 hover:border-[#1BA4E3]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2 sm:rounded-2xl"
      >
        <motion.img
          layoutId={`image-${item.id}`}
          src={item.src}
          alt={item.alt}
          width={item.width}
          height={item.height}
          loading="lazy"
          decoding="async"
          className="h-auto w-full object-cover"
          variants={{
            hover: { scale: 0.985 },
            tap: { scale: 0.96 },
          }}
          transition={spring}
        />

        {/* Subtle placeholder indicator (auto-hides once replaced with isPlaceholder: false) */}
        {item.isPlaceholder && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-full border border-[#F2DEC0] bg-[#FDF5E8]/95 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.06em] text-[#0E6E9E] uppercase shadow-sm backdrop-blur-sm sm:top-3 sm:left-3 sm:px-2.5 sm:text-[10.5px] sm:tracking-[0.08em]">
            Preview
          </span>
        )}

        {/* Frosted hover caption overlay */}
        <motion.div
          variants={{
            hover: { opacity: 1 },
            tap: { opacity: 1 },
          }}
          initial={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-[#181A1F]/80 via-[#181A1F]/40 to-transparent p-2.5 pt-8 sm:p-4 sm:pt-12"
        >
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.06em] text-[#0E6E9E] uppercase sm:gap-1.5 sm:px-2.5 sm:text-[10.5px] sm:tracking-[0.08em]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F6BC01]" aria-hidden="true" />
            {label}
          </span>
          <span className="mt-1 font-display text-[0.82rem] leading-snug font-medium text-white sm:mt-1.5 sm:text-[1.02rem]">
            {item.title}
          </span>
        </motion.div>
      </motion.button>
    </motion.div>
  );
}

/**
 * Expanded View Modal with Vertical Drag-to-Dismiss & Arrow Navigation
 */
function GalleryModal() {
  const context = React.useContext(GalleryContext);
  if (!context) return null;

  const { selectedImage, setSelectedImage, items, categoryMap } = context;
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (selectedImage) {
      window.requestAnimationFrame(() => closeRef.current?.focus());
    }
  }, [selectedImage?.id]);

  const currentIdx = selectedImage ? items.findIndex((it) => it.id === selectedImage.id) : -1;
  const canNavigate = items.length > 1 && currentIdx !== -1;

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canNavigate) return;
    setSelectedImage(items[(currentIdx - 1 + items.length) % items.length]);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canNavigate) return;
    setSelectedImage(items[(currentIdx + 1) % items.length]);
  };

  return (
    <AnimatePresence>
      {selectedImage && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.title}
        >
          {/* Frosted backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-[#181A1F]/82 backdrop-blur-2xl"
            onClick={() => setSelectedImage(null)}
          />

          {/* Close Button */}
          <motion.button
            ref={closeRef}
            type="button"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ delay: 0.08, duration: 0.2 }}
            className="absolute top-5 right-5 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3.5 py-2 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#0E6E9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3]"
            onClick={() => setSelectedImage(null)}
            aria-label="Close gallery"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Close</span>
          </motion.button>

          {/* Previous / Next Navigation */}
          {canNavigate && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="absolute top-1/2 left-4 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-[#0E6E9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="absolute top-1/2 right-4 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-[#0E6E9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] sm:right-6"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Drag-to-dismiss interactive container */}
          <motion.div
            className="relative z-10 flex h-full w-full cursor-zoom-out flex-col items-center justify-center gap-4"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.8}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.y) > 100 || Math.abs(info.velocity.y) > 300) {
                setSelectedImage(null);
              }
            }}
            onClick={() => setSelectedImage(null)}
          >
            <motion.img
              key={selectedImage.id}
              layoutId={`image-${selectedImage.id}`}
              src={selectedImage.src}
              alt={selectedImage.alt}
              className="h-auto max-h-[76vh] w-auto max-w-[90vw] rounded-2xl object-contain shadow-2xl will-change-transform sm:max-h-[80vh]"
              draggable={false}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
            />

            {/* Caption Bar */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-w-2xl cursor-default flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#181A1F]/70 px-5 py-3 text-white backdrop-blur-md"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0E6E9E] px-2.5 py-0.5 text-[10.5px] font-bold tracking-[0.08em] text-white uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F6BC01]" aria-hidden="true" />
                    {selectedImage.categoryLabel ?? categoryMap[selectedImage.category] ?? selectedImage.category}
                  </span>
                  {selectedImage.isPlaceholder && (
                    <span className="rounded-full border border-[#F6BC01]/50 bg-[#F6BC01]/15 px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-[#F6BC01] uppercase">
                      Temporary Preview
                    </span>
                  )}
                </div>
                <p className="mt-1 font-display text-lg leading-snug font-medium text-white">
                  {selectedImage.title}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs text-white/75">
                {canNavigate && (
                  <span className="font-semibold tabular-nums text-white">
                    {currentIdx + 1} / {items.length}
                  </span>
                )}
                <span className="hidden sm:inline">Drag up or down to close</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Complete Filterable MHRC Gallery Island
 * Syncs active category with ?category=<id> query param for deep linking.
 */
export default function FilterableGallery({
  categories,
  items,
}: {
  categories: GalleryCategory[];
  items: GalleryItemData[];
}) {
  const [activeCategory, setActiveCategory] = React.useState<string>('all');

  const categoryMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) map[c.id] = c.label;
    return map;
  }, [categories]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('category');
    if (param && categories.some((c) => c.id === param)) {
      setActiveCategory(param);
    }
  }, [categories]);

  function selectCategory(id: string) {
    setActiveCategory(id);
    try {
      const url = new URL(window.location.href);
      if (id === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', id);
      window.history.replaceState({}, '', url.toString());
    } catch {
      /* URL update is purely progressive enhancement */
    }
  }

  const filteredItems = React.useMemo(() => {
    if (activeCategory === 'all') return items;
    return items.filter((item) => item.category === activeCategory);
  }, [activeCategory, items]);

  const counts = React.useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const item of items) {
      c[item.category] = (c[item.category] ?? 0) + 1;
    }
    return c;
  }, [items]);

  return (
    <Gallery items={filteredItems} categoryMap={categoryMap}>
      {/* Category Filter Pills (single-row swipe strip on mobile, wrapped on sm+) */}
      <div
        role="tablist"
        aria-label="Filter gallery by category"
        className="-mx-4 mb-6 flex snap-x items-center gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mb-10 sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0"
      >
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectCategory(cat.id)}
              className={cx(
                'relative inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-3.5 py-2 text-[0.82rem] font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA4E3] focus-visible:ring-offset-2 sm:min-h-0 sm:px-4 sm:text-[0.9rem]',
                isActive
                  ? 'border-[#0E6E9E] text-white'
                  : 'border-[#D8E6F0] bg-white text-[#181A1F] hover:border-[#1BA4E3] hover:text-[#0E6E9E]',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="gallery-active-pill"
                  transition={spring}
                  className="absolute inset-0 rounded-full bg-[#0E6E9E] shadow-[0_8px_18px_-8px_rgba(14,110,158,0.55)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{cat.label}</span>
              <span
                className={cx(
                  'relative z-10 rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums',
                  isActive ? 'bg-white/20 text-white' : 'bg-[#EDF7FC] text-[#0E6E9E]',
                )}
              >
                {counts[cat.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Masonry Grid */}
      {filteredItems.length > 0 ? (
        <GalleryGrid>
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <GalleryImage key={item.id} item={item} />
            ))}
          </AnimatePresence>
        </GalleryGrid>
      ) : (
        <div className="rounded-[2rem] border border-[#D8E6F0] bg-[#F5FAFD] px-6 py-16 text-center">
          <p className="font-display text-2xl font-medium text-[#181A1F]">
            Photos coming soon
          </p>
          <p className="mt-2 text-[#181A1F]/70">
            We are updating this category with fresh images from Moon Eye Hospital.
          </p>
        </div>
      )}

      {/* Helpful tip under grid */}
      <p className="mt-8 text-center text-[0.88rem] text-[#181A1F]/65">
        Click or tap any photo to expand full-screen · Drag up or down, or press{' '}
        <kbd className="rounded border border-[#D8E6F0] bg-[#F5FAFD] px-1.5 py-0.5 font-sans text-xs font-semibold text-[#0E6E9E]">
          Esc
        </kbd>{' '}
        to close · Use{' '}
        <kbd className="rounded border border-[#D8E6F0] bg-[#F5FAFD] px-1.5 py-0.5 font-sans text-xs font-semibold text-[#0E6E9E]">
          ←
        </kbd>{' '}
        <kbd className="rounded border border-[#D8E6F0] bg-[#F5FAFD] px-1.5 py-0.5 font-sans text-xs font-semibold text-[#0E6E9E]">
          →
        </kbd>{' '}
        to browse.
      </p>
    </Gallery>
  );
}
