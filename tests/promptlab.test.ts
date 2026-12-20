import { describe, expect, it } from 'vitest';
import { addVersion, checkOutput, detectLang, diffLines, lintPrompt, lintPromptAny, normalizeArabic, toEvalCsv } from '../src/lib/prompt';

const AR_PROMPT = `أنت مهندس تصميم تناظري خبير.
لخّص المستند التالي في جدول من ثلاثة أعمدة، بحد أقصى ١٥٠ كلمة.
مثال: "المشكلة | السبب | الحل".
يجب أن تستخدم معلومات المستند فقط، وإذا لم تكن متأكدًا قل ذلك.
<document>...</document>`;

describe('Arabic-aware prompt scoring', () => {
  it('normalises spelling variants', () => {
    expect(normalizeArabic('أإآ ى ة مُتأكّد')).toBe('ااا ي ه متاكد');
  });
  it('detects language', () => {
    expect(detectLang('Review this document')).toBe('en');
    expect(detectLang(AR_PROMPT)).toBe('ar');
    expect(detectLang('راجع this design review document please carefully')).toBe('mixed');
  });
  it('scores an Arabic prompt on all seven checks', () => {
    expect(lintPrompt(AR_PROMPT).filter((r) => r.ok).length).toBeLessThan(4);
    expect(lintPromptAny(AR_PROMPT).filter((r) => r.ok).map((r) => r.id)).toEqual(['role', 'task', 'context', 'format', 'examples', 'criteria', 'uncertainty']);
  });
  it('does not credit Arabic words inside other words', () => {
    const r = lintPromptAny('الانتاج مهم جدا');
    expect(r.find((x) => x.id === 'role')!.ok).toBe(false);
  });
  it('leaves English scoring unchanged', () => {
    const p = 'You are a reviewer. List the issues in a table. Only use the document.';
    expect(lintPromptAny(p)).toEqual(lintPrompt(p));
  });
});

describe('versions, diffs and test cases', () => {
  it('skips a version identical to the newest', () => {
    const v = { id: '1', at: 1, label: 'v1', tpl: 'a', score: 1 };
    const l = addVersion([], v);
    expect(addVersion(l, { ...v, id: '2' })).toHaveLength(1);
    expect(addVersion(l, { ...v, id: '3', tpl: 'b' })[0].id).toBe('3');
  });
  it('diffs lines', () => {
    expect(diffLines('a\nb\nc', 'a\nx\nc').map((d) => d.type + d.text)).toEqual(['samea', 'delb', 'addx', 'samec']);
  });
  it('checks outputs deterministically, Arabic included', () => {
    expect(checkOutput('The CTLE peaking is 6 dB', { mustInclude: 'ctle\n6 dB', mustNot: 'as an AI', maxWords: 10 }).pass).toBe(true);
    const r = checkOutput('As an AI, I think', { mustInclude: 'CTLE', mustNot: 'as an ai', maxWords: 3 });
    expect(r.reasons).toHaveLength(3);
    expect(checkOutput('النتيجة مؤكَّدة', { mustInclude: 'مؤكده', mustNot: '', maxWords: 0 }).pass).toBe(true);
  });
  it('builds the eval playground CSV', () => {
    expect(toEvalCsv([{ id: 'x', a: true, b: false }])).toBe('case,a_pass,b_pass\n1,1,0');
  });
});
