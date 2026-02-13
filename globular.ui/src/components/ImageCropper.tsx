import { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import { getCroppedImg, type CropArea } from '../lib/imageUtils';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedBlob: Blob, previewUrl: string) => void;
  onCancel: () => void;
}

export default function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropChange = useCallback((location: { x: number; y: number }) => {
    setCrop(location);
  }, []);

  const onZoomChange = useCallback((newZoom: number) => {
    setZoom(newZoom);
  }, []);

  const onCropAreaComplete = useCallback((_: Area, croppedAreaPx: Area) => {
    setCroppedAreaPixels(croppedAreaPx);
  }, []);

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;

    setIsProcessing(true);
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const previewUrl = URL.createObjectURL(croppedBlob);
      onCropComplete(croppedBlob, previewUrl);
    } catch (error) {
      console.error('Crop failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-bg-card rounded-xl overflow-hidden w-[90vw] max-w-md">
        {/* Header */}
        <div className="p-4 border-b border-text-muted/10">
          <h3 className="font-display text-lg text-text-primary">Crop Image</h3>
          <p className="text-text-muted text-xs mt-1">Drag to reposition, scroll to zoom</p>
        </div>

        {/* Cropper area */}
        <div className="relative h-72 bg-bg-dark">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={onCropChange}
            onZoomChange={onZoomChange}
            onCropComplete={onCropAreaComplete}
            cropShape="rect"
            showGrid={true}
          />
        </div>

        {/* Zoom slider */}
        <div className="px-4 py-3 border-t border-text-muted/10">
          <label className="flex items-center gap-3">
            <span className="text-text-muted text-xs">Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 h-1 bg-bg-dark rounded-lg appearance-none cursor-pointer accent-rose-glow"
            />
          </label>
        </div>

        {/* Actions */}
        <div className="flex gap-2 p-4 border-t border-text-muted/10">
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="flex-1 py-2 rounded-lg text-sm text-text-muted hover:text-text-primary bg-bg-dark hover:bg-bg-dark/80 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isProcessing || !croppedAreaPixels}
            className="flex-1 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-rose-glow to-gold-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isProcessing ? 'Processing...' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
