import type { CourseId, Unit } from '../content/schema';

export const SHELL_CACHE_NAME = 'konus-shell-v3';
export const CONTENT_CACHE_NAME = 'konus-content-v2';
export const AUDIO_CACHE_NAME = 'konus-audio-v2';

const CACHED_SECTIONS_KEY = 'konush_offline_sections_v1';

export interface UnitOfflineUrls {
  pageUrls: string[];
  audioUrls: string[];
}

export interface OfflineDownloadResult {
  pagesCached: number;
  audioCached: number;
  quotaExceeded: boolean;
  messageRu: string;
}

export interface OfflineCacheBreakdown {
  supported: boolean;
  contentEntries: number;
  audioEntries: number;
  usedMb: number;
  quotaMb: number;
  quotaLow: boolean;
}

/**
 * Returns every page and audio URL required for a unit to work completely offline.
 */
export function collectUnitOfflineUrls(unit: Unit): UnitOfflineUrls {
  const base = `/${unit.course}/units/${unit.slug}`;
  const pageUrls = [
    base,
    `${base}/play/speaking`,
    `${base}/play/listening`,
    `${base}/play/writing`,
    `${base}/play/reading`,
  ];

  const audioSet = new Set<string>();
  for (const w of unit.words) {
    if (w.audio) audioSet.add(`/audio/${w.audio}`);
  }
  for (const skillKey of ['speaking', 'listening', 'writing', 'reading'] as const) {
    for (const ex of unit.skills[skillKey].exercises) {
      if (ex.audio) audioSet.add(`/audio/${ex.audio}`);
    }
  }

  return {
    pageUrls,
    audioUrls: [...audioSet],
  };
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === 'QuotaExceededError' || /quota|storage full|ns_error_dom_quota/i.test(err.message)
  );
}

export function getPersistedOfflineSections(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CACHED_SECTIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function markSectionCachedOffline(courseId: CourseId, sectionNum: number): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getPersistedOfflineSections();
    current[`${courseId}:${sectionNum}`] = true;
    window.localStorage.setItem(CACHED_SECTIONS_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

export async function isUnitCachedOffline(unit: Unit): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const contentCache = await caches.open(CONTENT_CACHE_NAME);
    const { pageUrls } = collectUnitOfflineUrls(unit);
    const matches = await Promise.all(pageUrls.map((url) => contentCache.match(url)));
    return matches.every(Boolean);
  } catch {
    return false;
  }
}

/**
 * Caches all pages (unit overview + 4 skill routes), API JSON, and available MP3 audio clips
 * for a single unit into dedicated browser caches. Never throws on missing MP3 (404)
 * or QuotaExceededError — returns a clear Russian status message.
 */
export async function downloadUnitForOffline(
  unit: Unit,
  lang: 'ru' | 'kk' = 'ru',
): Promise<OfflineDownloadResult> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      pagesCached: 0,
      audioCached: 0,
      quotaExceeded: false,
      messageRu:
        lang === 'kk'
          ? 'Юнит жергілікті базаға сақталды (бұл браузер беттер кэшін қолдамайды).'
          : 'Юнит сохранён в локальной базе (кэш страниц не поддерживается этим браузером).',
    };
  }

  const { pageUrls, audioUrls } = collectUnitOfflineUrls(unit);
  const contentUrls = [...pageUrls, `/api/units/${unit.course}/${unit.id}`];
  let pagesCached = 0;
  let audioCached = 0;
  let quotaExceeded = false;

  try {
    const contentCache = await caches.open(CONTENT_CACHE_NAME);
    for (const url of contentUrls) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          await contentCache.put(url, res.clone());
          if (!url.startsWith('/api/')) {
            pagesCached += 1;
          }
        }
      } catch (err) {
        if (isQuotaError(err)) {
          quotaExceeded = true;
          break;
        }
      }
    }

    if (!quotaExceeded && audioUrls.length > 0) {
      const audioCache = await caches.open(AUDIO_CACHE_NAME);
      for (const audioUrl of audioUrls) {
        try {
          const existing = await audioCache.match(audioUrl);
          if (existing) {
            audioCached += 1;
            continue;
          }
          const res = await fetch(audioUrl);
          if (res.ok) {
            await audioCache.put(audioUrl, res.clone());
            audioCached += 1;
          }
        } catch (err) {
          if (isQuotaError(err)) {
            quotaExceeded = true;
            break;
          }
        }
      }
    }
  } catch (err) {
    if (isQuotaError(err)) {
      quotaExceeded = true;
    }
  }

  if (quotaExceeded) {
    return {
      pagesCached,
      audioCached,
      quotaExceeded: true,
      messageRu:
        lang === 'kk'
          ? 'Толық жүктеу үшін браузер жадында орын жеткіліксіз. Баптауларда офлайн-кэшті тазалаңыз — сабақтар мен прогресс сақталады.'
          : 'Недостаточно места в памяти браузера для полного скачивания. Освободите офлайн-кэш в Настройках — уроки и прогресс продолжат работать.',
    };
  }

  return {
    pagesCached,
    audioCached,
    quotaExceeded: false,
    messageRu:
      audioCached > 0
        ? lang === 'kk'
          ? `Юнит офлайнға дайын (беттер: ${pagesCached}, аудио: ${audioCached}).`
          : `Юнит готов к офлайну (страниц: ${pagesCached}, аудио: ${audioCached}).`
        : lang === 'kk'
          ? `Юнит және барлық 4 дағды офлайнға сақталды (беттер: ${pagesCached}).`
          : `Юнит и все 4 навыка сохранены для офлайна (страниц: ${pagesCached}).`,
  };
}

/**
 * Downloads all units of a course section (overview + 4 skill routes + API JSON per unit)
 * in small concurrent batches, reporting live progress without overloading mobile networks.
 */
export async function downloadSectionForOffline(params: {
  courseId: CourseId;
  unitSlugs: string[];
  unitIds?: string[];
  sectionNum?: number;
  lang?: 'ru' | 'kk';
  onProgress?: (completed: number, total: number) => void;
}): Promise<OfflineDownloadResult> {
  const lang = params.lang ?? 'ru';
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      pagesCached: 0,
      audioCached: 0,
      quotaExceeded: false,
      messageRu:
        lang === 'kk'
          ? 'Бұл браузер офлайн-бөлімдерді кэштеуді қолдамайды.'
          : 'Кэширование офлайн-секций не поддерживается этим браузером.',
    };
  }

  const total = params.unitSlugs.length;
  let pagesCached = 0;
  let quotaExceeded = false;

  try {
    const contentCache = await caches.open(CONTENT_CACHE_NAME);

    const cacheUrl = async (url: string, countAsPage: boolean): Promise<void> => {
      if (quotaExceeded) return;
      try {
        const existing = await contentCache.match(url);
        if (existing) {
          if (countAsPage) pagesCached += 1;
          return;
        }
        const res = await fetch(url);
        if (res.ok) {
          await contentCache.put(url, res.clone());
          if (countAsPage) pagesCached += 1;
        }
      } catch (err) {
        if (isQuotaError(err)) {
          quotaExceeded = true;
        }
      }
    };

    for (let i = 0; i < total; i++) {
      const slug = params.unitSlugs[i]!;
      const unitId = params.unitIds?.[i];
      const base = `/${params.courseId}/units/${slug}`;
      const pageUrls = [
        base,
        `${base}/play/speaking`,
        `${base}/play/listening`,
        `${base}/play/writing`,
        `${base}/play/reading`,
      ];

      // Batch 3 requests at a time for snappy download without saturating mobile radio
      for (let j = 0; j < pageUrls.length; j += 3) {
        const batch = pageUrls.slice(j, j + 3);
        await Promise.all(batch.map((url) => cacheUrl(url, true)));
        if (quotaExceeded) break;
      }

      if (!quotaExceeded && unitId) {
        await cacheUrl(`/api/units/${params.courseId}/${unitId}`, false);
      }

      params.onProgress?.(i + 1, total);
      if (quotaExceeded) break;
    }
  } catch (err) {
    if (isQuotaError(err)) {
      quotaExceeded = true;
    }
  }

  if (quotaExceeded) {
    return {
      pagesCached,
      audioCached: 0,
      quotaExceeded: true,
      messageRu:
        lang === 'kk'
          ? 'Құрылғыда бос орын жеткіліксіз. Бөлімнің бір бөлігі сақталды — қажет болса, Баптауларда ескі кэшті тазалаңыз.'
          : 'Недостаточно свободного места на устройстве. Часть секции сохранена — очистите старый кэш в Настройках при необходимости.',
    };
  }

  if (params.sectionNum !== undefined) {
    markSectionCachedOffline(params.courseId, params.sectionNum);
  }

  return {
    pagesCached,
    audioCached: 0,
    quotaExceeded: false,
    messageRu:
      lang === 'kk'
        ? `Бөлім офлайнға сақталды (${total} юнит, ${pagesCached} бет).`
        : `Секция сохранена для офлайна (${total} юнитов, ${pagesCached} страниц).`,
  };
}

/**
 * Inspects browser storage estimate and counts cached content/audio entries.
 */
export async function getOfflineCacheBreakdown(): Promise<OfflineCacheBreakdown> {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      contentEntries: 0,
      audioEntries: 0,
      usedMb: 0,
      quotaMb: 0,
      quotaLow: false,
    };
  }

  let contentEntries = 0;
  let audioEntries = 0;
  if ('caches' in window) {
    try {
      const contentCache = await caches.open(CONTENT_CACHE_NAME);
      contentEntries = (await contentCache.keys()).length;
      const audioCache = await caches.open(AUDIO_CACHE_NAME);
      audioEntries = (await audioCache.keys()).length;
    } catch {
      // Ignore cache inspection errors
    }
  }

  let usedMb = 0;
  let quotaMb = 0;
  let quotaLow = false;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usedMb = (est.usage ?? 0) / (1024 * 1024);
      quotaMb = (est.quota ?? 0) / (1024 * 1024);
      quotaLow = quotaMb > 0 && usedMb / quotaMb > 0.85;
    } catch {
      // Ignore estimate errors
    }
  }

  return {
    supported: true,
    contentEntries,
    audioEntries,
    usedMb,
    quotaMb,
    quotaLow,
  };
}

/**
 * Clears cached offline pages and MP3 audio WITHOUT deleting IndexedDB user progress.
 */
export async function clearOfflineMediaCacheOnly(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CACHED_SECTIONS_KEY);
  } catch {
    // Ignore storage errors
  }
  if (!('caches' in window)) return;
  const keys = await caches.keys();
  await Promise.all(
    keys
      .filter(
        (k) => k === CONTENT_CACHE_NAME || k === AUDIO_CACHE_NAME || k.startsWith('turkce-duo-'),
      )
      .map((k) => caches.delete(k)),
  );
}
