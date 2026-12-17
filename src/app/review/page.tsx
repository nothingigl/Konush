'use client';

import { ArrowRight, Bell, Calendar, Compass, RotateCw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useAppState } from '@/components/providers/app-provider';
import { getCourseName, type UiLang } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';

const STEP_LABELS: Record<UiLang, Record<number, { interval: string; desc: string }>> = {
  ru: {
    1: { interval: 'Через 1 день', desc: 'Первое закрепление 12 слов вслух' },
    2: { interval: 'Через 3 дня', desc: 'Быстрый повтор слов и 1–2 мини-игр' },
    3: { interval: 'Через 7 дней', desc: 'Недельная проверка памяти' },
    4: { interval: 'Через 14 дней', desc: 'Финальное закрепление юнита' },
    5: { interval: 'Освоен полностью', desc: 'Все 4 цикла успешно пройдены' },
  },
  kk: {
    1: { interval: '1 күннен соң', desc: '12 сөзді дауыстап алғашқы бекіту' },
    2: { interval: '3 күннен соң', desc: 'Сөздер мен 1–2 шағын ойынды жылдам қайталау' },
    3: { interval: '7 күннен соң', desc: 'Апталық есте сақтау тексерісі' },
    4: { interval: '14 күннен соң', desc: 'Юнитті қорытынды бекіту' },
    5: { interval: 'Толық меңгерілді', desc: 'Барлық 4 кезең сәтті өтілді' },
  },
};

function formatUnitLabel(unitId: string, lang: UiLang): string {
  const parts = unitId.split('-');
  if (parts.length >= 3) {
    const [, sec, ord] = parts;
    if (ord === 'boss') {
      return lang === 'kk' ? `${sec}-бөлім · Босс` : `Секция ${sec} · Босс`;
    }
    return lang === 'kk' ? `${sec}.${ord}-сабақ` : `Урок ${sec}.${ord}`;
  }
  return lang === 'kk' ? `Сабақ ${unitId}` : `Урок ${unitId}`;
}

function unitIdToHref(unitId: string, courseId: string): string {
  if (unitId === 'tr-1-1') return '/tr/units/1-1-food-and-drinks';
  if (unitId === 'en-1-1') return '/en/units/1-1-learn-basic-phrases';
  return `/${courseId}`;
}

function EmptyReviewIllustration() {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-28 w-44"
      aria-hidden="true"
    >
      <circle cx="90" cy="62" r="46" className="fill-[var(--bg-elevated)]" />
      <rect
        x="48"
        y="26"
        width="84"
        height="68"
        rx="14"
        className="fill-[var(--bg-surface)] stroke-[var(--border-strong)]"
        strokeWidth="2"
      />
      <path
        d="M50 38C50 32.4772 54.4772 28 60 28H120C125.523 28 130 32.4772 130 38V42H50V38Z"
        className="fill-[var(--accent-primary)]"
      />
      <rect x="62" y="54" width="38" height="6" rx="3" className="fill-[var(--border-default)]" />
      <rect x="62" y="66" width="50" height="6" rx="3" className="fill-[var(--border-default)]" />
      <rect x="62" y="78" width="28" height="6" rx="3" className="fill-[var(--border-default)]" />
      <circle cx="128" cy="78" r="16" className="fill-[var(--accent-olive)]" />
      <path
        d="M121.5 78L126 82.5L135 73.5"
        stroke="#FFFDF9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="42" cy="40" r="5" className="fill-[var(--accent-terracotta)]" opacity="0.85" />
      <circle cx="144" cy="36" r="3.5" className="fill-[var(--accent-primary)]" opacity="0.55" />
    </svg>
  );
}

export default function ReviewPage() {
  const { profile, reviewStateMap, dueReviews } = useAppState();
  const { lang, pick } = useI18n();
  const allReviews = Object.values(reviewStateMap).sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
  );
  const dueIds = new Set(dueReviews.map((r) => r.unitId));
  const upcomingReviews = allReviews.filter((r) => !dueIds.has(r.unitId));

  const activeCourse = profile.preferredCourse ?? 'tr';
  const stepMap = STEP_LABELS[lang];
  const dateLocale = lang === 'kk' ? 'kk-KZ' : 'ru-RU';

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <header className="surface-card rounded-3xl p-5 sm:p-7">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-terracotta-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-terracotta-text)]">
          <RotateCw className="h-3.5 w-3.5" strokeWidth={2.3} />
          <span>
            {pick(
              'Интервальное повторение 1 → 3 → 7 → 14 дней',
              'Аралық қайталау: 1 → 3 → 7 → 14 күн',
            )}
          </span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-normal text-[var(--text-primary)] sm:text-3xl">
          {pick('Расписание повторений', 'Қайталау кестесі')}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          {pick(
            'Чтобы слова оставались в памяти надолго, возвращайтесь к пройденным юнитам через 1, 3, 7 и 14 дней — достаточно проговорить 12 слов вслух и пройти пару быстрых упражнений.',
            'Сөздер жадыңызда ұзақ сақталуы үшін өткен юниттерге 1, 3, 7 және 14 күннен соң оралыңыз — 12 сөзді дауыстап оқып, бір-екі жылдам жаттығу орындау жеткілікті.',
          )}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((step) => (
            <div key={step} className="surface-subtle rounded-2xl p-3.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                {pick(`Шаг ${step} из 4`, `${step} / 4-қадам`)}
              </div>
              <div className="mt-1 font-display text-sm font-extrabold text-[var(--text-primary)]">
                {stepMap[step]?.interval}
              </div>
              <div className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">
                {stepMap[step]?.desc}
              </div>
            </div>
          ))}
        </div>
      </header>

      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta-text)]">
            <Bell className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            {pick(
              `Готовы к повторению сегодня (${dueReviews.length})`,
              `Бүгін қайталауға дайын (${dueReviews.length})`,
            )}
          </h2>
        </div>

        {dueReviews.length === 0 ? (
          <div className="surface-subtle mt-5 rounded-2xl px-5 py-8 text-center">
            <EmptyReviewIllustration />
            <h3 className="mt-3 font-display text-lg font-extrabold text-[var(--text-primary)]">
              {pick('На сегодня всё спокойно', 'Бүгінге бәрі тыныш')}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              {pick(
                'Как только вы пройдёте все 4 навыка в любом уроке, он сам появится здесь ровно тогда, когда пора освежить слова.',
                'Кез келген сабақтың барлық 4 дағдысын өткен соң, сөздерді жаңғырту уақыты келгенде ол осында өзі шығады.',
              )}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/lesson"
                className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2.3} />
                <span>{pick('Начать ближайший урок', 'Жақын сабақты бастау')}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </Link>
              <Link
                href={`/${activeCourse}`}
                className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Compass className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.2} />
                <span>{pick('Открыть карту', 'Картаны ашу')}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {dueReviews.map((rev) => (
              <div
                key={rev.unitId}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-terracotta)]/35 bg-[var(--accent-terracotta-soft)] p-4"
              >
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[var(--accent-terracotta-text)]">
                    {getCourseName(rev.courseId, lang, true)} ·{' '}
                    {pick(`Шаг ${rev.step}/4`, `${rev.step}/4-қадам`)}
                  </div>
                  <div className="mt-0.5 font-display text-base font-extrabold text-[var(--text-primary)]">
                    {formatUnitLabel(rev.unitId, lang)}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {stepMap[rev.step]?.interval}
                  </div>
                </div>
                <Link
                  href={unitIdToHref(rev.unitId, rev.courseId)}
                  className="btn-3d inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-b-3 border-[var(--accent-terracotta-lip)] bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
                >
                  <span>{pick('Повторить', 'Қайталау')}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <Calendar className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            {pick(
              `Запланированные повторения (${upcomingReviews.length})`,
              `Жоспарланған қайталаулар (${upcomingReviews.length})`,
            )}
          </h2>
        </div>

        {upcomingReviews.length === 0 ? (
          <div className="surface-subtle mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {pick(
                'Здесь появятся пройденные уроки с датой следующего интервала повторения.',
                'Мұнда келесі қайталау күні көрсетілген өтілген сабақтар шығады.',
              )}
            </p>
            <Link
              href={`/${activeCourse}`}
              className="btn-3d inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span>{pick('Выбрать урок', 'Сабақ таңдау')}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {upcomingReviews.map((rev) => (
              <div
                key={rev.unitId}
                className="surface-subtle flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <div className="text-xs font-bold text-[var(--accent-primary)]">
                    {pick(`Шаг ${rev.step}/4`, `${rev.step}/4-қадам`)} ·{' '}
                    {stepMap[rev.step]?.interval}
                  </div>
                  <div className="mt-0.5 font-display font-extrabold text-[var(--text-primary)]">
                    {formatUnitLabel(rev.unitId, lang)}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {pick('Дата:', 'Күні:')} {new Date(rev.dueAt).toLocaleDateString(dateLocale)}
                  </div>
                </div>
                <Link
                  href={unitIdToHref(rev.unitId, rev.courseId)}
                  className="btn-3d inline-flex min-h-10 items-center rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  {pick('Открыть', 'Ашу')}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
