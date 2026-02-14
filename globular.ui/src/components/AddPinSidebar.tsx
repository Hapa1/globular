import { useState, useEffect, useRef } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import type { Pin, PinType } from '../types';
import ImageCropper from './ImageCropper';
import { uploadPinImage } from '../lib/imageUtils';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const TYPE_OPTIONS: { value: PinType; emoji: string; label: string; color: string }[] = [
  { value: 'past', emoji: '\uD83D\uDCCD', label: 'Been there', color: 'border-rose-glow bg-rose-glow/10' },
  { value: 'upcoming', emoji: '\u2708\uFE0F', label: 'Upcoming', color: 'border-gold-accent bg-gold-accent/10' },
  { value: 'dream', emoji: '\u2728', label: 'Dream', color: 'border-dream-purple bg-dream-purple/10' },
  { value: 'idea', emoji: '\uD83D\uDCA1', label: 'Idea', color: 'border-green-500 bg-green-500/10' },
];

const EMOJI_OPTIONS = [
  '❤️', '✨', '⭐', '✈️', '🏖️', '🏔️', '🌴', '🌊', '🏕️', '🎪',
  '🎭', '🎵', '🍕', '🍜', '🍷', '☕', '🏛️', '🏰', '⛩️', '🕌',
  '🗼', '🗽', '🎢', '🚗', '🚂', '⛵', '🎿', '🏄', '🧗', '🚴',
  '📸', '🌅', '🌄', '🌃', '💑', '👨‍👩‍👧‍👦', '🎒', '💎', '🌸', '🍁',
];

const PRESET_TAGS = [
  '✈️ Travel', '🎪 Festival', '🥾 Hiking', '🏕️ Camping', '😌 Relaxing', '🏖️ Beach',
  '🏙️ City', '🏔️ Mountains', '🧗 Adventure', '🍜 Food', '🏛️ Culture', '🌿 Nature',
  '💑 Romantic', '👨‍👩‍👧‍👦 Family', '🎒 Solo', '📸 Photography', '🏰 History', '🎨 Art',
  '🌃 Nightlife', '🛍️ Shopping', '📍 Local', '💎 Hidden Gem', '✨ Bucket List', '🚗 Road Trip',
  '🎵 Music', '⛷️ Ski', '🏄 Surfing', '🍷 Wine', '☕ Coffee', '🎾 Sports',
  '🧘 Wellness', '🐾 Wildlife', '🌅 Sunset', '🎄 Holiday', '🏡 Airbnb', '🚢 Cruise',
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
  const [type, setType] = useState<PinType>('upcoming');
  const [emoji, setEmoji] = useState<string>('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [description, setDescription] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Date fields - using Date objects
  const [upcomingDate, setUpcomingDate] = useState<Date | null>(null);
  const [visitedStartDate, setVisitedStartDate] = useState<Date | null>(null);
  const [visitedEndDate, setVisitedEndDate] = useState<Date | null>(null);

  // Image upload state
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [cropperImage, setCropperImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setType('upcoming');
    setEmoji('');
    setShowEmojiPicker(false);
    setDescription('');
    setSelectedTags([]);
    setUpcomingDate(null);
    setVisitedStartDate(null);
    setVisitedEndDate(null);
    setImageBlob(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
  };

  // Helper to format Date to string (YYYY-MM-DD)
  const formatDateToString = (date: Date | null): string | undefined => {
    if (!date) return undefined;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lat || !lng) return;
    setIsSubmitting(true);

    // Generate a temporary ID for image upload path
    const tempPinId = crypto.randomUUID();
    let imageUrl: string | undefined;

    // Upload image if present
    if (imageBlob) {
      try {
        imageUrl = await uploadPinImage(userId, tempPinId, imageBlob);
      } catch (error) {
        console.error('Image upload failed:', error);
        // Continue without image
      }
    }

    // Build date values
    const upcomingDateStr = type === 'upcoming' ? formatDateToString(upcomingDate) : undefined;
    const visitedStartStr = type === 'past' ? formatDateToString(visitedStartDate) : undefined;
    const visitedEndStr = type === 'past' ? formatDateToString(visitedEndDate) : undefined;

    const { error } = await onAddPin({
      name: name.trim(),
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      type,
      emoji: emoji || undefined,
      description: description.trim(),
      user_id: userId,
      tags: selectedTags,
      image_url: imageUrl,
      upcoming_date: upcomingDateStr,
      visited_start: visitedStartStr,
      visited_end: visitedEndStr,
    });

    if (!error) resetForm();
    setIsSubmitting(false);
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Create object URL for cropper
    const objectUrl = URL.createObjectURL(file);
    setCropperImage(objectUrl);

    // Reset input so same file can be selected again
    e.target.value = '';
  };

  const handleCropComplete = (croppedBlob: Blob, previewUrl: string) => {
    // Clean up old preview URL
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    // Clean up cropper image URL
    if (cropperImage) {
      URL.revokeObjectURL(cropperImage);
    }

    setImageBlob(croppedBlob);
    setImagePreview(previewUrl);
    setCropperImage(null);
  };

  const handleCropCancel = () => {
    if (cropperImage) {
      URL.revokeObjectURL(cropperImage);
    }
    setCropperImage(null);
  };

  const handleRemoveImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageBlob(null);
    setImagePreview(null);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const hasCoords = lat !== '' && lng !== '';

  const inputClass =
    'w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2 text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-rose-glow/50';

  return (
    <div className={`fixed z-20 ${open ? '' : 'pointer-events-none'}
      inset-x-0 bottom-0 sm:inset-auto sm:left-0 sm:top-0 sm:h-full sm:flex`}>
      {/* Mobile overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 sm:hidden"
          onClick={() => handleClose()}
        />
      )}
      <div
        className={`relative bg-bg-sidebar/95 backdrop-blur-md border-t sm:border-t-0 sm:border-r border-text-muted/10 overflow-y-auto transition-transform duration-300 pointer-events-auto
          max-h-[75vh] sm:max-h-none sm:h-full w-full sm:w-80 rounded-t-2xl sm:rounded-none
          ${open ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:-translate-x-full'}`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center py-2 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-text-muted/30" />
        </div>
        <div className="p-4 sm:p-5 pb-8 sm:pb-36">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-text-primary">Add a Pin</h2>
            <button
              type="button"
              onClick={handleClose}
              className="sm:hidden w-8 h-8 flex items-center justify-center rounded-full bg-text-muted/10 text-text-muted hover:text-text-primary transition-colors"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          {!hasCoords && (
            <p className="text-text-muted text-sm mb-4">
              Click anywhere on the globe to pick a location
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
              <div className="grid grid-cols-4 gap-1.5">
                {TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => { setType(opt.value); setEmoji(''); }}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-lg border-2 transition-all cursor-pointer ${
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
              {/* Emoji customization */}
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="mt-2 flex items-center gap-2 text-xs text-text-muted hover:text-text-primary transition-colors"
              >
                <span className="text-base">{emoji || TYPE_OPTIONS.find(o => o.value === type)?.emoji}</span>
                <span>{emoji ? 'Change emoji' : 'Customize emoji'}</span>
                {emoji && (
                  <span
                    onClick={(e) => { e.stopPropagation(); setEmoji(''); setShowEmojiPicker(false); }}
                    className="ml-auto text-text-muted/50 hover:text-text-muted text-xs"
                  >
                    Reset
                  </span>
                )}
              </button>
              {showEmojiPicker && (
                <div className="mt-2 p-2 bg-bg-dark rounded-lg border border-text-muted/20 grid grid-cols-8 gap-1">
                  {EMOJI_OPTIONS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => { setEmoji(e); setShowEmojiPicker(false); }}
                      className={`text-lg p-1 rounded hover:bg-bg-card transition-colors ${emoji === e ? 'bg-bg-card ring-1 ring-rose-glow' : ''}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Date picker for upcoming */}
            {type === 'upcoming' && (
              <div className="bg-gold-accent/5 border border-gold-accent/20 rounded-lg p-3">
                <label className="block text-text-muted text-xs mb-2">When are you going?</label>
                <DatePicker
                  selected={upcomingDate}
                  onChange={(date: Date | null) => setUpcomingDate(date)}
                  dateFormat="MMMM d, yyyy"
                  minDate={new Date()}
                  placeholderText="Select date"
                  className={inputClass}
                  calendarClassName="dark-datepicker"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                />
              </div>
            )}

            {/* Date picker for past (visited range) */}
            {type === 'past' && (
              <div className="bg-rose-glow/5 border border-rose-glow/20 rounded-lg p-3 space-y-3">
                <div>
                  <label className="block text-text-muted text-xs mb-2">When did you visit?</label>
                  <DatePicker
                    selected={visitedStartDate}
                    onChange={(date: Date | null) => setVisitedStartDate(date)}
                    selectsStart
                    startDate={visitedStartDate}
                    endDate={visitedEndDate}
                    maxDate={new Date()}
                    dateFormat="MMMM d, yyyy"
                    placeholderText="Start date"
                    className={inputClass}
                    calendarClassName="dark-datepicker"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                  />
                </div>
                <div>
                  <label className="block text-text-muted text-xs mb-2">End date (optional)</label>
                  <DatePicker
                    selected={visitedEndDate}
                    onChange={(date: Date | null) => setVisitedEndDate(date)}
                    selectsEnd
                    startDate={visitedStartDate}
                    endDate={visitedEndDate}
                    minDate={visitedStartDate || undefined}
                    maxDate={new Date()}
                    dateFormat="MMMM d, yyyy"
                    placeholderText="End date"
                    className={inputClass}
                    calendarClassName="dark-datepicker"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                  />
                </div>
              </div>
            )}

            {/* Tag picker */}
            <div>
              <label className="block text-text-muted text-xs mb-2">Tags</label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_TAGS.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setSelectedTags(prev =>
                          isSelected
                            ? prev.filter(t => t !== tag)
                            : [...prev, tag]
                        );
                      }}
                      className={`text-xs px-2 py-1 rounded-full transition-colors ${
                        isSelected
                          ? 'bg-rose-glow/20 text-rose-glow border border-rose-glow/50'
                          : 'bg-bg-dark text-text-muted border border-text-muted/20 hover:border-text-muted/40'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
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

            {/* Image upload */}
            <div>
              <label className="block text-text-muted text-xs mb-1">Photo (optional)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full aspect-square object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white text-xs hover:bg-black/80 transition-colors"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-4 rounded-lg border-2 border-dashed border-text-muted/30 text-text-muted hover:border-text-muted/50 hover:text-text-primary transition-colors flex flex-col items-center gap-1"
                >
                  <span className="text-2xl">📷</span>
                  <span className="text-xs">Add a photo</span>
                </button>
              )}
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
        className={`hidden sm:block self-start mt-4 bg-bg-card/80 backdrop-blur-md border border-text-muted/10 rounded-r-lg px-2 py-3 text-text-muted hover:text-text-primary transition-all ${!open ? 'opacity-0 pointer-events-none' : ''}`}
      >
        {open ? '\u2190' : '\u2192'}
      </button>

      {/* Image cropper modal */}
      {cropperImage && (
        <ImageCropper
          imageSrc={cropperImage}
          onCropComplete={handleCropComplete}
          onCancel={handleCropCancel}
        />
      )}
    </div>
  );
}
