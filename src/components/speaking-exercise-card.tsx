'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  computeRms,
  evaluateSpokenAttempt,
  validateAudioActivity,
  VOICE_RMS_THRESHOLD,
  type SpeakingEvaluation,
} from '@/lib/audio/speaking-evaluator';
import { playReferenceAudio, stopReferenceAudio } from '@/lib/audio/speech';
import type { CourseId } from '@/lib/content/schema';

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
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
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

function mapSpeechErrorRu(errorCode: string): string {
  switch (errorCode) {
    case 'no-speech':
      return 'Не слышно голоса, попробуй ещё раз';
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Доступ к микрофону запрещён. Разреши микрофон в настройках браузера и попробуй снова.';
    case 'network':
      return 'Ошибка сети при распознавании речи. Проверь подключение и попробуй ещё раз.';
    case 'audio-capture':
      return 'Микрофон не найден. Проверь подключение микрофона и попробуй ещё раз.';
    case 'aborted':
      return 'Запись прервана. Попробуй ещё раз.';
    default:
      return 'Не удалось распознать речь, попробуй ещё раз.';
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
  // Hydration-safe browser & PWA support check
  const speechSupported = useSyncExternalStore(
    noopSubscribe,
    getClientSpeechSupported,
    getServerSpeechSupported,
  );
  const [isListening, setIsListening] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);

  // Refs for Web Audio API + Web Speech API lifecycle & guaranteed cleanup
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);

  // Per-attempt measurement refs
  const startTimeRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const activeVoiceMsRef = useRef<number>(0);
  const peakRmsRef = useRef<number>(0);
  const collectedAlternativesRef = useRef<string[]>([]);
  const speechErrorRef = useRef<string | null>(null);
  const noMatchRef = useRef<boolean>(false);
  const finalizedRef = useRef<boolean>(false);

  const releaseExternalMedia = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (stopFallbackTimerRef.current !== null) {
      window.clearTimeout(stopFallbackTimerRef.current);
      stopFallbackTimerRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }

    analyserRef.current = null;

    if (audioContextRef.current) {
      const ctx = audioContextRef.current;
      audioContextRef.current = null;
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => {
          // Ignore AudioContext close errors
        });
      }
    }
  }, []);

  const releaseMediaResources = useCallback(() => {
    releaseExternalMedia();
    setVoiceLevel(0);
  }, [releaseExternalMedia]);

  // Always release microphone tracks, AudioContext, and SpeechRecognition on unmount
  useEffect(() => {
    return () => {
      finalizedRef.current = true;
      if (recognitionRef.current) {
        const rec = recognitionRef.current;
        recognitionRef.current = null;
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
      releaseExternalMedia();
    };
  }, [releaseExternalMedia]);

  const finalizeAttempt = useCallback(() => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;

    const now = performance.now();
    const durationMs = startTimeRef.current > 0 ? now - startTimeRef.current : 0;
    const activeVoiceMs = activeVoiceMsRef.current;
    const peakRms = peakRmsRef.current;
    const alternatives = [...collectedAlternativesRef.current];
    const speechErr = speechErrorRef.current;
    const wasNoMatch = noMatchRef.current;

    recognitionRef.current = null;
    releaseMediaResources();
    setIsListening(false);

    // 1. If a hard permission/network/hardware error occurred, report it and never pass
    if (
      speechErr &&
      (speechErr === 'not-allowed' ||
        speechErr === 'service-not-allowed' ||
        speechErr === 'network' ||
        speechErr === 'audio-capture')
    ) {
      setErrorMessage(mapSpeechErrorRu(speechErr));
      setEvaluation(null);
      onPassedChange(false, null);
      return;
    }

    // 2. Web Audio API anti-silence & minimum duration guard (>= 500ms + RMS > 0.02)
    const audioCheck = validateAudioActivity({ durationMs, activeVoiceMs, peakRms });
    if (!audioCheck.valid) {
      setErrorMessage(audioCheck.reasonRu ?? 'Не слышно голоса, попробуй ещё раз');
      setEvaluation(null);
      onPassedChange(false, null);
      return;
    }

    // 3. Reject speech errors or empty recognition results
    if (speechErr) {
      setErrorMessage(mapSpeechErrorRu(speechErr));
      setEvaluation(null);
      onPassedChange(false, null);
      return;
    }

    if (wasNoMatch || alternatives.length === 0) {
      setErrorMessage('Не слышно голоса, попробуй ещё раз');
      setEvaluation(null);
      onPassedChange(false, null);
      return;
    }

    // 4. Evaluate best alternative word-by-word against reference phrase (>= 75%)
    const result = evaluateSpokenAttempt(targetText, alternatives, course);
    setEvaluation(result);

    if (result.passed) {
      setErrorMessage(null);
      onPassedChange(true, result);
    } else {
      setErrorMessage('Почти! Попробуй произнести фразу ещё раз чётче.');
      onPassedChange(false, result);
    }
  }, [course, onPassedChange, releaseMediaResources, targetText]);

  const handleStopSpeaking = useCallback(() => {
    if (!isListening) return;

    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        finalizeAttempt();
        return;
      }
      // Safety net in case browser never fires onend after stop()
      stopFallbackTimerRef.current = window.setTimeout(() => {
        finalizeAttempt();
      }, 900);
    } else {
      finalizeAttempt();
    }
  }, [finalizeAttempt, isListening]);

  const handleStartSpeaking = async () => {
    if (disabled) return;

    if (isListening) {
      handleStopSpeaking();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor || isUnsupportedIosPwa()) {
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMessage('Микрофон недоступен в этом браузере.');
      onPassedChange(false, null);
      return;
    }

    stopReferenceAudio();
    setErrorMessage(null);
    setInterimTranscript('');
    setEvaluation(null);
    onPassedChange(false, null);

    // Reset per-attempt counters
    startTimeRef.current = 0;
    lastFrameTimeRef.current = 0;
    activeVoiceMsRef.current = 0;
    peakRmsRef.current = 0;
    collectedAlternativesRef.current = [];
    speechErrorRef.current = null;
    noMatchRef.current = false;
    finalizedRef.current = false;

    // 1. Acquire microphone & wire Web Audio API AnalyserNode for RMS monitoring
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const win = window as WindowWithSpeech;
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) {
        releaseMediaResources();
        setErrorMessage('Ваш браузер не поддерживает обработку звука (Web Audio API).');
        return;
      }

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {
          // Ignore resume errors
        });
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;

      const timeData = new Float32Array(analyser.fftSize);
      const now = performance.now();
      startTimeRef.current = now;
      lastFrameTimeRef.current = now;

      const sampleLoop = () => {
        const currentAnalyser = analyserRef.current;
        if (!currentAnalyser || finalizedRef.current) return;

        currentAnalyser.getFloatTimeDomainData(timeData);
        const rms = computeRms(timeData);

        const frameNow = performance.now();
        const deltaMs = Math.max(0, frameNow - lastFrameTimeRef.current);
        lastFrameTimeRef.current = frameNow;

        if (rms > peakRmsRef.current) {
          peakRmsRef.current = rms;
        }
        if (rms > VOICE_RMS_THRESHOLD) {
          activeVoiceMsRef.current += deltaMs;
        }

        // Map RMS [0..0.2] into a smooth visual meter [0..100]
        const levelPct = Math.min(100, Math.round((rms / 0.18) * 100));
        setVoiceLevel(levelPct);

        rafIdRef.current = requestAnimationFrame(sampleLoop);
      };

      rafIdRef.current = requestAnimationFrame(sampleLoop);
    } catch (err) {
      releaseMediaResources();
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setErrorMessage(mapSpeechErrorRu('not-allowed'));
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setErrorMessage(mapSpeechErrorRu('audio-capture'));
      } else {
        setErrorMessage('Не удалось подключиться к микрофону. Проверь разрешения браузера.');
      }
      onPassedChange(false, null);
      return;
    }

    // 2. Start Web Speech API recognition
    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = course === 'tr' ? 'tr-TR' : 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      recognition.onresult = (event) => {
        const interimParts: string[] = [];
        const altBuckets: string[][] = [[], [], []];

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result || result.length === 0) continue;

          const topTranscript = result[0]?.transcript?.trim() ?? '';
          if (topTranscript) {
            interimParts.push(topTranscript);
          }

          for (let altIdx = 0; altIdx < 3; altIdx++) {
            const alt = result[altIdx] ?? result[0];
            const text = alt?.transcript?.trim() ?? '';
            if (text) {
              altBuckets[altIdx]!.push(text);
            }
          }
        }

        const liveText = interimParts.join(' ').trim();
        setInterimTranscript(liveText);

        const mergedAlts = altBuckets
          .map((parts) => parts.join(' ').trim())
          .filter((s) => s.length > 0);
        if (mergedAlts.length > 0) {
          collectedAlternativesRef.current = Array.from(new Set(mergedAlts));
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
      setIsListening(true);
      recognition.start();
    } catch {
      releaseMediaResources();
      setIsListening(false);
      setErrorMessage('Не удалось запустить распознавание речи. Попробуй ещё раз.');
      onPassedChange(false, null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-orange-50/70 to-amber-50 p-5 text-center dark:from-rose-950/40 dark:via-slate-900 dark:to-amber-950/30">
        {/* Reference phrase with Duolingo-style word-by-word highlight after attempt */}
        <div
          lang={course}
          className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl dark:text-white"
        >
          {evaluation ? (
            <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              {evaluation.words.map((word, idx) => (
                <span
                  key={`${word.display}-${idx}`}
                  className={
                    word.matched
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-500 underline decoration-rose-400/70 decoration-2 underline-offset-4 dark:text-rose-400'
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
          <div className="mt-1.5 text-sm font-bold text-slate-500 dark:text-slate-400">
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
              })
            }
            className="btn-3d inline-flex items-center gap-2 rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-5 py-2.5 text-sm font-black text-white shadow-md shadow-sky-500/20 hover:bg-sky-600 disabled:opacity-50"
          >
            <span>🔊</span>
            <span>Слушать</span>
          </button>

          {speechSupported !== false && (
            <button
              type="button"
              disabled={disabled || speechSupported === null}
              onClick={() => void handleStartSpeaking()}
              className={`btn-3d inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-2.5 text-sm font-black transition ${
                isListening
                  ? 'border-rose-700 bg-rose-500 text-white shadow-md shadow-rose-500/30'
                  : 'border-slate-200 border-b-slate-300 bg-white text-slate-800 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <span>{isListening ? '⏹' : '🎙'}</span>
              <span>{isListening ? 'Стоп' : evaluation ? 'Повторить' : 'Говорить'}</span>
            </button>
          )}
        </div>

        {/* Live voice RMS meter & interim transcript while recording */}
        {isListening && (
          <div className="mt-4 space-y-2">
            <div
              className="mx-auto flex h-3 max-w-xs items-center overflow-hidden rounded-full bg-slate-200/80 p-0.5 dark:bg-slate-800"
              aria-label="Уровень голоса"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-500 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.max(6, voiceLevel)}%` }}
              />
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {interimTranscript ? (
                <span lang={course}>«{interimTranscript}»</span>
              ) : (
                'Слушаю… произнеси фразу вслух'
              )}
            </div>
          </div>
        )}

        {/* Evaluation summary */}
        {!isListening && evaluation && (
          <div className="mt-4 space-y-1 rounded-xl bg-white/80 px-3.5 py-2.5 text-xs font-bold dark:bg-slate-900/70">
            <div className="text-slate-600 dark:text-slate-300">
              Распознано:{' '}
              <span lang={course} className="font-extrabold text-slate-900 dark:text-white">
                «{evaluation.bestTranscript}»
              </span>
            </div>
            <div
              className={
                evaluation.passed
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              Совпадение: {Math.round(evaluation.matchRatio * 100)}% ({evaluation.matchedWords} из{' '}
              {evaluation.totalWords}){evaluation.passed ? ' — Отлично! Нажми «Проверить»' : ''}
            </div>
          </div>
        )}

        {/* Error / silence feedback */}
        {!isListening && errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-extrabold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
          >
            {errorMessage}
          </div>
        )}
      </div>

      {/* Unsupported browser / iOS PWA fallback */}
      {speechSupported === false && (
        <div
          role="status"
          className="space-y-3 rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 text-center dark:border-amber-700/80 dark:bg-amber-950/50"
        >
          <p className="text-xs font-bold leading-relaxed text-amber-900 dark:text-amber-200">
            Распознавание речи не поддерживается в этом браузере/режиме PWA, откройте в Chrome или
            Safari
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={onSkip}
            className="btn-3d rounded-xl border-2 border-b-4 border-amber-400 bg-white px-4 py-2 text-xs font-black text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
          >
            Пропустить упражнение →
          </button>
        </div>
      )}
    </div>
  );
}
