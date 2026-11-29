import { useCallback, useEffect, useRef, useState } from 'react';
import { toMs } from '../lib/time';

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

interface PreviewState {
  rowId: string;
  endSec: number;
  returnPositionSec: number;
}

interface ExtendedAudioElement extends HTMLAudioElement {
  mozPreservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
}

export interface LoadAudioResult {
  ok: true;
  durationMs: number;
}

export interface LoadAudioFailure {
  ok: false;
  reason: 'decode_error' | 'invalid_duration';
}

export interface UseAudioControllerOptions {
  onPlaybackError?: () => void;
  onPauseOrSeek?: (positionMs: number) => void;
}

function applyPitchPreservation(audio: ExtendedAudioElement): void {
  if ('preservesPitch' in audio) {
    audio.preservesPitch = true;
  }
  if ('mozPreservesPitch' in audio) {
    audio.mozPreservesPitch = true;
  }
  if ('webkitPreservesPitch' in audio) {
    audio.webkitPreservesPitch = true;
  }
}

export function useAudioController(options: UseAudioControllerOptions = {}) {
  const audioRef = useRef<ExtendedAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const previewRef = useRef<PreviewState | null>(null);
  const rafRef = useRef<number | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [playbackRate, setPlaybackRateState] = useState<number>(1);
  const [previewingRowId, setPreviewingRowId] = useState<string | null>(null);

  const getAudio = useCallback((): ExtendedAudioElement => {
    if (!audioRef.current) {
      const el = new Audio() as ExtendedAudioElement;
      el.preload = 'metadata';
      applyPitchPreservation(el);
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const finishPreview = useCallback(
    (restorePosition: boolean) => {
      const preview = previewRef.current;
      if (!preview) return;
      previewRef.current = null;
      setPreviewingRowId(null);
      stopRaf();

      const audio = getAudio();
      if (restorePosition) {
        audio.pause();
        const clampedReturn = Math.max(
          0,
          Math.min(
            Number.isFinite(audio.duration) ? audio.duration : preview.returnPositionSec,
            preview.returnPositionSec
          )
        );
        try {
          audio.currentTime = clampedReturn;
        } catch {
          // Ignore seek error if media not seekable
        }
        setCurrentTimeMs(toMs(clampedReturn));
        setIsPlaying(false);
      }
    },
    [getAudio, stopRaf]
  );

  const cancelPreviewKeepCurrent = useCallback(() => {
    if (!previewRef.current) return;
    previewRef.current = null;
    setPreviewingRowId(null);
    stopRaf();
  }, [stopRaf]);

  const checkPreviewBoundary = useCallback(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const audio = getAudio();
    if (audio.currentTime >= preview.endSec || audio.ended) {
      finishPreview(true);
      return;
    }
    setCurrentTimeMs(toMs(audio.currentTime));
  }, [finishPreview, getAudio]);

  const startPreviewRaf = useCallback(() => {
    stopRaf();
    const tick = () => {
      if (!previewRef.current) return;
      const audio = getAudio();
      if (audio.currentTime >= previewRef.current.endSec || audio.ended) {
        finishPreview(true);
        return;
      }
      setCurrentTimeMs(toMs(audio.currentTime));
      if (!audio.paused) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [finishPreview, getAudio, stopRaf]);

  useEffect(() => {
    const audio = getAudio();

    const handleTimeUpdate = () => {
      if (previewRef.current) {
        checkPreviewBoundary();
      } else {
        setCurrentTimeMs(toMs(audio.currentTime));
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      if (previewRef.current) {
        startPreviewRaf();
      }
    };

    const handlePause = () => {
      setIsPlaying(false);
      stopRaf();
      if (!previewRef.current) {
        const pos = toMs(audio.currentTime);
        setCurrentTimeMs(pos);
        optionsRef.current.onPauseOrSeek?.(pos);
      }
    };

    const handleEnded = () => {
      if (previewRef.current) {
        finishPreview(true);
      } else {
        setIsPlaying(false);
        const pos = toMs(audio.currentTime);
        setCurrentTimeMs(pos);
        optionsRef.current.onPauseOrSeek?.(pos);
      }
    };

    const handleSeeked = () => {
      if (!previewRef.current) {
        const pos = toMs(audio.currentTime);
        setCurrentTimeMs(pos);
        optionsRef.current.onPauseOrSeek?.(pos);
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('seeked', handleSeeked);

    return () => {
      stopRaf();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('seeked', handleSeeked);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [checkPreviewBoundary, finishPreview, getAudio, startPreviewRaf, stopRaf]);

  const loadAudioBlob = useCallback(
    async (
      blob: Blob,
      initialPositionMs = 0,
      initialRate?: number
    ): Promise<LoadAudioResult | LoadAudioFailure> => {
      cancelPreviewKeepCurrent();
      const audio = getAudio();
      audio.pause();
      setIsPlaying(false);

      const nextUrl = URL.createObjectURL(blob);

      return new Promise<LoadAudioResult | LoadAudioFailure>((resolve) => {
        let settled = false;

        const cleanup = () => {
          audio.removeEventListener('loadedmetadata', onLoadedMetadata);
          audio.removeEventListener('durationchange', onDurationChange);
          audio.removeEventListener('error', onError);
        };

        const finalizeSuccess = (durSec: number) => {
          if (settled) return;
          settled = true;
          cleanup();

          if (objectUrlRef.current && objectUrlRef.current !== nextUrl) {
            URL.revokeObjectURL(objectUrlRef.current);
          }
          objectUrlRef.current = nextUrl;

          const durMs = toMs(durSec);
          setDurationMs(durMs);
          setIsReady(true);

          const rateToUse = initialRate ?? playbackRate;
          audio.playbackRate = rateToUse;
          applyPitchPreservation(audio);
          setPlaybackRateState(rateToUse);

          const targetSec = Math.max(0, Math.min(durSec, initialPositionMs / 1000));
          try {
            audio.currentTime = targetSec;
          } catch {
            // Ignore initial seek error
          }
          setCurrentTimeMs(toMs(targetSec));
          resolve({ ok: true, durationMs: durMs });
        };

        const finalizeFailure = (reason: 'decode_error' | 'invalid_duration') => {
          if (settled) return;
          settled = true;
          cleanup();
          URL.revokeObjectURL(nextUrl);
          // Restore previous object URL if any
          if (objectUrlRef.current) {
            audio.src = objectUrlRef.current;
            audio.load();
          } else {
            audio.removeAttribute('src');
            audio.load();
            setIsReady(false);
            setDurationMs(0);
            setCurrentTimeMs(0);
          }
          resolve({ ok: false, reason });
        };

        const onLoadedMetadata = () => {
          const d = audio.duration;
          if (Number.isFinite(d) && d > 0) {
            finalizeSuccess(d);
          } else {
            // Some browsers report Infinity briefly before resolving; give a short grace check
            window.setTimeout(() => {
              if (settled) return;
              if (Number.isFinite(audio.duration) && audio.duration > 0) {
                finalizeSuccess(audio.duration);
              } else {
                finalizeFailure('invalid_duration');
              }
            }, 350);
          }
        };

        const onDurationChange = () => {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            finalizeSuccess(audio.duration);
          }
        };

        const onError = () => {
          finalizeFailure('decode_error');
        };

        audio.addEventListener('loadedmetadata', onLoadedMetadata);
        audio.addEventListener('durationchange', onDurationChange);
        audio.addEventListener('error', onError);

        audio.src = nextUrl;
        audio.load();
      });
    },
    [cancelPreviewKeepCurrent, getAudio, playbackRate]
  );

  const unloadAudio = useCallback(() => {
    cancelPreviewKeepCurrent();
    const audio = getAudio();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setIsReady(false);
    setIsPlaying(false);
    setCurrentTimeMs(0);
    setDurationMs(0);
  }, [cancelPreviewKeepCurrent, getAudio]);

  const play = useCallback(async (): Promise<boolean> => {
    cancelPreviewKeepCurrent();
    const audio = getAudio();
    if (!audio.src) return false;
    applyPitchPreservation(audio);
    try {
      await audio.play();
      setIsPlaying(true);
      return true;
    } catch {
      setIsPlaying(false);
      optionsRef.current.onPlaybackError?.();
      return false;
    }
  }, [cancelPreviewKeepCurrent, getAudio]);

  const pause = useCallback(() => {
    cancelPreviewKeepCurrent();
    const audio = getAudio();
    audio.pause();
    setIsPlaying(false);
    setCurrentTimeMs(toMs(audio.currentTime));
  }, [cancelPreviewKeepCurrent, getAudio]);

  const stop = useCallback(() => {
    cancelPreviewKeepCurrent();
    const audio = getAudio();
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore seek error
    }
    setIsPlaying(false);
    setCurrentTimeMs(0);
    optionsRef.current.onPauseOrSeek?.(0);
  }, [cancelPreviewKeepCurrent, getAudio]);

  const seekMs = useCallback(
    (targetMs: number) => {
      cancelPreviewKeepCurrent();
      const audio = getAudio();
      const maxSec = Number.isFinite(audio.duration) ? audio.duration : durationMs / 1000;
      const clampedSec = Math.max(0, Math.min(maxSec, targetMs / 1000));
      try {
        audio.currentTime = clampedSec;
      } catch {
        // Ignore seek error
      }
      const nextMs = toMs(clampedSec);
      setCurrentTimeMs(nextMs);
      optionsRef.current.onPauseOrSeek?.(nextMs);
    },
    [cancelPreviewKeepCurrent, durationMs, getAudio]
  );

  const skipSeconds = useCallback(
    (deltaSeconds: number) => {
      cancelPreviewKeepCurrent();
      const audio = getAudio();
      const maxSec = Number.isFinite(audio.duration) ? audio.duration : durationMs / 1000;
      const clampedSec = Math.max(0, Math.min(maxSec, audio.currentTime + deltaSeconds));
      try {
        audio.currentTime = clampedSec;
      } catch {
        // Ignore seek error
      }
      const nextMs = toMs(clampedSec);
      setCurrentTimeMs(nextMs);
      optionsRef.current.onPauseOrSeek?.(nextMs);
    },
    [cancelPreviewKeepCurrent, durationMs, getAudio]
  );

  const setPlaybackRate = useCallback(
    (rate: number) => {
      cancelPreviewKeepCurrent();
      const audio = getAudio();
      audio.playbackRate = rate;
      applyPitchPreservation(audio);
      setPlaybackRateState(rate);
    },
    [cancelPreviewKeepCurrent, getAudio]
  );

  const togglePreview = useCallback(
    async (rowId: string, startSec: number, endSec: number) => {
      const audio = getAudio();
      if (!audio.src) return;

      // Pressing preview on the currently previewing row stops and restores position
      if (previewRef.current && previewRef.current.rowId === rowId) {
        finishPreview(true);
        return;
      }

      // If another row was previewing, preserve the original return position
      const returnPositionSec = previewRef.current
        ? previewRef.current.returnPositionSec
        : audio.currentTime;

      stopRaf();
      audio.pause();

      const maxSec = Number.isFinite(audio.duration) ? audio.duration : durationMs / 1000;
      const clampedStart = Math.max(0, Math.min(maxSec, startSec));
      const clampedEnd = Math.max(clampedStart, Math.min(maxSec, endSec));

      previewRef.current = {
        rowId,
        endSec: clampedEnd,
        returnPositionSec,
      };
      setPreviewingRowId(rowId);

      try {
        audio.currentTime = clampedStart;
      } catch {
        // Ignore seek error
      }
      setCurrentTimeMs(toMs(clampedStart));

      applyPitchPreservation(audio);
      try {
        await audio.play();
        setIsPlaying(true);
        startPreviewRaf();
      } catch {
        finishPreview(true);
        optionsRef.current.onPlaybackError?.();
      }
    },
    [durationMs, finishPreview, getAudio, startPreviewRaf, stopRaf]
  );

  const stopPreview = useCallback(() => {
    finishPreview(true);
  }, [finishPreview]);

  /**
   * Read directly from HTMLAudioElement at the exact moment of capture.
   * Never uses throttled React state!
   */
  const getExactCurrentTimeMs = useCallback((): number => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.currentTime)) return 0;
    return toMs(audio.currentTime);
  }, []);

  const getExactIsPlaying = useCallback((): boolean => {
    const audio = audioRef.current;
    if (!audio) return false;
    return !audio.paused && !audio.ended;
  }, []);

  return {
    isReady,
    isPlaying,
    currentTimeMs,
    durationMs,
    playbackRate,
    previewingRowId,
    loadAudioBlob,
    unloadAudio,
    play,
    pause,
    stop,
    seekMs,
    skipSeconds,
    setPlaybackRate,
    togglePreview,
    stopPreview,
    getExactCurrentTimeMs,
    getExactIsPlaying,
  };
}
