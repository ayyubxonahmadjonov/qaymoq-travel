// Resize and convert photos to WebP in the browser before upload.
// Chrome/Firefox/Edge encode WebP natively; Safari (iPhone) does not, so we lazy-load a
// small WebAssembly encoder there. JPEG is the last-resort fallback.

export interface Processed {
  blob: Blob;
  ext: 'webp' | 'jpg';
  width: number;
  height: number;
}

let nativeWebp: boolean | null = null;

function toBlob(canvas: HTMLCanvasElement, type: string, q: number): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob(res, type, q));
}

async function supportsNativeWebp() {
  if (nativeWebp !== null) return nativeWebp;
  const c = document.createElement('canvas');
  c.width = c.height = 2;
  const b = await toBlob(c, 'image/webp', 0.8);
  nativeWebp = !!b && b.type === 'image/webp';
  return nativeWebp;
}

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } catch {
    // Fallback (older Safari / unusual formats): let <img> decode it.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}

export async function processImage(file: Blob, opts: { max?: number; quality?: number; square?: boolean } = {}): Promise<Processed> {
  const max = opts.max ?? 1600;
  const quality = opts.quality ?? 0.82;
  const src = await decode(file);
  const sw = 'naturalWidth' in src ? src.naturalWidth : src.width;
  const sh = 'naturalHeight' in src ? src.naturalHeight : src.height;
  if (!sw || !sh) throw new Error("Rasmni o'qib bo'lmadi. Boshqa rasm tanlang (JPG, PNG yoki WEBP).");

  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (opts.square) {
    const s = Math.min(sw, sh);
    sx = (sw - s) / 2;
    sy = (sh - s) / 2;
    cw = ch = s;
  }
  const scale = Math.min(1, max / Math.max(cw, ch));
  const w = Math.max(1, Math.round(cw * scale));
  const h = Math.max(1, Math.round(ch * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.fillStyle = '#F2F0EA';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src as CanvasImageSource, sx, sy, cw, ch, 0, 0, w, h);
  if ('close' in src) src.close();

  if (await supportsNativeWebp()) {
    const b = await toBlob(canvas, 'image/webp', quality);
    if (b && b.type === 'image/webp') return { blob: b, ext: 'webp', width: w, height: h };
  }
  try {
    const { encode } = await import('@jsquash/webp');
    const data = ctx.getImageData(0, 0, w, h);
    const buf = await encode(data, { quality: Math.round(quality * 100) });
    return { blob: new Blob([buf], { type: 'image/webp' }), ext: 'webp', width: w, height: h };
  } catch (err) {
    console.warn('WebP encoder unavailable, using JPEG', err);
  }
  const jpg = await toBlob(canvas, 'image/jpeg', 0.86);
  if (!jpg) throw new Error("Rasmni tayyorlab bo'lmadi.");
  return { blob: jpg, ext: 'jpg', width: w, height: h };
}
