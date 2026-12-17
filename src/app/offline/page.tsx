'use client';

import { ArrowRight, Compass, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/use-i18n';

export default function OfflinePage() {
  const { pick } = useI18n();

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-4 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta)]">
        <WifiOff className="h-8 w-8" strokeWidth={2.1} />
      </div>
      <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
        {pick('Сейчас нет подключения к сети', 'Қазір интернет байланысы жоқ')}
      </h1>
      <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
        {pick(
          'Ничего страшного — все открытые и сохранённые юниты работают без интернета. Ваш прогресс надёжно сохраняется в браузере и автоматически синхронизируется, когда связь вернётся.',
          'Ештеңе етпейді — ашылған және сақталған барлық юниттер интернетсіз жұмыс істейді. Прогресіңіз браузерде сенімді сақталады және байланыс қалпына келгенде автоматты синхрондалады.',
        )}
      </p>

      <div className="flex flex-wrap justify-center gap-3 pt-1">
        <Link
          href="/tr/units/1-1-food-and-drinks"
          className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
        >
          <span>{pick('Турецкий 1.1', 'Түрік тілі 1.1')}</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
        </Link>
        <Link
          href="/en/units/1-1-learn-basic-phrases"
          className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border border-b-3 border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <span>{pick('Английский 1.1', 'Ағылшын тілі 1.1')}</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
        </Link>
        <Link
          href="/"
          className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border border-b-2 border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Compass className="h-4 w-4" strokeWidth={2.2} />
          <span>{pick('На карту', 'Картаға')}</span>
        </Link>
      </div>
    </main>
  );
}
