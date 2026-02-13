import { useRef, useEffect, useCallback } from 'react';
import type { Pin } from '../types';

interface PinCarouselProps {
  pins: Pin[];
  onPinSelect: (pin: Pin) => void;
  onNavigateToPin: (pin: Pin) => void;
}

const SCROLL_SPEED = 0.5; // pixels per frame
const IDLE_TIMEOUT = 5000; // ms before auto-scroll resumes

export default function PinCarousel({
  pins,
  onPinSelect,
  onNavigateToPin,
}: PinCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isScrollingRef = useRef(true);
  const isHoveredRef = useRef(false);

  // Filter to only pins with images
  const pinsWithImages = pins.filter((pin) => pin.image_url);

  // Auto-scroll animation loop
  useEffect(() => {
    const animate = () => {
      if (scrollRef.current && isScrollingRef.current && !isHoveredRef.current) {
        scrollRef.current.scrollLeft += SCROLL_SPEED;

        // Loop back to start when reaching end
        const maxScroll = scrollRef.current.scrollWidth - scrollRef.current.clientWidth;
        if (scrollRef.current.scrollLeft >= maxScroll) {
          scrollRef.current.scrollLeft = 0;
        }
      }
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  // Reset idle timer
  const resetIdleTimer = useCallback(() => {
    isScrollingRef.current = false;
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      isScrollingRef.current = true;
    }, IDLE_TIMEOUT);
  }, []);

  const handleItemClick = (pin: Pin) => {
    resetIdleTimer();
    onNavigateToPin(pin);
    // Delay showing popup until camera animation completes (1000ms)
    setTimeout(() => {
      onPinSelect(pin);
    }, 1000);
  };

  // Touch events for mobile — pause auto-scroll while touching
  const handleTouchStart = useCallback(() => {
    isHoveredRef.current = true;
    resetIdleTimer();
  }, [resetIdleTimer]);

  const handleTouchEnd = useCallback(() => {
    isHoveredRef.current = false;
  }, []);

  if (pinsWithImages.length === 0) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[5] pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-4 pt-2 bg-gradient-to-t from-bg-dark via-bg-dark/80 to-transparent"
      onMouseEnter={() => { isHoveredRef.current = true; }}
      onMouseLeave={() => { isHoveredRef.current = false; }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        ref={scrollRef}
        className="flex gap-2 sm:gap-3 overflow-x-auto px-3 sm:px-4 pb-2 carousel-scroll"
      >
        {pinsWithImages.map((pin) => (
          <button
            key={pin.id}
            onClick={() => handleItemClick(pin)}
            className="relative flex-shrink-0 w-20 sm:w-28 transition-all duration-300 active:scale-95 sm:hover:scale-105"
          >
            <div className="aspect-square rounded-xl overflow-hidden border-2 border-transparent sm:hover:border-text-muted/30 transition-all">
              <img src={pin.image_url} alt={pin.name} className="w-full h-full object-cover" />
            </div>
            <div className="mt-1 sm:mt-1.5 text-[10px] sm:text-xs truncate text-text-muted">{pin.name}</div>
            <div className={`absolute top-1 right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[8px] sm:text-[10px] ${
              pin.type === 'past' ? 'bg-rose-glow' : pin.type === 'upcoming' ? 'bg-gold-accent' : 'bg-dream-purple'
            }`}>
              {pin.type === 'past' ? '❤' : pin.type === 'upcoming' ? '★' : '✨'}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
