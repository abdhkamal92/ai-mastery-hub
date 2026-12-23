import { moduleNo } from '../content/academy';
import type { Chapter } from '../content/types';
import type { ChatTurn } from './gemini';
import { keywordScore } from './rag';

/** Split a chapter into sections (heading + all its text, equations and code included). */
export function chapterSections(ch: Chapter): { heading: string; text: string }[] {
  const out: { heading: string; text: string }[] = [{ heading: 'Introduction', text: '' }];
  for (const b of ch.blocks) {
    const cur = out[out.length - 1];
    if (b.type === 'h') out.push({ heading: b.text, text: '' });
    else if (b.type === 'p' || b.type === 'callout') cur.text += b.text + '\n';
    else if (b.type === 'list') cur.text += b.items.map((i) => `- ${i}`).join('\n') + '\n';
    else if (b.type === 'example') cur.text += `${b.title}: ${b.steps.join(' ')}\n`;
    else if (b.type === 'eq') cur.text += `Equation: ${b.tex}${b.caption ? ` (${b.caption})` : ''}\n`;
    else if (b.type === 'code') cur.text += `Code (${b.lang}):\n${b.code}\n`;
  }
  return out.filter((x) => x.text.trim());
}

/**
 * Context for the tutor: chapter header plus the sections most related to the question
 * (keyword-ranked), in reading order, within a character budget.
 */
export function relevantContext(ch: Chapter, question: string, maxChars = 6000): string {
  const head = `Module ${moduleNo(ch.id)}: ${ch.title}\n${ch.summary}\nObjectives: ${ch.objectives.join('; ')}`;
  const secs = chapterSections(ch).map((sec, i) => ({ ...sec, i, score: keywordScore(question, sec.heading + ' ' + sec.text) }));
  const ranked = [...secs].sort((a, b) => b.score - a.score || a.i - b.i);
  const picked: typeof secs = [];
  let used = head.length;
  for (const sec of ranked) {
    const len = sec.heading.length + sec.text.length + 8;
    if (used + len > maxChars) continue;
    picked.push(sec);
    used += len;
  }
  picked.sort((a, b) => a.i - b.i);
  return [head, ...picked.map((p) => `## ${p.heading}\n${p.text.trim()}`)].join('\n\n');
}

/** Plain-text digest of a chapter for the assistant's context, capped so a free-tier call stays cheap. */
export function chapterContext(ch: Chapter, maxChars = 6000): string {
  const parts: string[] = [`Module ${moduleNo(ch.id)}: ${ch.title}`, ch.summary, 'Objectives: ' + ch.objectives.join('; ')];
  for (const b of ch.blocks) {
    if (b.type === 'h') parts.push(`## ${b.text}`);
    else if (b.type === 'p' || b.type === 'callout') parts.push(b.text);
    else if (b.type === 'list') parts.push(b.items.map((i) => `- ${i}`).join('\n'));
    else if (b.type === 'example') parts.push(`${b.title}: ${b.steps.join(' ')}`);
  }
  const text = parts.join('\n');
  return text.length > maxChars ? text.slice(0, maxChars) + '\n[chapter text truncated]' : text;
}

const DOMAIN_HINT: Record<string, string> = {
  'analog-layout': 'analog IC layout (matching, parasitics, LDE, DRC/LVS, layout reviews)',
  semiconductor: 'semiconductor and SerDes design (equalization, jitter budgets, PDK flows, silicon bring-up)',
  'hw-security': 'hardware security research (PUFs, side channels, IoT device identity, threat models)',
  management: 'leading an engineering team (hiring, onboarding, KPIs, reviews, planning)',
};

export interface TutorStyle {
  socratic?: boolean;
  domain?: string;
}

export function systemPrompt(context?: string, style: TutorStyle = {}): string {
  const base0 =
    'You are the tutor inside AI Mastery Hub, a course on designing AI-powered systems (context engineering, RAG, agents, tools, MCP, evals, cost and latency) and on expert use of Claude, ChatGPT, Gemini, NotebookLM, Microsoft 365 Copilot and coding agents. ' +
    'The learner is a senior engineer. Answer directly and concisely, use concrete examples, and say plainly when you are unsure. ' +
    'Platform features, model names and prices change often: flag anything time-sensitive and suggest checking the official docs. Reply in the language the learner writes in.';
  const domain = style.domain && DOMAIN_HINT[style.domain] ? ` When you give examples, draw them from ${DOMAIN_HINT[style.domain]}; never invent proprietary details.` : '';
  const socratic = style.socratic
    ? ' Socratic mode is on: do not give the answer straight away. Ask one short guiding question at a time, build on what the learner says, give a hint after two stuck replies, and confirm the answer once they reach it. If they explicitly ask for the answer, give it.'
    : '';
  const base = base0 + domain + socratic;
  return context ? `${base}\n\nThe learner is currently reading this chapter. Use it as primary context when relevant:\n---\n${context}\n---` : base;
}

/**
 * Keep the most recent turns that fit in `maxChars`. The last turn is always kept, and the
 * result always starts with a user turn, because the Gemini API rejects a history that opens with the model.
 */
export function trimTurns(input: ChatTurn[], maxChars = 12000): ChatTurn[] {
  // Merge back-to-back turns of one role (e.g. questions asked before a key was set): the API wants them alternating.
  const turns: ChatTurn[] = [];
  for (const t of input) {
    const last = turns[turns.length - 1];
    if (last && last.role === t.role) turns[turns.length - 1] = { role: t.role, text: `${last.text}\n\n${t.text}` };
    else turns.push(t);
  }
  if (!turns.length) return [];
  const out: ChatTurn[] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const len = turns[i].text.length;
    if (out.length && used + len > maxChars) break;
    out.unshift(turns[i]);
    used += len;
  }
  while (out.length > 1 && out[0].role !== 'user') out.shift();
  return out;
}

export function suggestions(ch?: Chapter): string[] {
  if (ch) return [`Explain the key idea of "${ch.title}" with an example from my work`, 'Quiz me with 3 hard questions on this chapter', 'What do experts get wrong about this topic?'];
  return ['When should I use an agent instead of a workflow?', 'How do I cut token cost in a long conversation?', 'Plugins vs skills vs MCP: what is the difference?'];
}

export type MdLine = { kind: 'h' | 'li' | 'ol' | 'p' | 'code'; text: string };

/** Tiny line-level Markdown splitter for tutor answers: headings, bullets, numbered items, code fences. */
export function mdLines(text: string): MdLine[] {
  const out: MdLine[] = [];
  let code: string[] | null = null;
  for (const raw of text.split('\n')) {
    if (raw.trim().startsWith('```')) {
      if (code) { out.push({ kind: 'code', text: code.join('\n') }); code = null; } else code = [];
      continue;
    }
    if (code) { code.push(raw); continue; }
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    let m: RegExpExecArray | null;
    if ((m = /^\s*#{1,6}\s+(.*)$/.exec(line))) out.push({ kind: 'h', text: m[1] });
    else if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) out.push({ kind: 'li', text: m[1] });
    else if ((m = /^\s*(\d+[.)]\s+.*)$/.exec(line))) out.push({ kind: 'ol', text: m[1] });
    else out.push({ kind: 'p', text: line });
  }
  if (code) out.push({ kind: 'code', text: code.join('\n') });
  return out;
}
