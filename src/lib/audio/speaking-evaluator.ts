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
export function validateAudioActivity(metrics: AudioActivityMetrics): AudioActivityValidation {
  if (
    metrics.durationMs < MIN_RECORDING_DURATION_MS ||
    metrics.activeVoiceMs < MIN_ACTIVE_VOICE_MS ||
    metrics.peakRms <= VOICE_RMS_THRESHOLD
  ) {
    return {
      valid: false,
      reasonRu: 'Не слышно голоса, попробуй ещё раз',
    };
  }

  return { valid: true, reasonRu: null };
}

/**
 * Normalizes a single word or phrase for spoken comparison:
 * lowercase (locale-aware), strip punctuation, fold diacritics.
 */
export function normalizeForSpeech(text: string, course: CourseId): string {
  const base = normalizeText(text, course);
  if (!base) return '';
  if (course === 'tr') {
    return foldTurkishDiacritics(base);
  }
  return base.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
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
 * Determines whether a spoken word matches an expected normalized word,
 * allowing small Levenshtein tolerance for minor speech-recognizer inaccuracies.
 */
export function wordsMatch(expectedNorm: string, spokenNorm: string): boolean {
  if (!expectedNorm || !spokenNorm) return false;
  if (expectedNorm === spokenNorm) return true;

  const maxLen = Math.max(expectedNorm.length, spokenNorm.length);
  if (maxLen <= 3) {
    return false;
  }

  const maxAllowedDistance = maxLen <= 6 ? 1 : 2;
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
    // Handle hyphenated or slash-separated words that normalize into multiple tokens
    const subNorms = norm.split(/\s+/).filter(Boolean);
    if (subNorms.length === 1) {
      tokens.push({ display: part, norm: subNorms[0]! });
    } else {
      const subDisplays = part.split(/[-/—–]+/).filter(Boolean);
      for (let i = 0; i < subNorms.length; i++) {
        tokens.push({
          display: subDisplays[i] ?? subNorms[i]!,
          norm: subNorms[i]!,
        });
      }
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

  const words: SpokenWordResult[] = [];
  let matchedWords = 0;
  let cursor = 0;

  for (const target of targetTokens) {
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
      matchedWords++;
      words.push({ display: target.display, matched: true });
    } else {
      words.push({ display: target.display, matched: false });
    }
  }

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
