/**
 * Minimal Gemini API client (REST, v1beta). Runs in the browser with the user's own free-tier key.
 * Note: on Google's unpaid tier, submitted content may be used to improve Google products.
 */
const BASE = 'https://generativelanguage.googleapis.com/v1beta';

export class GeminiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

async function call<T>(path: string, key: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  if (!key) throw new GeminiError('Add a Gemini API key in Settings first.');
  const res = await fetch(`${BASE}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      if (j.error?.message) msg = j.error.message;
    } catch {
      /* ignore */
    }
    if (res.status === 429) msg = 'Free-tier rate limit reached. Wait a minute and try again. ' + msg;
    throw new GeminiError(msg, res.status);
  }
  return (await res.json()) as T;
}

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
  /** Short text shown in the chat instead of a long prepared prompt (not sent). */
  label?: string;
}

export async function generate(
  key: string,
  model: string,
  turns: ChatTurn[],
  opts: { system?: string; temperature?: number; signal?: AbortSignal } = {},
): Promise<string> {
  const body = {
    contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
    ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
    generationConfig: { temperature: opts.temperature ?? 0.4 },
  };
  type R = { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[] };
  const r = await call<R>(`models/${model}:generateContent`, key, body, opts.signal);
  const text = r.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) throw new GeminiError(`Empty response (finish reason: ${r.candidates?.[0]?.finishReason ?? 'unknown'})`);
  return text;
}

/**
 * Stream a reply (server-sent events). Calls onText with the text so far after every chunk and returns the full text.
 * Falls back to one non-streamed call if the browser cannot read the stream.
 */
export async function generateStream(
  key: string,
  model: string,
  turns: ChatTurn[],
  onText: (soFar: string) => void,
  opts: { system?: string; temperature?: number; signal?: AbortSignal } = {},
): Promise<string> {
  if (!key) throw new GeminiError('Add a Gemini API key in Settings first.');
  const body = {
    contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
    ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
    generationConfig: { temperature: opts.temperature ?? 0.4 },
  };
  const res = await fetch(`${BASE}/models/${model}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
    signal: opts.signal,
  });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      if (j.error?.message) msg = j.error.message;
    } catch {
      /* ignore */
    }
    if (res.status === 429) msg = 'Free-tier rate limit reached. Wait a minute and try again. ' + msg;
    throw new GeminiError(msg, res.status);
  }
  if (!res.body) {
    const t = await generate(key, model, turns, opts);
    onText(t);
    return t;
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const events = buf.split(/\r?\n\r?\n/);
    buf = events.pop() ?? '';
    for (const ev of events) text += parseSseText(ev);
    onText(text);
  }
  if (buf.trim()) text += parseSseText(buf);
  onText(text);
  if (!text) throw new GeminiError('Empty response.');
  return text;
}

/** Text from one SSE event of streamGenerateContent. */
export function parseSseText(event: string): string {
  let out = '';
  for (const line of event.split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue;
    try {
      const j = JSON.parse(line.slice(5).trim()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      out += j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    } catch {
      /* partial or keep-alive line */
    }
  }
  return out;
}

export async function embedBatch(key: string, model: string, texts: string[], dims = 768): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 50) {
    const slice = texts.slice(i, i + 50);
    type R = { embeddings: { values: number[] }[] };
    const r = await call<R>(`models/${model}:batchEmbedContents`, key, {
      requests: slice.map((t) => ({ model: `models/${model}`, content: { parts: [{ text: t }] }, outputDimensionality: dims })),
    });
    out.push(...r.embeddings.map((e) => e.values));
  }
  return out;
}

export async function listModels(key: string): Promise<string[]> {
  type R = { models: { name: string; supportedGenerationMethods?: string[] }[] };
  const r = await call<R>('models?pageSize=200', key);
  return r.models.map((m) => `${m.name.replace('models/', '')} [${(m.supportedGenerationMethods ?? []).join(', ')}]`);
}
