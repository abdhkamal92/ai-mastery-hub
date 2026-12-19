/** Gradient descent on one weight (the crash-course capacitance example) and LoRA sizing. */
export interface Step { step: number; w: number; loss: number; grad: number }

/** Fit C = w·L by mean squared error with plain gradient descent. */
export function gdSteps(eta: number, n: number, L = [10, 20, 30], C = [2, 4, 6], w0 = 0): Step[] {
  const m = L.length;
  const out: Step[] = [];
  let w = w0;
  for (let k = 0; k <= n; k++) {
    let loss = 0;
    let grad = 0;
    for (let i = 0; i < m; i++) {
      const e = w * L[i] - C[i];
      loss += e * e;
      grad += 2 * e * L[i];
    }
    loss /= m;
    grad /= m;
    out.push({ step: k, w, loss, grad });
    w = w - eta * grad;
    if (!Number.isFinite(w) || Math.abs(w) > 1e6) break;
  }
  return out;
}

/** Loss curvature for C = w·L under MSE: 2·mean(L²). Training diverges when eta > 2 / curvature. */
export function curvature(L = [10, 20, 30]): number {
  return (2 * L.reduce((a, x) => a + x * x, 0)) / L.length;
}

/** LoRA trains B (d×r) and A (r×k) per adapted matrix instead of the d×k matrix itself. */
export function loraParams(d: number, k: number, r: number, matrices = 1): { full: number; lora: number; pct: number } {
  const full = d * k * matrices;
  const lora = r * (d + k) * matrices;
  return { full, lora, pct: full ? (lora / full) * 100 : 0 };
}

/** Memory for the weights alone: parameters × bits / 8, in GB (1e9 bytes). KV cache and activations come on top. */
export function weightMemoryGB(params: number, bits: number): number {
  return (params * bits) / 8 / 1e9;
}
