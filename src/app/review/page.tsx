'use client';

import { ArrowRight, Bell, Calendar, RotateCw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useAppState } from '@/components/providers/app-provider';

const STEP_LABELS: Record<number, { interval: string; desc: string }> = {
  1: { interval: 'Через 1 день', desc: 'Первое закрепление 12 слов вслух' },
  2: { interval: 'Через 3 дня', desc: 'Быстрый повтор слов и 1–2 мини-игр' },
  3: { interval: 'Через 7 дней', desc: 'Недельная проверка памяти' },
  4: { interval: 'Через 14 дней', desc: 'Финальное закрепление юнита' },
  5: { interval: 'Освоен полностью', desc: 'Все 4 цикла успешно пройдены' },
};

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
      {/* Warm ceramic backdrop circle */}
      <circle cx="90" cy="62" r="46" className="fill-[#F3ECE1] dark:fill-[#242D37]" />
      {/* Stylized notebook card */}
      <rect
        x="48"
        y="26"
        width="84"
        height="68"
        rx="14"
        className="fill-[#FFFDF9] stroke-[#D5C7B4] dark:fill-[#1C232B] dark:stroke-[#3D4854]"
        strokeWidth="2"
      />
      {/* Top ceramic header stripe */}
      <path
        d="M50 38C50 32.4772 54.4772 28 60 28H120C125.523 28 130 32.4772 130 38V42H50V38Z"
        fill="#0D7C7B"
      />
      {/* Subtle text lines */}
      <rect
        x="62"
        y="54"
        width="38"
        height="6"
        rx="3"
        className="fill-[#E6DDD0] dark:fill-[#2D3640]"
      />
      <rect
        x="62"
        y="66"
        width="50"
        height="6"
        rx="3"
        className="fill-[#E6DDD0] dark:fill-[#2D3640]"
      />
      <rect
        x="62"
        y="78"
        width="28"
        height="6"
        rx="3"
        className="fill-[#E6DDD0] dark:fill-[#2D3640]"
      />
      {/* Floating olive check medallion */}
      <circle cx="128" cy="78" r="16" fill="#2E9E6B" />
      <path
        d="M121.5 78L126 82.5L135 73.5"
        stroke="#FFFDF9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Terracotta spark accent */}
      <circle cx="42" cy="40" r="5" fill="#E06D3B" opacity="0.85" />
      <circle cx="144" cy="36" r="3.5" fill="#0D7C7B" opacity="0.55" />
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
  const starterUnitHref =
    activeCourse === 'tr' ? '/tr/units/1-1-food-and-drinks' : '/en/units/1-1-learn-basic-phrases';

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <header className="surface-card rounded-3xl p-4 sm:p-7">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E06D3B]/12 px-3 py-1 text-xs font-extrabold text-[#C45526] dark:bg-[#EB8558]/16 dark:text-[#F09A72]">
          <RotateCw className="h-3.5 w-3.5" strokeWidth={2.3} />
          <span>Интервальное повторение 1 → 3 → 7 → 14 дней</span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-normal text-[#1E242B] sm:text-3xl dark:text-[#F1ECE4]">
          Расписание повторений
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#5C636B] dark:text-[#A8B0B8]">
          Чтобы слова оставались в памяти надолго, возвращайтесь к пройденным юнитам через 1, 3, 7 и
          14 дней — достаточно проговорить 12 слов вслух и пройти пару быстрых упражнений.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0]/80 p-3.5 dark:border-[#2D3640] dark:bg-[#14191F]/60"
            >
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#0D7C7B] dark:text-[#4DD0CE]">
                Шаг {step} из 4
              </div>
              <div className="mt-1 font-display text-sm font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                {STEP_LABELS[step]?.interval}
              </div>
              <div className="mt-1 text-xs leading-snug text-[#5C636B] dark:text-[#A8B0B8]">
                {STEP_LABELS[step]?.desc}
              </div>
            </div>
          ))}
        </div>
      </header>

      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E06D3B]/12 text-[#C45526] dark:bg-[#EB8558]/16 dark:text-[#F09A72]">
            <Bell className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
            Готовы к повторению сегодня ({dueReviews.length})
          </h2>
        </div>

        {dueReviews.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-[#FAF6F0]/80 px-5 py-8 text-center dark:bg-[#14191F]/60">
            <EmptyReviewIllustration />
            <h3 className="mt-3 font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
              На сегодня всё спокойно
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#5C636B] dark:text-[#A8B0B8]">
              Как только вы пройдёте все 4 навыка в любом юните, он сам появится здесь ровно тогда,
              когда пора освежить слова.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={starterUnitHref}
                className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-5 py-3 text-sm font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2.3} />
                <span>Перейти к ближайшему уроку</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </Link>
              <Link
                href={`/${activeCourse}`}
                className="btn-3d inline-flex items-center gap-1.5 rounded-2xl border border-b-2 border-[#DDD2C3] bg-[#FFFDF9] px-4 py-3 text-sm font-bold text-[#1E242B] hover:bg-[#F3ECE1] dark:border-[#36414D] dark:bg-[#1C232B] dark:text-[#F1ECE4]"
              >
                <span>Открыть карту курса</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {dueReviews.map((rev) => (
              <div
                key={rev.unitId}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E06D3B]/35 bg-[#E06D3B]/8 p-4 dark:border-[#EB8558]/30 dark:bg-[#EB8558]/10"
              >
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#C45526] dark:text-[#F09A72]">
                    {rev.courseId === 'tr' ? 'Турецкий' : 'Английский'} · Шаг {rev.step}/4
                  </div>
                  <div className="mt-0.5 font-display text-base font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                    Юнит {rev.unitId}
                  </div>
                  <div className="text-xs text-[#5C636B] dark:text-[#A8B0B8]">
                    {STEP_LABELS[rev.step]?.interval}
                  </div>
                </div>
                <Link
                  href={unitIdToHref(rev.unitId, rev.courseId)}
                  className="btn-3d inline-flex shrink-0 items-center gap-1.5 rounded-xl border-b-3 border-[#A84A22] bg-[#E06D3B] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#C85C32]"
                >
                  <span>Повторить</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0D7C7B]/12 text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]">
            <Calendar className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
            Запланированные повторения ({upcomingReviews.length})
          </h2>
        </div>

        {upcomingReviews.length === 0 ? (
          <p className="mt-3 text-sm text-[#5C636B] dark:text-[#A8B0B8]">
            Здесь появятся юниты, которые уже ждут следующего интервала повторения.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {upcomingReviews.map((rev) => (
              <div
                key={rev.unitId}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0]/60 p-4 dark:border-[#2D3640] dark:bg-[#14191F]/50"
              >
                <div>
                  <div className="text-xs font-bold text-[#0D7C7B] dark:text-[#4DD0CE]">
                    Шаг {rev.step}/4 · {STEP_LABELS[rev.step]?.interval}
                  </div>
                  <div className="mt-0.5 font-display font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                    Юнит {rev.unitId}
                  </div>
                  <div className="text-xs text-[#5C636B] dark:text-[#A8B0B8]">
                    Дата: {new Date(rev.dueAt).toLocaleDateString('ru-RU')}
                  </div>
                </div>
                <Link
                  href={unitIdToHref(rev.unitId, rev.courseId)}
                  className="btn-3d rounded-xl border border-b-2 border-[#DDD2C3] bg-[#FFFDF9] px-3.5 py-2 text-xs font-bold text-[#1E242B] hover:bg-[#F3ECE1] dark:border-[#36414D] dark:bg-[#1C232B] dark:text-[#F1ECE4]"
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
