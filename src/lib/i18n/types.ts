export type UiLang = 'ru' | 'kk';

export const DEFAULT_UI_LANG: UiLang = 'ru';

export function isUiLang(value: unknown): value is UiLang {
  return value === 'ru' || value === 'kk';
}

export function normalizeUiLang(value: unknown): UiLang {
  return value === 'kk' ? 'kk' : 'ru';
}
