import { describe, expect, it } from 'vitest';
import {
  getExerciseAccepted,
  getExerciseExplain,
  getExerciseOptions,
  getExercisePairs,
  getExercisePrompt,
  getUnitTitle,
  getWordTranslation,
} from '@/lib/content/localize';
import { checkTypedAnswer, normalizeText } from '@/lib/content/normalize';
import { stripTranslationHint } from '@/lib/content/options';
import type { Exercise } from '@/lib/content/schema';
import type { LocalProfileRecord } from '@/lib/db/dexie';
import {
  getCourseName,
  getMessages,
  getSkillLabel,
  normalizeUiLang,
  pickUi,
  translate,
} from '@/lib/i18n';
import { mergeProfile } from '@/lib/sync/merge';

describe('i18n layer (ru / kk)', () => {
  it('normalizes uiLang safely with ru fallback', () => {
    expect(normalizeUiLang('kk')).toBe('kk');
    expect(normalizeUiLang('ru')).toBe('ru');
    expect(normalizeUiLang('en')).toBe('ru');
    expect(normalizeUiLang(null)).toBe('ru');
    expect(normalizeUiLang(undefined)).toBe('ru');
  });

  it('translates UI keys in ru and kk without raw keys or undefined', () => {
    expect(translate('ru', 'nav.courses')).toBe('Курсы');
    expect(translate('kk', 'nav.courses')).toBe('Курстар');
    expect(translate('ru', 'nav.review')).toBe('Повтор');
    expect(translate('kk', 'nav.review')).toBe('Қайталау');
    expect(translate('ru', 'nav.settings')).toBe('Настройки');
    expect(translate('kk', 'nav.settings')).toBe('Баптаулар');

    expect(getSkillLabel('speaking', 'ru')).toBe('Говорение');
    expect(getSkillLabel('speaking', 'kk')).toBe('Сөйлеу');
    expect(getSkillLabel('listening', 'kk')).toBe('Тыңдау');
    expect(getSkillLabel('writing', 'kk')).toBe('Жазу');
    expect(getSkillLabel('reading', 'kk')).toBe('Оқу');

    expect(getCourseName('tr', 'kk')).toBe('Түрік тілі');
    expect(getCourseName('en', 'kk')).toBe('Ағылшын тілі');
  });

  it('falls back to Russian when kk value is omitted or blank', () => {
    expect(pickUi('kk', 'Русский текст', 'Қазақша мәтін')).toBe('Қазақша мәтін');
    expect(pickUi('kk', 'Русский текст', '')).toBe('Русский текст');
    expect(pickUi('kk', 'Русский текст', '   ')).toBe('Русский текст');
    expect(pickUi('kk', 'Русский текст', undefined)).toBe('Русский текст');
    expect(pickUi('ru', 'Русский текст', 'Қазақша мәтін')).toBe('Русский текст');

    // Every leaf key in ruMessages must exist as a non-empty string in merged kk messages
    const ru = getMessages('ru');
    const kk = getMessages('kk');
    const checkAllStrings = (
      ref: Record<string, unknown>,
      target: Record<string, unknown>,
      path = '',
    ) => {
      for (const [k, v] of Object.entries(ref)) {
        const nextPath = path ? `${path}.${k}` : k;
        if (typeof v === 'string') {
          expect(typeof target[k], `Missing string at ${nextPath}`).toBe('string');
          expect(
            (target[k] as string).trim().length,
            `Empty string at ${nextPath}`,
          ).toBeGreaterThan(0);
        } else if (v && typeof v === 'object') {
          checkAllStrings(
            v as Record<string, unknown>,
            (target[k] ?? {}) as Record<string, unknown>,
            nextPath,
          );
        }
      }
    };
    checkAllStrings(
      ru as unknown as Record<string, unknown>,
      kk as unknown as Record<string, unknown>,
    );
  });
});

describe('Kazakh normalization, option stripping, and answer checking', () => {
  it('normalizes Kazakh Cyrillic letters properly', () => {
    expect(normalizeText('Қайырлы таң!', 'kk')).toBe('қайырлы таң');
    expect(normalizeText('Өте жақсы, рақмет.', 'kk')).toBe('өте жақсы рақмет');
    expect(normalizeText('Ұшақ — Үлкен', 'kk')).toBe('ұшақ үлкен');
  });

  it('returns localized Turkish diacritic hint when uiLang is kk', () => {
    const res = checkTypedAnswer('cay', ['çay'], 'tr', 'kk');
    expect(res.status).toBe('almost_correct');
    expect(res.matchedAccepted).toBe('çay');
    expect(res.hint_ru).toContain('Түрік әріптеріне');
    expect(res.hint_ru).toContain('çay');
  });

  it('strips Kazakh Cyrillic hints inside parentheses without stripping target text', () => {
    expect(stripTranslationHint('çay (шай)')).toBe('çay');
    expect(stripTranslationHint('büyük (үлкен)')).toBe('büyük');
    expect(stripTranslationHint('öğretmen (мұғалім)')).toBe('öğretmen');
    expect(stripTranslationHint('şeker (қант)')).toBe('şeker');
  });
});

describe('Content localization helpers', () => {
  it('picks Kazakh fields when available and falls back to Russian otherwise', () => {
    expect(getUnitTitle({ title_ru: 'Еда и напитки', title_kk: 'Тағам және сусындар' }, 'kk')).toBe(
      'Тағам және сусындар',
    );
    expect(getUnitTitle({ title_ru: 'Еда и напитки' }, 'kk')).toBe('Еда и напитки');

    expect(getWordTranslation({ ru: 'вода', kk: 'су' }, 'kk')).toBe('су');
    expect(getWordTranslation({ ru: 'вода' }, 'kk')).toBe('вода');

    const mc: Extract<Exercise, { type: 'multiple_choice' }> = {
      id: 'ex-1',
      origin: 'source',
      type: 'multiple_choice',
      prompt_ru: 'Выберите перевод',
      prompt_kk: 'Аударманы таңдаңыз',
      options: ['вода', 'чай'],
      options_kk: ['су', 'шай'],
      correct_index: 0,
      explain_ru: 'su — вода',
      explain_kk: 'su — су',
      audio: null,
    };
    expect(getExercisePrompt(mc, 'kk')).toBe('Аударманы таңдаңыз');
    expect(getExerciseOptions(mc, 'kk')).toEqual(['су', 'шай']);
    expect(getExerciseExplain(mc, 'kk')).toBe('su — су');

    const mp: Extract<Exercise, { type: 'match_pairs' }> = {
      id: 'ex-2',
      origin: 'source',
      type: 'match_pairs',
      prompt_ru: 'Сопоставьте пары',
      prompt_kk: 'Жұптарды сәйкестендіріңіз',
      pairs: [{ left: 'su', right: 'вода' }],
      pairs_kk: [{ left: 'su', right: 'су' }],
      explain_ru: null,
      audio: null,
    };
    expect(getExercisePairs(mp, 'kk')).toEqual([{ left: 'su', right: 'су' }]);

    const ta: Extract<Exercise, { type: 'type_answer' }> = {
      id: 'ex-3',
      origin: 'source',
      type: 'type_answer',
      prompt_ru: 'Переведите',
      prompt_kk: 'Аударыңыз',
      accepted: ['привет'],
      accepted_kk: ['сәлем'],
      explain_ru: null,
      audio: null,
    };
    expect(getExerciseAccepted(ta, 'kk')).toEqual(['сәлем']);
    expect(getExerciseAccepted(ta, 'ru')).toEqual(['привет']);
  });
});

describe('Profile sync merge with uiLang', () => {
  it('preserves newer uiLang during cloud merge', () => {
    const base: LocalProfileRecord = {
      id: 'current',
      userId: null,
      email: null,
      displayName: 'Гость',
      avatarKey: 'elif',
      dailyGoalXp: 20,
      preferredCourse: 'tr',
      uiLang: 'ru',
      theme: 'system',
      fontScale: 'normal',
      speechRate: 1.0,
      onboardingDone: true,
      updatedAt: '2026-01-01T10:00:00.000Z',
    };

    const local: LocalProfileRecord = {
      ...base,
      uiLang: 'kk',
      updatedAt: '2026-01-02T10:00:00.000Z',
    };
    const remote: LocalProfileRecord = {
      ...base,
      uiLang: 'ru',
      updatedAt: '2026-01-01T10:00:00.000Z',
    };

    expect(mergeProfile(local, remote).uiLang).toBe('kk');
  });
});
