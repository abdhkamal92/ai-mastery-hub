import { Capacitor } from '@capacitor/core';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { stageById } from '../content/academy';
import CertificateArt, { svgToPng } from '../components/CertificateArt';
import { issueCertificate, verifyCertificate } from '../lib/academy';
import { useCertificates, useExams } from '../lib/useAcademy';
import { useSettings } from '../lib/settings';

export default function CertificatePage() {
  const { stage: sid = '' } = useParams();
  const stage = stageById(sid);
  const [certs, setCerts] = useCertificates();
  const [exams] = useExams();
  const [s, setS] = useSettings();
  const [name, setName] = useState(s.learnerName);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  if (!stage) return <div className="card">Stage not found. <Link className="text-brand-600 underline" to="/learn">Back to the Academy</Link></div>;
  const cert = certs[stage.id];
  const rec = exams[stage.id];

  // Passed but no name yet: ask once, then issue.
  if (!cert) {
    if (!rec?.passedAt) {
      return (
        <div className="card space-y-2">
          <h1 className="text-xl font-bold">Stage {stage.n} certificate</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">Pass the Stage {stage.n} exam to earn this certificate.</p>
          <Link className="btn-primary" to={`/exam/${stage.id}`}>Go to the exam</Link>
        </div>
      );
    }
    return (
      <div className="card mx-auto max-w-md space-y-3">
        <h1 className="text-xl font-bold">Your Stage {stage.n} certificate</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">You passed with {rec.best}%. Enter the name to print on it.</p>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="name" aria-label="Full name" />
        <button className="btn-primary" disabled={name.trim().length < 2} onClick={() => { setS({ learnerName: name.trim() }); setCerts((c) => ({ ...c, [stage.id]: issueCertificate(stage.id, name, rec.best, rec.passedAt!) })); }}>Issue certificate</button>
      </div>
    );
  }

  const save = async () => {
    if (!svg.current) return;
    setBusy(true);
    setMsg('');
    try {
      const png = await svgToPng(svg.current);
      const file = `AI-Academy-Stage-${stage.n}-certificate.png`;
      if (Capacitor.isNativePlatform()) {
        const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
        const w = await Filesystem.writeFile({ path: file, data: png.split(',')[1], directory: Directory.Cache });
        await Share.share({ title: `AI Academy · Stage ${stage.n} certificate`, text: `Certificate ID ${cert.id}`, files: [w.uri], dialogTitle: 'Share or save your certificate' });
      } else {
        const a = document.createElement('a');
        a.href = png;
        a.download = file;
        a.click();
        setMsg('Saved as a PNG image.');
      }
    } catch (e) {
      const m = (e as Error).message;
      if (!/cancel/i.test(m)) setMsg(`Could not save: ${m}`);
    } finally {
      setBusy(false);
    }
  };

  const ok = verifyCertificate(cert);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <nav className="text-xs text-slate-500"><Link to="/learn" className="hover:underline">AI Academy</Link> / Certificates</nav>
          <h1 className="text-2xl font-bold">Stage {stage.n} certificate</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Preparing…' : Capacitor.isNativePlatform() ? 'Share / save' : 'Download PNG'}</button>
          {!Capacitor.isNativePlatform() && <button className="btn-ghost" onClick={() => window.print()}>Print</button>}
        </div>
      </div>
      <div className="cert-print overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-30px_rgba(16,53,184,.6)] ring-1 ring-slate-200 dark:ring-white/10">
        <CertificateArt ref={svg} cert={cert} />
      </div>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <section className="card space-y-1 text-sm">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <span><span className="text-slate-500">Name:</span> <strong>{cert.name}</strong></span>
          <span><span className="text-slate-500">Score:</span> <strong>{cert.score}%</strong></span>
          <span><span className="text-slate-500">Date:</span> <strong>{cert.date}</strong></span>
          <span><span className="text-slate-500">ID:</span> <strong className="font-mono">{cert.id}</strong></span>
          <span className={ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'}>{ok ? '✓ ID matches' : '✗ ID does not match'}</span>
        </div>
        <p className="pt-1 text-xs text-slate-500">This is a record of self-paced study issued on this device. It is not an accredited qualification. The ID is a checksum of the name, stage, score and date: it catches typos and edits, but it is not a cryptographic signature. To change the printed name, edit it in Settings and retake the exam.</p>
      </section>
    </div>
  );
}
