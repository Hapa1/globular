import { useState } from 'react';
import type { Pin, PinType } from '../types';

interface PinListSidebarProps {
  pins: Pin[];
  onPinClick: (pin: Pin) => void;
  onDeletePin: (id: string) => void;
  currentUserId: string;
}

const FILTERS: { label: string; value: PinType | 'all'; color: string }[] = [
  { label: 'All', value: 'all', color: 'bg-text-muted/30' },
  { label: 'Past', value: 'past', color: 'bg-rose-glow' },
  { label: 'Upcoming', value: 'upcoming', color: 'bg-gold-accent' },
  { label: 'Dream', value: 'dream', color: 'bg-dream-purple' },
];

const TYPE_DOT: Record<PinType, string> = {
  past: 'bg-rose-glow',
  upcoming: 'bg-gold-accent',
  dream: 'bg-dream-purple',
};

export default function PinListSidebar({
  pins,
  onPinClick,
  onDeletePin,
  currentUserId,
}: PinListSidebarProps) {
  const [open, setOpen] = useState(true);
  const [filter, setFilter] = useState<PinType | 'all'>('all');

  const filtered = filter === 'all' ? pins : pins.filter((p) => p.type === filter);

  return (
    <div className="fixed right-0 top-0 h-full z-10 flex flex-row-reverse">
      <div
        className={`h-full w-80 bg-bg-sidebar/80 backdrop-blur-md border-l border-text-muted/10 overflow-y-auto transition-transform ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-5">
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
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${TYPE_DOT[pin.type]}`}
                    />
                    <span className="text-sm font-medium truncate">{pin.name}</span>
                  </div>
                  {pin.user_id === currentUserId && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePin(pin.id);
                      }}
                      className="text-text-muted hover:text-rose-glow text-xs opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0"
                    >
                      ✕
                    </button>
                  )}
                </div>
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

      <button
        onClick={() => setOpen(!open)}
        className="self-start mt-4 bg-bg-card/80 backdrop-blur-md border border-text-muted/10 rounded-l-lg px-2 py-3 text-text-muted hover:text-text-primary transition-colors"
      >
        {open ? '\u2192' : '\u2190'}
      </button>
    </div>
  );
}
