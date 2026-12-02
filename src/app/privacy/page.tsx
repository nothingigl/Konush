import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:py-10">
      <section className="surface-card rounded-3xl p-6 sm:p-8">
        <span className="inline-block rounded-full bg-[var(--accent-olive-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-olive-text)]">
          Конфиденциальность простым языком
        </span>
        <h1 className="mt-3 break-words font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Политика конфиденциальности
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Мы придерживаемся принципа минимального сбора данных: никаких рекламных пикселей, никаких
          сторонних трекеров и никакой продажи данных.
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--text-secondary)]">
          <div>
            <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              1. Можно заниматься вообще без регистрации
            </h2>
            <p className="mt-1">
              В гостевом режиме ваш прогресс, XP и расписание повторений хранятся только локально в
              вашем собственном браузере (IndexedDB). На сервер при этом ничего не передаётся.
            </p>
          </div>

          <div>
            <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              2. Что хранится при создании аккаунта
            </h2>
            <p className="mt-1">
              Если вы регистрируетесь для синхронизации между устройствами, в защищённой базе
              Supabase (с включённым Row Level Security, где каждый пользователь имеет доступ только
              к своим строкам) сохраняются исключительно:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>Адрес электронной почты (для входа и восстановления доступа);</li>
              <li>Выбранное вами отображаемое имя, аватар персонажа и дневная цель XP;</li>
              <li>Ваш учебный прогресс по юнитам, серия дней и расписание повторений 1/3/7/14;</li>
              <li>
                Сообщения об опечатках, которые вы сами отправляете через «Сообщить об ошибке».
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              3. Записи микрофона никогда не покидают ваш браузер
            </h2>
            <p className="mt-1">
              В упражнениях на говорение анализ уровня голоса выполняется локально в памяти вашего
              браузера через Web Audio API. Аудиозаписи вашего голоса никуда не отправляются и не
              сохраняются на наших серверах.
            </p>
          </div>

          <div>
            <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              4. Полное удаление аккаунта одной кнопкой
            </h2>
            <p className="mt-1">
              В любой момент вы можете открыть раздел{' '}
              <Link
                href="/settings"
                className="font-bold text-[var(--accent-primary)] underline underline-offset-2"
              >
                Настройки
              </Link>{' '}
              и нажать{' '}
              <strong className="text-[var(--text-primary)]">«Удалить аккаунт навсегда»</strong>.
              Эта кнопка вызывает защищённую функцию базы данных <code>delete_my_account()</code>,
              которая безвозвратно удаляет ваш аккаунт и все связанные записи прогресса в облаке и
              очищает локальную базу в браузере.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
