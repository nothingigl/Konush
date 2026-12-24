import type { UiLang } from '../i18n/types';

export interface CharacterPersona {
  id: 'elif' | 'kemal' | 'zeynep' | 'emre';
  name_ru: string;
  name_kk: string;
  role_ru: string;
  role_kk: string;
  greeting_tr: string;
  greeting_en: string;
  avatar: string;
  badgeClass: string;
}

export type ReactionKind = 'correct' | 'combo3' | 'combo5' | 'almost' | 'incorrect';

const CHARACTER_REACTIONS_RU: Record<CharacterPersona['id'], Record<ReactionKind, string[]>> = {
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

const CHARACTER_REACTIONS_KK: Record<CharacterPersona['id'], Record<ReactionKind, string[]>> = {
  elif: {
    correct: ['Тамаша шықты!', 'Өте табиғи естіледі.', 'Керемет, алға жылжимыз!'],
    combo3: ['Қатарынан 3 рет! Ыстамбұл кофеханасындағыдай.', 'Үш рет қатарынан — тамаша қарқын!'],
    combo5: ['Бес қатесіз жауап! Тілді сезіне бастадың.', 'Керемет қарқын — осылай жалғастыр!'],
    almost: ['Дәл дерлік — ұсақ детальға назар аудар.', 'Өте жақын, қабылдадым!'],
    incorrect: [
      'Ештеңе етпейді, қазір бекітеміз.',
      'Асықпа — бірінші реттен мінсіз шығуы міндетті емес.',
    ],
  },
  kemal: {
    correct: ['Дәл нысанаға тиді.', 'Алға қарай жақсы қадам.', 'Сенімді әрі дәл!'],
    combo3: ['x3 сериясы — зейінің тамаша!', 'Қатарынан үш дұрыс жауап, жарайсың.'],
    combo5: ['Қатарынан бес рет! Жүйе жұмыс істеп тұр.', 'Жоғары деңгей — тамаша қарқын!'],
    almost: ['Мінсізге жақын, осы нюансты есте сақта.', 'Үлгіге өте жақын!'],
    incorrect: [
      'Жақсы талпыныс — төмендегі түсіндірмеге қара.',
      'Қателер есте сақтауға көмектеседі.',
    ],
  },
  zeynep: {
    correct: ['Керемет! Өте жанды шықты.', 'Тамаша, дәл өзі!', 'Жеңіл әрі дәл жауап.'],
    combo3: ['x3 сериясы — толқындасың!', 'Қатарынан үш рет мүдірмей, керемет!'],
    combo5: ['Қатарынан бес рет — нағыз серпіліс!', 'Таңғаларлық серия, жалғастырамыз!'],
    almost: ['Мінсізге сәл қалды — кішкене түзету.', 'Өте жақын, дұрыс бағыттасың!'],
    incorrect: [
      'Уайымдама, келесі жолы міндетті түрде есіңе түседі.',
      'Осы тұлғаны есте сақта — жақында қажет болады.',
    ],
  },
  emre: {
    correct: ['Бар! Нақты жауап.', 'Тамаша жұмыс!', 'Дәл! Алға жылжимыз.'],
    combo3: ['x3 сериясы — жақсы қыздырыну!', 'Қатарынан үш рет — сенімді қарқын!'],
    combo5: ['Қатесіз бес жауап — мықты нәтиже!', 'Тамаша ырғақ, осылай жалғастыр!'],
    almost: ['Мінсізге жақын — сәл ғана түзетеміз.', 'Жақсы қадам, өте жақын!'],
    incorrect: [
      'Айыппұлсыз — жай ғана дұрыс нұсқаны есте сақта.',
      'Сабырмен, мұны әрі қарай бекітеміз.',
    ],
  },
};

export const CHARACTERS_MAP: Record<string, CharacterPersona> = {
  elif: {
    id: 'elif',
    name_ru: 'Элиф (Elif)',
    name_kk: 'Элиф (Elif)',
    role_ru: 'Бариста и гид из Стамбула',
    role_kk: 'Ыстамбұлдық бариста және гид',
    greeting_tr: 'Merhaba! Hadi birlikte pratik yapalım!',
    greeting_en: 'Hello! Let us practice together!',
    avatar: '/characters/elif.webp',
    badgeClass:
      'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200',
  },
  kemal: {
    id: 'kemal',
    name_ru: 'Кемаль (Kemal)',
    name_kk: 'Кемал (Kemal)',
    role_ru: 'Преподаватель и путешественник',
    role_kk: 'Оқытушы және саяхатшы',
    greeting_tr: 'Adım adım ilerleyelim!',
    greeting_en: 'Step by step, we will master this!',
    avatar: '/characters/kemal.webp',
    badgeClass:
      'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-200',
  },
  zeynep: {
    id: 'zeynep',
    name_ru: 'Зейнеп (Zeynep)',
    name_kk: 'Зейнеп (Zeynep)',
    role_ru: 'Журналистка и любительница кино',
    role_kk: 'Журналист және кино сүйер жан',
    greeting_tr: 'Harika bir ders bizi bekliyor!',
    greeting_en: 'A great lesson is waiting for us!',
    avatar: '/characters/zeynep.webp',
    badgeClass:
      'border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-900 dark:bg-violet-950/60 dark:text-violet-200',
  },
  emre: {
    id: 'emre',
    name_ru: 'Эмре (Emre)',
    name_kk: 'Эмре (Emre)',
    role_ru: 'Спортсмен и шеф-повар',
    role_kk: 'Спортшы және бас аспаз',
    greeting_tr: 'Hazır mısın? Başlayalım!',
    greeting_en: 'Are you ready? Let us begin!',
    avatar: '/characters/emre.webp',
    badgeClass:
      'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
};

const EN_CHARACTERS_MAP: Record<string, CharacterPersona> = {
  elif: {
    ...CHARACTERS_MAP.elif!,
    name_ru: 'Эмма (Emma)',
    name_kk: 'Эмма (Emma)',
    role_ru: 'Бариста и гид из Лондона',
    role_kk: 'Лондондық бариста және гид',
  },
  kemal: {
    ...CHARACTERS_MAP.kemal!,
    name_ru: 'Лиам (Liam)',
    name_kk: 'Лиам (Liam)',
    role_ru: 'Преподаватель и путешественник',
    role_kk: 'Оқытушы және саяхатшы',
  },
  zeynep: {
    ...CHARACTERS_MAP.zeynep!,
    name_ru: 'Хлоя (Chloe)',
    name_kk: 'Хлоя (Chloe)',
    role_ru: 'Журналистка и любительница кино',
    role_kk: 'Журналист және кино сүйер жан',
  },
  emre: {
    ...CHARACTERS_MAP.emre!,
    name_ru: 'Ноа (Noah)',
    name_kk: 'Ноа (Noah)',
    role_ru: 'Спортсмен и шеф-повар',
    role_kk: 'Спортшы және бас аспаз',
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

export function getCharacterName(persona: CharacterPersona, lang: UiLang): string {
  return lang === 'kk' ? persona.name_kk : persona.name_ru;
}

export function getCharacterRole(persona: CharacterPersona, lang: UiLang): string {
  return lang === 'kk' ? persona.role_kk : persona.role_ru;
}

export function getCharacterReaction(
  characterId: string,
  kind: ReactionKind,
  seed: number,
  course: 'tr' | 'en' = 'tr',
  lang: UiLang = 'ru',
): string {
  const persona = getCharacterPersona(characterId, course);
  const reactions = lang === 'kk' ? CHARACTER_REACTIONS_KK : CHARACTER_REACTIONS_RU;
  const pool = reactions[persona.id][kind];
  const line = pool[Math.abs(seed) % pool.length]!;
  if (course === 'en') {
    if (lang === 'kk') {
      return line.replace('Ыстамбұл кофеханасындағыдай', 'Лондон кофеханасындағыдай');
    }
    return line.replace('стамбульской кофейне', 'лондонской кофейне');
  }
  return line;
}
