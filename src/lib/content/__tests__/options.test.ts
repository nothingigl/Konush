import { describe, expect, it } from 'vitest';
import {
  cleanOptionLabels,
  createDerangedOrder,
  createSeededOrder,
  stripTranslationHint,
} from '../options';

describe('stripTranslationHint', () => {
  it('removes Turkish and English parenthetical translations from Russian options', () => {
    expect(stripTranslationHint('чай (çay)')).toBe('чай');
    expect(stripTranslationHint('кофе (kahve)')).toBe('кофе');
    expect(stripTranslationHint('воду (su)')).toBe('воду');
    expect(stripTranslationHint('молоко (süt)')).toBe('молоко');
    expect(stripTranslationHint('вечером (İyi akşamlar)')).toBe('вечером');
    expect(stripTranslationHint('воду (Water)')).toBe('воду');
    expect(stripTranslationHint('в России (in Russia)')).toBe('в России');
    expect(stripTranslationHint('плавал (от swim)')).toBe('плавал');
  });

  it('removes Russian parenthetical translations from Turkish and English options', () => {
    expect(stripTranslationHint('inek (корова)')).toBe('inek');
    expect(stripTranslationHint('school (школа)')).toBe('school');
    expect(stripTranslationHint('sıcak (горячий)')).toBe('sıcak');
    expect(stripTranslationHint('Brown (Браун)')).toBe('Brown');
  });

  it('preserves same-script Russian grammatical and disambiguation notes', () => {
    expect(stripTranslationHint('Простите (чтобы обратиться)! Извините!')).toBe(
      'Простите (чтобы обратиться)! Извините!',
    );
    expect(stripTranslationHint('Пожалуйста (в ответ на спасибо)')).toBe(
      'Пожалуйста (в ответ на спасибо)',
    );
    expect(stripTranslationHint('тётя (сестра матери)')).toBe('тётя (сестра матери)');
    expect(stripTranslationHint('Я сегодня очень устал(а).')).toBe('Я сегодня очень устал(а).');
  });
});

describe('cleanOptionLabels', () => {
  it('cleans option arrays without duplicates', () => {
    expect(cleanOptionLabels(['чай (çay)', 'кофе (kahve)', 'воду (su)', 'молоко (süt)'])).toEqual([
      'чай',
      'кофе',
      'воду',
      'молоко',
    ]);
  });

  it('preserves colliding originals if stripping would produce duplicates', () => {
    expect(cleanOptionLabels(['чай (çay)', 'чай (tea)', 'вода (su)'])).toEqual([
      'чай (çay)',
      'чай (tea)',
      'вода',
    ]);
  });
});

describe('createSeededOrder & createDerangedOrder', () => {
  it('produces a deterministic valid permutation', () => {
    const first = createSeededOrder(6, 'tr-1-2-rd-01:options');
    const second = createSeededOrder(6, 'tr-1-2-rd-01:options');
    expect(first).toEqual(second);
    expect([...first].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('guarantees zero same-row matches for deranged orders of length 2..8', () => {
    for (let len = 2; len <= 8; len++) {
      for (let trial = 0; trial < 20; trial++) {
        const left = createSeededOrder(len, `ex-${len}-${trial}:left`);
        const right = createDerangedOrder(left, `ex-${len}-${trial}:right`);
        expect([...right].sort((a, b) => a - b)).toEqual(
          Array.from({ length: len }, (_, idx) => idx),
        );
        for (let i = 0; i < len; i++) {
          expect(right[i]).not.toBe(left[i]);
        }
      }
    }
  });
});
