'use client';

import { useSyncExternalStore } from 'react';
import type { CourseId } from '../content/schema';

export type AudioPlaybackStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface AudioPlaybackState {
  status: AudioPlaybackStatus;
  key: string | null;
  errorMessage: string | null;
}

const MAX_CACHED_AUDIO = 36;
const audioElementCache = new Map<string, HTMLAudioElement>();
const missingAudioUrls = new Set<string>();
const pendingProbes = new Map<string, Promise<boolean>>();

let activeAudio: HTMLAudioElement | null = null;
let playbackToken = 0;
let chromeSpeakTimer: number | null = null;

let currentState: AudioPlaybackState = {
  status: 'idle',
  key: null,
  errorMessage: null,
};

const listeners = new Set<() => void>();

function emitState(next: AudioPlaybackState): void {
  if (
    currentState.status === next.status &&
    currentState.key === next.key &&
    currentState.errorMessage === next.errorMessage
  ) {
    return;
  }
  currentState = next;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeAudioState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAudioPlaybackState(): AudioPlaybackState {
  return currentState;
}

const SERVER_AUDIO_STATE: AudioPlaybackState = {
  status: 'idle',
  key: null,
  errorMessage: null,
};

export function useAudioPlaybackState(): AudioPlaybackState {
  return useSyncExternalStore(subscribeAudioState, getAudioPlaybackState, () => SERVER_AUDIO_STATE);
}

function clampRate(rate: number | undefined): number {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return 1.0;
  return Math.min(2.0, Math.max(0.5, rate));
}

function toAudioUrl(audioRelPath: string): string {
  return audioRelPath.startsWith('/') ? audioRelPath : `/audio/${audioRelPath}`;
}

function getOrCreateCachedAudio(url: string): HTMLAudioElement {
  const existing = audioElementCache.get(url);
  if (existing) {
    // Refresh LRU position
    audioElementCache.delete(url);
    audioElementCache.set(url, existing);
    return existing;
  }

  const audio = new Audio(url);
  audio.preload = 'auto';
  if (audioElementCache.size >= MAX_CACHED_AUDIO) {
    const oldestKey = audioElementCache.keys().next().value;
    if (oldestKey) {
      const oldest = audioElementCache.get(oldestKey);
      if (oldest && oldest !== activeAudio) {
        try {
          oldest.pause();
          oldest.src = '';
        } catch {
          // Ignore cleanup errors
        }
      }
      audioElementCache.delete(oldestKey);
    }
  }
  audioElementCache.set(url, audio);
  return audio;
}

function probeAudioExists(url: string): Promise<boolean> {
  if (missingAudioUrls.has(url)) return Promise.resolve(false);
  if (audioElementCache.has(url)) return Promise.resolve(true);

  const inflight = pendingProbes.get(url);
  if (inflight) return inflight;

  const probe = fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (res.ok) {
        getOrCreateCachedAudio(url);
        return true;
      }
      if (res.status === 404 || res.status === 410) {
        missingAudioUrls.add(url);
      }
      return false;
    })
    .catch(() => false)
    .finally(() => {
      pendingProbes.delete(url);
    });

  pendingProbes.set(url, probe);
  return probe;
}

/**
 * Quietly preloads upcoming audio clips in the background and populates the negative
 * cache for missing MP3 files so tapping "Слушать" never stalls on a 404 round-trip.
 */
export function preloadReferenceAudio(audioRelPaths: Array<string | null | undefined>): void {
  if (typeof window === 'undefined') return;

  const uniqueUrls = Array.from(
    new Set(
      audioRelPaths
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map(toAudioUrl),
    ),
  ).slice(0, 6);

  for (const url of uniqueUrls) {
    if (missingAudioUrls.has(url) || audioElementCache.has(url)) continue;
    void probeAudioExists(url);
  }
}

function pickPreferredVoice(course: CourseId): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const prefix = course === 'tr' ? 'tr' : 'en';
    const exactLang = course === 'tr' ? 'tr-tr' : 'en-us';
    return (
      voices.find((v) => v.lang.toLowerCase() === exactLang && v.localService) ??
      voices.find((v) => v.lang.toLowerCase() === exactLang) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
      null
    );
  } catch {
    return null;
  }
}

/**
 * Stops any currently playing reference MP3 or browser Web Speech utterance.
 * Safe to call on exercise transitions and component unmount.
 */
export function stopReferenceAudio(): void {
  if (typeof window === 'undefined') return;

  playbackToken += 1;

  if (chromeSpeakTimer !== null) {
    window.clearTimeout(chromeSpeakTimer);
    chromeSpeakTimer = null;
  }

  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore media cleanup errors
    }
    activeAudio = null;
  }

  if ('speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speech synthesis errors on unsupported platforms
    }
  }

  emitState({ status: 'idle', key: null, errorMessage: null });
}

function speakWithWebSpeech(params: {
  text: string;
  course: CourseId;
  rate: number;
  key: string;
  token: number;
}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !params.text.trim()) {
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;
    if (wasActive) {
      synth.cancel();
    }

    const startUtterance = () => {
      if (playbackToken !== params.token) return;
      const utterance = new SpeechSynthesisUtterance(params.text);
      utterance.lang = params.course === 'tr' ? 'tr-TR' : 'en-US';
      utterance.rate = params.rate;
      const voice = pickPreferredVoice(params.course);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        if (playbackToken === params.token) {
          emitState({ status: 'playing', key: params.key, errorMessage: null });
        }
      };
      utterance.onend = () => {
        if (playbackToken === params.token) {
          emitState({ status: 'idle', key: null, errorMessage: null });
        }
      };
      utterance.onerror = (ev) => {
        if (playbackToken !== params.token) return;
        // 'canceled' / 'interrupted' are expected when user taps again
        if (ev.error === 'canceled' || ev.error === 'interrupted') {
          emitState({ status: 'idle', key: null, errorMessage: null });
          return;
        }
        emitState({
          status: 'error',
          key: params.key,
          errorMessage: 'Не удалось воспроизвести озвучку',
        });
      };

      emitState({ status: 'playing', key: params.key, errorMessage: null });
      synth.speak(utterance);
    };

    // Chrome bug: calling speak() in the same tick right after cancel() can drop audio.
    if (wasActive) {
      chromeSpeakTimer = window.setTimeout(() => {
        chromeSpeakTimer = null;
        startUtterance();
      }, 40);
    } else {
      startUtterance();
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Plays reference audio for a word or exercise:
 * 1. Cancels any currently playing audio so overlapping clicks never clash.
 * 2. If `audioRelPath` is provided and not known-missing, plays cached `/audio/${audioRelPath}`.
 * 3. If the MP3 does not exist yet or fails to play (e.g. offline uncached), falls back to the
 *    browser's native Web Speech API (`speechSynthesis`) with `tr-TR` or `en-US`.
 * Must be invoked from a direct user gesture (click/tap) for iOS Safari compatibility.
 */
export async function playReferenceAudio(params: {
  text: string;
  course: CourseId;
  audioRelPath?: string | null;
  rate?: number;
  key?: string;
}): Promise<void> {
  if (typeof window === 'undefined') return;

  stopReferenceAudio();
  const token = playbackToken;
  const rate = clampRate(params.rate);
  const playbackKey = params.key ?? params.audioRelPath ?? params.text;

  const audioUrl = params.audioRelPath ? toAudioUrl(params.audioRelPath) : null;

  // Fast path: if MP3 is already known missing (404), invoke Web Speech synchronously
  // inside the user gesture so iOS Safari never blocks playback.
  if (audioUrl && !missingAudioUrls.has(audioUrl)) {
    emitState({ status: 'loading', key: playbackKey, errorMessage: null });
    try {
      const audio = getOrCreateCachedAudio(audioUrl);
      audio.currentTime = 0;
      audio.playbackRate = rate;
      if ('preservesPitch' in audio) {
        (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
      }
      activeAudio = audio;

      const onEnded = () => {
        if (activeAudio === audio) activeAudio = null;
        if (playbackToken === token) {
          emitState({ status: 'idle', key: null, errorMessage: null });
        }
      };
      audio.addEventListener('ended', onEnded, { once: true });

      await audio.play();
      if (playbackToken === token) {
        emitState({ status: 'playing', key: playbackKey, errorMessage: null });
      }
      return;
    } catch {
      if (playbackToken !== token) return;
      activeAudio = null;
      missingAudioUrls.add(audioUrl);
      audioElementCache.delete(audioUrl);
      // Fallback to Web Speech API below
    }
  }

  if (playbackToken !== token) return;

  const spoke = speakWithWebSpeech({
    text: params.text,
    course: params.course,
    rate,
    key: playbackKey,
    token,
  });

  if (!spoke && playbackToken === token) {
    emitState({
      status: 'error',
      key: playbackKey,
      errorMessage: 'Озвучка недоступна в этом браузере',
    });
  }
}
