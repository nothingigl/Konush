const HAS_LATIN = /[A-Za-zÇçĞğİıÖöŞşÜü]/;
const HAS_CYRILLIC = /[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/;

/**
 * Removes cross-script parenthetical translation hints from exercise option labels.
 *
 * Examples:
 * - "чай (çay)" -> "чай"
 * - "вечером (İyi akşamlar)" -> "вечером"
 * - "воду (Water)" -> "воду"
 * - "inek (корова)" -> "inek"
 * - "school (школа)" -> "school"
 * - "плавал (от swim)" -> "плавал"
 *
 * Preserves same-script Russian grammatical/meaning clarifications:
 * - "Простите (чтобы обратиться)! Извините!" -> unchanged
 * - "тётя (сестра матери)" -> unchanged
 * - "Я сегодня очень устал(а)." -> unchanged
 */
export function stripTranslationHint(text: string): string {
  const outside = text.replace(/\([^)]*\)/g, '').trim();
  if (!outside) return text;

  const outHasLatin = HAS_LATIN.test(outside);
  const outHasCyrillic = HAS_CYRILLIC.test(outside);

  const cleaned = text.replace(/\s*\(([^)]+)\)/g, (full, inside: string) => {
    const inHasLatin = HAS_LATIN.test(inside);
    const inHasCyrillic = HAS_CYRILLIC.test(inside);

    // Russian option with target-language word/translation in parentheses
    if (outHasCyrillic && !outHasLatin && inHasLatin) {
      return '';
    }
    // Target-language option with Russian translation in parentheses
    if (outHasLatin && !outHasCyrillic && inHasCyrillic && !inHasLatin) {
      return '';
    }
    return full;
  });

  const normalized = cleaned
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();

  return normalized || text;
}

/**
 * Cleans an array of option labels, falling back to the original label for any
 * entry where stripping a hint would introduce a duplicate option.
 */
export function cleanOptionLabels(options: readonly string[]): string[] {
  const stripped = options.map(stripTranslationHint);
  const counts = new Map<string, number>();

  for (const label of stripped) {
    const key = label.toLocaleLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return stripped.map((label, idx) =>
    (counts.get(label.toLocaleLowerCase()) ?? 0) > 1 ? options[idx]! : label,
  );
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(initialSeed: number): () => number {
  let a = initialSeed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns a deterministic Fisher-Yates permutation of [0, 1, ..., length - 1]
 * derived from `seed`, keeping SSR and client hydration identical.
 */
export function createSeededOrder(length: number, seed: string): number[] {
  const indices = Array.from({ length }, (_, idx) => idx);
  if (length <= 1) return indices;

  const rand = mulberry32(hashSeed(seed));
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = indices[i]!;
    indices[i] = indices[j]!;
    indices[j] = tmp;
  }
  return indices;
}

/**
 * Returns a deterministic derangement relative to `referenceOrder` so that
 * for every row `i`, `result[i] !== referenceOrder[i]` (when length >= 2).
 * Used for `match_pairs` so matching items never appear on the same row.
 */
export function createDerangedOrder(referenceOrder: readonly number[], seed: string): number[] {
  const length = referenceOrder.length;
  const order = createSeededOrder(length, seed).map((idx) => referenceOrder[idx]!);
  if (length <= 1) return order;

  for (let i = 0; i < length; i++) {
    if (order[i] === referenceOrder[i]) {
      const swapWith = i < length - 1 ? i + 1 : 0;
      const tmp = order[i]!;
      order[i] = order[swapWith]!;
      order[swapWith] = tmp;
    }
  }
  return order;
}
