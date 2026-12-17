'use client';

import { ArrowRight, Flag, Layers, MessageCircle, RotateCw, Users, WifiOff } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n/use-i18n';

export default function AboutPage() {
  const { pick } = useI18n();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:py-10">
      <section className="surface-card rounded-3xl p-6 sm:p-8">
        <span className="inline-block rounded-full bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-primary)]">
          {pick('О проекте Konuş!', 'Konuş! жобасы туралы')}
        </span>
        <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {pick(
            'Бесплатная практика турецкого и английского по 4 навыкам',
            '4 дағды бойынша түрік және ағылшын тілдерін тегін жаттықтыру',
          )}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          <strong className="text-[var(--text-primary)]">Konuş!</strong>{' '}
          {pick(
            '(«Говори!» по-турецки) создан для русскоязычных и казахоязычных учеников, которые хотят практиковать живой турецкий и английский языки короткими сессиями по 10–15 минут в день без подписок, без рекламы и без искусственных штрафов вроде сгорающих «сердец».',
            '(түрікше «Сөйле!») — жазылымсыз, жарнамасыз және жанып кететін «жүректер» сияқты жасанды айыппұлдарсыз күніне 10–15 минуттық қысқа сессиялармен тірі түрік және ағылшын тілдерін үйренгісі келетін оқушыларға арналған.',
          )}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="surface-subtle rounded-2xl p-4">
            <div className="flex items-center gap-2 font-display font-extrabold text-[var(--text-primary)]">
              <Layers className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.2} />
              <h2>{pick('Четыре навыка в каждом юните', 'Әр юнитте төрт дағды')}</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {pick(
                'Каждый юнит включает 12 новых слов и 4 полноценные мини-игры: сборку и письмо, понимание на слух, говорение вслух с проверкой произношения и осмысленное чтение диалогов.',
                'Әр юнитте 12 жаңа сөз және 4 толыққанды мини-ойын бар: құрастыру мен жазу, тыңдап түсіну, айтылымды тексере отырып дауыстап сөйлеу және диалогтарды мағыналы оқу.',
              )}
            </p>
          </div>

          <div className="surface-subtle rounded-2xl p-4">
            <div className="flex items-center gap-2 font-display font-extrabold text-[var(--text-primary)]">
              <RotateCw className="h-4 w-4 text-[var(--accent-terracotta)]" strokeWidth={2.2} />
              <h2>{pick('Повторение 1 → 3 → 7 → 14 дней', '1 → 3 → 7 → 14 күн қайталау')}</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {pick(
                'Чтобы слова перешли в активный запас, приложение автоматически напоминает повторить пройденный юнит через 1, 3, 7 и 14 дней.',
                'Сөздер белсенді сөздік қорға өтуі үшін қолданба өтілген юнитті 1, 3, 7 және 14 күннен кейін қайталауды автоматты түрде еске салады.',
              )}
            </p>
          </div>

          <div className="surface-subtle rounded-2xl p-4">
            <div className="flex items-center gap-2 font-display font-extrabold text-[var(--text-primary)]">
              <WifiOff className="h-4 w-4 text-[var(--accent-olive)]" strokeWidth={2.2} />
              <h2>
                {pick(
                  'Работает офлайн на любом устройстве',
                  'Кез келген құрылғыда офлайн жұмыс істейді',
                )}
              </h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {pick(
                'Открытые и сохранённые юниты работают без сети (IndexedDB + Service Worker). При входе в аккаунт прогресс синхронизируется между телефоном и компьютером.',
                'Ашылған және сақталған юниттер желісіз жұмыс істейді (IndexedDB + Service Worker). Аккаунтқа кірген кезде прогресс телефон мен компьютер арасында синхрондалады.',
              )}
            </p>
          </div>

          <div className="surface-subtle rounded-2xl p-4">
            <div className="flex items-center gap-2 font-display font-extrabold text-[var(--text-primary)]">
              <Users className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.2} />
              <h2>{pick('4 персонажа-наставника', '4 тәлімгер кейіпкер')}</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {pick(
                'Уроки ведут Элиф, Кемаль, Зейнеп и Эмре. Все учебные материалы подготовлены специально для этого проекта и открыты бесплатно.',
                'Сабақтарды Элиф, Кемаль, Зейнеп және Эмре жүргізеді. Барлық оқу материалдары осы жоба үшін арнайы дайындалған және тегін ашық.',
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/tr"
            className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            <span>{pick('Турецкий курс', 'Түрік тілі курсы')}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
          </Link>
          <Link
            href="/en"
            className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border border-b-3 border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <span>{pick('Английский курс', 'Ағылшын тілі курсы')}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
          </Link>
        </div>
      </section>

      <section id="feedback" className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta-text)]">
            <MessageCircle className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
            {pick(
              'Обратная связь и сообщения об ошибках',
              'Кері байланыс және қате туралы хабарлау',
            )}
          </h2>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          {pick(
            'Заметили опечатку в переводе, странную фразу или баг интерфейса? Внутри любого упражнения нажмите иконку флажка ',
            'Аудармадан қате, оғаш тіркес немесе интерфейс ақауын байқадыңыз ба? Кез келген жаттығудың ішінде жоғарғы оң жақ бұрыштағы ',
          )}
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs font-bold text-[var(--text-primary)]">
            <Flag className="h-3 w-3" strokeWidth={2.2} />
            {pick('Сообщить об ошибке', 'Қате туралы хабарлау')}
          </span>{' '}
          {pick(
            'в правом верхнем углу — сообщение сохранится с точным ID задания и поможет сделать курс ещё лучше.',
            'жалауша белгішесін басыңыз — хабарлама тапсырманың нақты ID нөмірімен сақталып, курсты одан әрі жақсартуға көмектеседі.',
          )}
        </p>
      </section>
    </main>
  );
}
