'use client';

import { ArrowRight, Compass } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/use-i18n';

export default function NotFoundPage() {
  const { pick } = useI18n();

  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-16 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--accent-primary-soft)] font-display text-3xl font-black text-[var(--accent-primary)]">
        404
      </div>
      <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
        {pick('Страница не найдена', 'Бет табылмады')}
      </h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        {pick(
          'Кажется, такой страницы или юнита нет. Зато все 67 юнитов турецкого и 60 юнитов английского ждут вас на карте курсов.',
          'Мұндай бет немесе юнит жоқ сияқты. Бірақ түрік тілінің 67 юниті мен ағылшын тілінің 60 юниті сізді курстар картасында күтіп тұр.',
        )}
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-1">
        <Link
          href="/"
          className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Compass className="h-4 w-4" strokeWidth={2.2} />
          <span>{pick('На карту обучения', 'Оқу картасына')}</span>
        </Link>
        <Link
          href="/tr"
          className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-b-3 border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <span>{pick('Турецкий (TR)', 'Түрік тілі (TR)')}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
        </Link>
        <Link
          href="/en"
          className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-b-3 border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <span>{pick('Английский (EN)', 'Ағылшын тілі (EN)')}</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
        </Link>
      </div>
    </main>
  );
}
