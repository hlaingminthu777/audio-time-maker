import React from 'react';
import {
  AlertTriangle,
  FileAudio,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Volume2,
} from 'lucide-react';
import { PLAYBACK_SPEEDS } from '../hooks/useAudioController';
import type { Translations } from '../lib/i18n';
import { formatDurationMs, formatStartMs } from '../lib/time';

interface AudioPlayerCardProps {
  t: Translations;
  fileName: string;
  currentTimeMs: number;
  durationMs: number;
  isPlaying: boolean;
  playbackRate: number;
  isPreviewing: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onSeekMs: (ms: number) => void;
  onSkipSeconds: (delta: number) => void;
  onRateChange: (rate: number) => void;
  onChooseAnotherAudio: () => void;
  onStopPreview: () => void;
}

const THIRTY_MINUTES_MS = 30 * 60 * 1000;

export const AudioPlayerCard: React.FC<AudioPlayerCardProps> = ({
  t,
  fileName,
  currentTimeMs,
  durationMs,
  isPlaying,
  playbackRate,
  isPreviewing,
  onPlay,
  onPause,
  onStop,
  onSeekMs,
  onSkipSeconds,
  onRateChange,
  onChooseAnotherAudio,
  onStopPreview,
}) => {
  const progressPercent =
    durationMs > 0 ? Math.min(100, Math.max(0, (currentTimeMs / durationMs) * 100)) : 0;
  const isLongAudio = durationMs > THIRTY_MINUTES_MS;

  return (
    <section
      aria-label={t.playerTitle}
      className="min-w-0 rounded-2xl border border-[#BBF7D0] bg-white p-3 shadow-sm sm:p-5"
    >
      {/* File Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCFCE7] pb-3">
        <div className="flex min-w-[160px] flex-1 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D]">
            <FileAudio className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="truncate py-0.5 text-sm font-semibold leading-relaxed text-[#10231A]"
              title={fileName}
            >
              {fileName}
            </p>
            <p className="tabular-time text-xs text-[#4B6B5A]">
              {t.durationLabel}: {formatDurationMs(durationMs)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onChooseAnotherAudio}
          className="inline-flex min-h-[48px] max-w-full items-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7]"
        >
          <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.changeAudioFile}</span>
        </button>
      </div>

      {/* >30 min non-blocking warning */}
      {isLongAudio && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{t.longAudioWarning}</span>
        </div>
      )}

      {/* Previewing banner */}
      {isPreviewing && (
        <div
          role="status"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm font-medium text-teal-900"
        >
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
            <span>{t.previewingNotice}</span>
          </div>
          <button
            type="button"
            onClick={onStopPreview}
            className="min-h-[48px] rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#115E59]"
          >
            {t.stopPreview}
          </button>
        </div>
      )}

      {/* Large Tabular Time Readout & Draggable Seek Bar */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="sr-only">{t.currentTimeLabel}: </span>
            <span className="tabular-time text-3xl font-bold tracking-tight text-[#14532D] sm:text-4xl">
              {formatStartMs(currentTimeMs)}
            </span>
          </div>
          <div className="tabular-time text-base font-semibold text-[#4B6B5A]">
            <span className="sr-only">{t.durationLabel}: </span>
            / {formatDurationMs(durationMs)}
          </div>
        </div>

        <div className="relative mt-2 flex items-center">
          <div className="pointer-events-none absolute left-0 right-0 h-2.5 overflow-hidden rounded-full bg-[#DCFCE7]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#15803D] to-[#0F766E]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, durationMs)}
            step={100}
            value={Math.min(currentTimeMs, Math.max(1, durationMs))}
            onChange={(e) => onSeekMs(Number(e.target.value))}
            aria-label={t.seekBarLabel}
            aria-valuetext={`${formatStartMs(currentTimeMs)} / ${formatDurationMs(durationMs)}`}
            className="audio-seek-slider relative z-10"
          />
        </div>
      </div>

      {/* Transport Controls: Play, Pause, Stop */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onPlay}
          aria-pressed={isPlaying && !isPreviewing}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-xs font-semibold transition-colors sm:min-h-[48px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm ${
            isPlaying && !isPreviewing
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
          }`}
        >
          <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          <span>{t.play}</span>
        </button>

        <button
          type="button"
          onClick={onPause}
          aria-pressed={!isPlaying}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-xs font-semibold transition-colors sm:min-h-[48px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm ${
            !isPlaying
              ? 'bg-[#14532D] text-white shadow-xs'
              : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
          }`}
        >
          <Pause className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          <span>{t.pause}</span>
        </button>

        <button
          type="button"
          onClick={onStop}
          className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl border border-[#BBF7D0] bg-white px-1.5 py-2 text-center text-xs font-semibold text-[#10231A] transition-colors hover:bg-[#F0FDF4] sm:min-h-[48px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm"
        >
          <Square className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
          <span>{t.stop}</span>
        </button>
      </div>

      {/* Skip Controls: -5s, -2s, +2s, +5s */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => onSkipSeconds(-5)}
          className="tabular-time flex min-h-[48px] items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border border-[#DCFCE7] bg-[#F8FEFA] px-1 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7] sm:gap-1 sm:px-2 sm:text-sm"
        >
          <RotateCcw className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span>{t.skipBack5}</span>
        </button>
        <button
          type="button"
          onClick={() => onSkipSeconds(-2)}
          className="tabular-time flex min-h-[48px] items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border border-[#DCFCE7] bg-[#F8FEFA] px-1 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7] sm:gap-1 sm:px-2 sm:text-sm"
        >
          <RotateCcw className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span>{t.skipBack2}</span>
        </button>
        <button
          type="button"
          onClick={() => onSkipSeconds(2)}
          className="tabular-time flex min-h-[48px] items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border border-[#DCFCE7] bg-[#F8FEFA] px-1 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7] sm:gap-1 sm:px-2 sm:text-sm"
        >
          <span>{t.skipForward2}</span>
          <RotateCw className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onSkipSeconds(5)}
          className="tabular-time flex min-h-[48px] items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border border-[#DCFCE7] bg-[#F8FEFA] px-1 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7] sm:gap-1 sm:px-2 sm:text-sm"
        >
          <span>{t.skipForward5}</span>
          <RotateCw className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Speed Selector */}
      <div className="mt-3.5 border-t border-[#DCFCE7] pt-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#365344]">{t.speedLabel}</span>
          <span className="tabular-time text-xs font-semibold text-[#14532D]">
            {playbackRate}x
          </span>
        </div>
        <div
          role="group"
          aria-label={t.speedLabel}
          className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F0FDF4] p-1 sm:grid-cols-6 sm:gap-1"
        >
          {PLAYBACK_SPEEDS.map((rate) => {
            const active = playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                onClick={() => onRateChange(rate)}
                aria-pressed={active}
                className={`tabular-time min-h-[48px] rounded-lg px-1.5 py-1.5 text-xs font-semibold transition-colors sm:px-1 sm:text-sm ${
                  active
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'text-[#14532D] hover:bg-[#DCFCE7]'
                }`}
              >
                {rate}x
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
