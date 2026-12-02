import { describe, expect, it } from 'vitest';
import {
  computeRms,
  evaluateSpokenAttempt,
  levenshteinDistance,
  validateAudioActivity,
  wordsMatch,
} from '../speaking-evaluator';

describe('computeRms & validateAudioActivity', () => {
  it('computes 0 RMS for silence and positive RMS for voiced Float32Array/Uint8Array', () => {
    expect(computeRms(new Float32Array([0, 0, 0, 0]))).toBe(0);
    expect(computeRms(new Float32Array([0.1, -0.1, 0.1, -0.1]))).toBeCloseTo(0.1, 5);
    expect(computeRms(new Uint8Array([128, 128, 128, 128]))).toBe(0);
    expect(computeRms(new Uint8Array([160, 96, 160, 96]))).toBeCloseTo(32 / 128, 5);
  });

  it('rejects ultra-short taps (< 500 ms) and silent recordings', () => {
    const shortTap = validateAudioActivity({ durationMs: 120, activeVoiceMs: 120, peakRms: 0.2 });
    expect(shortTap.valid).toBe(false);
    expect(shortTap.reasonRu).toContain('Не слышно голоса');

    const silence = validateAudioActivity({ durationMs: 1800, activeVoiceMs: 0, peakRms: 0.005 });
    expect(silence.valid).toBe(false);

    const briefClick = validateAudioActivity({ durationMs: 900, activeVoiceMs: 40, peakRms: 0.08 });
    expect(briefClick.valid).toBe(false);
  });

  it('accepts valid voiced speech above duration and RMS thresholds', () => {
    const ok = validateAudioActivity({ durationMs: 1100, activeVoiceMs: 450, peakRms: 0.09 });
    expect(ok.valid).toBe(true);
    expect(ok.reasonRu).toBeNull();
  });
});

describe('levenshteinDistance & wordsMatch', () => {
  it('computes edit distances accurately', () => {
    expect(levenshteinDistance('merhaba', 'merhaba')).toBe(0);
    expect(levenshteinDistance('merhaba', 'meraba')).toBe(1);
    expect(levenshteinDistance('tesekkurler', 'tesekurler')).toBe(1);
    expect(levenshteinDistance('su', 'bu')).toBe(1);
  });

  it('keeps short words strict and allows small tolerance on longer words', () => {
    expect(wordsMatch('su', 'bu')).toBe(false);
    expect(wordsMatch('su', 'su')).toBe(true);
    expect(wordsMatch('kahve', 'kave')).toBe(true);
    expect(wordsMatch('tesekkurler', 'tesekurler')).toBe(true);
  });
});

describe('evaluateSpokenAttempt', () => {
  it('never passes empty transcripts', () => {
    const res = evaluateSpokenAttempt('Merhaba!', ['', '   '], 'tr');
    expect(res.passed).toBe(false);
    expect(res.matchRatio).toBe(0);
    expect(res.words).toEqual([{ display: 'Merhaba!', matched: false }]);
  });

  it('normalizes Turkish diacritics and selects the best alternative', () => {
    const res = evaluateSpokenAttempt(
      'İyi akşamlar! Kahve ve su, lütfen.',
      ['iyi aksamlar', 'iyi aksamlar kahve ve su lutfen', 'merhaba su'],
      'tr',
    );
    expect(res.passed).toBe(true);
    expect(res.matchRatio).toBe(1);
    expect(res.bestTranscript).toBe('iyi aksamlar kahve ve su lutfen');
    expect(res.words.every((w) => w.matched)).toBe(true);
  });

  it('enforces the 75% word match threshold and highlights missed words', () => {
    // 3 out of 4 words match = 75% -> passes
    const pass75 = evaluateSpokenAttempt('Good morning my friend', ['good morning my'], 'en');
    expect(pass75.matchRatio).toBe(0.75);
    expect(pass75.passed).toBe(true);
    expect(pass75.words).toEqual([
      { display: 'Good', matched: true },
      { display: 'morning', matched: true },
      { display: 'my', matched: true },
      { display: 'friend', matched: false },
    ]);

    // 2 out of 4 words match = 50% -> fails
    const fail50 = evaluateSpokenAttempt('Good morning my friend', ['good friend'], 'en');
    expect(fail50.matchRatio).toBe(0.5);
    expect(fail50.passed).toBe(false);
  });

  it('handles merged compound words, digits, contractions, and Turkish silent-g phonetics', () => {
    const merged = evaluateSpokenAttempt('Hoş geldiniz!', ['hoşgeldiniz'], 'tr');
    expect(merged.passed).toBe(true);
    expect(merged.matchRatio).toBe(1);

    const digitsTr = evaluateSpokenAttempt('Bir kahve lütfen', ['1 kahve lütfen'], 'tr');
    expect(digitsTr.passed).toBe(true);
    expect(digitsTr.matchRatio).toBe(1);

    const contractionEn = evaluateSpokenAttempt(
      "I'm fine thank you",
      ['I am fine thank you'],
      'en',
    );
    expect(contractionEn.passed).toBe(true);
    expect(contractionEn.matchRatio).toBe(1);

    const silentG = evaluateSpokenAttempt('Sorun değil', ['sorun deil'], 'tr');
    expect(silentG.passed).toBe(true);
    expect(silentG.matchRatio).toBe(1);
  });
});
