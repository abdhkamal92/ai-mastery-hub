import { describe, expect, it } from 'vitest';
import { certificateId, issueCertificate, parseCertificateId, verifyCertificate } from '../src/lib/academy';

describe('certificates', () => {
  const c = issueCertificate('applied', '  Abdallah   Kamal ', 93, '2026-12-23');
  it('formats the ID with stage, date and checksum', () => {
    expect(c.id).toMatch(/^AMH-A-20261223-[0-9A-Z]{6}$/);
    expect(c.name).toBe('Abdallah Kamal');
    expect(parseCertificateId(c.id)).toEqual({ stage: 'applied', date: '2026-12-23' });
  });
  it('is deterministic and ignores spacing and letter case in the name', () => {
    expect(certificateId('applied', 'abdallah kamal', 93, '2026-12-23')).toBe(c.id);
  });
  it('verifies a genuine certificate and rejects edits', () => {
    expect(verifyCertificate(c)).toBe(true);
    expect(verifyCertificate({ ...c, score: 99 })).toBe(false);
    expect(verifyCertificate({ ...c, name: 'Someone Else' })).toBe(false);
    expect(verifyCertificate({ ...c, stage: 'leadership' })).toBe(false);
    expect(verifyCertificate({ ...c, id: c.id.slice(0, -1) + (c.id.endsWith('A') ? 'B' : 'A') })).toBe(false);
  });
  it('gives each stage its own code', () => {
    expect(issueCertificate('foundations', 'A', 80, '2026-01-02').id.startsWith('AMH-F-20260102-')).toBe(true);
    expect(issueCertificate('leadership', 'A', 80, '2026-01-02').id.startsWith('AMH-L-20260102-')).toBe(true);
  });
});
