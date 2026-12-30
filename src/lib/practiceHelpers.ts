export function normalizeGermanText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[.,!?;:„“"‚‘'()[\]{}—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function foldGermanUmlauts(input: string): string {
  return input
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue');
}

export function evaluateBotReply(
  userInput: string,
  expectedPatterns: string[],
): { matched: boolean; matchedPattern?: string } {
  const normInput = normalizeGermanText(userInput);
  if (!normInput) return { matched: false };

  const foldedInput = foldGermanUmlauts(normInput);

  for (const pattern of expectedPatterns) {
    const normPattern = normalizeGermanText(pattern);
    if (!normPattern) continue;
    const foldedPattern = foldGermanUmlauts(normPattern);
    if (normInput.includes(normPattern) || foldedInput.includes(foldedPattern)) {
      return { matched: true, matchedPattern: pattern };
    }
  }

  return { matched: false };
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const curr = [i];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[n];
}

export function calculateSpeechSimilarity(
  spoken: string,
  target: string,
): { score: number; verdict: 'excellent' | 'good' | 'try-again' } {
  const normSpoken = foldGermanUmlauts(normalizeGermanText(spoken));
  const normTarget = foldGermanUmlauts(normalizeGermanText(target));

  if (!normSpoken || !normTarget) {
    return { score: 0, verdict: 'try-again' };
  }
  if (normSpoken === normTarget) {
    return { score: 100, verdict: 'excellent' };
  }

  const maxLen = Math.max(normSpoken.length, normTarget.length);
  const charScore = Math.max(
    0,
    (1 - levenshteinDistance(normSpoken, normTarget) / maxLen) * 100,
  );

  const targetWords = new Set(normTarget.split(' ').filter(Boolean));
  const spokenWords = new Set(normSpoken.split(' ').filter(Boolean));
  let overlap = 0;
  for (const w of spokenWords) {
    if (targetWords.has(w)) overlap += 1;
  }
  const wordScore = targetWords.size > 0 ? (overlap / targetWords.size) * 100 : 0;

  const score = Math.round(charScore * 0.55 + wordScore * 0.45);
  const verdict = score >= 80 ? 'excellent' : score >= 55 ? 'good' : 'try-again';
  return { score, verdict };
}
