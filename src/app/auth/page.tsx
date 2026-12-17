'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState, useSyncExternalStore } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import { useI18n } from '@/lib/i18n/use-i18n';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatSupabaseAuthError } from '@/lib/supabase/errors';

const subscribeNoop = () => () => {};

function getCallbackFailedSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('error') === 'callback_failed';
}

export default function AuthPage() {
  const router = useRouter();
  const { profile, cloudSyncEnabled, triggerSync } = useAppState();
  const { lang, pick } = useI18n();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hasCallbackError = useSyncExternalStore(
    subscribeNoop,
    getCallbackFailedSnapshot,
    () => false,
  );
  const callbackError = hasCallbackError
    ? pick(
        'Не удалось завершить вход по ссылке. Попробуйте войти снова или проверьте настройки Redirect URLs в Supabase.',
        'Сілтеме арқылы кіруді аяқтау мүмкін болмады. Қайта кіріп көріңіз немесе Supabase Redirect URLs баптауларын тексеріңіз.',
      )
    : null;
  const displayedError = errorMsg ?? callbackError;

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setMessage(null);

    const supabase = await getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        pick(
          'Облачная синхронизация Supabase ещё не подключена в переменных окружения (Vercel / .env.local). Вы можете заниматься в гостевом режиме.',
          'Supabase бұлттық синхрондауы әлі қосылмаған. Қонақ режимінде толық жаттыға бере аласыз.',
        ),
      );
      return;
    }

    setLoading(true);
    try {
      const normalizedEmail = email.trim();
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: displayName.trim() || normalizedEmail.split('@')[0],
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;

        if (data.session) {
          await triggerSync();
          router.push('/');
        } else {
          setMessage(
            pick(
              'Проверьте вашу почту для подтверждения аккаунта. После входа ваш локальный прогресс автоматически перенесётся в профиль.',
              'Аккаунтты растау үшін поштаңызды тексеріңіз. Кіргеннен кейін жергілікті прогресіңіз профильге автоматты түрде көшіріледі.',
            ),
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;

        await triggerSync();
        router.push('/');
      }
    } catch (err) {
      setErrorMsg(formatSupabaseAuthError((err as Error).message, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setMessage(null);
    const supabase = await getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        pick(
          'Supabase не настроен в переменных окружения.',
          'Supabase орта айнымалыларында бапталмаған.',
        ),
      );
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setErrorMsg(formatSupabaseAuthError(error.message, lang));
    }
  };

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-bold">
          {mode === 'signin'
            ? pick('Вход в профиль', 'Профильге кіру')
            : pick('Создание профиля', 'Профиль ашу')}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {pick(
            'Весь прогресс, который вы уже прошли в гостевом режиме, автоматически сохранится и объединится с вашим облачным аккаунтом.',
            'Қонақ режимінде жинаған барлық прогресіңіз автоматты түрде сақталып, бұлттық аккаунтыңызбен біріктіріледі.',
          )}
        </p>

        {!cloudSyncEnabled && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            <strong>{pick('Локальный/гостевой режим:', 'Жергілікті/қонақ режимі:')}</strong>{' '}
            {pick(
              'Переменные NEXT_PUBLIC_SUPABASE_URL и публичный ключ Supabase ещё не заданы. Все уроки и сохранение прогресса в браузере (IndexedDB) работают полностью, а после подключения Supabase включится синхронизация между устройствами.',
              'NEXT_PUBLIC_SUPABASE_URL және Supabase кілті әлі орнатылмаған. Барлық сабақтар мен прогресті браузерде (IndexedDB) сақтау толық жұмыс істейді, ал Supabase қосылған соң құрылғылар арасында синхрондау іске қосылады.',
            )}
          </div>
        )}

        {profile.userId && (
          <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            {pick('Вы уже вошли как', 'Сіз қазір мына аккаунтпен кіргенсіз:')}{' '}
            <strong>{profile.email ?? profile.displayName}</strong>.{' '}
            <Link href="/profile" className="underline">
              {pick('Перейти в профиль →', 'Профильге өту →')}
            </Link>
          </div>
        )}

        <div className="mt-5 flex rounded-xl bg-slate-100 p-1 text-sm font-medium dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`min-h-11 flex-1 rounded-lg py-2 ${
              mode === 'signin'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {pick('Вход', 'Кіру')}
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`min-h-11 flex-1 rounded-lg py-2 ${
              mode === 'signup'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {pick('Регистрация', 'Тіркелу')}
          </button>
        </div>

        <form onSubmit={(e) => void handleEmailAuth(e)} className="mt-4 space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="displayName" className="block text-xs font-semibold uppercase">
                {pick('Имя для показа', 'Көрсетілетін есім')}
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={pick('Например, Айгуль', 'Мысалы, Айгүл')}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase">
              {pick('Электронная почта (Email)', 'Электрондық пошта (Email)')}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase">
              {pick('Пароль', 'Құпиясөз')}
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={pick('Не менее 6 символов', 'Кемінде 6 таңба')}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          {displayedError && (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800 dark:bg-rose-950 dark:text-rose-200"
            >
              {displayedError}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-11 w-full rounded-xl bg-sky-600 py-2.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {loading
              ? pick('Подождите...', 'Күте тұрыңыз...')
              : mode === 'signin'
                ? pick('Войти и синхронизировать', 'Кіру және синхрондау')
                : pick('Зарегистрироваться', 'Тіркелу')}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span>{pick('или', 'немесе')}</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <button
          type="button"
          onClick={() => void handleGoogleLogin()}
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {pick('Войти через Google', 'Google арқылы кіру')}
        </button>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            {pick(
              'Продолжить без регистрации (гостевой режим) →',
              'Тіркелусіз жалғастыру (қонақ режимі) →',
            )}
          </Link>
        </div>
      </div>
    </main>
  );
}
