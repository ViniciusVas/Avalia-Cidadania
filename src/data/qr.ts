import type jsQR from 'jsqr';

export function evaluationCodeFromQr(text: string) {
  let code = text.trim();
  if (/^https?:\/\//i.test(code)) {
    try { code = new URL(code).searchParams.get('code')?.trim() ?? ''; }
    catch { return null; }
  }
  if (code.length > 64 || !/^(?:[a-z0-9]{6}|[a-z0-9]+(?:-[a-z0-9]+)+)$/i.test(code)) return null;
  return code.toUpperCase();
}

export function readQrFrame(decoder: typeof jsQR, canvas: HTMLCanvasElement, source: HTMLVideoElement | HTMLImageElement, maxEdge: number) {
  const width = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const height = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!width || !height) return null;
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Não foi possível ler a imagem neste navegador.');
  context.drawImage(source, 0, 0, w, h);
  const pixels = context.getImageData(0, 0, w, h);
  return decoder(pixels.data, w, h)?.data ?? null;
}
