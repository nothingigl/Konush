import type { UiLang } from '../i18n/types';

/**
 * Maps common Supabase Auth / network error messages to clear Russian or Kazakh messages for the UI.
 */
export function formatSupabaseAuthError(rawMessage: string, lang: UiLang = 'ru'): string {
  const normalized = rawMessage.trim().toLowerCase();

  if (normalized.includes('invalid login credentials')) {
    return lang === 'kk'
      ? 'Email немесе құпиясөз қате. Деректерді тексеріп, қайта көріңіз.'
      : 'Неверный email или пароль. Проверьте данные и попробуйте снова.';
  }
  if (normalized.includes('email not confirmed')) {
    return lang === 'kk'
      ? 'Пошта әлі расталмаған. Растау сілтемесі бар хатты ашыңыз немесе Supabase баптауларында Confirm email опциясын өшіріңіз.'
      : 'Почта ещё не подтверждена. Откройте письмо со ссылкой подтверждения или отключите Confirm email в настройках Supabase.';
  }
  if (
    normalized.includes('user already registered') ||
    normalized.includes('already been registered')
  ) {
    return lang === 'kk'
      ? 'Бұл email-мен аккаунт тіркелген. «Кіру» қойындысына ауысыңыз.'
      : 'Аккаунт с этим email уже зарегистрирован. Переключитесь на вкладку «Вход».';
  }
  if (normalized.includes('password should be at least')) {
    return lang === 'kk'
      ? 'Құпиясөз тым қысқа. Кемінде 6 таңба қолданыңыз.'
      : 'Пароль слишком короткий. Используйте не менее 6 символов.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return lang === 'kk'
      ? 'Сұраулар тым көп. Сәл күтіп, қайта көріңіз.'
      : 'Слишком много запросов. Подождите немного и попробуйте снова.';
  }
  if (normalized.includes('failed to fetch') || normalized.includes('network')) {
    return lang === 'kk'
      ? 'Supabase серверімен байланыс орнату мүмкін болмады. Интернетті тексеріңіз.'
      : 'Не удалось связаться с сервером Supabase. Проверьте интернет и переменную NEXT_PUBLIC_SUPABASE_URL.';
  }

  return rawMessage;
}
