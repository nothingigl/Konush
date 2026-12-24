'use client';

import type { LucideIcon } from 'lucide-react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Bug,
  Check,
  CheckCircle2,
  Construction,
  Flag,
  Flame,
  Gauge,
  Headphones,
  Lightbulb,
  Loader2,
  Map as MapIcon,
  Mic,
  PenLine,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  triggerAlmostFeedback,
  triggerCelebrateFeedback,
  triggerErrorFeedback,
  triggerSuccessFeedback,
  triggerTapFeedback,
} from '@/lib/audio/feedback';
import type { SpeakingEvaluation } from '@/lib/audio/speaking-evaluator';
import {
  playReferenceAudio,
  preloadReferenceAudio,
  stopReferenceAudio,
  useAudioPlaybackState,
} from '@/lib/audio/speech';
import {
  getCharacterName,
  getCharacterPersona,
  getCharacterReaction,
} from '@/lib/content/characters';
import {
  getExerciseAccepted,
  getExerciseExplain,
  getExerciseOddItems,
  getExerciseOptions,
  getExercisePairs,
  getExercisePrompt,
  getExerciseQuestionText,
  getExerciseSourceText,
  getExerciseTranslation,
  getReadPassage,
  getReadQuestionAccepted,
  getReadQuestionOptions,
  getReadQuestionText,
  getUnitTitle,
  getWordCardExampleText,
  getWordCardExampleTranslation,
} from '@/lib/content/localize';
import { checkTypedAnswer } from '@/lib/content/normalize';
import {
  cleanOptionLabels,
  createDerangedOrder,
  createSeededOrder,
  stripTranslationHint,
} from '@/lib/content/options';
import type { Exercise, Unit } from '@/lib/content/schema';
import type { SkillKey } from '@/lib/db/dexie';
import { getSkillLabel } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';
import { useAppState } from './providers/app-provider';
import { SpeakingExerciseCard } from './speaking-exercise-card';

const HAS_CYRILLIC_RE = /[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/;

const SKILL_META: Array<{ key: SkillKey; icon: LucideIcon }> = [
  { key: 'writing', icon: PenLine },
  { key: 'listening', icon: Headphones },
  { key: 'speaking', icon: Mic },
  { key: 'reading', icon: BookOpen },
];

const SKILL_ICONS: Record<SkillKey, LucideIcon> = {
  speaking: Mic,
  listening: Headphones,
  writing: PenLine,
  reading: BookOpen,
};

const CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const PAIR_CARD_STYLES = [
  'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/10 text-[#0A5352] dark:border-[#2BB3B1] dark:border-b-[#1B7D7C] dark:bg-[#2BB3B1]/15 dark:text-[#A4ECEA]',
  'border-[#E06D3B] border-b-[#A84A22] bg-[#E06D3B]/10 text-[#963E1B] dark:border-[#EB8558] dark:border-b-[#B6532A] dark:bg-[#EB8558]/15 dark:text-[#FAD0BC]',
  'border-[#2E9E6B] border-b-[#217C52] bg-[#2E9E6B]/10 text-[#1D6342] dark:border-[#44B983] dark:border-b-[#2A875D] dark:bg-[#44B983]/15 dark:text-[#B5EDD2]',
  'border-[#3A5A6E] border-b-[#253B48] bg-[#3A5A6E]/10 text-[#253B48] dark:border-[#6A99B5] dark:border-b-[#466B82] dark:bg-[#6A99B5]/15 dark:text-[#CBE1EE]',
  'border-[#B8862D] border-b-[#8A611B] bg-[#B8862D]/10 text-[#7A5516] dark:border-[#D9A74C] dark:border-b-[#A3792D] dark:bg-[#D9A74C]/15 dark:text-[#F5DFAF]',
  'border-[#7C5A86] border-b-[#593D61] bg-[#7C5A86]/10 text-[#593D61] dark:border-[#A882B3] dark:border-b-[#7A5A84] dark:bg-[#A882B3]/15 dark:text-[#E5D2EB]',
];

const PAIR_PILL_STYLES = [
  'bg-[#0D7C7B] text-[#FFFDF9] dark:bg-[#2BB3B1] dark:text-[#14191F]',
  'bg-[#E06D3B] text-[#FFFDF9] dark:bg-[#EB8558] dark:text-[#14191F]',
  'bg-[#2E9E6B] text-[#FFFDF9] dark:bg-[#44B983] dark:text-[#14191F]',
  'bg-[#3A5A6E] text-[#FFFDF9] dark:bg-[#6A99B5] dark:text-[#14191F]',
  'bg-[#B8862D] text-[#FFFDF9] dark:bg-[#D9A74C] dark:text-[#14191F]',
  'bg-[#7C5A86] text-[#FFFDF9] dark:bg-[#A882B3] dark:text-[#14191F]',
];

export function LessonPlayerClient({
  unit,
  skill,
  embeddedOnHome = false,
  onSelectSkill,
  onContinueNext,
}: {
  unit: Unit;
  skill: SkillKey;
  embeddedOnHome?: boolean;
  onSelectSkill?: (skill: SkillKey) => void;
  onContinueNext?: () => void;
}) {
  const { profile, unitProgressMap, completeSkillSession, submitFeedback } = useAppState();
  const { lang, pick } = useI18n();
  const audioState = useAudioPlaybackState();
  const speechRate = profile.speechRate;
  const exercises = unit.skills[skill].exercises;
  const persona = getCharacterPersona(unit.character, unit.course);
  const unitTitle = getUnitTitle(unit, lang);
  const personaName = getCharacterName(persona, lang);
  const unitProgress = unitProgressMap[unit.id];
  const ActiveSkillIcon = SKILL_ICONS[skill];
  const reportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      stopReferenceAudio();
      if (reportTimerRef.current !== null) {
        window.clearTimeout(reportTimerRef.current);
        reportTimerRef.current = null;
      }
    };
  }, []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [startTimeMs] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);

  // Per-exercise interaction state
  const [textInput, setTextInput] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);
  const [orderedList, setOrderedList] = useState<string[]>(() => {
    const first = exercises[0];
    return first?.type === 'order_items' ? [...first.items_shuffled] : [];
  });
  const [selectedMatchLeft, setSelectedMatchLeft] = useState<number | null>(null);
  const [selectedMatchRight, setSelectedMatchRight] = useState<number | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Array<{ left: number; right: number }>>([]);
  const [readingAnswers, setReadingAnswers] = useState<Record<number, number>>({});

  // Verified client-side speaking state (Web Audio VAD + Web Speech API >= 75% match)
  const [speakingPassed, setSpeakingPassed] = useState(false);
  const [speakingEvaluation, setSpeakingEvaluation] = useState<SpeakingEvaluation | null>(null);

  const handleSpeakingPassedChange = useCallback(
    (passed: boolean, evaluation: SpeakingEvaluation | null) => {
      setSpeakingPassed(passed);
      setSpeakingEvaluation(evaluation);
    },
    [],
  );

  // Feedback banner state
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'almost_correct' | 'incorrect';
    title: string;
    detail: string | null;
    explain: string | null;
  } | null>(null);

  // "Report an issue" state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const currentExercise: Exercise | undefined = exercises[currentIndex];
  const isTr = unit.course === 'tr';

  // Preload audio clips for the current and next 2 exercises so playback is instant
  useEffect(() => {
    const upcoming = exercises
      .slice(currentIndex, currentIndex + 3)
      .map((item) => item.audio)
      .filter((a): a is string => Boolean(a));
    if (upcoming.length > 0) {
      preloadReferenceAudio(upcoming);
    }
  }, [currentIndex, exercises]);

  // Memoize deterministic option shuffles and label cleanups per exercise ID and active UI language
  const exerciseMeta = useMemo(() => {
    if (!currentExercise) return null;
    switch (currentExercise.type) {
      case 'listen_choose':
      case 'multiple_choice': {
        const localizedOptions = getExerciseOptions(currentExercise, lang);
        return {
          kind: 'choice' as const,
          cleanedOptions: cleanOptionLabels(localizedOptions),
          optionOrder: createSeededOrder(localizedOptions.length, `${currentExercise.id}:options`),
        };
      }
      case 'odd_one_out': {
        const localizedItems = getExerciseOddItems(currentExercise, lang);
        return {
          kind: 'odd' as const,
          cleanedItems: cleanOptionLabels(localizedItems),
          itemOrder: createSeededOrder(localizedItems.length, `${currentExercise.id}:odd`),
        };
      }
      case 'build_sentence':
        return {
          kind: 'bank' as const,
          bankOrder: createSeededOrder(currentExercise.bank.length, `${currentExercise.id}:bank`),
        };
      case 'match_pairs': {
        const localizedPairs = getExercisePairs(currentExercise, lang);
        const leftOrder = createSeededOrder(localizedPairs.length, `${currentExercise.id}:left`);
        return {
          kind: 'pairs' as const,
          cleanedLeft: cleanOptionLabels(localizedPairs.map((p) => p.left)),
          cleanedRight: cleanOptionLabels(localizedPairs.map((p) => p.right)),
          leftOrder,
          rightOrder: createDerangedOrder(leftOrder, `${currentExercise.id}:right`),
        };
      }
      case 'read_comprehension':
        return {
          kind: 'reading' as const,
          questions: currentExercise.questions.map((q, qIdx) => {
            const opts = getReadQuestionOptions(q, lang);
            return {
              cleanedOptions: opts ? cleanOptionLabels(opts) : null,
              optionOrder: opts
                ? createSeededOrder(opts.length, `${currentExercise.id}:q${qIdx}`)
                : null,
            };
          }),
        };
      default:
        return null;
    }
  }, [currentExercise, lang]);

  const getSkillDone = (sk: SkillKey): boolean => {
    if (!unitProgress) return false;
    switch (sk) {
      case 'speaking':
        return unitProgress.speakingBest !== null;
      case 'listening':
        return unitProgress.listeningBest !== null;
      case 'writing':
        return unitProgress.writingBest !== null;
      case 'reading':
        return unitProgress.readingBest !== null;
    }
  };

  if (!currentExercise && !finished) {
    return (
      <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E06D3B]/12 text-[#C45526] dark:bg-[#EB8558]/15 dark:text-[#F09A72]">
          <Construction className="h-8 w-8" strokeWidth={2.1} />
        </div>
        <h1 className="font-display text-xl font-extrabold">
          {pick('В этом навыке пока нет упражнений', 'Бұл дағдыда әзірге жаттығулар жоқ')}
        </h1>
        <Link
          href={`/${unit.course}`}
          className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-5 py-3 text-sm font-extrabold text-[#FFFDF9] hover:bg-[#0A6766]"
        >
          <MapIcon className="h-4 w-4" strokeWidth={2.2} />
          <span>{pick('Открыть карту курса', 'Курс картасын ашу')}</span>
        </Link>
      </main>
    );
  }

  const canCheck = (() => {
    if (!currentExercise || feedback) return false;
    switch (currentExercise.type) {
      case 'word_card':
      case 'order_items':
        return true;
      case 'speak_repeat':
        return speakingPassed;
      case 'multiple_choice':
      case 'listen_choose':
      case 'odd_one_out':
        return selectedChoice !== null;
      case 'match_pairs':
        return matchedPairs.length >= currentExercise.pairs.length;
      case 'build_sentence':
        return selectedTiles.length > 0;
      case 'type_answer':
      case 'listen_type':
      case 'fix_bug':
        return textInput.trim().length > 0;
      case 'read_comprehension':
        return currentExercise.questions.every((_, qIdx) => readingAnswers[qIdx] !== undefined);
    }
  })();

  const handleCheckAnswer = () => {
    if (!currentExercise || feedback) return;

    const ex = currentExercise;
    let status: 'correct' | 'almost_correct' | 'incorrect' = 'incorrect';
    let detail: string | null = null;
    const correctPrefix = pick('Правильно:', 'Дұрыс жауап:');

    switch (ex.type) {
      case 'word_card': {
        status = 'correct';
        break;
      }
      case 'speak_repeat': {
        if (!speakingPassed) return;
        status = 'correct';
        if (speakingEvaluation) {
          detail = pick(
            `Совпадение: ${Math.round(speakingEvaluation.matchRatio * 100)}%`,
            `Сәйкестік: ${Math.round(speakingEvaluation.matchRatio * 100)}%`,
          );
        }
        break;
      }
      case 'multiple_choice':
      case 'listen_choose': {
        if (selectedChoice === null) return;
        status = selectedChoice === ex.correct_index ? 'correct' : 'incorrect';
        if (status === 'incorrect') {
          const cleanedOptions = cleanOptionLabels(getExerciseOptions(ex, lang));
          detail = `${correctPrefix} ${cleanedOptions[ex.correct_index]}`;
        }
        break;
      }
      case 'odd_one_out': {
        if (selectedChoice === null) return;
        status = selectedChoice === ex.odd_index ? 'correct' : 'incorrect';
        if (status === 'incorrect') {
          const cleanedItems = cleanOptionLabels(getExerciseOddItems(ex, lang));
          detail = `${pick('Лишнее:', 'Артық сөз:')} ${cleanedItems[ex.odd_index]}`;
        }
        break;
      }
      case 'match_pairs': {
        const localizedPairs = getExercisePairs(ex, lang);
        if (matchedPairs.length < localizedPairs.length) return;
        const allCorrect =
          matchedPairs.length === localizedPairs.length &&
          matchedPairs.every((pair) => pair.left === pair.right);
        status = allCorrect ? 'correct' : 'incorrect';
        if (!allCorrect) {
          const cleanedLeft = cleanOptionLabels(localizedPairs.map((p) => p.left));
          const cleanedRight = cleanOptionLabels(localizedPairs.map((p) => p.right));
          detail = `${correctPrefix} ${cleanedLeft.map((l, i) => `${l} — ${cleanedRight[i]}`).join(', ')}`;
        }
        break;
      }
      case 'build_sentence': {
        if (selectedTiles.length === 0) return;
        const assembled = selectedTiles.map((idx) => ex.bank[idx]!).join(' ');
        const check = checkTypedAnswer(assembled, ex.accepted, unit.course, lang);
        status = check.status;
        detail =
          check.status === 'almost_correct'
            ? check.hint_ru
            : check.status === 'incorrect'
              ? `${correctPrefix} ${ex.accepted[0]}`
              : null;
        break;
      }
      case 'type_answer': {
        if (!textInput.trim()) return;
        const acceptedList = getExerciseAccepted(ex, lang);
        const answerLang = HAS_CYRILLIC_RE.test(acceptedList[0] ?? '') ? lang : unit.course;
        const check = checkTypedAnswer(textInput, acceptedList, answerLang, lang);
        status = check.status;
        detail =
          check.status === 'almost_correct'
            ? check.hint_ru
            : check.status === 'incorrect'
              ? `${correctPrefix} ${acceptedList[0]}`
              : null;
        break;
      }
      case 'listen_type':
      case 'fix_bug': {
        if (!textInput.trim()) return;
        const check = checkTypedAnswer(textInput, ex.accepted, unit.course, lang);
        status = check.status;
        detail =
          check.status === 'almost_correct'
            ? check.hint_ru
            : check.status === 'incorrect'
              ? `${correctPrefix} ${ex.accepted[0]}`
              : null;
        break;
      }
      case 'order_items': {
        const isExactOrder =
          orderedList.length === ex.correct_order.length &&
          orderedList.every((item, idx) => item === ex.correct_order[idx]);
        status = isExactOrder ? 'correct' : 'incorrect';
        if (!isExactOrder) {
          detail = `${ex.correct_order.join(' → ')}`;
        }
        break;
      }
      case 'read_comprehension': {
        const allAnswered = ex.questions.every((_, qIdx) => readingAnswers[qIdx] !== undefined);
        if (!allAnswered) return;
        const allCorrect = ex.questions.every(
          (q, qIdx) => readingAnswers[qIdx] === (q.correct_index ?? 0),
        );
        status = allCorrect ? 'correct' : 'incorrect';
        if (!allCorrect) {
          detail = `${pick('Ключ:', 'Жауап кілті:')} ${ex.questions
            .map((q) => stripTranslationHint(getReadQuestionAccepted(q, lang)[0]!))
            .join('; ')}`;
        }
        break;
      }
    }

    const nextCombo = status === 'correct' || status === 'almost_correct' ? combo + 1 : 0;
    if (status === 'correct' || status === 'almost_correct') {
      setCorrectCount((prev) => prev + 1);
      setCombo(nextCombo);
    } else {
      setCombo(0);
    }

    const reactionKind =
      status === 'incorrect'
        ? 'incorrect'
        : status === 'almost_correct'
          ? 'almost'
          : nextCombo >= 5
            ? 'combo5'
            : nextCombo >= 3
              ? 'combo3'
              : 'correct';

    const title = getCharacterReaction(
      unit.character,
      reactionKind,
      currentIndex + nextCombo,
      unit.course,
      lang,
    );
    const fallbackExplain =
      status === 'incorrect'
        ? pick(
            'Без штрафов — посмотри на верный вариант выше, и слово быстро закрепится.',
            'Айыппұлсыз — жоғарыдағы дұрыс нұсқаға қараңыз, сонда сөз тез есте қалады.',
          )
        : null;

    if (status === 'correct') {
      triggerSuccessFeedback();
    } else if (status === 'almost_correct') {
      triggerAlmostFeedback();
    } else {
      triggerErrorFeedback();
    }

    setFeedback({
      status,
      title,
      detail,
      explain: getExerciseExplain(ex, lang) ?? fallbackExplain,
    });
  };

  const handleNext = async () => {
    triggerTapFeedback();
    const nextIdx = currentIndex + 1;
    if (nextIdx < exercises.length) {
      const nextExercise = exercises[nextIdx];
      setTextInput('');
      setSelectedChoice(null);
      setSelectedTiles([]);
      setSelectedMatchLeft(null);
      setSelectedMatchRight(null);
      setMatchedPairs([]);
      stopReferenceAudio();
      setReadingAnswers({});
      setFeedback(null);
      setSpeakingPassed(false);
      setSpeakingEvaluation(null);
      setOrderedList(nextExercise?.type === 'order_items' ? [...nextExercise.items_shuffled] : []);
      setCurrentIndex(nextIdx);
      return;
    }

    stopReferenceAudio();
    triggerCelebrateFeedback();

    const total = exercises.length;
    const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 100;
    const durationSeconds = Math.max(5, Math.round((Date.now() - startTimeMs) / 1000));

    await completeSkillSession({
      unitId: unit.id,
      courseId: unit.course,
      skill,
      scorePercent,
      xpEarned: 10,
      durationSeconds,
      isBoss: unit.boss,
    });

    setFinished(true);
  };

  const handleSkipSpeaking = () => {
    setCombo(0);
    void handleNext();
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentExercise || reportText.trim().length < 3) return;
    await submitFeedback({
      courseId: unit.course,
      unitId: unit.id,
      exerciseId: currentExercise.id,
      message: reportText,
    });
    setReportStatus(pick('Спасибо! Отправлено.', 'Рақмет! Жіберілді.'));
    setReportText('');
    if (reportTimerRef.current !== null) {
      window.clearTimeout(reportTimerRef.current);
    }
    reportTimerRef.current = window.setTimeout(() => {
      reportTimerRef.current = null;
      setShowReportModal(false);
      setReportStatus(null);
    }, 1300);
  };

  if (finished) {
    const accuracy =
      exercises.length > 0 ? Math.round((correctCount / exercises.length) * 100) : 100;
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-6 px-4 py-10 text-center">
        <div className="animate-float flex h-24 w-24 items-center justify-center rounded-3xl border-b-4 border-[#A84A22] bg-[#E06D3B] text-[#FFFDF9] shadow-md">
          <Trophy className="h-12 w-12" strokeWidth={2} />
        </div>

        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
            {pick('Урок пройден!', 'Сабақ аяқталды!')}
          </h1>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#5C636B] dark:text-[#A8B0B8]">
            <span>{unitTitle}</span>
            <span>·</span>
            <ActiveSkillIcon className="h-4 w-4" strokeWidth={2.2} />
            <span>{getSkillLabel(skill, lang)}</span>
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3">
          <div className="rounded-3xl border border-[#E06D3B]/30 bg-[#E06D3B]/10 p-4 dark:border-[#EB8558]/30 dark:bg-[#EB8558]/12">
            <div className="text-xs font-extrabold uppercase tracking-wide text-[#C45526] dark:text-[#F09A72]">
              {pick('Опыт', 'Тәжірибе')}
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 font-display text-3xl font-extrabold text-[#C45526] dark:text-[#F09A72]">
              <span>+10</span>
              <Zap className="h-6 w-6" strokeWidth={2.3} />
            </div>
          </div>
          <div className="rounded-3xl border border-[#2E9E6B]/30 bg-[#2E9E6B]/10 p-4 dark:border-[#44B983]/30 dark:bg-[#44B983]/12">
            <div className="text-xs font-extrabold uppercase tracking-wide text-[#217C52] dark:text-[#6CD1A2]">
              {pick('Точность', 'Дәлдік')}
            </div>
            <div className="mt-1.5 font-display text-3xl font-extrabold text-[#217C52] dark:text-[#6CD1A2]">
              {accuracy}%
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5 pt-2">
          {onContinueNext ? (
            <button
              type="button"
              onClick={onContinueNext}
              className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[#217C52] bg-[#2E9E6B] py-3.5 text-base font-extrabold text-[#FFFDF9] hover:bg-[#26875B]"
            >
              <span>{pick('Следующий раунд', 'Келесі раунд')}</span>
              <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
            </button>
          ) : (
            <Link
              href={`/${unit.course}/units/${unit.slug}`}
              className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] py-3.5 text-base font-extrabold text-[#FFFDF9] hover:bg-[#0A6766]"
            >
              <span>{pick('К навыкам юнита', 'Юнит дағдыларына')}</span>
              <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
            </Link>
          )}
          <Link
            href={`/${unit.course}`}
            className="btn-3d inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-b-3 border-[#DDD2C3] bg-[#FFFDF9] py-3 text-sm font-bold text-[#1E242B] hover:bg-[#F3ECE1] dark:border-[#36414D] dark:bg-[#1C232B] dark:text-[#F1ECE4]"
          >
            <MapIcon className="h-4 w-4 text-[#0D7C7B] dark:text-[#2BB3B1]" strokeWidth={2.2} />
            <span>{pick('Карта курса', 'Курс картасы')}</span>
          </Link>
        </div>
      </main>
    );
  }

  const ex = currentExercise!;
  const progressPct = Math.max(
    6,
    Math.round(((currentIndex + (feedback ? 1 : 0)) / exercises.length) * 100),
  );

  return (
    <main
      className={`mx-auto flex w-full max-w-2xl flex-col sm:px-5 ${
        embeddedOnHome
          ? 'min-h-[calc(100dvh-7.5rem)] sm:min-h-0 sm:py-6'
          : 'min-h-dvh sm:justify-center sm:py-8'
      }`}
    >
      {/* Unified Tactile Lesson Stage Container (full-bleed app screen on mobile, card on desktop) */}
      <div className="flex flex-1 flex-col bg-[var(--bg-surface)] sm:surface-card sm:flex-initial sm:overflow-hidden sm:rounded-3xl">
        {/* Top compact progress & 4-skill switcher bar */}
        <header
          className={`${!embeddedOnHome ? 'pt-safe' : ''} sticky top-0 z-20 space-y-3 border-b border-[var(--border-default)] bg-[var(--bg-primary)]/95 px-4 py-3 backdrop-blur-md sm:static sm:px-6 sm:py-3.5`}
        >
          <div className="flex items-center justify-between gap-2">
            {embeddedOnHome ? (
              <Link
                href={`/${unit.course}/units/${unit.slug}`}
                className="btn-3d inline-flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <MapIcon
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={2.3}
                />
                <span className="truncate">
                  {unit.section}.{unit.order} {unitTitle}
                </span>
              </Link>
            ) : (
              <Link
                href={`/${unit.course}/units/${unit.slug}`}
                aria-label={pick('Выйти из урока', 'Сабақтан шығу')}
                className="btn-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={2.4} />
              </Link>
            )}

            {!embeddedOnHome && (
              <div className="min-w-0 flex-1 text-center">
                <div className="truncate font-display text-sm font-extrabold text-[var(--text-primary)]">
                  {unitTitle}
                </div>
                <div className="text-[11px] font-bold text-[var(--text-secondary)]">
                  {unit.boss
                    ? pick('Босс-раунд', 'Босс-раунд')
                    : `${pick('Юнит', 'Юнит')} ${unit.section}.${unit.order}`}{' '}
                  · {getSkillLabel(skill, lang)}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              aria-label={pick('Сообщить об ошибке', 'Қате туралы хабарлау')}
              title={pick('Сообщить об ошибке', 'Қате туралы хабарлау')}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Flag className="h-4 w-4" strokeWidth={2.1} />
            </button>
          </div>

          {/* 4-Skill Segmented Progress Bar (always visible & switchable inside the lesson) */}
          <div
            className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1"
            role="tablist"
            aria-label={pick('4 навыка урока', 'Сабақтың 4 дағдысы')}
          >
            {SKILL_META.map((item) => {
              const active = item.key === skill;
              const done = getSkillDone(item.key);
              const hasExercises = unit.skills[item.key].exercises.length > 0;
              const SkillIcon = item.icon;
              const label = getSkillLabel(item.key, lang);
              const shortLabel =
                lang === 'kk'
                  ? item.key === 'writing'
                    ? 'Жазу'
                    : item.key === 'listening'
                      ? 'Тыңдау'
                      : item.key === 'speaking'
                        ? 'Сөйлеу'
                        : 'Оқу'
                  : item.key === 'writing'
                    ? 'Письмо'
                    : item.key === 'listening'
                      ? 'Слух'
                      : item.key === 'speaking'
                        ? 'Речь'
                        : 'Чтение';
              const itemClass = `relative flex min-h-10 items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                active
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-xs'
                  : done
                    ? 'bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)] hover:opacity-90'
                    : hasExercises
                      ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      : 'cursor-not-allowed text-[var(--text-muted)] opacity-45'
              }`;

              const inner = (
                <>
                  <SkillIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden truncate sm:inline">{label}</span>
                  {done && !active && (
                    <Check
                      className="h-3 w-3 shrink-0 text-[var(--accent-olive)]"
                      strokeWidth={3}
                    />
                  )}
                </>
              );

              if (onSelectSkill) {
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={!hasExercises}
                    onClick={() => onSelectSkill(item.key)}
                    className={itemClass}
                  >
                    {inner}
                  </button>
                );
              }

              if (!hasExercises || active) {
                return (
                  <span key={item.key} role="tab" aria-selected={active} className={itemClass}>
                    {inner}
                  </span>
                );
              }

              return (
                <Link
                  key={item.key}
                  href={`/${unit.course}/units/${unit.slug}/play/${item.key}`}
                  role="tab"
                  aria-selected={false}
                  className={itemClass}
                >
                  {inner}
                </Link>
              );
            })}
          </div>

          {/* Live Progress Bar with Sheen + Combo Pill */}
          <div className="flex items-center gap-2.5">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)] p-0.5">
              <div
                className="progress-sheen h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-olive)] transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <span className="shrink-0 text-xs font-extrabold tabular-nums text-[var(--text-secondary)]">
              {currentIndex + 1}/{exercises.length}
            </span>

            {combo >= 2 && (
              <span
                className={`animate-pop inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white ${
                  combo >= 5 ? 'bg-[var(--accent-olive)]' : 'bg-[var(--accent-terracotta)]'
                }`}
              >
                <Flame className="h-3 w-3" strokeWidth={2.4} />
                <span>
                  {combo >= 5
                    ? pick(`Темп x${combo}`, `Қарқын x${combo}`)
                    : combo >= 3
                      ? pick(`Серия x${combo}`, `Серия x${combo}`)
                      : `x${combo}`}
                </span>
              </span>
            )}
          </div>
        </header>

        {/* Main Exercise Workspace */}
        <section className="flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
          {/* Cohesive Mentor Speech Bubble */}
          <div className="flex items-center gap-3.5">
            <div
              className={`h-13 w-13 shrink-0 overflow-hidden rounded-[18px] border-2 bg-[var(--bg-elevated)] shadow-sm transition-all duration-200 ${
                feedback?.status === 'correct'
                  ? 'scale-105 border-[var(--accent-olive)]'
                  : feedback?.status === 'incorrect'
                    ? 'border-[var(--accent-danger)]'
                    : 'border-[var(--bg-surface)]'
              }`}
            >
              <Image
                src={persona.avatar}
                alt={personaName}
                width={52}
                height={52}
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <div className="relative flex-1 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0]/80 px-4 py-3 dark:border-[#2D3640] dark:bg-[#14191F]/70">
              <div className="text-[11px] font-bold text-[var(--accent-primary)]">
                {personaName}
              </div>
              <h1 className="mt-0.5 font-display text-base font-extrabold leading-snug text-[#1E242B] sm:text-lg dark:text-[#F1ECE4]">
                {getExercisePrompt(ex, lang)}
              </h1>
            </div>
          </div>

          {/* Exercise Interactive Stage */}
          <div>
            {/* 1. word_card */}
            {ex.type === 'word_card' && (
              <div className="space-y-4 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-6 text-center dark:border-[#2D3640] dark:bg-[#14191F]/70">
                <div
                  lang={unit.course}
                  className="font-display text-4xl font-extrabold tracking-tight text-[#0D7C7B] dark:text-[#4DD0CE]"
                >
                  {ex.target_text}
                </div>
                <div className="text-xl font-bold text-[#1E242B] dark:text-[#F1ECE4]">
                  {getExerciseTranslation(ex, lang)}
                </div>
                {getWordCardExampleText(ex, lang) && (
                  <div className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#5C636B] dark:border-[#2D3640] dark:bg-[#1C232B] dark:text-[#A8B0B8]">
                    <span
                      lang={unit.course}
                      className="font-bold text-[#1E242B] dark:text-[#F1ECE4]"
                    >
                      {getWordCardExampleText(ex, lang)}
                    </span>{' '}
                    — {getWordCardExampleTranslation(ex, lang)}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void playReferenceAudio({
                      text: ex.target_text,
                      course: unit.course,
                      audioRelPath: ex.audio,
                      rate: speechRate,
                      key: `ex:${ex.id}`,
                    })
                  }
                  className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-6 py-3 text-sm font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
                >
                  {audioState.status === 'loading' && audioState.key === `ex:${ex.id}` ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.4} />
                  ) : (
                    <Volume2 className="h-4 w-4" strokeWidth={2.3} />
                  )}
                  <span>
                    {audioState.status === 'loading' && audioState.key === `ex:${ex.id}`
                      ? pick('Загрузка…', 'Жүктелуде…')
                      : audioState.status === 'playing' && audioState.key === `ex:${ex.id}`
                        ? pick('Звучит…', 'Ойнатылуда…')
                        : pick('Слушать', 'Тыңдау')}
                  </span>
                </button>
              </div>
            )}

            {/* 2. speak_repeat */}
            {ex.type === 'speak_repeat' && (
              <SpeakingExerciseCard
                key={ex.id}
                course={unit.course}
                targetText={ex.target_text}
                translationRu={getExerciseTranslation(ex, lang)}
                audioRelPath={ex.audio}
                speechRate={speechRate}
                disabled={Boolean(feedback)}
                onPassedChange={handleSpeakingPassedChange}
                onSkip={handleSkipSpeaking}
              />
            )}

            {/* 3. listen_choose & multiple_choice */}
            {(ex.type === 'listen_choose' || ex.type === 'multiple_choice') &&
              (() => {
                const localizedOptions = getExerciseOptions(ex, lang);
                const cleanedOptions =
                  exerciseMeta?.kind === 'choice'
                    ? exerciseMeta.cleanedOptions
                    : cleanOptionLabels(localizedOptions);
                const optionOrder =
                  exerciseMeta?.kind === 'choice'
                    ? exerciseMeta.optionOrder
                    : createSeededOrder(localizedOptions.length, `${ex.id}:options`);
                const playKey = `ex:${ex.id}`;
                const slowKey = `ex:${ex.id}:slow`;
                const isMainLoading = audioState.status === 'loading' && audioState.key === playKey;
                const isMainPlaying = audioState.status === 'playing' && audioState.key === playKey;
                const isSlowLoading = audioState.status === 'loading' && audioState.key === slowKey;
                const isSlowPlaying = audioState.status === 'playing' && audioState.key === slowKey;
                const audioErr =
                  audioState.status === 'error' &&
                  (audioState.key === playKey || audioState.key === slowKey)
                    ? audioState.errorMessage
                    : null;
                const questionText =
                  ex.type === 'multiple_choice' ? getExerciseQuestionText(ex, lang) : null;
                return (
                  <div className="space-y-4">
                    {ex.type === 'listen_choose' ? (
                      <div className="space-y-2 py-2">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              void playReferenceAudio({
                                text: ex.transcript,
                                course: unit.course,
                                audioRelPath: ex.audio,
                                rate: speechRate,
                                key: playKey,
                              })
                            }
                            className="btn-3d flex h-14 items-center gap-2.5 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-6 text-base font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
                          >
                            {isMainLoading ? (
                              <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.4} />
                            ) : (
                              <Volume2 className="h-5 w-5" strokeWidth={2.3} />
                            )}
                            <span>
                              {isMainLoading
                                ? pick('Загрузка…', 'Жүктелуде…')
                                : isMainPlaying
                                  ? pick('Звучит…', 'Ойнатылуда…')
                                  : pick('Слушать', 'Тыңдау')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void playReferenceAudio({
                                text: ex.transcript,
                                course: unit.course,
                                audioRelPath: ex.audio,
                                rate: 0.75,
                                key: slowKey,
                              })
                            }
                            title={pick('Медленно (0.75x)', 'Баяу (0.75x)')}
                            className={`btn-3d inline-flex h-14 items-center gap-1.5 rounded-2xl border-2 border-b-4 px-4 text-xs font-extrabold transition ${
                              isSlowPlaying
                                ? 'border-[#0D7C7B] bg-[#0D7C7B]/12 text-[#0D7C7B] dark:border-[#2BB3B1] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]'
                                : 'border-[#DDD2C3] border-b-[#C9BAA5] bg-[#FAF6F0] text-[#5C636B] hover:border-[#0D7C7B] hover:text-[#0D7C7B] dark:border-[#36414D] dark:border-b-[#232C35] dark:bg-[#242D37] dark:text-[#A8B0B8]'
                            }`}
                          >
                            {isSlowLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.3} />
                            ) : (
                              <Gauge className="h-4 w-4" strokeWidth={2.2} />
                            )}
                            <span>0.75x</span>
                          </button>
                        </div>
                        {audioErr && (
                          <p
                            role="status"
                            className="text-center text-xs font-semibold text-[#C45526] dark:text-[#F09A72]"
                          >
                            {audioErr}
                          </p>
                        )}
                      </div>
                    ) : (
                      questionText && (
                        <div
                          lang={HAS_CYRILLIC_RE.test(questionText) ? lang : unit.course}
                          className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] px-4 py-4 text-center font-display text-xl font-extrabold text-[#1E242B] dark:border-[#2D3640] dark:bg-[#14191F]/70 dark:text-[#F1ECE4]"
                        >
                          {questionText}
                        </div>
                      )
                    )}

                    <div className="grid gap-2.5">
                      {optionOrder.map((origIdx, displayIdx) => {
                        const label = cleanedOptions[origIdx]!;
                        const isSelected = selectedChoice === origIdx;
                        return (
                          <button
                            key={`${origIdx}-${label}`}
                            type="button"
                            disabled={Boolean(feedback)}
                            onClick={() => setSelectedChoice(origIdx)}
                            className={`btn-3d flex items-center gap-3 rounded-2xl border-2 border-b-4 px-3.5 py-3 text-left text-sm font-bold transition ${
                              isSelected
                                ? 'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/10 text-[#0A5352] dark:border-[#2BB3B1] dark:border-b-[#1B7D7C] dark:bg-[#2BB3B1]/15 dark:text-[#E5FAF9]'
                                : 'border-[#E6DDD0] border-b-[#D5C7B4] bg-[#FFFDF9] text-[#1E242B] hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-elevated)] dark:border-[#2D3640] dark:border-b-[#1F2730] dark:bg-[#202831] dark:text-[#E5E0D8] dark:hover:border-[#2BB3B1]/50'
                            }`}
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                                isSelected
                                  ? 'bg-[#0D7C7B] text-[#FFFDF9] dark:bg-[#2BB3B1] dark:text-[#14191F]'
                                  : 'bg-[#F3ECE1] text-[#5C636B] dark:bg-[#2B3540] dark:text-[#A8B0B8]'
                              }`}
                            >
                              {CHOICE_LETTERS[displayIdx] ?? displayIdx + 1}
                            </span>
                            <span className="leading-snug">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

            {/* 4. odd_one_out */}
            {ex.type === 'odd_one_out' &&
              (() => {
                const localizedItems = getExerciseOddItems(ex, lang);
                const cleanedItems =
                  exerciseMeta?.kind === 'odd'
                    ? exerciseMeta.cleanedItems
                    : cleanOptionLabels(localizedItems);
                const itemOrder =
                  exerciseMeta?.kind === 'odd'
                    ? exerciseMeta.itemOrder
                    : createSeededOrder(localizedItems.length, `${ex.id}:odd`);
                return (
                  <div className="grid grid-cols-2 gap-3">
                    {itemOrder.map((origIdx) => {
                      const item = cleanedItems[origIdx]!;
                      const isSelected = selectedChoice === origIdx;
                      return (
                        <button
                          key={`${origIdx}-${item}`}
                          type="button"
                          disabled={Boolean(feedback)}
                          onClick={() => setSelectedChoice(origIdx)}
                          lang={unit.course}
                          className={`btn-3d rounded-2xl border-2 border-b-4 p-4 text-center font-display text-base font-extrabold transition ${
                            isSelected
                              ? 'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/10 text-[#0A5352] dark:border-[#2BB3B1] dark:border-b-[#1B7D7C] dark:bg-[#2BB3B1]/15 dark:text-[#E5FAF9]'
                              : 'border-[#E6DDD0] border-b-[#D5C7B4] bg-[#FFFDF9] text-[#1E242B] hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-elevated)] dark:border-[#2D3640] dark:border-b-[#1F2730] dark:bg-[#202831] dark:text-[#E5E0D8]'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

            {/* 5. build_sentence ("Кубики") */}
            {ex.type === 'build_sentence' &&
              (() => {
                const bankOrder =
                  exerciseMeta?.kind === 'bank'
                    ? exerciseMeta.bankOrder
                    : createSeededOrder(ex.bank.length, `${ex.id}:bank`);
                const sourceText = getExerciseSourceText(ex, lang);
                return (
                  <div className="space-y-4">
                    {sourceText && (
                      <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] px-4 py-3.5 text-center font-display text-base font-extrabold text-[#1E242B] dark:border-[#2D3640] dark:bg-[#14191F]/70 dark:text-[#F1ECE4]">
                        {sourceText}
                      </div>
                    )}

                    <div className="min-h-20 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                      {selectedTiles.length === 0 ? (
                        <div className="flex h-12 items-center justify-center gap-1.5 text-xs font-bold text-[var(--text-muted)]">
                          <Sparkles
                            className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                            strokeWidth={2.2}
                          />
                          <span>
                            {pick(
                              'Нажимай на слова ниже, чтобы собрать фразу',
                              'Сөйлем құрастыру үшін төмендегі сөздерді басыңыз',
                            )}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {selectedTiles.map((bankIdx, pos) => (
                            <button
                              key={`${bankIdx}-${pos}`}
                              type="button"
                              disabled={Boolean(feedback)}
                              onClick={() =>
                                setSelectedTiles((prev) => prev.filter((_, i) => i !== pos))
                              }
                              lang={unit.course}
                              className="tile-word-active animate-tile-spring text-sm"
                            >
                              {ex.bank[bankIdx]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                      {bankOrder.map((origIdx) => {
                        const word = ex.bank[origIdx]!;
                        const used = selectedTiles.includes(origIdx);
                        return (
                          <button
                            key={`${word}-${origIdx}`}
                            type="button"
                            disabled={used || Boolean(feedback)}
                            onClick={() => setSelectedTiles((prev) => [...prev, origIdx])}
                            lang={unit.course}
                            aria-hidden={used}
                            className={`text-sm ${used ? 'tile-word-slot' : 'tile-word'}`}
                          >
                            {word}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

            {/* 6. type_answer, listen_type, fix_bug */}
            {(ex.type === 'type_answer' || ex.type === 'listen_type' || ex.type === 'fix_bug') &&
              (() => {
                const isCyrillicExpected =
                  ex.type === 'type_answer' &&
                  HAS_CYRILLIC_RE.test(getExerciseAccepted(ex, lang)[0] ?? '');
                const typeSourceText =
                  ex.type === 'type_answer' ? getExerciseSourceText(ex, lang) : null;
                return (
                  <div className="space-y-4">
                    {ex.type === 'listen_type' && (
                      <div className="flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            void playReferenceAudio({
                              text: ex.transcript,
                              course: unit.course,
                              audioRelPath: ex.audio,
                              rate: speechRate,
                              key: `ex:${ex.id}`,
                            })
                          }
                          className="btn-3d inline-flex min-h-12 items-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-6 py-3 text-sm font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
                        >
                          {audioState.status === 'loading' && audioState.key === `ex:${ex.id}` ? (
                            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.4} />
                          ) : (
                            <Volume2 className="h-4 w-4" strokeWidth={2.3} />
                          )}
                          <span>
                            {audioState.status === 'loading' && audioState.key === `ex:${ex.id}`
                              ? pick('Загрузка…', 'Жүктелуде…')
                              : audioState.status === 'playing' && audioState.key === `ex:${ex.id}`
                                ? pick('Звучит…', 'Ойнатылуда…')
                                : pick('Слушать', 'Тыңдау')}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void playReferenceAudio({
                              text: ex.transcript,
                              course: unit.course,
                              audioRelPath: ex.audio,
                              rate: 0.75,
                              key: `ex:${ex.id}:slow`,
                            })
                          }
                          title={pick('Медленно (0.75x)', 'Баяу (0.75x)')}
                          className="btn-3d inline-flex min-h-12 items-center gap-1.5 rounded-2xl border-2 border-b-4 border-[#DDD2C3] border-b-[#C9BAA5] bg-[#FAF6F0] px-4 text-xs font-extrabold text-[#5C636B] hover:border-[#0D7C7B] hover:text-[#0D7C7B] dark:border-[#36414D] dark:border-b-[#232C35] dark:bg-[#242D37] dark:text-[#A8B0B8]"
                        >
                          <Gauge className="h-4 w-4" strokeWidth={2.2} />
                          <span>0.75x</span>
                        </button>
                      </div>
                    )}

                    {typeSourceText && (
                      <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] px-4 py-3.5 text-center font-display text-base font-extrabold text-[#1E242B] dark:border-[#2D3640] dark:bg-[#14191F]/70 dark:text-[#F1ECE4]">
                        {typeSourceText}
                      </div>
                    )}

                    {ex.type === 'fix_bug' && (
                      <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#D14949]/35 bg-[#D14949]/10 px-4 py-3.5 text-center text-base font-extrabold text-[#B83B3B] dark:border-[#E46B6B]/35 dark:bg-[#E46B6B]/12 dark:text-[#F09A9A]">
                        <Bug className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                        <span lang={unit.course} className="line-through decoration-2">
                          {ex.buggy_text}
                        </span>
                      </div>
                    )}

                    <div>
                      <input
                        type="text"
                        lang={isCyrillicExpected ? lang : unit.course}
                        disabled={Boolean(feedback)}
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && canCheck && !feedback) {
                            handleCheckAnswer();
                          }
                        }}
                        placeholder={
                          isCyrillicExpected
                            ? pick('Введи перевод...', 'Аудармасын жазыңыз...')
                            : isTr
                              ? pick('Введи по-турецки...', 'Түрікше жазыңыз...')
                              : pick('Введи по-английски...', 'Ағылшынша жазыңыз...')
                        }
                        className="w-full rounded-2xl border-2 border-[#DDD2C3] bg-[#FAF6F0] px-4 py-3.5 text-base font-bold text-[#1E242B] placeholder:text-[#8E867B] focus:border-[#0D7C7B] focus:bg-[#FFFDF9] dark:border-[#36414D] dark:bg-[#14191F] dark:text-[#F1ECE4] dark:focus:border-[#2BB3B1]"
                      />

                      {isTr && !isCyrillicExpected && (
                        <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
                          {['ç', 'ğ', 'ı', 'İ', 'ö', 'ş', 'ü'].map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              disabled={Boolean(feedback)}
                              onClick={() => setTextInput((prev) => `${prev}${ch}`)}
                              className="btn-3d rounded-xl border border-b-3 border-[#DDD2C3] border-b-[#C9BAA5] bg-[#FFFDF9] px-3 py-1.5 text-sm font-extrabold text-[#1E242B] hover:border-[#0D7C7B] dark:border-[#36414D] dark:border-b-[#232C35] dark:bg-[#202831] dark:text-[#F1ECE4]"
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

            {/* 7. match_pairs */}
            {ex.type === 'match_pairs' &&
              (() => {
                const localizedPairs = getExercisePairs(ex, lang);
                const cleanedLeft =
                  exerciseMeta?.kind === 'pairs'
                    ? exerciseMeta.cleanedLeft
                    : cleanOptionLabels(localizedPairs.map((p) => p.left));
                const cleanedRight =
                  exerciseMeta?.kind === 'pairs'
                    ? exerciseMeta.cleanedRight
                    : cleanOptionLabels(localizedPairs.map((p) => p.right));
                const leftOrder =
                  exerciseMeta?.kind === 'pairs'
                    ? exerciseMeta.leftOrder
                    : createSeededOrder(localizedPairs.length, `${ex.id}:left`);
                const rightOrder =
                  exerciseMeta?.kind === 'pairs'
                    ? exerciseMeta.rightOrder
                    : createDerangedOrder(leftOrder, `${ex.id}:right`);

                const connectPair = (leftIdx: number, rightIdx: number) => {
                  setMatchedPairs((prev) => [
                    ...prev.filter((p) => p.left !== leftIdx && p.right !== rightIdx),
                    { left: leftIdx, right: rightIdx },
                  ]);
                  setSelectedMatchLeft(null);
                  setSelectedMatchRight(null);
                };

                const handleLeftClick = (leftIdx: number) => {
                  if (feedback) return;
                  const existingIdx = matchedPairs.findIndex((p) => p.left === leftIdx);
                  if (existingIdx !== -1 && selectedMatchRight === null) {
                    setMatchedPairs((prev) => prev.filter((p) => p.left !== leftIdx));
                    return;
                  }
                  if (selectedMatchRight !== null) {
                    connectPair(leftIdx, selectedMatchRight);
                    return;
                  }
                  setSelectedMatchLeft((prev) => (prev === leftIdx ? null : leftIdx));
                };

                const handleRightClick = (rightIdx: number) => {
                  if (feedback) return;
                  const existingIdx = matchedPairs.findIndex((p) => p.right === rightIdx);
                  if (existingIdx !== -1 && selectedMatchLeft === null) {
                    setMatchedPairs((prev) => prev.filter((p) => p.right !== rightIdx));
                    return;
                  }
                  if (selectedMatchLeft !== null) {
                    connectPair(selectedMatchLeft, rightIdx);
                    return;
                  }
                  setSelectedMatchRight((prev) => (prev === rightIdx ? null : rightIdx));
                };

                return (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2.5">
                      {leftOrder.map((origIdx) => {
                        const label = cleanedLeft[origIdx]!;
                        const pairIdx = matchedPairs.findIndex((p) => p.left === origIdx);
                        const pair = pairIdx !== -1 ? (matchedPairs[pairIdx] ?? null) : null;
                        const active = selectedMatchLeft === origIdx;
                        const isCorrectAfterCheck =
                          Boolean(feedback) && pair !== null && pair.left === pair.right;
                        const isWrongAfterCheck =
                          Boolean(feedback) && pair !== null && pair.left !== pair.right;

                        const cardClass = isCorrectAfterCheck
                          ? 'border-[#2E9E6B] border-b-[#217C52] bg-[#2E9E6B]/12 text-[#1D6342] dark:border-[#44B983] dark:bg-[#44B983]/15 dark:text-[#8EE0B9]'
                          : isWrongAfterCheck
                            ? 'border-[#D14949] border-b-[#A53232] bg-[#D14949]/12 text-[#9E2F2F] dark:border-[#E46B6B] dark:bg-[#E46B6B]/15 dark:text-[#F4A6A6]'
                            : active
                              ? 'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/12 text-[#0A5352] ring-2 ring-[#0D7C7B]/30 dark:border-[#2BB3B1] dark:bg-[#2BB3B1]/15 dark:text-[#E5FAF9]'
                              : pairIdx !== -1
                                ? PAIR_CARD_STYLES[pairIdx % PAIR_CARD_STYLES.length]!
                                : 'border-[#E6DDD0] border-b-[#D5C7B4] bg-[#FFFDF9] text-[#1E242B] hover:border-[#0D7C7B]/50 dark:border-[#2D3640] dark:border-b-[#1F2730] dark:bg-[#202831] dark:text-[#F1ECE4]';

                        return (
                          <button
                            key={`left-${origIdx}-${label}`}
                            type="button"
                            disabled={Boolean(feedback)}
                            onClick={() => handleLeftClick(origIdx)}
                            lang={unit.course}
                            className={`btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-3 text-center text-sm font-extrabold transition ${cardClass}`}
                          >
                            {pairIdx !== -1 && (
                              <span
                                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${
                                  isCorrectAfterCheck
                                    ? 'bg-[#2E9E6B] text-[#FFFDF9]'
                                    : isWrongAfterCheck
                                      ? 'bg-[#D14949] text-[#FFFDF9]'
                                      : PAIR_PILL_STYLES[pairIdx % PAIR_PILL_STYLES.length]!
                                }`}
                              >
                                {isCorrectAfterCheck ? (
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                ) : isWrongAfterCheck ? (
                                  <X className="h-3 w-3" strokeWidth={3} />
                                ) : (
                                  pairIdx + 1
                                )}
                              </span>
                            )}
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5">
                      {rightOrder.map((origIdx) => {
                        const label = cleanedRight[origIdx]!;
                        const pairIdx = matchedPairs.findIndex((p) => p.right === origIdx);
                        const pair = pairIdx !== -1 ? (matchedPairs[pairIdx] ?? null) : null;
                        const active = selectedMatchRight === origIdx;
                        const isCorrectAfterCheck =
                          Boolean(feedback) && pair !== null && pair.left === pair.right;
                        const isWrongAfterCheck =
                          Boolean(feedback) && pair !== null && pair.left !== pair.right;

                        const cardClass = isCorrectAfterCheck
                          ? 'border-[#2E9E6B] border-b-[#217C52] bg-[#2E9E6B]/12 text-[#1D6342] dark:border-[#44B983] dark:bg-[#44B983]/15 dark:text-[#8EE0B9]'
                          : isWrongAfterCheck
                            ? 'border-[#D14949] border-b-[#A53232] bg-[#D14949]/12 text-[#9E2F2F] dark:border-[#E46B6B] dark:bg-[#E46B6B]/15 dark:text-[#F4A6A6]'
                            : active
                              ? 'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/12 text-[#0A5352] ring-2 ring-[#0D7C7B]/30 dark:border-[#2BB3B1] dark:bg-[#2BB3B1]/15 dark:text-[#E5FAF9]'
                              : pairIdx !== -1
                                ? PAIR_CARD_STYLES[pairIdx % PAIR_CARD_STYLES.length]!
                                : 'border-[#E6DDD0] border-b-[#D5C7B4] bg-[#FFFDF9] text-[#1E242B] hover:border-[#0D7C7B]/50 dark:border-[#2D3640] dark:border-b-[#1F2730] dark:bg-[#202831] dark:text-[#F1ECE4]';

                        return (
                          <button
                            key={`right-${origIdx}-${label}`}
                            type="button"
                            disabled={Boolean(feedback)}
                            onClick={() => handleRightClick(origIdx)}
                            className={`btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-3 py-3 text-center text-sm font-bold transition ${cardClass}`}
                          >
                            {pairIdx !== -1 && (
                              <span
                                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${
                                  isCorrectAfterCheck
                                    ? 'bg-[#2E9E6B] text-[#FFFDF9]'
                                    : isWrongAfterCheck
                                      ? 'bg-[#D14949] text-[#FFFDF9]'
                                      : PAIR_PILL_STYLES[pairIdx % PAIR_PILL_STYLES.length]!
                                }`}
                              >
                                {isCorrectAfterCheck ? (
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                ) : isWrongAfterCheck ? (
                                  <X className="h-3 w-3" strokeWidth={3} />
                                ) : (
                                  pairIdx + 1
                                )}
                              </span>
                            )}
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

            {/* 8. order_items */}
            {ex.type === 'order_items' && (
              <div className="space-y-2">
                {orderedList.map((item, idx) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0]/80 px-3.5 py-2.5 dark:border-[#2D3640] dark:bg-[#14191F]/60"
                  >
                    <span
                      lang={unit.course}
                      className="text-sm font-bold text-[#1E242B] dark:text-[#F1ECE4]"
                    >
                      <span className="mr-2.5 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#0D7C7B]/12 text-xs font-extrabold text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]">
                        {idx + 1}
                      </span>
                      {item}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label={pick('Выше', 'Жоғары')}
                        disabled={idx === 0 || Boolean(feedback)}
                        onClick={() => {
                          setOrderedList((prev) => {
                            const copy = [...prev];
                            const tmp = copy[idx - 1]!;
                            copy[idx - 1] = copy[idx]!;
                            copy[idx] = tmp;
                            return copy;
                          });
                        }}
                        className="btn-3d flex h-11 w-11 items-center justify-center rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-35"
                      >
                        <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
                      </button>
                      <button
                        type="button"
                        aria-label={pick('Ниже', 'Төмен')}
                        disabled={idx === orderedList.length - 1 || Boolean(feedback)}
                        onClick={() => {
                          setOrderedList((prev) => {
                            const copy = [...prev];
                            const tmp = copy[idx + 1]!;
                            copy[idx + 1] = copy[idx]!;
                            copy[idx] = tmp;
                            return copy;
                          });
                        }}
                        className="btn-3d flex h-11 w-11 items-center justify-center rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-35"
                      >
                        <ArrowDown className="h-4 w-4" strokeWidth={2.4} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 9. read_comprehension */}
            {ex.type === 'read_comprehension' && (
              <div className="space-y-4">
                <div className="space-y-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-4 dark:border-[#2D3640] dark:bg-[#14191F]/70">
                  <div
                    lang={unit.course}
                    className="whitespace-pre-line text-base font-semibold leading-relaxed text-[#1E242B] dark:text-[#F1ECE4]"
                  >
                    {getReadPassage(ex, lang)}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void playReferenceAudio({
                        text: ex.passage,
                        course: unit.course,
                        audioRelPath: ex.audio,
                        rate: speechRate,
                        key: `ex:${ex.id}`,
                      })
                    }
                    className="btn-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-b-2 border-[#0D7C7B]/35 bg-[#FFFDF9] px-3 py-1.5 text-xs font-extrabold text-[#0D7C7B] hover:bg-[#0D7C7B]/8 dark:border-[#2BB3B1]/40 dark:bg-[#1C232B] dark:text-[#4DD0CE]"
                  >
                    {audioState.status === 'loading' && audioState.key === `ex:${ex.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.4} />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" strokeWidth={2.3} />
                    )}
                    <span>
                      {audioState.status === 'loading' && audioState.key === `ex:${ex.id}`
                        ? pick('Загрузка…', 'Жүктелуде…')
                        : audioState.status === 'playing' && audioState.key === `ex:${ex.id}`
                          ? pick('Звучит…', 'Ойнатылуда…')
                          : pick('Слушать', 'Тыңдау')}
                    </span>
                  </button>
                </div>

                {ex.questions.map((q, qIdx) => {
                  const qMeta =
                    exerciseMeta?.kind === 'reading' ? exerciseMeta.questions[qIdx] : null;
                  const localizedOpts = getReadQuestionOptions(q, lang);
                  const cleanedOptions =
                    qMeta?.cleanedOptions ??
                    (localizedOpts ? cleanOptionLabels(localizedOpts) : null);
                  const optionOrder =
                    qMeta?.optionOrder ??
                    (localizedOpts
                      ? createSeededOrder(localizedOpts.length, `${ex.id}:q${qIdx}`)
                      : null);
                  return (
                    <div key={q.question_ru} className="space-y-2">
                      <div className="text-sm font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                        {getReadQuestionText(q, lang)}
                      </div>
                      {cleanedOptions && optionOrder && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {optionOrder.map((origIdx) => {
                            const label = cleanedOptions[origIdx]!;
                            return (
                              <button
                                key={`${origIdx}-${label}`}
                                type="button"
                                disabled={Boolean(feedback)}
                                onClick={() =>
                                  setReadingAnswers((prev) => ({ ...prev, [qIdx]: origIdx }))
                                }
                                className={`btn-3d min-h-11 rounded-xl border-2 border-b-4 px-3.5 py-2.5 text-left text-sm font-bold transition ${
                                  readingAnswers[qIdx] === origIdx
                                    ? 'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/10 text-[#0A5352] dark:border-[#2BB3B1] dark:bg-[#2BB3B1]/15 dark:text-[#E5FAF9]'
                                    : 'border-[#E6DDD0] border-b-[#D5C7B4] bg-[#FFFDF9] text-[#1E242B] hover:border-[#0D7C7B]/50 dark:border-[#2D3640] dark:border-b-[#1F2730] dark:bg-[#202831] dark:text-[#E5E0D8]'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Attached Bottom Action Dock — pinned in thumb zone on mobile */}
        <footer
          className={`sticky z-20 space-y-3 border-t px-4 pt-3.5 backdrop-blur-md sm:static sm:px-6 sm:py-4 ${
            !embeddedOnHome ? 'bottom-0 pb-safe-dock' : 'bottom-[4.25rem] pb-3.5 md:bottom-0'
          } ${
            feedback?.status === 'correct'
              ? 'border-[#2E9E6B]/30 bg-[#EDF8F2]/96 dark:border-[#44B983]/30 dark:bg-[#182B24]/96'
              : feedback?.status === 'almost_correct'
                ? 'border-[#E06D3B]/30 bg-[#FDF2EC]/96 dark:border-[#EB8558]/30 dark:bg-[#2B1F1B]/96'
                : feedback?.status === 'incorrect'
                  ? 'border-[#D14949]/30 bg-[#FBEFEF]/96 dark:border-[#E46B6B]/30 dark:bg-[#2B1B1D]/96'
                  : 'border-[#E6DDD0]/90 bg-[#FAF6F0]/96 dark:border-[#2D3640]/90 dark:bg-[#14191F]/96'
          }`}
        >
          {feedback && (
            <div
              role="status"
              className={`relative flex items-start gap-3 ${
                feedback.status === 'incorrect'
                  ? 'animate-shake text-[#9E2F2F] dark:text-[#F4A6A6]'
                  : feedback.status === 'almost_correct'
                    ? 'animate-pop text-[#963E1B] dark:text-[#FAD0BC]'
                    : 'animate-pop text-[#1D6342] dark:text-[#8EE0B9]'
              }`}
            >
              {feedback.status === 'correct' && (
                <div
                  key={`${currentIndex}-${combo}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-2"
                >
                  {[
                    { sx: '-44px', sy: '-32px', sr: '25deg', bg: 'var(--accent-primary)' },
                    { sx: '52px', sy: '-28px', sr: '-30deg', bg: 'var(--accent-terracotta)' },
                    { sx: '-24px', sy: '-48px', sr: '50deg', bg: '#f59e0b' },
                    { sx: '28px', sy: '-46px', sr: '-45deg', bg: 'var(--accent-olive)' },
                    { sx: '-60px', sy: '-6px', sr: '35deg', bg: 'var(--accent-olive)' },
                    { sx: '68px', sy: '-8px', sr: '-35deg', bg: '#f59e0b' },
                  ].map((sp, i) => (
                    <span
                      key={i}
                      className="spark-dot"
                      style={
                        {
                          '--sx': sp.sx,
                          '--sy': sp.sy,
                          '--sr': sp.sr,
                          backgroundColor: sp.bg,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              )}
              <span className="mt-0.5 shrink-0">
                {feedback.status === 'correct' ? (
                  <CheckCircle2
                    className="h-5 w-5 text-[#2E9E6B] dark:text-[#44B983]"
                    strokeWidth={2.4}
                  />
                ) : feedback.status === 'almost_correct' ? (
                  <Sparkles
                    className="h-5 w-5 text-[#E06D3B] dark:text-[#EB8558]"
                    strokeWidth={2.4}
                  />
                ) : (
                  <Lightbulb
                    className="h-5 w-5 text-[#D14949] dark:text-[#E46B6B]"
                    strokeWidth={2.4}
                  />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-base font-extrabold">{feedback.title}</div>
                {feedback.detail && (
                  <div className="mt-0.5 text-sm font-bold">{feedback.detail}</div>
                )}
                {feedback.explain && (
                  <div className="mt-0.5 text-xs font-medium opacity-85">{feedback.explain}</div>
                )}
              </div>
            </div>
          )}

          {!feedback ? (
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheckAnswer}
              className={`btn-3d w-full rounded-2xl border-b-4 py-3.5 text-base font-extrabold tracking-wide transition ${
                canCheck
                  ? 'btn-sheen border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]'
                  : 'cursor-not-allowed border-[#DDD2C3] bg-[#EDE6DA] text-[#9A9287] dark:border-[#242D37] dark:bg-[#242D37] dark:text-[#66707B]'
              }`}
            >
              {pick('Проверить', 'Тексеру')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleNext()}
              className={`btn-3d inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 py-3.5 text-base font-extrabold text-[#FFFDF9] transition ${
                feedback.status === 'incorrect'
                  ? 'border-[#A53232] bg-[#D14949] hover:bg-[#BC3D3D]'
                  : 'animate-success-pulse border-[#217C52] bg-[#2E9E6B] hover:bg-[#26875B]'
              }`}
            >
              {currentIndex + 1 < exercises.length ? (
                <>
                  <span>{pick('Дальше', 'Келесі')}</span>
                  <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
                </>
              ) : (
                <>
                  <span>{pick('Забрать +10 XP', '+10 XP алу')}</span>
                  <Zap className="h-5 w-5" strokeWidth={2.4} />
                </>
              )}
            </button>
          )}
        </footer>
      </div>

      {/* Report an issue modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/60 p-4 backdrop-blur-xs">
          <div className="animate-pop surface-card w-full max-w-md rounded-3xl p-6">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-[#E06D3B]" strokeWidth={2.3} />
              <h2 className="font-display text-lg font-extrabold">
                {pick('Сообщить об ошибке', 'Қате туралы хабарлау')}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#5C636B] dark:text-[#A8B0B8]">
              {pick('Задание:', 'Тапсырма:')} <code>{ex.id}</code>
            </p>
            <form onSubmit={(e) => void handleSubmitReport(e)} className="mt-4 space-y-3">
              <textarea
                required
                minLength={3}
                rows={3}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder={pick('Что нужно поправить?', 'Нені түзету керек?')}
                className="w-full rounded-2xl border border-[#DDD2C3] bg-[#FAF6F0] p-3 text-sm text-[#1E242B] focus:border-[#0D7C7B] dark:border-[#36414D] dark:bg-[#14191F] dark:text-[#F1ECE4]"
              />
              {reportStatus && (
                <p className="text-xs font-bold text-[#2E9E6B] dark:text-[#44B983]">
                  {reportStatus}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="min-h-11 rounded-xl border border-[#DDD2C3] px-4 py-2 text-xs font-bold text-[#5C636B] hover:bg-[#FAF6F0] dark:border-[#36414D] dark:text-[#A8B0B8]"
                >
                  {pick('Отмена', 'Бас тарту')}
                </button>
                <button
                  type="submit"
                  className="btn-3d min-h-11 rounded-xl border-b-3 border-[#085453] bg-[#0D7C7B] px-4 py-2 text-xs font-extrabold text-[#FFFDF9]"
                >
                  {pick('Отправить', 'Жіберу')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
