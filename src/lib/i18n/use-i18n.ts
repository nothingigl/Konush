'use client';

import { useCallback, useMemo } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import {
  getMessages,
  pickUi,
  translate,
  type MessageKey,
  type Messages,
  type UiLang,
} from './index';

export interface UseI18nResult {
  lang: UiLang;
  m: Messages;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  pick: (ru: string, kk?: string) => string;
}

export function useI18n(): UseI18nResult {
  const { uiLang } = useAppState();
  const m = useMemo(() => getMessages(uiLang), [uiLang]);

  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => translate(uiLang, key, params),
    [uiLang],
  );

  const pick = useCallback((ru: string, kk?: string) => pickUi(uiLang, ru, kk), [uiLang]);

  return { lang: uiLang, m, t, pick };
}
