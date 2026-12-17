import { foldTurkishDiacritics, normalizeText } from '@/lib/content/normalize';
import type { CourseId } from '@/lib/content/schema';

export const MIN_RECORDING_DURATION_MS = 500;
export const VOICE_RMS_THRESHOLD = 0.02;
export const MIN_ACTIVE_VOICE_MS = 120;
export const PASS_MATCH_RATIO = 0.75;

export interface SpokenWordResult {
  display: string;
  matched: boolean;
}

export interface SpeakingEvaluation {
  bestTranscript: string;
  matchedWords: number;
  totalWords: number;
  matchRatio: number;
  passed: boolean;
  words: SpokenWordResult[];
}

export interface AudioActivityMetrics {
  durationMs: number;
  activeVoiceMs: number;
  peakRms: number;
}

export interface AudioActivityValidation {
  valid: boolean;
  reasonRu: string | null;
}

const DIGIT_WORDS_TR: Record<string, string> = {
  '0': 'sifir',
  '1': 'bir',
  '2': 'iki',
  '3': 'uc',
  '4': 'dort',
  '5': 'bes',
  '6': 'alti',
  '7': 'yedi',
  '8': 'sekiz',
  '9': 'dokuz',
  '10': 'on',
  '11': 'on bir',
  '12': 'on iki',
  '13': 'on uc',
  '14': 'on dort',
  '15': 'on bes',
  '16': 'on alti',
  '17': 'on yedi',
  '18': 'on sekiz',
  '19': 'on dokuz',
  '20': 'yirmi',
};

const DIGIT_WORDS_EN: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '13': 'thirteen',
  '14': 'fourteen',
  '15': 'fifteen',
  '16': 'sixteen',
  '17': 'seventeen',
  '18': 'eighteen',
  '19': 'nineteen',
  '20': 'twenty',
};

const EN_CONTRACTIONS: Record<string, string> = {
  im: 'i am',
  youre: 'you are',
  hes: 'he is',
  shes: 'she is',
  its: 'it is',
  were: 'we are',
  theyre: 'they are',
  ive: 'i have',
  youve: 'you have',
  weve: 'we have',
  theyve: 'they have',
  dont: 'do not',
  doesnt: 'does not',
  didnt: 'did not',
  cant: 'cannot',
  wont: 'will not',
  isnt: 'is not',
  arent: 'are not',
  wasnt: 'was not',
  werent: 'were not',
  lets: 'let us',
  thats: 'that is',
  whats: 'what is',
  wheres: 'where is',
  whos: 'who is',
  ill: 'i will',
  youll: 'you will',
  id: 'i would',
};

/**
 * Computes Root Mean Square (RMS) loudness in [0, 1] from Web Audio AnalyserNode samples.
 */
export function computeRms(samples: Float32Array | Uint8Array): number {
  if (samples.length === 0) return 0;

  let sumSquares = 0;
  if (samples instanceof Float32Array) {
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i]!;
      sumSquares += v * v;
    }
  } else {
    for (let i = 0; i < samples.length; i++) {
      const v = (samples[i]! - 128) / 128;
      sumSquares += v * v;
    }
  }

  return Math.sqrt(sumSquares / samples.length);
}

/**
 * Rejects ultra-short taps (< 500 ms) or silent recordings (no voiced frames above RMS threshold).
 */
export function validateAudioActivity(
  metrics: AudioActivityMetrics,
  uiLang: 'ru' | 'kk' = 'ru',
): AudioActivityValidation {
  if (
    metrics.durationMs < MIN_RECORDING_DURATION_MS ||
    metrics.activeVoiceMs < MIN_ACTIVE_VOICE_MS ||
    metrics.peakRms <= VOICE_RMS_THRESHOLD
  ) {
    return {
      valid: false,
      reasonRu:
        uiLang === 'kk'
          ? 'Дауыс естілмейді, тағы бір рет айтып көріңіз'
          : 'Не слышно голоса, попробуй ещё раз',
    };
  }

  return { valid: true, reasonRu: null };
}

/**
 * Normalizes a single word or phrase for spoken comparison:
 * lowercase (locale-aware), strip punctuation, fold diacritics,
 * normalize digits to spoken words, and expand English contractions.
 */
export function normalizeForSpeech(text: string, course: CourseId): string {
  // Strip apostrophes inside words before normalizeText so "I'm" -> "im" -> "i am"
  const preClean = course === 'en' ? text.replace(/['’]/g, '') : text;
  const base = normalizeText(preClean, course);
  if (!base) return '';

  const folded =
    course === 'tr'
      ? foldTurkishDiacritics(base)
      : base.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const digitMap = course === 'tr' ? DIGIT_WORDS_TR : DIGIT_WORDS_EN;

  return folded
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((token) => {
      if (digitMap[token]) {
        return digitMap[token]!.split(' ');
      }
      if (course === 'en' && EN_CONTRACTIONS[token]) {
        return EN_CONTRACTIONS[token]!.split(' ');
      }
      return [token];
    })
    .join(' ');
}

/**
 * Standard Levenshtein edit distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]!;
  }

  return prev[b.length]!;
}

/**
 * Produces a coarse phonetic skeleton for longer words:
 * collapses doubled letters ("tesekkurler" -> "tesekurler") and silent Turkish "g"
 * between vowels ("degil" -> "deil", "soguk" -> "souk").
 */
function phoneticSkeleton(word: string): string {
  return word.replace(/(.)\1+/g, '$1').replace(/([aeiou])g([aeiou])/g, '$1$2');
}

/**
 * Determines whether a spoken word matches an expected normalized word,
 * allowing small Levenshtein & phonetic tolerance for speech-recognizer inaccuracies
 * while keeping short 2-3 letter words strict.
 */
export function wordsMatch(expectedNorm: string, spokenNorm: string): boolean {
  if (!expectedNorm || !spokenNorm) return false;
  if (expectedNorm === spokenNorm) return true;

  const maxLen = Math.max(expectedNorm.length, spokenNorm.length);
  if (maxLen <= 3) {
    return false;
  }

  if (phoneticSkeleton(expectedNorm) === phoneticSkeleton(spokenNorm)) {
    return true;
  }

  const maxAllowedDistance = maxLen <= 6 ? 1 : maxLen <= 10 ? 2 : 3;
  return levenshteinDistance(expectedNorm, spokenNorm) <= maxAllowedDistance;
}

interface TargetToken {
  display: string;
  norm: string;
}

function tokenizeTargetText(targetText: string, course: CourseId): TargetToken[] {
  const rawParts = targetText
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  const tokens: TargetToken[] = [];
  for (const part of rawParts) {
    const norm = normalizeForSpeech(part, course);
    if (!norm) continue;
    const subNorms = norm.split(/\s+/).filter(Boolean);
    if (subNorms.length === 1) {
      tokens.push({ display: part, norm: subNorms[0]! });
    } else if (
      part.includes('-') ||
      part.includes('/') ||
      part.includes('—') ||
      part.includes('–')
    ) {
      const subDisplays = part.split(/[-/—–]+/).filter(Boolean);
      for (let i = 0; i < subNorms.length; i++) {
        tokens.push({
          display: subDisplays[i] ?? subNorms[i]!,
          norm: subNorms[i]!,
        });
      }
    } else {
      // Contractions like "I'm" -> keep single display token "I'm" with expanded normalized words
      tokens.push({ display: part, norm });
    }
  }
  return tokens;
}

function scoreSingleAlternative(
  targetTokens: readonly TargetToken[],
  transcript: string,
  course: CourseId,
): SpeakingEvaluation {
  const spokenNorm = normalizeForSpeech(transcript, course);
  const spokenWords = spokenNorm ? spokenNorm.split(/\s+/).filter(Boolean) : [];
  const usedSpoken = new Array<boolean>(spokenWords.length).fill(false);
  const matchedFlags = new Array<boolean>(targetTokens.length).fill(false);

  let cursor = 0;

  for (let tIdx = 0; tIdx < targetTokens.length; tIdx++) {
    if (matchedFlags[tIdx]) continue;
    const target = targetTokens[tIdx]!;
    const targetSubWords = target.norm.split(' ');

    // Case A: Expanded contraction target (e.g. "I'm" -> ["i", "am"])
    if (targetSubWords.length === 2) {
      let foundPair = -1;
      for (let i = 0; i < spokenWords.length - 1; i++) {
        if (
          !usedSpoken[i] &&
          !usedSpoken[i + 1] &&
          wordsMatch(targetSubWords[0]!, spokenWords[i]!) &&
          wordsMatch(targetSubWords[1]!, spokenWords[i + 1]!)
        ) {
          foundPair = i;
          break;
        }
      }
      if (foundPair !== -1) {
        usedSpoken[foundPair] = true;
        usedSpoken[foundPair + 1] = true;
        matchedFlags[tIdx] = true;
        cursor = Math.max(cursor, foundPair + 2);
        continue;
      }
    }

    let foundIdx = -1;

    // 1. Prefer an unused match at or after the current order cursor
    for (let i = cursor; i < spokenWords.length; i++) {
      if (!usedSpoken[i] && wordsMatch(target.norm, spokenWords[i]!)) {
        foundIdx = i;
        cursor = i + 1;
        break;
      }
    }

    // 2. Fallback: allow an earlier unused match if the recognizer reordered words
    if (foundIdx === -1) {
      for (let i = 0; i < spokenWords.length; i++) {
        if (!usedSpoken[i] && wordsMatch(target.norm, spokenWords[i]!)) {
          foundIdx = i;
          break;
        }
      }
    }

    if (foundIdx !== -1) {
      usedSpoken[foundIdx] = true;
      matchedFlags[tIdx] = true;
      continue;
    }

    // 3. Compound/merged word match: two adjacent target words ("hoş" + "geldiniz")
    //    matched against a single spoken token ("hoşgeldiniz"). Require strict
    //    length & distance <= 1 so a single word ("friend") cannot swallow "my friend".
    if (tIdx + 1 < targetTokens.length && !matchedFlags[tIdx + 1]) {
      const mergedTarget = `${target.norm}${targetTokens[tIdx + 1]!.norm}`;
      for (let i = 0; i < spokenWords.length; i++) {
        const spoken = spokenWords[i]!;
        if (
          !usedSpoken[i] &&
          Math.abs(spoken.length - mergedTarget.length) <= 1 &&
          levenshteinDistance(mergedTarget, spoken) <= 1
        ) {
          usedSpoken[i] = true;
          matchedFlags[tIdx] = true;
          matchedFlags[tIdx + 1] = true;
          cursor = Math.max(cursor, i + 1);
          break;
        }
      }
      if (matchedFlags[tIdx]) continue;
    }

    // 4. Split word match: one target word matched against two adjacent spoken words
    for (let i = 0; i < spokenWords.length - 1; i++) {
      if (!usedSpoken[i] && !usedSpoken[i + 1]) {
        const mergedSpoken = `${spokenWords[i]!}${spokenWords[i + 1]!}`;
        if (
          Math.abs(mergedSpoken.length - target.norm.length) <= 1 &&
          levenshteinDistance(target.norm, mergedSpoken) <= 1
        ) {
          usedSpoken[i] = true;
          usedSpoken[i + 1] = true;
          matchedFlags[tIdx] = true;
          cursor = Math.max(cursor, i + 2);
          break;
        }
      }
    }
  }

  let matchedWords = 0;
  const words: SpokenWordResult[] = targetTokens.map((t, idx) => {
    const matched = matchedFlags[idx]!;
    if (matched) matchedWords++;
    return { display: t.display, matched };
  });

  const totalWords = targetTokens.length;
  const matchRatio = totalWords > 0 ? matchedWords / totalWords : 0;

  return {
    bestTranscript: transcript.trim(),
    matchedWords,
    totalWords,
    matchRatio,
    passed: totalWords > 0 && matchRatio >= PASS_MATCH_RATIO,
    words,
  };
}

/**
 * Evaluates all SpeechRecognition alternatives against the reference phrase
 * and returns the best word-by-word alignment and pass/fail verdict (>= 75%).
 */
export function evaluateSpokenAttempt(
  targetText: string,
  alternatives: readonly string[],
  course: CourseId,
): SpeakingEvaluation {
  const targetTokens = tokenizeTargetText(targetText, course);
  const nonEmptyAlts = alternatives.map((a) => a.trim()).filter((a) => a.length > 0);

  if (nonEmptyAlts.length === 0) {
    return {
      bestTranscript: '',
      matchedWords: 0,
      totalWords: targetTokens.length,
      matchRatio: 0,
      passed: false,
      words: targetTokens.map((t) => ({ display: t.display, matched: false })),
    };
  }

  let best = scoreSingleAlternative(targetTokens, nonEmptyAlts[0]!, course);
  for (let i = 1; i < nonEmptyAlts.length; i++) {
    const candidate = scoreSingleAlternative(targetTokens, nonEmptyAlts[i]!, course);
    if (candidate.matchRatio > best.matchRatio) {
      best = candidate;
    }
  }

  return best;
}
