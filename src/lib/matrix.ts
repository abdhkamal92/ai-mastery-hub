/** Weighted decision matrix maths. Scores 1-5, weights 0-5. */
export function weightedTotals(scores: number[][], weights: number[]): number[] {
  const wsum = weights.reduce((a, b) => a + b, 0) || 1;
  return scores.map((row) => row.reduce((a, s, j) => a + s * weights[j], 0) / wsum);
}

/** For each criterion: the smallest weight change (±) that changes the winner, or null if none within 0..5. */
export function flipPoints(scores: number[][], weights: number[]): (number | null)[] {
  const winner = argmax(weightedTotals(scores, weights));
  return weights.map((w, j) => {
    for (let d = 1; d <= 5; d++) {
      for (const sign of [1, -1]) {
        const nw = w + sign * d;
        if (nw < 0 || nw > 5) continue;
        const ws = weights.slice();
        ws[j] = nw;
        if (argmax(weightedTotals(scores, ws)) !== winner) return sign * d;
      }
    }
    return null;
  });
}

export function argmax(xs: number[]): number {
  return xs.reduce((best, x, i) => (x > xs[best] ? i : best), 0);
}
