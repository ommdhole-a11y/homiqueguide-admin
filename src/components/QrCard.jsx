import { API_BASE } from '../lib/api';

// QR card of a public page. type: "builders", "dealers" or "properties".
export default function QrCard({ type, slug, name, stamp = '', note }) {
  const file = (kind, get) => `${API_BASE}/public/india/${type}/${slug}/qr.${kind}?${get ? 'download=1&' : ''}v=${encodeURIComponent(stamp)}`;
  return (
    <div className="text-center">
      <img src={file('png')} width="1240" height="1754" alt={`QR card of ${name}`} className="mx-auto h-auto w-full max-w-[280px] rounded-lg border border-slate-200" />
      <p className="mt-4 text-sm text-muted">{note}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3"><a className="btn-primary" href={file('png', true)}>Download image</a><a className="btn-secondary" href={file('pdf', true)}>Download PDF to print</a></div>
    </div>
  );
}
