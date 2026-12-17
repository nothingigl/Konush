'use client';

import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mic, Square, Volume2 } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { evaluateSpokenAttempt, type SpeakingEvaluation } from '@/lib/audio/speaking-evaluator';
import { playReferenceAudio, stopReferenceAudio, useAudioPlaybackState } from '@/lib/audio/speech';
import type { CourseId } from '@/lib/content/schema';
import type { UiLang } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onaudiostart: ((event: Event) => void) | null;
  onspeechstart: ((event: Event) => void) | null;
  onspeechend: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onnomatch: ((event: Event) => void) | null;
  onend: ((event: Event) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function isUnsupportedIosPwa(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    navWithStandalone.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;
  return isIos && isStandalone;
}

const noopSubscribe = () => () => {};

function getClientSpeechSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor()) && !isUnsupportedIosPwa();
}

function getServerSpeechSupported(): boolean | null {
  return null;
}

function mapSpeechError(errorCode: string, lang: UiLang): string {
  switch (errorCode) {
    case 'no-speech':
      return lang === 'kk'
        ? 'Дауыс естілмейді — микрофонды жақындатып, сөйлемді дауыстап айтыңыз.'
        : 'Не слышно голоса — поднеси микрофон ближе и произнеси фразу вслух.';
    case 'not-allowed':
    case 'service-not-allowed':
      return lang === 'kk'
        ? 'Микрофонға рұқсат жоқ. Браузер баптауларында микрофонға рұқсат беріңіз немесе бұл жаттығуды өткізіп жіберіңіз.'
        : 'Доступ к микрофону запрещён. Разреши микрофон в настройках браузера или пропусти это упражнение.';
    case 'network':
      return lang === 'kk'
        ? 'Сөйлеуді тану кезінде желі қатесі шықты. Интернетті тексеріңіз немесе жаттығуды өткізіп жіберіңіз.'
        : 'Ошибка сети при распознавании речи. Проверь интернет или пропусти упражнение.';
    case 'audio-capture':
      return lang === 'kk'
        ? 'Микрофон табылмады немесе басқа қосымша пайдаланып жатыр. Микрофонды тексеріңіз немесе жаттығуды өткізіп жіберіңіз.'
        : 'Микрофон не найден или занят другим приложением. Проверь микрофон или пропусти упражнение.';
    case 'aborted':
      return lang === 'kk'
        ? 'Жазу тоқтатылды. Тағы бір рет көріңіз.'
        : 'Запись остановлена. Попробуй ещё раз.';
    default:
      return lang === 'kk'
        ? 'Сөйлеуді тану мүмкін болмады, тағы бір рет көріңіз.'
        : 'Не удалось распознать речь, попробуй ещё раз.';
  }
}

export interface SpeakingExerciseCardProps {
  course: CourseId;
  targetText: string;
  translationRu?: string | null;
  audioRelPath?: string | null;
  speechRate?: number;
  disabled: boolean;
  onPassedChange: (passed: boolean, evaluation: SpeakingEvaluation | null) => void;
  onSkip: () => void;
}

type ListenPhase = 'idle' | 'starting' | 'listening' | 'hearing';

export function SpeakingExerciseCard({
  course,
  targetText,
  translationRu,
  audioRelPath,
  speechRate,
  disabled,
  onPassedChange,
  onSkip,
}: SpeakingExerciseCardProps) {
  const { lang, pick } = useI18n();
  // Hydration-safe browser & PWA support check
  const speechSupported = useSyncExternalStore(
    noopSubscribe,
    getClientSpeechSupported,
    getServerSpeechSupported,
  );
  const audioState = useAudioPlaybackState();
  const audioKey = `speak:${audioRelPath ?? targetText}`;
  const isAudioLoading = audioState.status === 'loading' && audioState.key === audioKey;
  const isAudioPlaying = audioState.status === 'playing' && audioState.key === audioKey;
  const audioError =
    audioState.status === 'error' && audioState.key === audioKey ? audioState.errorMessage : null;

  const [listenPhase, setListenPhase] = useState<ListenPhase>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [liveEvaluation, setLiveEvaluation] = useState<SpeakingEvaluation | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canSoftSkip, setCanSoftSkip] = useState(false);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);

  const isListening = listenPhase !== 'idle';

  // Refs for Web Speech API lifecycle & guaranteed cleanup
  const isMountedRef = useRef(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);
  const maxListenTimerRef = useRef<number | null>(null);
  const autoPassTimerRef = useRef<number | null>(null);

  // Per-attempt collection refs
  const collectedAlternativesRef = useRef<string[]>([]);
  const speechErrorRef = useRef<string | null>(null);
  const noMatchRef = useRef<boolean>(false);
  const finalizedRef = useRef<boolean>(false);

  const clearTimers = useCallback(() => {
    if (stopFallbackTimerRef.current !== null) {
      window.clearTimeout(stopFallbackTimerRef.current);
      stopFallbackTimerRef.current = null;
    }
    if (maxListenTimerRef.current !== null) {
      window.clearTimeout(maxListenTimerRef.current);
      maxListenTimerRef.current = null;
    }
    if (autoPassTimerRef.current !== null) {
      window.clearTimeout(autoPassTimerRef.current);
      autoPassTimerRef.current = null;
    }
  }, []);

  // Always abort SpeechRecognition and clear timers on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      finalizedRef.current = true;
      clearTimers();
      if (recognitionRef.current) {
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        rec.onaudiostart = null;
        rec.onspeechstart = null;
        rec.onspeechend = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onnomatch = null;
        rec.onend = null;
        try {
          rec.abort();
        } catch {
          // Ignore abort errors
        }
      }
    };
  }, [clearTimers]);

  const finalizeAttempt = useCallback(() => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    clearTimers();

    const alternatives = [...collectedAlternativesRef.current];
    const speechErr = speechErrorRef.current;
    const wasNoMatch = noMatchRef.current;

    recognitionRef.current = null;
    if (!isMountedRef.current) return;
    setListenPhase('idle');
    setLiveEvaluation(null);

    // 1. Hard permission/network/hardware errors
    if (
      speechErr &&
      (speechErr === 'not-allowed' ||
        speechErr === 'service-not-allowed' ||
        speechErr === 'network' ||
        speechErr === 'audio-capture')
    ) {
      setErrorMessage(mapSpeechError(speechErr, lang));
      setCanSoftSkip(true);
      setEvaluation(null);
      onPassedChange(false, null);
      return;
    }

    // 2. If we have recognized speech alternatives, ALWAYS evaluate them even if
    //    browser also emitted a trailing 'aborted' or 'no-speech' event on stop().
    if (alternatives.length > 0) {
      const result = evaluateSpokenAttempt(targetText, alternatives, course);
      setEvaluation(result);

      if (result.passed) {
        setErrorMessage(null);
        setCanSoftSkip(false);
        onPassedChange(true, result);
      } else {
        setErrorMessage(
          pick(
            'Почти! Попробуй произнести фразу ещё раз чётче.',
            'Сәл қалды! Сөйлемді тағы бір рет анығырақ айтып көріңіз.',
          ),
        );
        onPassedChange(false, result);
      }
      return;
    }

    // 3. No transcript captured
    if (speechErr) {
      setErrorMessage(mapSpeechError(speechErr, lang));
      if (speechErr === 'no-speech') {
        setCanSoftSkip(true);
      }
      setEvaluation(null);
      onPassedChange(false, null);
      return;
    }

    if (wasNoMatch || alternatives.length === 0) {
      setErrorMessage(
        pick(
          'Не слышно голоса — попробуй сказать чуть громче и чётче.',
          'Дауыс естілмейді — сәл қаттырақ әрі анығырақ айтып көріңіз.',
        ),
      );
      setCanSoftSkip(true);
      setEvaluation(null);
      onPassedChange(false, null);
    }
  }, [clearTimers, course, lang, onPassedChange, pick, targetText]);

  const handleStopSpeaking = useCallback(() => {
    if (listenPhase === 'idle') return;

    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        finalizeAttempt();
        return;
      }
      // Safety net in case browser never fires onend after stop()
      if (stopFallbackTimerRef.current !== null) {
        window.clearTimeout(stopFallbackTimerRef.current);
      }
      stopFallbackTimerRef.current = window.setTimeout(() => {
        finalizeAttempt();
      }, 900);
    } else {
      finalizeAttempt();
    }
  }, [finalizeAttempt, listenPhase]);

  const handleStartSpeaking = () => {
    if (disabled) return;

    if (isListening) {
      handleStopSpeaking();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor || isUnsupportedIosPwa()) {
      return;
    }

    // Stop any reference audio first so the mic never records our own playback
    stopReferenceAudio();
    clearTimers();

    setErrorMessage(null);
    setCanSoftSkip(false);
    setInterimTranscript('');
    setLiveEvaluation(null);
    setEvaluation(null);
    onPassedChange(false, null);

    collectedAlternativesRef.current = [];
    speechErrorRef.current = null;
    noMatchRef.current = false;
    finalizedRef.current = false;

    // IMPORTANT: Start SpeechRecognition SYNCHRONOUSLY inside the user click gesture
    // WITHOUT calling getUserMedia() in parallel. On Android Chrome and iOS Safari,
    // holding a simultaneous getUserMedia stream exclusively locks the hardware mic
    // and prevents SpeechRecognition from receiving audio.
    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = course === 'tr' ? 'tr-TR' : 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 5;

      recognition.onaudiostart = () => {
        if (!isMountedRef.current || finalizedRef.current) return;
        setListenPhase('listening');
      };

      recognition.onspeechstart = () => {
        if (!isMountedRef.current || finalizedRef.current) return;
        setListenPhase('hearing');
      };

      recognition.onresult = (event) => {
        if (!isMountedRef.current || finalizedRef.current) return;
        setListenPhase('hearing');

        const interimParts: string[] = [];
        const altBuckets: string[][] = [[], [], [], [], []];

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result || result.length === 0) continue;

          const topTranscript = result[0]?.transcript?.trim() ?? '';
          if (topTranscript) {
            interimParts.push(topTranscript);
          }

          for (let altIdx = 0; altIdx < 5; altIdx++) {
            const alt = result[altIdx] ?? result[0];
            const text = alt?.transcript?.trim() ?? '';
            if (text) {
              altBuckets[altIdx]!.push(text);
            }
          }
        }

        const liveText = interimParts.join(' ').trim();
        setInterimTranscript(liveText);

        const mergedAlts = Array.from(
          new Set(altBuckets.map((parts) => parts.join(' ').trim()).filter((s) => s.length > 0)),
        );

        if (mergedAlts.length > 0) {
          // Keep cumulative best alternatives so interim hits are never lost on end
          const combined = Array.from(
            new Set([...collectedAlternativesRef.current, ...mergedAlts]),
          );
          collectedAlternativesRef.current = combined;

          // Live word-by-word match preview as the user speaks
          const preview = evaluateSpokenAttempt(targetText, combined, course);
          setLiveEvaluation(preview);

          // If the user already nailed 100% of the phrase, gracefully finish after 350ms
          if (preview.matchRatio >= 1 && autoPassTimerRef.current === null) {
            autoPassTimerRef.current = window.setTimeout(() => {
              autoPassTimerRef.current = null;
              try {
                recognition.stop();
              } catch {
                finalizeAttempt();
              }
            }, 350);
          }
        }
      };

      recognition.onerror = (event) => {
        speechErrorRef.current = event.error || 'unknown';
      };

      recognition.onnomatch = () => {
        noMatchRef.current = true;
      };

      recognition.onend = () => {
        finalizeAttempt();
      };

      recognitionRef.current = recognition;
      setListenPhase('starting');
      recognition.start();

      // Safety cap (12s) so a stalled browser recognizer never hangs forever
      maxListenTimerRef.current = window.setTimeout(() => {
        if (!finalizedRef.current) {
          handleStopSpeaking();
        }
      }, 12_000);
    } catch {
      clearTimers();
      if (!isMountedRef.current) return;
      setListenPhase('idle');
      setErrorMessage(
        pick(
          'Не удалось запустить распознавание речи. Попробуй ещё раз.',
          'Сөйлеуді тануды іске қосу мүмкін болмады. Тағы бір рет көріңіз.',
        ),
      );
      setCanSoftSkip(true);
      onPassedChange(false, null);
    }
  };

  const activeWordHighlight = evaluation ?? liveEvaluation;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-5 text-center">
        {/* Reference phrase with live & final word-by-word match highlight */}
        <div
          lang={course}
          className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl"
        >
          {activeWordHighlight ? (
            <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              {activeWordHighlight.words.map((word, idx) => (
                <span
                  key={`${word.display}-${idx}`}
                  className={
                    word.matched
                      ? 'text-[var(--accent-olive)] transition-colors'
                      : evaluation
                        ? 'text-[var(--accent-danger)] underline decoration-[var(--accent-danger)]/60 decoration-2 underline-offset-4'
                        : 'text-[var(--text-primary)] transition-colors'
                  }
                >
                  {word.display}
                </span>
              ))}
            </span>
          ) : (
            targetText
          )}
        </div>

        {translationRu && (
          <div className="mt-1.5 text-sm font-semibold text-[var(--text-secondary)]">
            {translationRu}
          </div>
        )}

        {/* Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isListening}
            onClick={() =>
              void playReferenceAudio({
                text: targetText,
                course,
                audioRelPath,
                rate: speechRate,
                key: audioKey,
              })
            }
            className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            {isAudioLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.4} />
            ) : (
              <Volume2
                className={`h-4 w-4 ${isAudioPlaying ? 'scale-110 transition-transform' : ''}`}
                strokeWidth={2.3}
              />
            )}
            <span>
              {isAudioLoading
                ? pick('Загрузка…', 'Жүктелуде…')
                : isAudioPlaying
                  ? pick('Звучит…', 'Ойнатылуда…')
                  : pick('Слушать', 'Тыңдау')}
            </span>
          </button>

          {speechSupported !== false && (
            <button
              type="button"
              disabled={disabled || speechSupported === null}
              onClick={handleStartSpeaking}
              className={`btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-2.5 text-sm font-extrabold transition ${
                isListening
                  ? 'border-[var(--accent-terracotta-lip)] bg-[var(--accent-terracotta)] text-white'
                  : 'border-[var(--border-strong)] border-b-[var(--border-tile-lip)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {listenPhase === 'starting' ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.3} />
              ) : isListening ? (
                <Square className="h-4 w-4 fill-current" strokeWidth={2.2} />
              ) : (
                <Mic className="h-4 w-4 text-[var(--accent-terracotta)]" strokeWidth={2.3} />
              )}
              <span>
                {listenPhase === 'starting'
                  ? pick('Запуск…', 'Іске қосылуда…')
                  : isListening
                    ? pick('Стоп', 'Тоқтату')
                    : evaluation
                      ? pick('Повторить', 'Қайталау')
                      : pick('Говорить', 'Сөйлеу')}
              </span>
            </button>
          )}
        </div>

        {audioError && !isListening && (
          <div
            role="status"
            className="mt-3 text-xs font-semibold text-[var(--accent-terracotta-text)]"
          >
            {audioError}
          </div>
        )}

        {/* Live listening indicator & real-time transcript */}
        {isListening && (
          <div className="mt-4 space-y-2">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-[var(--accent-terracotta-soft)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--accent-terracotta-text)]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent-terracotta)]"
              />
              <span>
                {listenPhase === 'starting'
                  ? pick('Подключаем микрофон…', 'Микрофон қосылуда…')
                  : listenPhase === 'hearing'
                    ? pick('Слышу вас — продолжайте…', 'Сізді естіп тұрмын — жалғастырыңыз…')
                    : pick(
                        'Микрофон слушает — произнесите фразу вслух',
                        'Микрофон тыңдап тұр — сөйлемді дауыстап айтыңыз',
                      )}
              </span>
            </div>

            {interimTranscript && (
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {pick('Распознаю:', 'Танылуда:')} <span lang={course}>«{interimTranscript}»</span>
              </div>
            )}
          </div>
        )}

        {/* Evaluation summary */}
        {!isListening && evaluation && (
          <div className="mt-4 space-y-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-bold">
            <div className="text-[var(--text-secondary)]">
              {pick('Распознано:', 'Танылды:')}{' '}
              <span lang={course} className="font-extrabold text-[var(--text-primary)]">
                «{evaluation.bestTranscript}»
              </span>
            </div>
            <div
              className={`inline-flex items-center gap-1 ${
                evaluation.passed
                  ? 'text-[var(--accent-olive-text)]'
                  : 'text-[var(--accent-danger-text)]'
              }`}
            >
              {evaluation.passed && <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.5} />}
              <span>
                {pick(
                  `Совпадение: ${Math.round(evaluation.matchRatio * 100)}% (${evaluation.matchedWords} из ${evaluation.totalWords})${evaluation.passed ? ' — Отлично! Нажми «Проверить»' : ''}`,
                  `Сәйкестік: ${Math.round(evaluation.matchRatio * 100)}% (${evaluation.matchedWords} / ${evaluation.totalWords})${evaluation.passed ? ' — Тамаша! «Тексеру» батырмасын басыңыз' : ''}`,
                )}
              </span>
            </div>
          </div>
        )}

        {/* Error / silence feedback + soft fallback skip */}
        {!isListening && errorMessage && (
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <div
              role="alert"
              className="animate-shake inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-danger)]/35 bg-[var(--accent-danger-soft)] px-3.5 py-2.5 text-xs font-bold text-[var(--accent-danger-text)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{errorMessage}</span>
            </div>

            {canSoftSkip && (
              <button
                type="button"
                disabled={disabled}
                onClick={onSkip}
                className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-3 border-[var(--accent-terracotta)]/45 bg-[var(--bg-surface)] px-4 py-2 text-xs font-extrabold text-[var(--accent-terracotta-text)] hover:bg-[var(--bg-elevated)]"
              >
                <span>{pick('Пропустить устное задание', 'Ауызша тапсырманы өткізу')}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Unsupported browser / iOS PWA fallback */}
      {speechSupported === false && (
        <div
          role="status"
          className="space-y-3 rounded-2xl border border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta-soft)] p-4 text-center"
        >
          <p className="text-xs font-bold leading-relaxed text-[var(--accent-terracotta-text)]">
            {pick(
              'Распознавание речи не поддерживается в этом браузере/режиме PWA, откройте в Chrome или Safari',
              'Бұл браузерде немесе PWA режимінде сөйлеуді тану қолдау көрсетпейді, Chrome немесе Safari арқылы ашыңыз',
            )}
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={onSkip}
            className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-3 border-[var(--accent-terracotta)]/45 bg-[var(--bg-surface)] px-4 py-2 text-xs font-extrabold text-[var(--accent-terracotta-text)] hover:bg-[var(--bg-elevated)]"
          >
            <span>{pick('Пропустить упражнение', 'Жаттығуды өткізу')}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
          </button>
        </div>
      )}
    </div>
  );
}
