import { supabase } from './supabase';

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Creates a cropped image blob from a source image and crop area
 */
export async function getCroppedImg(
  imageSrc: string,
  cropArea: CropArea,
  outputSize = 800
): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not get canvas context');
  }

  // Set output size (square)
  canvas.width = outputSize;
  canvas.height = outputSize;

  // Draw cropped image
  ctx.drawImage(
    image,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    outputSize,
    outputSize
  );

  // Convert to blob
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas toBlob failed'));
        }
      },
      'image/jpeg',
      0.85
    );
  });
}

/**
 * Loads an image from a URL
 */
function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.crossOrigin = 'anonymous';
    image.src = url;
  });
}

/**
 * Uploads an image blob to Supabase Storage
 * Returns the public URL of the uploaded image
 */
export async function uploadPinImage(
  userId: string,
  pinId: string,
  blob: Blob
): Promise<string> {
  const fileName = `${userId}/${pinId}/image.jpg`;

  const { error } = await supabase.storage
    .from('pin-images')
    .upload(fileName, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data } = supabase.storage
    .from('pin-images')
    .getPublicUrl(fileName);

  return data.publicUrl;
}

/**
 * Deletes a pin's image from Supabase Storage
 */
export async function deletePinImage(
  userId: string,
  pinId: string
): Promise<void> {
  const fileName = `${userId}/${pinId}/image.jpg`;

  await supabase.storage
    .from('pin-images')
    .remove([fileName]);
}
