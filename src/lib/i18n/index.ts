import kkMessages from '../../../messages/kk.json';
import ruMessages from '../../../messages/ru.json';
import type { CourseId } from '../content/schema';
import type { SkillKey } from '../db/dexie';
import type { UiLang } from './types';

export type { UiLang } from './types';
export { DEFAULT_UI_LANG, isUiLang, normalizeUiLang } from './types';

export type Messages = typeof ruMessages;

type NestedKeyOf<T> =
  T extends Record<string, unknown>
    ? {
        [K in keyof T & string]: T[K] extends Record<string, unknown>
          ? `${K}.${NestedKeyOf<T[K]>}`
          : K;
      }[keyof T & string]
    : never;

export type MessageKey = NestedKeyOf<Messages>;

function deepMergeWithFallback<T extends Record<string, unknown>>(
  fallback: T,
  override: Record<string, unknown>,
): T {
  const result: Record<string, unknown> = { ...fallback };
  for (const key of Object.keys(fallback)) {
    const fbVal = fallback[key];
    const ovVal = override[key];
    if (
      fbVal &&
      typeof fbVal === 'object' &&
      !Array.isArray(fbVal) &&
      ovVal &&
      typeof ovVal === 'object' &&
      !Array.isArray(ovVal)
    ) {
      result[key] = deepMergeWithFallback(
        fbVal as Record<string, unknown>,
        ovVal as Record<string, unknown>,
      );
    } else if (typeof ovVal === 'string' && ovVal.trim().length > 0) {
      result[key] = ovVal;
    }
  }
  return result as T;
}

const MERGED_KK_MESSAGES: Messages = deepMergeWithFallback(
  ruMessages as unknown as Record<string, unknown>,
  kkMessages as unknown as Record<string, unknown>,
) as unknown as Messages;

export function getMessages(lang: UiLang): Messages {
  return lang === 'kk' ? MERGED_KK_MESSAGES : ruMessages;
}

function getByPath(obj: Record<string, unknown>, path: string): string | null {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return null;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' && current.length > 0 ? current : null;
}

/**
 * Translates a typed message key for `lang` with guaranteed fallback to `ru`
 * so `undefined` or raw keys can never leak into the UI.
 */
export function translate(
  lang: UiLang,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const primary = getByPath(getMessages(lang) as unknown as Record<string, unknown>, key);
  const template =
    primary ?? getByPath(ruMessages as unknown as Record<string, unknown>, key) ?? key;

  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, token: string) => {
    const val = params[token];
    return val !== undefined ? String(val) : match;
  });
}

/**
 * Picks an inline localized string (`ru` or `kk`) with automatic fallback to `ru`.
 */
export function pickUi(lang: UiLang, ru: string, kk?: string): string {
  if (lang === 'kk' && typeof kk === 'string' && kk.trim().length > 0) {
    return kk;
  }
  return ru;
}

export function getSkillLabel(skill: SkillKey, lang: UiLang): string {
  return getMessages(lang).app.skills[skill];
}

export function getCourseName(course: CourseId, lang: UiLang, short = false): string {
  const courses = getMessages(lang).app.courses;
  if (short) {
    return course === 'tr' ? courses.trShort : courses.enShort;
  }
  return course === 'tr' ? courses.tr : courses.en;
}
