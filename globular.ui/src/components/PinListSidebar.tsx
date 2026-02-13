import { useState, useMemo, useCallback, useEffect, type MouseEvent } from 'react';
import type { Pin, PinType, UserUpvotes } from '../types';

interface PinListSidebarProps {
  pins: Pin[];
  onPinClick: (pin: Pin) => void;
  onDeletePin: (id: string) => void;
  onUpvotePin: (id: string) => Promise<{ data: unknown; error: unknown }>;
  currentUserId: string;
}

const FILTERS: { label: string; value: PinType | 'all' | 'popular'; color: string }[] = [
  { label: 'Recently Added', value: 'all', color: 'bg-text-muted/30' },
  { label: 'Most Popular', value: 'popular', color: 'bg-pink-500' },
  { label: 'Past', value: 'past', color: 'bg-rose-glow' },
  { label: 'Upcoming', value: 'upcoming', color: 'bg-gold-accent' },
  { label: 'Dream', value: 'dream', color: 'bg-dream-purple' },
  { label: 'Idea', value: 'idea', color: 'bg-green-500' },
];

const TYPE_EMOJI: Record<PinType, string> = {
  past: '📍',
  upcoming: '✈️',
  dream: '✨',
  idea: '💡',
  custom: '⭐',
};

function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  const year = parts[0];
  const month = parts[1] ? new Date(2000, parseInt(parts[1]) - 1).toLocaleString('default', { month: 'short' }) : '';
  const day = parts[2] ? parseInt(parts[2]) : null;
  if (day) return `${month} ${day}, ${year}`;
  return `${month} ${year}`;
}

// LocalStorage key for user upvotes
const USER_UPVOTES_KEY = 'globular_user_upvotes';
const MAX_UPVOTES_PER_PIN = 50;

function getUserUpvotes(): UserUpvotes {
  try {
    const stored = localStorage.getItem(USER_UPVOTES_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function saveUserUpvotes(upvotes: UserUpvotes) {
  localStorage.setItem(USER_UPVOTES_KEY, JSON.stringify(upvotes));
}

// Floating heart animation component
function FloatingHeart({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <span 
      className="absolute text-lg animate-bounce pointer-events-none"
      style={{
        left: '50%',
        transform: 'translateX(-50%)',
        top: '-20px',
        animation: 'floatUp 0.8s ease-out forwards',
      }}
    >
      ❤️
    </span>
  );
}

export default function PinListSidebar({
  pins,
  onPinClick,
  onDeletePin,
  onUpvotePin,
  currentUserId,
}: PinListSidebarProps) {
  const [open, setOpen] = useState(true);
  const [filter, setFilter] = useState<PinType | 'all' | 'popular'>('all');
  const [userUpvotes, setUserUpvotes] = useState<UserUpvotes>(getUserUpvotes);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; pinId: string }[]>([]);

  const handleUpvote = useCallback(async (e: MouseEvent, pinId: string) => {
    e.stopPropagation();
    
    const currentCount = userUpvotes[pinId] || 0;
    if (currentCount >= MAX_UPVOTES_PER_PIN) return;

    // Add floating heart
    const heartId = Date.now();
    setFloatingHearts(prev => [...prev, { id: heartId, pinId }]);

    // Update local storage
    const newUpvotes = { ...userUpvotes, [pinId]: currentCount + 1 };
    setUserUpvotes(newUpvotes);
    saveUserUpvotes(newUpvotes);

    // Update server
    await onUpvotePin(pinId);
  }, [userUpvotes, onUpvotePin]);

  const removeHeart = useCallback((heartId: number) => {
    setFloatingHearts(prev => prev.filter(h => h.id !== heartId));
  }, []);

  const filtered = useMemo(() => {
    let result: Pin[];
    
    if (filter === 'all') {
      result = [...pins];
      result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (filter === 'popular') {
      result = [...pins];
      result.sort((a, b) => (b.upvotes ?? 0) - (a.upvotes ?? 0));
    } else {
      result = pins.filter((p) => p.type === filter);
      if (filter === 'upcoming') {
        result.sort((a, b) => {
          if (!a.upcoming_date && !b.upcoming_date) return 0;
          if (!a.upcoming_date) return 1;
          if (!b.upcoming_date) return -1;
          return a.upcoming_date.localeCompare(b.upcoming_date);
        });
      }
    }
    
    return result;
  }, [pins, filter]);

  return (
    <div className={`fixed z-10
      inset-x-0 bottom-0 sm:inset-auto sm:right-0 sm:top-0 sm:h-full sm:flex sm:flex-row-reverse
      ${open ? '' : 'pointer-events-none sm:pointer-events-auto'}`}>
      {/* Mobile overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 sm:hidden -z-10"
          onClick={() => setOpen(false)}
        />
      )}
      <div
        className={`relative bg-bg-sidebar/95 sm:bg-bg-sidebar/80 backdrop-blur-md border-t sm:border-t-0 sm:border-l border-text-muted/10 overflow-y-auto transition-transform duration-300 pointer-events-auto
          max-h-[70vh] sm:max-h-none sm:h-full w-full sm:w-80 rounded-t-2xl sm:rounded-none
          ${open ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-x-full'}`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center py-2 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-text-muted/30" />
        </div>
        <div className="p-4 sm:p-5 pb-6">
          <h2 className="font-display text-lg mb-4 text-text-primary">Our Pins</h2>

          <div className="flex gap-2 mb-4 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  filter === f.value
                    ? `${f.color} text-white`
                    : 'bg-bg-dark text-text-muted hover:text-text-primary'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 && (
            <p className="text-text-muted text-sm text-center py-8">No pins yet</p>
          )}

          <div className="space-y-2">
            {filtered.map((pin) => (
              <div
                key={pin.id}
                onClick={() => onPinClick(pin)}
                className="bg-bg-card/60 rounded-lg p-3 cursor-pointer hover:bg-bg-card transition-colors border border-text-muted/5 group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">
                      {pin.emoji || TYPE_EMOJI[pin.type]}
                    </span>
                    <span className="text-sm font-medium truncate">{pin.name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {/* Upvote button */}
                    <button
                      onClick={(e) => handleUpvote(e, pin.id)}
                      className={`relative flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-all ${
                        (userUpvotes[pin.id] || 0) > 0
                          ? 'bg-pink-500/20 text-pink-400'
                          : 'bg-bg-dark text-text-muted hover:text-pink-400 hover:bg-pink-500/10'
                      } ${(userUpvotes[pin.id] || 0) >= MAX_UPVOTES_PER_PIN ? 'opacity-50' : ''}`}
                    >
                      <span>❤️</span>
                      <span>{pin.upvotes || 0}</span>
                      {floatingHearts
                        .filter(h => h.pinId === pin.id)
                        .map(h => (
                          <FloatingHeart key={h.id} onComplete={() => removeHeart(h.id)} />
                        ))}
                    </button>
                    {pin.user_id === currentUserId && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePin(pin.id);
                        }}
                        className="text-text-muted hover:text-rose-glow text-xs opacity-0 group-hover:opacity-100 transition-opacity ml-1"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
                {/* Date display */}
                {pin.type === 'upcoming' && pin.upcoming_date && (
                  <p className="text-gold-accent text-xs mt-1 flex items-center gap-1">
                    <span>✈️</span> {formatDate(pin.upcoming_date)}
                  </p>
                )}
                {pin.type === 'past' && (pin.visited_start || pin.visited_end) && (
                  <p className="text-rose-glow text-xs mt-1 flex items-center gap-1">
                    <span>📅</span>
                    {pin.visited_start && pin.visited_end
                      ? `${formatDate(pin.visited_start)} – ${formatDate(pin.visited_end)}`
                      : formatDate(pin.visited_start || pin.visited_end)}
                  </p>
                )}
                {pin.description && (
                  <p className="text-text-muted text-xs mt-1 line-clamp-2">{pin.description}</p>
                )}
                {pin.tags.length > 0 && (
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {pin.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-bg-dark text-text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop vertical tab */}
      <button
        onClick={() => setOpen(!open)}
        className={`hidden sm:flex h-full w-8 bg-bg-sidebar/80 backdrop-blur-md border-l border-text-muted/10 text-text-muted hover:text-text-primary hover:bg-bg-sidebar transition-colors items-center justify-center ${open ? 'sm:hidden' : ''}`}
      >
        <span className="text-sm font-medium tracking-wider" style={{ writingMode: 'vertical-rl' }}>
          Our Pins
        </span>
      </button>

      {/* Mobile floating button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="sm:hidden fixed bottom-20 right-4 z-10 w-12 h-12 rounded-full bg-bg-card/80 backdrop-blur-md border border-text-muted/10 text-text-primary shadow-lg flex items-center justify-center pointer-events-auto"
        >
          📋
        </button>
      )}
    </div>
  );
}
