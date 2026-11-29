import React, { useEffect, useRef } from 'react';
import { Pause, Play, Undo2 } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { formatStartMs } from '../lib/time';
import {
  EndMarkerIcon,
  StartMarkerIcon,
  type CaptureFeedback,
} from './CaptureControlsCard';

interface MobileDockProps {
  t: Translations;
  visible: boolean;
  currentTimeMs: number;
  isPlaying: boolean;
  isPreviewing: boolean;
  feedback: CaptureFeedback | null;
  onUndo: () => void;
  onTogglePlayPause: () => void;
  onMarkStart: () => void;
  onMarkEnd: () => void;
  lastPulse: { kind: 'start' | 'end'; key: number } | null;
}

export const MobileDock: React.FC<MobileDockProps> = ({
  t,
  visible,
  currentTimeMs,
  isPlaying,
  isPreviewing,
  feedback,
  onUndo,
  onTogglePlayPause,
  onMarkStart,
  onMarkEnd,
  lastPulse,
}) => {
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.setProperty('--mobile-dock-height', '0px');
      return;
    }

    const updateHeight = () => {
      const el = dockRef.current;
      if (!el) return;
      const height = Math.ceil(el.getBoundingClientRect().height);
      if (height > 0) {
        root.style.setProperty('--mobile-dock-height', `${height}px`);
      }
    };

    updateHeight();

    if (typeof ResizeObserver === 'undefined' || !dockRef.current) {
      return;
    }

    const observer = new ResizeObserver(updateHeight);
    observer.observe(dockRef.current);
    return () => {
      observer.disconnect();
    };
  }, [visible, feedback]);

  if (!visible) return null;

  return (
    <div
      ref={dockRef}
      className="mobile-capture-dock dock-safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[#BBF7D0] bg-white/95 px-3 pt-2 shadow-[0_-6px_20px_rgba(20,83,45,0.08)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto max-w-2xl">
        {/* Compact visible feedback strip for mobile users scrolled down to the table */}
        {feedback && (
          <div
            role={feedback.tone === 'error' ? 'alert' : 'status'}
            className={`mb-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              feedback.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : feedback.tone === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
            }`}
          >
            <span className="min-w-0 flex-1 break-words">{feedback.text}</span>
            {feedback.canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#14532D] ring-1 ring-[#BBF7D0]"
              >
                <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.undo}</span>
              </button>
            )}
          </div>
        )}

        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="tabular-time text-lg font-bold text-[#14532D]">
            {formatStartMs(currentTimeMs)}
          </div>
          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? t.pause : t.play}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-sm font-semibold text-[#14532D] active:scale-[0.98]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                <span>{t.pause}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0 fill-current" aria-hidden="true" />
                <span>{t.play}</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            key={lastPulse?.kind === 'start' ? `dock-start-${lastPulse.key}` : 'dock-start'}
            type="button"
            disabled={isPreviewing}
            onClick={onMarkStart}
            className={`flex min-h-[72px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#15803D] to-[#166534] px-2.5 py-2 text-center text-white shadow-sm transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3 ${
              lastPulse?.kind === 'start' ? 'capture-pop' : ''
            }`}
          >
            <StartMarkerIcon className="h-5 w-5 shrink-0" />
            <span className="min-w-0 text-sm font-bold sm:text-base">{t.start}</span>
          </button>

          <button
            key={lastPulse?.kind === 'end' ? `dock-end-${lastPulse.key}` : 'dock-end'}
            type="button"
            disabled={isPreviewing}
            onClick={onMarkEnd}
            className={`flex min-h-[72px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#0F766E] to-[#115E59] px-2.5 py-2 text-center text-white shadow-sm transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3 ${
              lastPulse?.kind === 'end' ? 'capture-pop' : ''
            }`}
          >
            <EndMarkerIcon className="h-5 w-5 shrink-0" />
            <span className="min-w-0 text-sm font-bold sm:text-base">{t.end}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
