'use client';

import { ArrowRight, Bell, Calendar, Compass, RotateCw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useAppState } from '@/components/providers/app-provider';

const STEP_LABELS: Record<number, { interval: string; desc: string }> = {
  1: { interval: 'Через 1 день', desc: 'Первое закрепление 12 слов вслух' },
  2: { interval: 'Через 3 дня', desc: 'Быстрый повтор слов и 1–2 мини-игр' },
  3: { interval: 'Через 7 дней', desc: 'Недельная проверка памяти' },
  4: { interval: 'Через 14 дней', desc: 'Финальное закрепление юнита' },
  5: { interval: 'Освоен полностью', desc: 'Все 4 цикла успешно пройдены' },
};

function formatUnitLabel(unitId: string): string {
  const parts = unitId.split('-');
  if (parts.length >= 3) {
    const [, sec, ord] = parts;
    if (ord === 'boss') return `Секция ${sec} · Босс`;
    return `Урок ${sec}.${ord}`;
  }
  return `Урок ${unitId}`;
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
  const allReviews = Object.values(reviewStateMap).sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
  );
  const dueIds = new Set(dueReviews.map((r) => r.unitId));
  const upcomingReviews = allReviews.filter((r) => !dueIds.has(r.unitId));

  const activeCourse = profile.preferredCourse ?? 'tr';

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <header className="surface-card rounded-3xl p-5 sm:p-7">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-terracotta-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-terracotta-text)]">
          <RotateCw className="h-3.5 w-3.5" strokeWidth={2.3} />
          <span>Интервальное повторение 1 → 3 → 7 → 14 дней</span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-normal text-[var(--text-primary)] sm:text-3xl">
          Расписание повторений
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Чтобы слова оставались в памяти надолго, возвращайтесь к пройденным юнитам через 1, 3, 7 и
          14 дней — достаточно проговорить 12 слов вслух и пройти пару быстрых упражнений.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((step) => (
            <div key={step} className="surface-subtle rounded-2xl p-3.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                Шаг {step} из 4
              </div>
              <div className="mt-1 font-display text-sm font-extrabold text-[var(--text-primary)]">
                {STEP_LABELS[step]?.interval}
              </div>
              <div className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">
                {STEP_LABELS[step]?.desc}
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
            Готовы к повторению сегодня ({dueReviews.length})
          </h2>
        </div>

        {dueReviews.length === 0 ? (
          <div className="surface-subtle mt-5 rounded-2xl px-5 py-8 text-center">
            <EmptyReviewIllustration />
            <h3 className="mt-3 font-display text-lg font-extrabold text-[var(--text-primary)]">
              На сегодня всё спокойно
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Как только вы пройдёте все 4 навыка в любом уроке, он сам появится здесь ровно тогда,
              когда пора освежить слова.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/lesson"
                className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2.3} />
                <span>Начать ближайший урок</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </Link>
              <Link
                href={`/${activeCourse}`}
                className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Compass className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.2} />
                <span>Открыть карту</span>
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
                    {rev.courseId === 'tr' ? 'Турецкий' : 'Английский'} · Шаг {rev.step}/4
                  </div>
                  <div className="mt-0.5 font-display text-base font-extrabold text-[var(--text-primary)]">
                    {formatUnitLabel(rev.unitId)}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {STEP_LABELS[rev.step]?.interval}
                  </div>
                </div>
                <Link
                  href={unitIdToHref(rev.unitId, rev.courseId)}
                  className="btn-3d inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-b-3 border-[var(--accent-terracotta-lip)] bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
                >
                  <span>Повторить</span>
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
            Запланированные повторения ({upcomingReviews.length})
          </h2>
        </div>

        {upcomingReviews.length === 0 ? (
          <div className="surface-subtle mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Здесь появятся пройденные уроки с датой следующего интервала повторения.
            </p>
            <Link
              href={`/${activeCourse}`}
              className="btn-3d inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span>Выбрать урок</span>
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
                    Шаг {rev.step}/4 · {STEP_LABELS[rev.step]?.interval}
                  </div>
                  <div className="mt-0.5 font-display font-extrabold text-[var(--text-primary)]">
                    {formatUnitLabel(rev.unitId)}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Дата: {new Date(rev.dueAt).toLocaleDateString('ru-RU')}
                  </div>
                </div>
                <Link
                  href={unitIdToHref(rev.unitId, rev.courseId)}
                  className="btn-3d inline-flex min-h-10 items-center rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  Открыть
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
