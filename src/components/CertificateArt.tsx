import { forwardRef } from 'react';
import { chapterById } from '../content';
import { moduleNo, stageById } from '../content/academy';
import type { Certificate } from '../lib/academy';

export const CERT_W = 1123;
export const CERT_H = 794;

const fmtDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const FONT = "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The certificate as one self-contained SVG (A4 landscape), so it renders the same on screen, in PNG and in print. */
const CertificateArt = forwardRef<SVGSVGElement, { cert: Certificate }>(function CertificateArt({ cert }, ref) {
  const stage = stageById(cert.stage)!;
  const mods = stage.modules.map((m) => `M${moduleNo(m)} ${chapterById(m)?.title ?? m}`);
  const half = Math.ceil(mods.length / 2);
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${CERT_W} ${CERT_H}`} width={CERT_W} height={CERT_H} className="h-auto w-full" role="img" aria-label={`Certificate of completion, Stage ${stage.n}: ${stage.name}, awarded to ${cert.name}`} fontFamily={FONT}>
      <defs>
        <linearGradient id="cg-band" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#000208" />
          <stop offset="0.45" stopColor="#06123d" />
          <stop offset="0.8" stopColor="#1035b8" />
          <stop offset="1" stopColor="#2f8cff" />
        </linearGradient>
        <linearGradient id="cg-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width={CERT_W} height={CERT_H} fill="#ffffff" />
      <rect x="18" y="18" width={CERT_W - 36} height={CERT_H - 36} fill="none" stroke="#0b2a7a" strokeWidth="2" />
      <rect x="28" y="28" width={CERT_W - 56} height={CERT_H - 56} fill="none" stroke="#bfdbfe" strokeWidth="1" />
      {/* Header band */}
      <path d={`M28 28 H${CERT_W - 28} V170 C ${CERT_W * 0.7} 210, ${CERT_W * 0.3} 140, 28 190 Z`} fill="url(#cg-band)" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={620 + ((i * 97) % 460)} cy={50 + ((i * 41) % 110)} r={2 + (i % 3)} fill="#a5f3fc" opacity={0.55} />
      ))}
      <g transform="translate(70 62)">
        <rect width="54" height="54" rx="14" fill="#ffffff" opacity="0.12" />
        <path d="M27 9 L31 23 L45 27 L31 31 L27 45 L23 31 L9 27 L23 23 Z" fill="#7dd3fc" />
      </g>
      <text x="140" y="86" fill="#ffffff" fontSize="26" fontWeight="800" letterSpacing="0.5">AI Mastery Hub</text>
      <text x="140" y="112" fill="#bfdbfe" fontSize="15" fontWeight="600" letterSpacing="2">AI ACADEMY · SELF-PACED PROGRAM</text>

      <text x={CERT_W / 2} y="268" textAnchor="middle" fill="#0b2a7a" fontSize="40" fontWeight="800" letterSpacing="3">CERTIFICATE OF COMPLETION</text>
      <rect x={CERT_W / 2 - 90} y="286" width="180" height="4" rx="2" fill="url(#cg-gold)" />
      <text x={CERT_W / 2} y="336" textAnchor="middle" fill="#475569" fontSize="18">This records that</text>
      <text x={CERT_W / 2} y="398" textAnchor="middle" fill="#020617" fontSize="46" fontWeight="800">{cert.name}</text>
      <line x1={CERT_W / 2 - 260} y1="416" x2={CERT_W / 2 + 260} y2="416" stroke="#cbd5e1" strokeWidth="1.5" />
      <text x={CERT_W / 2} y="456" textAnchor="middle" fill="#334155" fontSize="18">completed Stage {stage.n} of the AI Academy,</text>
      <text x={CERT_W / 2} y="496" textAnchor="middle" fill="#1035b8" fontSize="28" fontWeight="800">{stage.name}</text>
      <text x={CERT_W / 2} y="532" textAnchor="middle" fill="#334155" fontSize="18">and passed the stage exam with a score of <tspan fontWeight="800" fill="#020617">{cert.score}%</tspan>.</text>

      {/* Modules */}
      <text x="90" y="584" fill="#64748b" fontSize="12" fontWeight="700" letterSpacing="1.5">MODULES COVERED</text>
      {mods.map((m, i) => (
        <text key={m} x={i < half ? 90 : 560} y={606 + (i % half) * 19} fill="#334155" fontSize="13">{m.length > 58 ? m.slice(0, 57) + '…' : m}</text>
      ))}

      {/* Footer */}
      <line x1="90" y1="700" x2={CERT_W - 90} y2="700" stroke="#e2e8f0" strokeWidth="1" />
      <text x="90" y="726" fill="#64748b" fontSize="12" fontWeight="700" letterSpacing="1.5">DATE</text>
      <text x="90" y="746" fill="#020617" fontSize="15" fontWeight="600">{fmtDate(cert.date)}</text>
      <text x="330" y="726" fill="#64748b" fontSize="12" fontWeight="700" letterSpacing="1.5">CERTIFICATE ID</text>
      <text x="330" y="746" fill="#020617" fontSize="15" fontWeight="700" fontFamily="ui-monospace, Menlo, Consolas, monospace">{cert.id}</text>
      <text x={CERT_W - 90} y="726" textAnchor="end" fill="#64748b" fontSize="11">Self-paced learning record issued by the AI Mastery Hub app.</text>
      <text x={CERT_W - 90} y="742" textAnchor="end" fill="#64748b" fontSize="11">Not an accredited qualification. Check the ID in the app:</text>
      <text x={CERT_W - 90} y="758" textAnchor="end" fill="#64748b" fontSize="11">AI Academy → Verify a certificate.</text>
    </svg>
  );
});

export default CertificateArt;

/** Render the SVG to a PNG data URL at 2× for sharing and printing. */
export async function svgToPng(svg: SVGSVGElement, scale = 2): Promise<string> {
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('Could not render the certificate'));
      img.src = url;
    });
    const c = document.createElement('canvas');
    c.width = CERT_W * scale;
    c.height = CERT_H * scale;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
