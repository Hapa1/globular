import { useState, useRef, useEffect } from 'react';
import type { ChangeEvent } from 'react';
import type { Pin, PinType } from '../types';
import ImageCropper from './ImageCropper';
import { uploadPinImage } from '../lib/imageUtils';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

interface PinDetailSidebarProps {
  pin: Pin | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onUpdate?: (id: string, updates: Partial<Omit<Pin, 'id' | 'created_at' | 'user_id'>>) => Promise<{ error: unknown }>;
  canEdit?: boolean;
  userId?: string;
}

const TYPE_OPTIONS: { value: PinType; emoji: string; label: string; color: string }[] = [
  { value: 'past', emoji: '📍', label: 'Been there', color: 'border-rose-glow bg-rose-glow/10' },
  { value: 'upcoming', emoji: '✈️', label: 'Upcoming', color: 'border-gold-accent bg-gold-accent/10' },
  { value: 'dream', emoji: '✨', label: 'Dream', color: 'border-dream-purple bg-dream-purple/10' },
  { value: 'idea', emoji: '💡', label: 'Idea', color: 'border-green-500 bg-green-500/10' },
];

const TYPE_LABELS: Record<string, { label: string; emoji: string; color: string }> = {
  past: { label: 'Been there', emoji: '📍', color: 'bg-rose-glow' },
  upcoming: { label: 'Upcoming', emoji: '✈️', color: 'bg-gold-accent' },
  dream: { label: 'Dream', emoji: '✨', color: 'bg-dream-purple' },
  idea: { label: 'Idea', emoji: '💡', color: 'bg-green-500' },
  custom: { label: 'Custom', emoji: '⭐', color: 'bg-text-primary' },
};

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

// Helper to parse date string (YYYY-MM-DD) into Date object
function parseStringToDate(dateStr: string | undefined): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length < 2) return null;
  const year = parseInt(parts[0]);
  const month = parseInt(parts[1]) - 1; // JS months are 0-indexed
  const day = parts[2] ? parseInt(parts[2]) : 1;
  return new Date(year, month, day);
}

// Helper to format Date to YYYY-MM-DD string
function formatDateToString(date: Date | null): string | undefined {
  if (!date) return undefined;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function PinDetailSidebar({ pin, onClose, onDelete, onUpdate, canEdit, userId }: PinDetailSidebarProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const prevPinIdRef = useRef<string | null>(null);
  
  // Edit form state
  const [name, setName] = useState(pin?.name ?? '');
  const [type, setType] = useState<PinType>(pin?.type ?? 'past');
  const [emoji, setEmoji] = useState(pin?.emoji ?? '');
  const [description, setDescription] = useState(pin?.description ?? '');
  const [selectedTags, setSelectedTags] = useState<string[]>(pin?.tags ?? []);
  const [imageUrl, setImageUrl] = useState<string | undefined>(pin?.image_url);

  // Date state as Date objects
  const [upcomingDate, setUpcomingDate] = useState<Date | null>(parseStringToDate(pin?.upcoming_date));
  const [visitedStartDate, setVisitedStartDate] = useState<Date | null>(parseStringToDate(pin?.visited_start));
  const [visitedEndDate, setVisitedEndDate] = useState<Date | null>(parseStringToDate(pin?.visited_end));
  
  // Image upload state
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [cropperImage, setCropperImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset form state when pin changes (synchronously before render)
  if (pin?.id !== prevPinIdRef.current) {
    prevPinIdRef.current = pin?.id ?? null;
    // These will be picked up in the next render cycle
  }

  // Sync state when pin changes
  useEffect(() => {
    if (pin) {
      setName(pin.name);
      setType(pin.type);
      setEmoji(pin.emoji ?? '');
      setDescription(pin.description);
      setSelectedTags(pin.tags);
      setImageUrl(pin.image_url);
      setUpcomingDate(parseStringToDate(pin.upcoming_date));
      setVisitedStartDate(parseStringToDate(pin.visited_start));
      setVisitedEndDate(parseStringToDate(pin.visited_end));
    }
    setIsEditing(false);
    setShowEmojiPicker(false);
    setImageBlob(null);
    setImagePreview(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin?.id]);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCropperImage(objectUrl);
    e.target.value = '';
  };

  const handleCropComplete = (croppedBlob: Blob, previewUrl: string) => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    if (cropperImage) URL.revokeObjectURL(cropperImage);
    setImageBlob(croppedBlob);
    setImagePreview(previewUrl);
    setCropperImage(null);
  };

  const handleCropCancel = () => {
    if (cropperImage) URL.revokeObjectURL(cropperImage);
    setCropperImage(null);
  };

  const handleRemoveImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageBlob(null);
    setImagePreview(null);
    setImageUrl(undefined);
  };

  const handleSave = async () => {
    if (!pin || !onUpdate || !userId) return;
    setIsSaving(true);

    let newImageUrl = imageUrl;

    // Upload new image if present
    if (imageBlob) {
      try {
        newImageUrl = await uploadPinImage(userId, pin.id, imageBlob);
      } catch (error) {
        console.error('Image upload failed:', error);
      }
    }

    // Build date values from Date objects
    const upcomingDateStr = type === 'upcoming' ? formatDateToString(upcomingDate) : undefined;
    const visitedStartStr = type === 'past' ? formatDateToString(visitedStartDate) : undefined;
    const visitedEndStr = type === 'past' ? formatDateToString(visitedEndDate) : undefined;

    await onUpdate(pin.id, {
      name: name.trim(),
      type,
      emoji: emoji || undefined,
      description: description.trim(),
      tags: selectedTags,
      image_url: newImageUrl,
      upcoming_date: upcomingDateStr,
      visited_start: visitedStartStr,
      visited_end: visitedEndStr,
    });

    setIsSaving(false);
    setIsEditing(false);
    setImageBlob(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
  };

  const handleCancel = () => {
    if (pin) {
      setName(pin.name);
      setType(pin.type);
      setEmoji(pin.emoji || '');
      setDescription(pin.description);
      setSelectedTags(pin.tags);
      setImageUrl(pin.image_url);
      // Reset dates
      setUpcomingDate(parseStringToDate(pin.upcoming_date));
      setVisitedStartDate(parseStringToDate(pin.visited_start));
      setVisitedEndDate(parseStringToDate(pin.visited_end));
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageBlob(null);
    setImagePreview(null);
    setIsEditing(false);
    setShowEmojiPicker(false);
  };

  const typeInfo = pin ? TYPE_LABELS[pin.type] : null;
  const displayEmoji = pin?.emoji || typeInfo?.emoji;
  const currentImageSrc = imagePreview || imageUrl;

  const inputClass =
    'w-full bg-bg-dark border border-text-muted/20 rounded-lg px-3 py-2 text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-rose-glow/50';

  return (
    <div
      className={`fixed z-30 transition-transform duration-300
        inset-x-0 bottom-0 sm:inset-auto sm:left-0 sm:top-0 sm:h-full
        ${pin ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:-translate-x-full pointer-events-none'}`}
    >
      {/* Mobile overlay backdrop */}
      {pin && (
        <div
          className="fixed inset-0 bg-black/40 sm:hidden -z-10"
          onClick={onClose}
        />
      )}
      <div className="max-h-[85vh] sm:max-h-none sm:h-full w-full sm:w-96 sm:max-w-[90vw] bg-bg-sidebar/95 backdrop-blur-md sm:border-r border-t sm:border-t-0 border-text-muted/10 overflow-y-auto shadow-2xl shadow-black/50 pointer-events-auto rounded-t-2xl sm:rounded-none">
        {/* Mobile drag handle */}
        <div className="flex justify-center py-2 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-text-muted/30" />
        </div>
        {pin && (
          <>
            {/* Header image */}
            <div className="relative">
              {currentImageSrc ? (
                <>
                  <img
                    src={currentImageSrc}
                    alt={pin.name}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  {isEditing && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-colors flex items-center justify-center"
                    >
                      🗑️
                    </button>
                  )}
                </>
              ) : isEditing ? (
                <div className="w-full aspect-[4/3] bg-bg-card flex items-center justify-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center gap-2 text-text-muted hover:text-text-primary transition-colors"
                  >
                    <span className="text-4xl">📷</span>
                    <span className="text-sm">Add a photo</span>
                  </button>
                </div>
              ) : (
                <div className="h-16 bg-bg-card" />
              )}
              <button
                onClick={onClose}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-colors flex items-center justify-center"
              >
                ×
              </button>
              {isEditing && currentImageSrc && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-white text-xs hover:bg-black/70 transition-colors"
                  >
                    Change photo
                  </button>
                </>
              )}
            </div>

            {/* Content */}
            <div className="p-5">
              {isEditing ? (
                /* Edit mode */
                <div className="space-y-4">
                  <div>
                    <label className="block text-text-muted text-xs mb-1">Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-text-muted text-xs mb-2">Type</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {TYPE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => { setType(opt.value); setEmoji(''); }}
                          className={`flex flex-col items-center gap-1 py-2 rounded-lg border-2 transition-all cursor-pointer ${
                            type === opt.value && type !== 'custom'
                              ? opt.color
                              : 'border-transparent bg-bg-dark hover:bg-bg-card/50'
                          }`}
                        >
                          <span className="text-lg">{opt.emoji}</span>
                          <span className="text-[9px] text-text-muted">{opt.label}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className={`flex flex-col items-center gap-1 py-2 rounded-lg border-2 transition-all cursor-pointer ${
                          type === 'custom'
                            ? 'border-text-primary bg-text-primary/10'
                            : 'border-transparent bg-bg-dark hover:bg-bg-card/50'
                        }`}
                      >
                        <span className="text-lg">{emoji || '➕'}</span>
                        <span className="text-[9px] text-text-muted">Custom</span>
                      </button>
                    </div>
                    {showEmojiPicker && (
                      <div className="mt-2 p-2 bg-bg-dark rounded-lg border border-text-muted/20 grid grid-cols-8 gap-1">
                        {EMOJI_OPTIONS.map((e) => (
                          <button
                            key={e}
                            type="button"
                            onClick={() => { setEmoji(e); setType('custom'); setShowEmojiPicker(false); }}
                            className={`text-lg p-1 rounded hover:bg-bg-card transition-colors ${emoji === e ? 'bg-bg-card ring-1 ring-rose-glow' : ''}`}
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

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
                                isSelected ? prev.filter(t => t !== tag) : [...prev, tag]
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
                    />
                  </div>

                  {/* Date picker for Upcoming type */}
                  {type === 'upcoming' && (
                    <div>
                      <label className="block text-text-muted text-xs mb-1">When are you going?</label>
                      <DatePicker
                        selected={upcomingDate}
                        onChange={(date: Date | null) => setUpcomingDate(date)}
                        dateFormat="MMMM d, yyyy"
                        placeholderText="Select date"
                        className={inputClass}
                        calendarClassName="dark-datepicker"
                        showMonthDropdown
                        showYearDropdown
                        dropdownMode="select"
                      />
                    </div>
                  )}

                  {/* Date pickers for Past type */}
                  {type === 'past' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-text-muted text-xs mb-1">When did you visit? (Start)</label>
                        <DatePicker
                          selected={visitedStartDate}
                          onChange={(date: Date | null) => setVisitedStartDate(date)}
                          dateFormat="MMMM d, yyyy"
                          placeholderText="Select start date"
                          className={inputClass}
                          calendarClassName="dark-datepicker"
                          showMonthDropdown
                          showYearDropdown
                          dropdownMode="select"
                          selectsStart
                          startDate={visitedStartDate}
                          endDate={visitedEndDate}
                        />
                      </div>
                      <div>
                        <label className="block text-text-muted text-xs mb-1">End date (optional)</label>
                        <DatePicker
                          selected={visitedEndDate}
                          onChange={(date: Date | null) => setVisitedEndDate(date)}
                          dateFormat="MMMM d, yyyy"
                          placeholderText="Select end date"
                          className={inputClass}
                          calendarClassName="dark-datepicker"
                          showMonthDropdown
                          showYearDropdown
                          dropdownMode="select"
                          selectsEnd
                          startDate={visitedStartDate}
                          endDate={visitedEndDate}
                          minDate={visitedStartDate ?? undefined}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="flex-1 py-2.5 rounded-lg text-sm font-medium border border-text-muted/30 text-text-muted hover:bg-bg-card transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-gradient-to-r from-rose-glow to-gold-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {isSaving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                /* View mode */
                <>
                  <h2 className="font-display text-2xl text-text-primary">{pin.name}</h2>

                  {typeInfo && (
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium text-white ${typeInfo.color}`}>
                        {displayEmoji} {typeInfo.label}
                      </span>
                    </div>
                  )}

                  {pin.description && (
                    <p className="text-text-muted text-sm mt-4 leading-relaxed">{pin.description}</p>
                  )}

                  <div className="mt-4 p-3 bg-bg-dark rounded-lg">
                    <div className="flex items-center gap-2 text-text-muted text-sm">
                      <span className="text-lg">📍</span>
                      <span>{pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}</span>
                    </div>
                  </div>

                  {pin.tags.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-text-muted text-xs uppercase tracking-wider mb-2">Tags</h4>
                      <div className="flex gap-2 flex-wrap">
                        {pin.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-xs px-2.5 py-1 rounded-full bg-bg-dark text-text-muted"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {canEdit && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="mt-6 w-full py-2.5 rounded-lg text-sm font-medium bg-bg-dark border border-text-muted/30 text-text-primary hover:bg-bg-card transition-colors"
                    >
                      Edit Pin
                    </button>
                  )}

                  {canEdit && onDelete && (
                    <button
                      onClick={() => {
                        onDelete(pin.id);
                        onClose();
                      }}
                      className="mt-2 w-full py-2.5 rounded-lg text-sm font-medium text-rose-glow border border-rose-glow/30 hover:bg-rose-glow/10 transition-colors"
                    >
                      Delete Pin
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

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
