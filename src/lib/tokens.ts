/**
 * Token and cost arithmetic. Token counts here are ESTIMATES (about 4 characters per token
 * for English prose, per OpenAI and Anthropic guidance); real tokenizers differ by model and language.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const byChars = text.length / 4;
  const byWords = words * 1.33;
  return Math.max(1, Math.round((byChars + byWords) / 2));
}

export interface PriceCard {
  label: string;
  inputPerM: number; // USD per million input tokens
  outputPerM: number; // USD per million output tokens
  cachedInputPerM?: number; // USD per million cached-read input tokens
}

export interface Workload {
  requestsPerDay: number;
  inputTokens: number; // per request
  outputTokens: number; // per request
  cachedShare: number; // 0..1 of input tokens served from prompt cache
  batchDiscount: number; // 0..1, e.g. 0.5 for a 50% batch discount
  batchShare: number; // 0..1 of requests sent through batch
}

export function costPerRequest(p: PriceCard, w: Workload): number {
  const cachedRate = p.cachedInputPerM ?? p.inputPerM;
  const input = w.inputTokens * ((1 - w.cachedShare) * p.inputPerM + w.cachedShare * cachedRate);
  const output = w.outputTokens * p.outputPerM;
  const base = (input + output) / 1e6;
  const discount = w.batchShare * w.batchDiscount;
  return base * (1 - discount);
}

export function monthlyCost(p: PriceCard, w: Workload, days = 30): number {
  return costPerRequest(p, w) * w.requestsPerDay * days;
}

/** Simple latency model: time-to-first-token + output tokens / throughput. */
export function latencySeconds(ttftMs: number, outputTokens: number, tokensPerSec: number): number {
  return ttftMs / 1000 + outputTokens / Math.max(1, tokensPerSec);
}

export function fmtUsd(n: number): string {
  if (n === 0) return '$0';
  if (n < 0.01) return `$${n.toFixed(5)}`;
  if (n < 100) return `$${n.toFixed(2)}`;
  return `$${Math.round(n).toLocaleString('en-US')}`;
}
