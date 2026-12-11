export const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];
/** Downscales a room photo to at most 1600 px and returns a JPEG data URL. */
export async function readPhoto(file: File): Promise<string> {
  if (!photoTypes.includes(file.type)) throw new Error('type');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
