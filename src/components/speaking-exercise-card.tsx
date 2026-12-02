'use client';

import { AlertCircle, ArrowRight, Loader2, Mic, Square, Volume2 } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  computeRms,
  evaluateSpokenAttempt,
  validateAudioActivity,
  VOICE_RMS_THRESHOLD,
  type SpeakingEvaluation,
} from '@/lib/audio/speaking-evaluator';
import { playReferenceAudio, stopReferenceAudio, useAudioPlaybackState } from '@/lib/audio/speech';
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
      return 'Доступ к микрофону запрещён. Разреши микрофон в настройках браузера или пропусти это упражнение.';
    case 'network':
      return 'Ошибка сети при распознавании речи. Проверь подключение или пропусти упражнение.';
    case 'audio-capture':
      return 'Микрофон не найден. Проверь подключение микрофона или пропусти упражнение.';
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
  const audioState = useAudioPlaybackState();
  const audioKey = `speak:${audioRelPath ?? targetText}`;
  const isAudioLoading = audioState.status === 'loading' && audioState.key === audioKey;
  const isAudioPlaying = audioState.status === 'playing' && audioState.key === audioKey;
  const audioError =
    audioState.status === 'error' && audioState.key === audioKey ? audioState.errorMessage : null;

  const [isConnecting, setIsConnecting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canSoftSkip, setCanSoftSkip] = useState(false);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);

  // Refs for Web Audio API + Web Speech API lifecycle & guaranteed cleanup
  const isMountedRef = useRef(true);
  const meterBarRef = useRef<HTMLDivElement | null>(null);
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

    if (meterBarRef.current) {
      meterBarRef.current.style.transform = 'scaleX(0.06)';
    }
  }, []);

  // Always release microphone tracks, AudioContext, and SpeechRecognition on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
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
    releaseExternalMedia();
    if (!isMountedRef.current) return;
    setIsConnecting(false);
    setIsListening(false);

    // 1. If a hard permission/network/hardware error occurred, report it and offer soft skip
    if (
      speechErr &&
      (speechErr === 'not-allowed' ||
        speechErr === 'service-not-allowed' ||
        speechErr === 'network' ||
        speechErr === 'audio-capture')
    ) {
      setErrorMessage(mapSpeechErrorRu(speechErr));
      setCanSoftSkip(true);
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
      setCanSoftSkip(false);
      onPassedChange(true, result);
    } else {
      setErrorMessage('Почти! Попробуй произнести фразу ещё раз чётче.');
      onPassedChange(false, result);
    }
  }, [course, onPassedChange, releaseExternalMedia, targetText]);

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
    if (disabled || isConnecting) return;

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
      setCanSoftSkip(true);
      onPassedChange(false, null);
      return;
    }

    stopReferenceAudio();
    setIsConnecting(true);
    setErrorMessage(null);
    setCanSoftSkip(false);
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
      // Guard against component unmount while browser permission dialog was open
      if (!isMountedRef.current || finalizedRef.current) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // Ignore
          }
        }
        return;
      }
      streamRef.current = stream;

      const win = window as WindowWithSpeech;
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) {
        releaseExternalMedia();
        setIsConnecting(false);
        setErrorMessage('Ваш браузер не поддерживает обработку звука (Web Audio API).');
        setCanSoftSkip(true);
        return;
      }

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {
          // Ignore resume errors
        });
      }

      if (!isMountedRef.current || finalizedRef.current) {
        releaseExternalMedia();
        return;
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
        if (!currentAnalyser || finalizedRef.current || !isMountedRef.current) return;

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

        // Direct GPU transform update — zero React re-renders at 60fps
        const bar = meterBarRef.current;
        if (bar) {
          const scale = Math.min(1, Math.max(0.06, rms / 0.18));
          bar.style.transform = `scaleX(${scale.toFixed(3)})`;
        }

        rafIdRef.current = requestAnimationFrame(sampleLoop);
      };

      rafIdRef.current = requestAnimationFrame(sampleLoop);
    } catch (err) {
      releaseExternalMedia();
      if (!isMountedRef.current) return;
      setIsConnecting(false);
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setErrorMessage(mapSpeechErrorRu('not-allowed'));
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setErrorMessage(mapSpeechErrorRu('audio-capture'));
      } else {
        setErrorMessage('Не удалось подключиться к микрофону. Проверь разрешения браузера.');
      }
      setCanSoftSkip(true);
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
      setIsConnecting(false);
      setIsListening(true);
      recognition.start();
    } catch {
      releaseExternalMedia();
      if (!isMountedRef.current) return;
      setIsConnecting(false);
      setIsListening(false);
      setErrorMessage('Не удалось запустить распознавание речи. Попробуй ещё раз.');
      setCanSoftSkip(true);
      onPassedChange(false, null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-5 text-center dark:border-[#2D3640] dark:bg-[#14191F]/70">
        {/* Reference phrase with word-by-word highlight after attempt */}
        <div
          lang={course}
          className="font-display text-2xl font-extrabold tracking-tight text-[#1E242B] sm:text-3xl dark:text-[#F1ECE4]"
        >
          {evaluation ? (
            <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              {evaluation.words.map((word, idx) => (
                <span
                  key={`${word.display}-${idx}`}
                  className={
                    word.matched
                      ? 'text-[#2E9E6B] dark:text-[#44B983]'
                      : 'text-[#D14949] underline decoration-[#D14949]/60 decoration-2 underline-offset-4 dark:text-[#E46B6B]'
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
          <div className="mt-1.5 text-sm font-semibold text-[#5C636B] dark:text-[#A8B0B8]">
            {translationRu}
          </div>
        )}

        {/* Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isListening || isConnecting}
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
            <span>{isAudioLoading ? 'Загрузка…' : isAudioPlaying ? 'Звучит…' : 'Слушать'}</span>
          </button>

          {speechSupported !== false && (
            <button
              type="button"
              disabled={disabled || speechSupported === null || isConnecting}
              onClick={() => void handleStartSpeaking()}
              className={`btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-2.5 text-sm font-extrabold transition ${
                isListening
                  ? 'border-[#B6532A] bg-[#E06D3B] text-[#FFFDF9]'
                  : 'border-[#DDD2C3] border-b-[#C9BAA5] bg-[#FFFDF9] text-[#1E242B] hover:border-[#0D7C7B] dark:border-[#36414D] dark:border-b-[#232C35] dark:bg-[#1C232B] dark:text-[#F1ECE4]'
              }`}
            >
              {isConnecting ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#E06D3B]" strokeWidth={2.3} />
              ) : isListening ? (
                <Square className="h-4 w-4 fill-current" strokeWidth={2.2} />
              ) : (
                <Mic className="h-4 w-4 text-[#E06D3B] dark:text-[#EB8558]" strokeWidth={2.3} />
              )}
              <span>
                {isConnecting
                  ? 'Подключаем…'
                  : isListening
                    ? 'Стоп'
                    : evaluation
                      ? 'Повторить'
                      : 'Говорить'}
              </span>
            </button>
          )}
        </div>

        {audioError && !isListening && (
          <div
            role="status"
            className="mt-3 text-xs font-semibold text-[#C45526] dark:text-[#F09A72]"
          >
            {audioError}
          </div>
        )}

        {/* Live GPU-accelerated voice RMS meter & interim transcript while recording */}
        {isListening && (
          <div className="mt-4 space-y-2">
            <div
              className="mx-auto flex h-3 max-w-xs items-center overflow-hidden rounded-full bg-[#E6DDD0] p-0.5 dark:bg-[#242D37]"
              aria-label="Уровень голоса"
            >
              <div
                ref={meterBarRef}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#2E9E6B] via-[#0D7C7B] to-[#E06D3B] will-change-transform"
                style={{ transform: 'scaleX(0.06)' }}
              />
            </div>
            <div className="text-xs font-semibold text-[#5C636B] dark:text-[#A8B0B8]">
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
          <div className="mt-4 space-y-1 rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] px-3.5 py-2.5 text-xs font-bold dark:border-[#2D3640] dark:bg-[#1C232B]">
            <div className="text-[#5C636B] dark:text-[#A8B0B8]">
              Распознано:{' '}
              <span lang={course} className="font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                «{evaluation.bestTranscript}»
              </span>
            </div>
            <div
              className={
                evaluation.passed
                  ? 'text-[#2E9E6B] dark:text-[#44B983]'
                  : 'text-[#D14949] dark:text-[#E46B6B]'
              }
            >
              Совпадение: {Math.round(evaluation.matchRatio * 100)}% ({evaluation.matchedWords} из{' '}
              {evaluation.totalWords}){evaluation.passed ? ' — Отлично! Нажми «Проверить»' : ''}
            </div>
          </div>
        )}

        {/* Error / silence feedback + soft fallback skip when mic is unavailable */}
        {!isListening && errorMessage && (
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <div
              role="alert"
              className="animate-shake inline-flex items-center justify-center gap-2 rounded-xl border border-[#D14949]/35 bg-[#D14949]/10 px-3.5 py-2.5 text-xs font-bold text-[#B83B3B] dark:border-[#E46B6B]/35 dark:bg-[#E46B6B]/15 dark:text-[#F09A9A]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{errorMessage}</span>
            </div>

            {canSoftSkip && (
              <button
                type="button"
                disabled={disabled}
                onClick={onSkip}
                className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-3 border-[#E06D3B]/50 bg-[#FFFDF9] px-4 py-2 text-xs font-extrabold text-[#9C4422] hover:bg-[#FAF6F0] dark:border-[#EB8558]/40 dark:bg-[#1C232B] dark:text-[#F09A72]"
              >
                <span>Пропустить устное задание</span>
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
          className="space-y-3 rounded-2xl border border-[#E06D3B]/40 bg-[#E06D3B]/10 p-4 text-center dark:border-[#EB8558]/35 dark:bg-[#EB8558]/12"
        >
          <p className="text-xs font-bold leading-relaxed text-[#9C4422] dark:text-[#F09A72]">
            Распознавание речи не поддерживается в этом браузере/режиме PWA, откройте в Chrome или
            Safari
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={onSkip}
            className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-3 border-[#E06D3B]/50 bg-[#FFFDF9] px-4 py-2 text-xs font-extrabold text-[#9C4422] hover:bg-[#FAF6F0] dark:border-[#EB8558]/40 dark:bg-[#1C232B] dark:text-[#F09A72]"
          >
            <span>Пропустить упражнение</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
          </button>
        </div>
      )}
    </div>
  );
}
