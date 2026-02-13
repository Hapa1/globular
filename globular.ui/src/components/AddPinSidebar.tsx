import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import type { Pin, PinType } from '../types';

const TYPE_OPTIONS: { value: PinType; emoji: string; label: string; color: string }[] = [
  { value: 'past', emoji: '\u2764\uFE0F', label: 'Been there', color: 'border-rose-glow bg-rose-glow/10' },
  { value: 'upcoming', emoji: '\u2708\uFE0F', label: 'Going soon', color: 'border-gold-accent bg-gold-accent/10' },
  { value: 'dream', emoji: '\u2728', label: 'Dream', color: 'border-dream-purple bg-dream-purple/10' },
];

interface AddPinSidebarProps {
  onAddPin: (pin: Omit<Pin, 'id' | 'created_at'>) => Promise<{ error: unknown }>;
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefillCoords: { lat: number; lng: number } | null;
}

export default function AddPinSidebar({ onAddPin, userId, open, onOpenChange, prefillCoords }: AddPinSidebarProps) {
  const [name, setName] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [type, setType] = useState<PinType>('past');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (prefillCoords) {
      setLat(prefillCoords.lat.toFixed(4));
      setLng(prefillCoords.lng.toFixed(4));
    }
  }, [prefillCoords]);

  const resetForm = () => {
    setName('');
    setLat('');
    setLng('');
    setType('past');
    setDescription('');
    setTags('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lat || !lng) return;
    setIsSubmitting(true);

    const tagList = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const { error } = await onAddPin({
      name: name.trim(),
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      type,
      description: description.trim(),
      user_id: userId,
      tags: tagList,
    });

    if (!error) resetForm();
    setIsSubmitting(false);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const hasCoords = lat !== '' && lng !== '';

  const inputClass =
    'w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2 text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-rose-glow/50';

  return (
    <div className="fixed left-0 top-0 h-full z-10 flex">
      <div
        className={`h-full w-80 bg-bg-sidebar/80 backdrop-blur-md border-r border-text-muted/10 overflow-y-auto transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5">
          <h2 className="font-display text-lg mb-4 text-text-primary">Add a Pin</h2>

          {!hasCoords && (
            <p className="text-text-muted text-sm mb-4">
              Click anywhere on the globe to pick a location
            </p>
          )}

          {hasCoords && (
            <p className="text-text-muted text-xs mb-4">
              {lat}, {lng} &mdash; click the globe to change
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-text-muted text-xs mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                placeholder="e.g. Paris"
                required
              />
            </div>

            <div>
              <label className="block text-text-muted text-xs mb-2">Type</label>
              <div className="flex gap-2">
                {TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setType(opt.value)}
                    className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                      type === opt.value
                        ? opt.color
                        : 'border-transparent bg-bg-dark hover:bg-bg-card/50'
                    }`}
                  >
                    <span className="text-xl">{opt.emoji}</span>
                    <span className="text-[10px] text-text-muted">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-text-muted text-xs mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className={inputClass}
                placeholder="romantic, beach, city"
              />
            </div>

            <div>
              <label className="block text-text-muted text-xs mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className={`${inputClass} resize-none`}
                placeholder="What makes this place special?"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !hasCoords}
              className="w-full py-2 rounded-lg font-medium text-sm bg-gradient-to-r from-rose-glow to-gold-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isSubmitting ? 'Adding...' : 'Add Pin'}
            </button>
          </form>
        </div>
      </div>

      <button
        onClick={() => open ? handleClose() : onOpenChange(true)}
        className="self-start mt-4 bg-bg-card/80 backdrop-blur-md border border-text-muted/10 rounded-r-lg px-2 py-3 text-text-muted hover:text-text-primary transition-colors"
      >
        {open ? '\u2190' : '\u2192'}
      </button>
    </div>
  );
}
