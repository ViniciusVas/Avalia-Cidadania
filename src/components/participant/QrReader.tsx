import { useEffect, useRef, useState } from 'react';
import { evaluationCodeFromQr, readQrFrame } from '../../data/qr';

const action = 'block rounded-xl border border-border bg-white px-3 py-3 text-center text-sm font-semibold text-primary cursor-pointer focus-within:ring-2';
const wrongCode = 'Este QR Code não contém um código de avaliação.';

export function QrReader({ onRead, onClose }: { onRead: (code: string) => void; onClose: () => void }) {
  const canStream = !!navigator.mediaDevices?.getUserMedia;
  const [camera, setCamera] = useState(canStream);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const fileRequest = useRef(0);
  useEffect(() => () => { fileRequest.current++; }, []);

  useEffect(() => {
    const player = video.current;
    if (!camera || !player) return;
    let closed = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    function stop() {
      closed = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
      if (player) player.srcObject = null;
    }
    function onVisibility() {
      if (document.hidden) { stop(); setCamera(false); }
    }
    document.addEventListener('visibilitychange', onVisibility);
    async function scan() {
      if (!player) return;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
        if (closed) { stream.getTracks().forEach(track => track.stop()); return; }
        player.srcObject = stream;
        await player.play();
        const { default: decoder } = await import('jsqr');
        if (closed) return;
        const canvas = document.createElement('canvas');
        function nextFrame() {
          if (closed || !player) return;
          try {
            if (player.readyState >= 2) {
              const text = readQrFrame(decoder, canvas, player, 800);
              if (text) {
                const code = evaluationCodeFromQr(text);
                if (code) { stop(); onRead(code); return; }
                setError(wrongCode);
              }
            }
            timer = window.setTimeout(nextFrame, 180);
          } catch {
            stop(); setCamera(false); setError('Não foi possível ler a câmera. Tente uma foto.');
          }
        }
        nextFrame();
      } catch (err) {
        if (closed) return;
        stop();
        setCamera(false);
        setError(err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'A câmera não foi autorizada. Você pode tirar uma foto ou escolher uma imagem.'
          : 'Câmera indisponível. Tente novamente ou escolha uma imagem.');
      }
    }
    void scan();
    return () => { stop(); document.removeEventListener('visibilitychange', onVisibility); };
  }, [camera, onRead]);

  async function readFile(file?: File) {
    if (!file) return;
    const request = ++fileRequest.current;
    setCamera(false);
    setReading(true);
    setError('');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Não foi possível abrir a imagem. Tente uma foto em JPEG ou PNG.'));
      });
      img.src = url;
      const [{ default: decoder }] = await Promise.all([import('jsqr'), loaded]);
      if (request !== fileRequest.current) return;
      const text = readQrFrame(decoder, document.createElement('canvas'), img, 1920);
      if (!text) throw new Error('QR Code não encontrado. Inclua o código inteiro em uma foto nítida.');
      const code = evaluationCodeFromQr(text);
      if (!code) throw new Error(wrongCode);
      onRead(code);
    } catch (err) {
      if (request === fileRequest.current) setError((err as Error).message);
    } finally {
      URL.revokeObjectURL(url);
      if (request === fileRequest.current) setReading(false);
    }
  }
  return <section aria-label="Leitor de QR Code" className="space-y-3 rounded-2xl border border-border bg-background p-4">
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-semibold">Ler QR Code</h2>
      <button type="button" onClick={onClose} className="text-sm font-semibold text-primary">Fechar</button>
    </div>
    {camera ? <>
      <video ref={video} muted playsInline autoPlay className="aspect-square w-full rounded-xl bg-black object-contain" aria-label="Imagem da câmera" />
      <p className="text-sm">Enquadre o QR Code da avaliação.</p>
    </> : canStream ? <button type="button" disabled={reading} className={action} onClick={() => { setError(''); setCamera(true); }}>Ativar câmera</button>
      : <p className="text-sm">Tire uma foto do QR Code ou escolha uma imagem da galeria.</p>}
    <div className="grid grid-cols-2 gap-2">
      {(['Tirar foto', 'Escolher imagem'] as const).map((label, index) => <label key={label} className={action}>
        {label}<input type="file" className="sr-only" accept="image/*" capture={index === 0 ? 'environment' : undefined} disabled={reading}
          onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void readFile(file); }} />
      </label>)}
    </div>
    {reading && <p role="status" className="text-sm">Lendo imagem…</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </section>;
}
