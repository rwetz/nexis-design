// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Nexis                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

/**
 * The command palette's matcher: subsequence matching with bonuses for the
 * things people actually type — word starts ("gc" → "Git: Commit"),
 * consecutive runs, and an early first hit. Returns 0 for no match, and the
 * matched indices so the palette can highlight them.
 *
 * cmdk ships its own scorer; this one replaces it so ranking is the same in
 * every app and testable without a DOM.
 */
export type FuzzyMatch = { score: number; indices: number[] };

const NO_MATCH: FuzzyMatch = { score: 0, indices: [] };

function isBoundary(text: string, i: number): boolean {
  if (i === 0) return true;
  const prev = text[i - 1];
  const cur = text[i];
  return (
    prev === " " || prev === "-" || prev === "_" || prev === "/" || prev === ":" || prev === "." ||
    (prev === prev.toLowerCase() && cur !== cur.toLowerCase())
  );
}

export function fuzzyMatch(query: string, text: string): FuzzyMatch {
  const q = query.trim().toLowerCase();
  if (q === "") return { score: 1, indices: [] };
  const t = text.toLowerCase();

  // Greedy forward pass that prefers word boundaries: for each query char,
  // take the next boundary occurrence if one exists before the next plain
  // occurrence would force us past it; otherwise the next occurrence.
  const indices: number[] = [];
  let from = 0;
  for (const ch of q) {
    let hit = -1;
    let boundaryHit = -1;
    for (let i = from; i < t.length; i++) {
      if (t[i] !== ch) continue;
      if (hit === -1) hit = i;
      if (isBoundary(text, i)) {
        boundaryHit = i;
        break;
      }
    }
    // Only jump ahead to a boundary when the plain hit is not itself adjacent
    // to the previous match — a consecutive run beats a later word start.
    const prev = indices[indices.length - 1];
    const pick =
      boundaryHit !== -1 && !(hit !== -1 && prev !== undefined && hit === prev + 1)
        ? boundaryHit
        : hit;
    if (pick === -1) return NO_MATCH;
    indices.push(pick);
    from = pick + 1;
  }

  const scored = { score: scoreOf(text, t, q, indices), indices };
  // A word that starts with the whole query ("top" → "Go to Topics") beats
  // the greedy pass's letters spread over several words.
  for (let i = t.indexOf(q); i !== -1; i = t.indexOf(q, i + 1)) {
    if (i === 0 || !isBoundary(text, i)) continue;
    const run = Array.from(q, (_, k) => i + k);
    const score = scoreOf(text, t, q, run) + 4;
    if (score > scored.score) return { score, indices: run };
    break;
  }
  return scored;
}

function scoreOf(text: string, t: string, q: string, indices: readonly number[]): number {
  let score = 0;
  for (let k = 0; k < indices.length; k++) {
    const i = indices[k];
    score += 1;
    if (isBoundary(text, i)) score += 3;
    if (k > 0 && i === indices[k - 1] + 1) score += 2;
  }
  score += Math.max(0, 4 - indices[0]) * 0.5; // early start
  score -= (t.length - q.length) * 0.01; // prefer shorter labels on ties
  if (t.startsWith(q)) score += 4;
  return Math.max(score, 0.001);
}

/** Sort `items` by match against `query`, dropping non-matches. Stable. */
export function fuzzyFilter<T>(items: readonly T[], query: string, text: (item: T) => string): T[] {
  return items
    .map((item, i) => ({ item, i, m: fuzzyMatch(query, text(item)) }))
    .filter((x) => x.m.score > 0)
    .sort((a, b) => b.m.score - a.m.score || a.i - b.i)
    .map((x) => x.item);
}

export type RankedItem<T> = { item: T; index: number; score: number; indices: number[] };

/**
 * Ranks items for a palette or a spotlight: by label, or by a keyword at
 * four fifths of its score, best first (stable). The groups keep their order
 * of first appearance in the ranked list, so the best match's group is on
 * top. `indices` are the matched letters of the label, empty when a keyword
 * matched better. An empty query keeps every item in its own order.
 */
export function rankItems<T extends { label: string; group?: string; keywords?: readonly string[] }>(
  items: readonly T[],
  query: string,
): [string, RankedItem<T>[]][] {
  const ranked = items
    .map((item, index) => {
      const label = fuzzyMatch(query, item.label);
      const keyword = Math.max(0, ...(item.keywords ?? []).map((k) => fuzzyMatch(query, k).score * 0.8));
      return { item, index, score: Math.max(label.score, keyword), indices: label.score >= keyword ? label.indices : [] };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const groups = new Map<string, RankedItem<T>[]>();
  for (const r of ranked) {
    const group = r.item.group ?? "";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(r);
  }
  return [...groups.entries()];
}
