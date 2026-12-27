// How many mistakes lie between two words: a letter too many, a letter missing, a wrong letter, or two neighbours that changed places
// (Damerau-Levenshtein, the variant in which a pair is not edited twice). More than "most" is not counted further: most + 1.
export function mistakes(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let beforeLast: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, column) => column);
  for (let row = 1; row <= a.length; row++) {
    const current = [row];
    for (let column = 1; column <= b.length; column++) {
      const same = a[row - 1] === b[column - 1];
      let cost = Math.min(last[column]! + 1, current[column - 1]! + 1, last[column - 1]! + (same ? 0 : 1));
      if (row > 1 && column > 1 && a[row - 1] === b[column - 2] && a[row - 2] === b[column - 1]) cost = Math.min(cost, beforeLast[column - 2]! + 1);
      current.push(cost);
    }
    if (Math.min(...current) > most) return most + 1;
    beforeLast = last;
    last = current;
  }
  return last[b.length]!;
}

// How many mistakes a word of this length may have. Nearly every word of 3 letters is one letter away from another real word.
export const mostMistakes = (length: number) => (length < 4 ? 0 : length < 7 ? 1 : 2);

export type Near = { word: string; sure: boolean };

// The word of the list that was most likely meant, or null. Both sides are already in the one Latin form of normalize().
// Not sure = only worth a question: "parda" (a curtain) is one mistake away from Prada.
export function nearest(typed: string, words: Iterable<string>): Near | null {
  const most = mostMistakes(typed.length);
  if (most === 0) return null;
  let best: { word: string; score: number } | null = null;
  for (const word of words) {
    // A list word that is itself very short would fit too many texts.
    if (word.length < 4) continue;
    const sameStart = word[0] === typed[0];
    // People rarely miss the first letter, and in a word of 4 letters it is a quarter of all we know.
    if (!sameStart && (typed.length === 4 || most === 2)) continue;
    const count = mistakes(typed, word, most);
    if (count === 0 || count > most) continue;
    const score = 1 - count / Math.max(typed.length, word.length) - (sameStart ? 0 : 0.05);
    if (!best || score > best.score) best = { word, score };
  }
  return best && { word: best.word, sure: typed.length >= 6 && best.score >= 0.75 };
}
