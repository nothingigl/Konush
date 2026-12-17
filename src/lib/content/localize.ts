import type { Course, CourseSection, Exercise, PlannedTopic, Unit, Word } from './schema';
import type { UiLang } from '../i18n/types';

function pickText(ru: string, kk: string | null | undefined, lang: UiLang): string {
  if (lang === 'kk' && typeof kk === 'string' && kk.trim().length > 0) {
    return kk;
  }
  return ru;
}

function pickNullableText(
  ru: string | null | undefined,
  kk: string | null | undefined,
  lang: UiLang,
): string | null {
  if (lang === 'kk' && typeof kk === 'string' && kk.trim().length > 0) {
    return kk;
  }
  return ru ?? null;
}

export function getCourseTitle(course: Course, lang: UiLang): string {
  return pickText(course.title_ru, course.title_kk, lang);
}

export function getCourseDescription(course: Course, lang: UiLang): string {
  return pickText(course.description_ru, course.description_kk, lang);
}

export function getSectionTitle(section: CourseSection, lang: UiLang): string {
  return pickText(section.title_ru, section.title_kk, lang);
}

export function getSectionDescription(section: CourseSection, lang: UiLang): string {
  return pickText(section.description_ru, section.description_kk, lang);
}

export function getPlannedTopicTitle(topic: PlannedTopic, lang: UiLang): string {
  return pickText(topic.title_ru, topic.title_kk, lang);
}

export function getUnitTitle(unit: Pick<Unit, 'title_ru' | 'title_kk'>, lang: UiLang): string {
  return pickText(unit.title_ru, unit.title_kk, lang);
}

export function getWordTranslation(word: Pick<Word, 'ru' | 'kk'>, lang: UiLang): string {
  return pickText(word.ru, word.kk, lang);
}

export function getExercisePrompt(exercise: Exercise, lang: UiLang): string {
  return pickText(exercise.prompt_ru, exercise.prompt_kk, lang);
}

export function getExerciseExplain(exercise: Exercise, lang: UiLang): string | null {
  return pickNullableText(exercise.explain_ru, exercise.explain_kk, lang);
}

export function getExerciseOptions(
  exercise: Extract<Exercise, { type: 'multiple_choice' | 'listen_choose' }>,
  lang: UiLang,
): string[] {
  if (
    lang === 'kk' &&
    Array.isArray(exercise.options_kk) &&
    exercise.options_kk.length === exercise.options.length
  ) {
    return exercise.options_kk;
  }
  return exercise.options;
}

export function getExercisePairs(
  exercise: Extract<Exercise, { type: 'match_pairs' }>,
  lang: UiLang,
): Array<{ left: string; right: string }> {
  if (
    lang === 'kk' &&
    Array.isArray(exercise.pairs_kk) &&
    exercise.pairs_kk.length === exercise.pairs.length
  ) {
    return exercise.pairs_kk;
  }
  return exercise.pairs;
}

export function getExerciseSourceText(
  exercise: Extract<Exercise, { type: 'build_sentence' | 'type_answer' }>,
  lang: UiLang,
): string | null {
  return pickNullableText(exercise.source_text, exercise.source_text_kk, lang);
}

export function getExerciseQuestionText(
  exercise: Extract<Exercise, { type: 'multiple_choice' }>,
  lang: UiLang,
): string | null {
  return pickNullableText(exercise.question_text, exercise.question_text_kk, lang);
}

export function getExerciseAccepted(
  exercise: Extract<Exercise, { type: 'type_answer' }>,
  lang: UiLang,
): string[] {
  if (lang === 'kk' && Array.isArray(exercise.accepted_kk) && exercise.accepted_kk.length > 0) {
    return exercise.accepted_kk;
  }
  return exercise.accepted;
}

export function getExerciseOddItems(
  exercise: Extract<Exercise, { type: 'odd_one_out' }>,
  lang: UiLang,
): string[] {
  if (
    lang === 'kk' &&
    Array.isArray(exercise.items_kk) &&
    exercise.items_kk.length === exercise.items.length
  ) {
    return exercise.items_kk;
  }
  return exercise.items;
}

export function getExerciseTranslation(
  exercise: Extract<Exercise, { type: 'word_card' | 'speak_repeat' }>,
  lang: UiLang,
): string | null {
  return pickNullableText(exercise.translation_ru, exercise.translation_kk, lang);
}

export function getWordCardExampleText(
  exercise: Extract<Exercise, { type: 'word_card' }>,
  lang: UiLang,
): string | null {
  return pickNullableText(exercise.example_text, exercise.example_text_kk, lang);
}

export function getWordCardExampleTranslation(
  exercise: Extract<Exercise, { type: 'word_card' }>,
  lang: UiLang,
): string | null {
  return pickNullableText(exercise.example_ru, exercise.example_kk, lang);
}

export function getReadPassage(
  exercise: Extract<Exercise, { type: 'read_comprehension' }>,
  lang: UiLang,
): string {
  return pickText(exercise.passage, exercise.passage_kk, lang);
}

export function getReadQuestionText(
  question: Extract<Exercise, { type: 'read_comprehension' }>['questions'][number],
  lang: UiLang,
): string {
  return pickText(question.question_ru, question.question_kk, lang);
}

export function getReadQuestionOptions(
  question: Extract<Exercise, { type: 'read_comprehension' }>['questions'][number],
  lang: UiLang,
): string[] | undefined {
  if (!question.options) return undefined;
  if (
    lang === 'kk' &&
    Array.isArray(question.options_kk) &&
    question.options_kk.length === question.options.length
  ) {
    return question.options_kk;
  }
  return question.options;
}

export function getReadQuestionAccepted(
  question: Extract<Exercise, { type: 'read_comprehension' }>['questions'][number],
  lang: UiLang,
): string[] {
  if (lang === 'kk' && Array.isArray(question.accepted_kk) && question.accepted_kk.length > 0) {
    return question.accepted_kk;
  }
  return question.accepted;
}
