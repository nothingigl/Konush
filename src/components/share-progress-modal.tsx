'use client';

import { Award, Check, Copy, Download, Flame, Share2, Trophy, X, Zap } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { getCharacterName, type CharacterPersona } from '@/lib/content/characters';
import type { CourseId } from '@/lib/content/schema';
import { getCourseName } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';

export interface ShareProgressModalProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  course: CourseId;
  persona: CharacterPersona;
  streakDays: number;
  totalXp: number;
  completedUnitsCount: number;
  earnedBadgesCount: number;
  totalBadgesCount: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ShareProgressModal({
  open,
  onClose,
  displayName,
  course,
  persona,
  streakDays,
  totalXp,
  completedUnitsCount,
  earnedBadgesCount,
  totalBadgesCount,
}: ShareProgressModalProps) {
  const { lang, m, t } = useI18n();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  const courseLabel = getCourseName(course, lang);
  const shareText = [
    t('share.shareLine1', { course: courseLabel }),
    t('share.shareLine2', { days: streakDays, xp: totalXp, units: completedUnitsCount }),
    t('share.shareLine3', { earned: earnedBadgesCount, total: totalBadgesCount }),
  ].join('\n');

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleNativeShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: t('share.shareTitle', { name: displayName }),
          text: shareText,
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showTempNotice(m.share.copiedProgress);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleCopyText = async () => {
    try {
      const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        showTempNotice(m.share.copiedClipboard);
      }
    } catch {
      showTempNotice(m.share.copyError);
    }
  };

  const handleDownloadPng = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Warm ceramic backdrop
      ctx.fillStyle = '#FAF6F0';
      ctx.fillRect(0, 0, 1080, 600);

      // Inner surface card
      drawRoundedRect(ctx, 48, 44, 984, 512, 36);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#E6DDD0';
      ctx.stroke();

      // Top brand accent pill
      drawRoundedRect(ctx, 92, 92, 224, 46, 23);
      ctx.fillStyle = 'rgba(13, 124, 123, 0.12)';
      ctx.fill();
      ctx.fillStyle = '#0D7C7B';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Konuş! · ${course === 'tr' ? 'TR' : 'EN'}`, 118, 123);

      // User heading
      ctx.fillStyle = '#1E242B';
      ctx.font = '800 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(displayName.slice(0, 28), 92, 204);

      ctx.fillStyle = '#5C636B';
      ctx.font = '600 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${courseLabel} · ${m.share.fourSkillsPractice}`, 92, 246);

      // 3 clean metric tiles
      const tiles = [
        {
          label: m.share.pngStreak,
          value: `${streakDays} ${m.share.daysShort}`,
          bg: 'rgba(224, 109, 59, 0.12)',
          fg: '#B84D22',
        },
        {
          label: m.share.pngXp,
          value: `${totalXp} XP`,
          bg: 'rgba(13, 124, 123, 0.10)',
          fg: '#0A5352',
        },
        {
          label: m.share.pngUnits,
          value: `${completedUnitsCount}`,
          bg: 'rgba(46, 158, 107, 0.12)',
          fg: '#1D6342',
        },
      ];

      tiles.forEach((tile, idx) => {
        const x = 92 + idx * 308;
        drawRoundedRect(ctx, x, 296, 284, 156, 24);
        ctx.fillStyle = tile.bg;
        ctx.fill();

        ctx.fillStyle = tile.fg;
        ctx.font = '800 18px system-ui, -apple-system, sans-serif';
        ctx.fillText(tile.label, x + 28, 344);

        ctx.fillStyle = '#1E242B';
        ctx.font = '800 46px system-ui, -apple-system, sans-serif';
        ctx.fillText(tile.value, x + 28, 412);
      });

      // Footer line
      ctx.fillStyle = '#7C838B';
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        t('share.pngFooter', { earned: earnedBadgesCount, total: totalBadgesCount }),
        92,
        512,
      );

      const link = document.createElement('a');
      link.download = `konus-progress-${course}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showTempNotice(m.share.pngSaved);
    } catch {
      showTempNotice(m.share.pngError);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-progress-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14191F]/65 p-4 backdrop-blur-xs"
    >
      <div className="surface-card animate-pop w-full max-w-md overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.3} />
            <h2
              id="share-progress-title"
              className="font-display text-base font-extrabold text-[var(--text-primary)]"
            >
              {m.share.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={m.share.closeAria}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {/* Preview of the shareable achievement card */}
        <div className="p-5">
          <div className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-primary)] p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-primary)]">
                Konuş! · {course === 'tr' ? 'TR' : 'EN'}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[var(--accent-olive-text)]">
                <Award className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span>
                  {t('share.badgesCount', { earned: earnedBadgesCount, total: totalBadgesCount })}
                </span>
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3.5">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[18px] border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-sm">
                <Image
                  src={persona.avatar}
                  alt={getCharacterName(persona, lang)}
                  width={56}
                  height={56}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-xl font-extrabold text-[var(--text-primary)]">
                  {displayName}
                </div>
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {courseLabel} · {m.share.fourSkills}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[var(--accent-terracotta-soft)] p-3 text-center">
                <Flame
                  className="mx-auto h-4 w-4 text-[var(--accent-terracotta)]"
                  strokeWidth={2.3}
                />
                <div className="mt-1 font-display text-lg font-extrabold tabular-nums text-[var(--text-primary)]">
                  {streakDays}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--accent-terracotta-text)]">
                  {m.share.daysLabel}
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--accent-primary-soft)] p-3 text-center">
                <Zap className="mx-auto h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.3} />
                <div className="mt-1 font-display text-lg font-extrabold tabular-nums text-[var(--text-primary)]">
                  {totalXp}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--accent-primary-text)]">
                  XP
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--accent-olive-soft)] p-3 text-center">
                <Trophy className="mx-auto h-4 w-4 text-[var(--accent-olive)]" strokeWidth={2.3} />
                <div className="mt-1 font-display text-lg font-extrabold tabular-nums text-[var(--text-primary)]">
                  {completedUnitsCount}
                </div>
                <div className="text-[10px] font-bold uppercase text-[var(--accent-olive-text)]">
                  {m.share.unitsLabel}
                </div>
              </div>
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className="animate-pop mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-olive-soft)] px-3 py-2 text-xs font-bold text-[var(--accent-olive-text)]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
              <span>{notice}</span>
            </div>
          )}

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="btn-3d inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-b-3 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] sm:col-span-2"
            >
              <Share2 className="h-4 w-4" strokeWidth={2.3} />
              <span>{m.share.shareBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="btn-3d inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={2.3} />
              <span>{m.share.downloadPng}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="btn-3d inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Copy className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={2.3} />
              <span>{m.share.copyBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
