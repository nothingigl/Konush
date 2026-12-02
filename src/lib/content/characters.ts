export interface CharacterPersona {
  id: 'elif' | 'kemal' | 'zeynep' | 'emre';
  name_ru: string;
  role_ru: string;
  greeting_tr: string;
  greeting_en: string;
  avatar: string;
  badgeClass: string;
}

export type ReactionKind = 'correct' | 'combo3' | 'combo5' | 'almost' | 'incorrect';

const CHARACTER_REACTIONS: Record<CharacterPersona['id'], Record<ReactionKind, string[]>> = {
  elif: {
    correct: ['Отлично получилось!', 'Очень естественно звучит.', 'Супер, идём дальше!'],
    combo3: ['Серия x3! Как в стамбульской кофейне.', 'Три подряд — отличный ритм!'],
    combo5: ['Пять без ошибок! Ты уже чувствуешь язык.', 'Потрясающий темп — так держать!'],
    almost: ['Почти в точку — обрати внимание на мелочь.', 'Очень близко, засчитываю!'],
    incorrect: [
      'Ничего страшного, сейчас закрепим.',
      'Спокойно — с первого раза не обязано выйти.',
    ],
  },
  kemal: {
    correct: ['Точно в цель.', 'Отличный шаг вперёд.', 'Уверенно и аккуратно!'],
    combo3: ['Серия x3 — отличная концентрация!', 'Три верных подряд, молодец.'],
    combo5: ['Пять подряд! Система работает.', 'Высокий класс — отличный темп!'],
    almost: ['Почти идеально, запомни этот нюанс.', 'Совсем близко к эталону!'],
    incorrect: [
      'Хорошая попытка — посмотри на подсказку ниже.',
      'Ошибки помогают памяти закрепить форму.',
    ],
  },
  zeynep: {
    correct: ['Класс! Очень живо.', 'Здорово, прямо в точку!', 'Лёгкий и точный ответ.'],
    combo3: ['Серия x3 — ты на волне!', 'Три подряд без пауз, круто!'],
    combo5: ['Пять подряд — настоящий прорыв!', 'Невероятная серия, продолжаем!'],
    almost: ['Почти идеально — крошечная поправка.', 'Очень близко, ты на верном пути!'],
    incorrect: [
      'Не переживай, в следующий раз точно вспомнишь.',
      'Запомни эту форму — она скоро пригодится.',
    ],
  },
  emre: {
    correct: ['Есть! Чёткий ответ.', 'Отличная работа!', 'Точно! Двигаемся дальше.'],
    combo3: ['Серия x3 — отличный разогрев!', 'Три подряд — уверенный темп!'],
    combo5: ['Пять без промахов — мощный результат!', 'Отличный ритм, так держать!'],
    almost: ['Почти идеально — чуть подправим деталь.', 'Хороший ход, совсем рядом!'],
    incorrect: [
      'Без штрафов — просто запомни верный вариант.',
      'Спокойно, попробуем закрепить это дальше.',
    ],
  },
};

export const CHARACTERS_MAP: Record<string, CharacterPersona> = {
  elif: {
    id: 'elif',
    name_ru: 'Элиф (Elif)',
    role_ru: 'Бариста и гид из Стамбула',
    greeting_tr: 'Merhaba! Hadi birlikte pratik yapalım!',
    greeting_en: 'Hello! Let us practice together!',
    avatar: '/characters/elif.svg',
    badgeClass:
      'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200',
  },
  kemal: {
    id: 'kemal',
    name_ru: 'Кемаль (Kemal)',
    role_ru: 'Преподаватель и путешественник',
    greeting_tr: 'Adım adım ilerleyelim!',
    greeting_en: 'Step by step, we will master this!',
    avatar: '/characters/kemal.svg',
    badgeClass:
      'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-200',
  },
  zeynep: {
    id: 'zeynep',
    name_ru: 'Зейнеп (Zeynep)',
    role_ru: 'Журналистка и любительница кино',
    greeting_tr: 'Harika bir ders bizi bekliyor!',
    greeting_en: 'A great lesson is waiting for us!',
    avatar: '/characters/zeynep.svg',
    badgeClass:
      'border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-900 dark:bg-violet-950/60 dark:text-violet-200',
  },
  emre: {
    id: 'emre',
    name_ru: 'Эмре (Emre)',
    role_ru: 'Спортсмен и шеф-повар',
    greeting_tr: 'Hazır mısın? Başlayalım!',
    greeting_en: 'Are you ready? Let us begin!',
    avatar: '/characters/emre.svg',
    badgeClass:
      'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
};

const EN_CHARACTERS_MAP: Record<string, CharacterPersona> = {
  elif: {
    ...CHARACTERS_MAP.elif!,
    name_ru: 'Эмма (Emma)',
    role_ru: 'Бариста и гид из Лондона',
  },
  kemal: {
    ...CHARACTERS_MAP.kemal!,
    name_ru: 'Лиам (Liam)',
    role_ru: 'Преподаватель и путешественник',
  },
  zeynep: {
    ...CHARACTERS_MAP.zeynep!,
    name_ru: 'Хлоя (Chloe)',
    role_ru: 'Журналистка и любительница кино',
  },
  emre: {
    ...CHARACTERS_MAP.emre!,
    name_ru: 'Ноа (Noah)',
    role_ru: 'Спортсмен и шеф-повар',
  },
};

export function getCharacterPersona(
  characterId: string,
  course: 'tr' | 'en' = 'tr',
): CharacterPersona {
  if (course === 'en') {
    return EN_CHARACTERS_MAP[characterId] ?? EN_CHARACTERS_MAP.elif!;
  }
  return CHARACTERS_MAP[characterId] ?? CHARACTERS_MAP.elif!;
}

export function getCharacterReaction(
  characterId: string,
  kind: ReactionKind,
  seed: number,
  course: 'tr' | 'en' = 'tr',
): string {
  const persona = getCharacterPersona(characterId, course);
  const pool = CHARACTER_REACTIONS[persona.id][kind];
  const line = pool[Math.abs(seed) % pool.length]!;
  if (course === 'en') {
    return line.replace('стамбульской кофейне', 'лондонской кофейне');
  }
  return line;
}
