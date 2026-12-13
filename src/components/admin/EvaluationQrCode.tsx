import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../../data/api';

const isLoopback = ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(location.hostname);

export function EvaluationQrCode({ code }: { code: string }) {
  const [hosts, setHosts] = useState<string[]>();
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!isLoopback) return;
    let active = true;
    api<string[]>('participant-hosts').then(result => {
      if (active) setHosts(result);
    }).catch(() => {
      if (active) setError('Não foi possível consultar o endereço da rede. Reabra o painel pelo endereço usado pelos participantes.');
    });
    return () => { active = false; };
  }, []);

  const host = isLoopback ? selected || hosts?.[0] : location.hostname;
  const url = new URL(location.pathname, location.origin);
  if (host) url.hostname = host;
  url.searchParams.set('code', code);

  return <section className="space-y-3 text-center" aria-label="Compartilhar avaliação">
    <h2 className="font-semibold">QR Code da avaliação</h2>
    {host ? <>
      <QRCodeSVG value={url.href} title="Link de participação na avaliação" size={180} marginSize={4} fgColor="#1A4B7A" className="mx-auto" />
      <a href={url.href} target="_blank" rel="noreferrer" className="block break-all text-sm text-primary underline">{url.href}</a>
      {hosts && hosts.length > 1 && <label className="block text-sm">Endereço da rede do participante
        <select className="ml-2 rounded-lg border p-1" value={host} onChange={e => setSelected(e.target.value)}>
          {hosts.map(address => <option key={address}>{address}</option>)}
        </select>
      </label>}
    </> : <p className="text-sm" role="status">{error || (hosts ? 'Abra o painel pelo endereço da rede para compartilhar a avaliação.' : 'Carregando link de participação…')}</p>}
  </section>;
}
