import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw, Trash2, WifiOff } from 'lucide-react';
import { AudioPlayerCard } from './components/AudioPlayerCard';
import { CaptureControlsCard, type CaptureFeedback } from './components/CaptureControlsCard';
import { EmptyState } from './components/EmptyState';
import { ExportPanel } from './components/ExportPanel';
import { Header } from './components/Header';
import { HelpModal } from './components/HelpModal';
import { ImportModal } from './components/ImportModal';
import { MobileDock } from './components/MobileDock';
import { Modal } from './components/Modal';
import { SegmentListCard } from './components/SegmentListCard';
import {
  ReattachAudioDialog,
  ReplaceAudioDialog,
  ResumeDialog,
} from './components/SessionDialogs';
import { useAudioController } from './hooks/useAudioController';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { usePWAUpdate } from './hooks/usePWAUpdate';
import {
  captureEnd,
  captureStart,
  createRowId,
  deleteRow,
  editRow,
  getOverlapRowIds,
  sortRowsByStart,
} from './lib/capture';
import { translations } from './lib/i18n';
import {
  canAttachStoredAudio,
  getStartupSessionAction,
  normalizeRestoredRowsAndOpenId,
} from './lib/session';
import {
  clearSavedWorkspace,
  deleteAudioFromDB,
  loadLocalPrefs,
  loadSavedWorkspace,
  saveAudioToDB,
  saveLocalPrefs,
  saveSessionToDB,
} from './lib/storage';
import {
  formatEndMs,
  formatStartMs,
  sanitizeFilename,
  stripFileExtension,
} from './lib/time';
import type {
  AudioMeta,
  CaptureMode,
  EndRoundingMode,
  Language,
  SaveStatus,
  SegmentRow,
  StoredAudio,
  StoredSession,
  UndoSnapshot,
} from './types';

const MAX_UNDO_STEPS = 60;

const NON_TEXT_INPUT_TYPES = new Set([
  'range',
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'color',
  'image',
]);

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const inputType = (target as HTMLInputElement).type.toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }
  return target.isContentEditable;
}

function triggerHaptic(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
  } catch {
    // Ignore unsupported vibration
  }
}

export default function App() {
  const initialPrefs = useMemo(() => loadLocalPrefs(), []);

  const [language, setLanguage] = useState<Language>(initialPrefs.language);
  const [mode, setMode] = useState<CaptureMode>(initialPrefs.mode);
  const [autoResume, setAutoResume] = useState<boolean>(initialPrefs.autoResume);
  const [endRounding, setEndRounding] = useState<EndRoundingMode>(initialPrefs.endRounding);

  const [audioMeta, setAudioMeta] = useState<AudioMeta | null>(null);
  const [rows, setRows] = useState<SegmentRow[]>([]);
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const [exportFilename, setExportFilename] = useState<string>('audio-time-marks');
  const [hasUnexportedWork, setHasUnexportedWork] = useState<boolean>(false);

  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [showExportPanel, setShowExportPanel] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [audioSaveFailed, setAudioSaveFailed] = useState<boolean>(false);

  const [feedback, setFeedback] = useState<CaptureFeedback | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [lastPulse, setLastPulse] = useState<{ kind: 'start' | 'end'; key: number } | null>(null);
  const [highlightedRow, setHighlightedRow] = useState<{ id: string; key: number } | null>(null);

  // Dialogs & modals
  const [helpOpen, setHelpOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [deleteSessionConfirmOpen, setDeleteSessionConfirmOpen] = useState(false);
  const [generateOpenRowModal, setGenerateOpenRowModal] = useState(false);
  const [generateOverlapModal, setGenerateOverlapModal] = useState(false);
  const [replaceAudioModalOpen, setReplaceAudioModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Stored workspace for Resume / Open last session / Reattach
  const [storedWorkspace, setStoredWorkspace] = useState<{
    session: StoredSession | null;
    audio: StoredAudio | null;
  }>({ session: null, audio: null });
  const [showResumeDialog, setShowResumeDialog] = useState(false);
  const [reattachSession, setReattachSession] = useState<StoredSession | null>(null);
  const [reattachError, setReattachError] = useState<string | null>(null);

  // Track whether an input is focused (to hide mobile dock while on-screen keyboard is open)
  const [isInputFocused, setIsInputFocused] = useState(false);

  const audioFileInputRef = useRef<HTMLInputElement | null>(null);
  const exportPanelRef = useRef<HTMLDivElement | null>(null);
  const feedbackCounterRef = useRef(0);
  const hasLoadedInitialSessionRef = useRef(false);
  const writeSeqRef = useRef(0);

  const t = translations[language];
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const { needRefresh, isUpdating, applyUpdate, dismissUpdate } = usePWAUpdate();

  // Sync <html lang="en|my">
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Refs for latest state in event callbacks / persistence flush
  const latestStateRef = useRef<{
    audioMeta: AudioMeta | null;
    rows: SegmentRow[];
    openRowId: string | null;
    mode: CaptureMode;
    autoResume: boolean;
    endRounding: EndRoundingMode;
    exportFilename: string;
    hasUnexportedWork: boolean;
    playbackRate: number;
  }>({
    audioMeta,
    rows,
    openRowId,
    mode,
    autoResume,
    endRounding,
    exportFilename,
    hasUnexportedWork,
    playbackRate: 1,
  });

  const announce = useCallback((text: string) => {
    setLiveAnnouncement('');
    window.setTimeout(() => setLiveAnnouncement(text), 20);
  }, []);

  const showFeedback = useCallback(
    (tone: CaptureFeedback['tone'], text: string, canUndo = false) => {
      feedbackCounterRef.current += 1;
      setFeedback({ id: feedbackCounterRef.current, tone, text, canUndo });
      announce(text);
    },
    [announce]
  );

  // Audio controller hook
  const persistSessionRef = useRef<(posOverrideMs?: number) => Promise<void>>(async () => {});

  const audio = useAudioController({
    onPlaybackError: () => {
      showFeedback('error', translations[language].audioPlayError);
    },
    onPauseOrSeek: (posMs) => {
      void persistSessionRef.current(posMs);
    },
  });

  latestStateRef.current = {
    audioMeta,
    rows,
    openRowId,
    mode,
    autoResume,
    endRounding,
    exportFilename,
    hasUnexportedWork,
    playbackRate: audio.playbackRate,
  };

  // Persist session metadata/rows/position separately from audio binary
  const persistSession = useCallback(
    async (positionOverrideMs?: number) => {
      const s = latestStateRef.current;
      if (!s.audioMeta) return;
      const seq = ++writeSeqRef.current;
      setSaveStatus('saving');
      const posMs =
        typeof positionOverrideMs === 'number'
          ? positionOverrideMs
          : audio.getExactCurrentTimeMs();

      const payload: StoredSession = {
        audioMeta: s.audioMeta,
        rows: s.rows,
        openRowId: s.openRowId,
        playbackPositionMs: posMs,
        playbackRate: s.playbackRate,
        mode: s.mode,
        autoResume: s.autoResume,
        endRounding: s.endRounding,
        exportFilename: s.exportFilename,
        hasUnexportedWork: s.hasUnexportedWork,
        updatedAt: Date.now(),
      };

      const res = await saveSessionToDB(payload);
      if (seq !== writeSeqRef.current) {
        return;
      }
      if (res.ok) {
        setSaveStatus('saved');
        setStoredWorkspace((prev) => ({ ...prev, session: payload }));
      } else {
        setSaveStatus('error');
      }
    },
    [audio]
  );

  const commitAndPersistSession = useCallback(
    (
      patch: Partial<typeof latestStateRef.current>,
      positionOverrideMs?: number
    ) => {
      latestStateRef.current = {
        ...latestStateRef.current,
        ...patch,
      };
      if (latestStateRef.current.audioMeta) {
        void persistSession(positionOverrideMs);
      }
    },
    [persistSession]
  );

  persistSessionRef.current = persistSession;

  // Load saved IndexedDB workspace on startup
  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await loadSavedWorkspace();
      if (!active) return;
      hasLoadedInitialSessionRef.current = true;
      setStoredWorkspace({ session: loaded.session, audio: loaded.audio });

      if (getStartupSessionAction(loaded.session) === 'prompt_resume') {
        setShowResumeDialog(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Periodic playback position save every 3s while playing
  useEffect(() => {
    if (!audioMeta || !audio.isPlaying) return;
    const id = window.setInterval(() => {
      void persistSession();
    }, 3000);
    return () => window.clearInterval(id);
  }, [audioMeta, audio.isPlaying, persistSession]);

  // Save on visibilitychange and pagehide (not relying only on beforeunload)
  useEffect(() => {
    const flush = () => {
      if (latestStateRef.current.audioMeta) {
        void persistSessionRef.current();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flush();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', flush);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  // Track input focus to hide mobile capture dock when virtual keyboard is open
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      if (isTypingElement(e.target)) {
        setIsInputFocused(true);
      }
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        setIsInputFocused(isTypingElement(document.activeElement));
      }, 60);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const pushUndo = useCallback((snapshotRows: SegmentRow[], snapshotOpenId: string | null) => {
    setUndoStack((prev) => {
      const next = [...prev, { rows: snapshotRows, openRowId: snapshotOpenId }];
      return next.length > MAX_UNDO_STEPS ? next.slice(next.length - MAX_UNDO_STEPS) : next;
    });
  }, []);

  const highlightRowById = useCallback((id: string) => {
    setHighlightedRow({ id, key: Date.now() });
  }, []);

  // Language & preference setters
  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    saveLocalPrefs({ language: nextLang });
  };

  const handleModeChange = (nextMode: CaptureMode) => {
    setMode(nextMode);
    saveLocalPrefs({ mode: nextMode });
    commitAndPersistSession({ mode: nextMode });
  };

  const handleAutoResumeChange = (nextVal: boolean) => {
    setAutoResume(nextVal);
    saveLocalPrefs({ autoResume: nextVal });
    commitAndPersistSession({ autoResume: nextVal });
  };

  const handleEndRoundingChange = (nextRounding: EndRoundingMode) => {
    if (nextRounding === endRounding) return;
    setEndRounding(nextRounding);
    saveLocalPrefs({ endRounding: nextRounding });
    if (audioMeta) {
      setHasUnexportedWork(true);
      commitAndPersistSession({ endRounding: nextRounding, hasUnexportedWork: true });
    }
  };

  const handleExportFilenameChange = useCallback(
    (nextName: string) => {
      setExportFilename(nextName);
      commitAndPersistSession({ exportFilename: nextName });
    },
    [commitAndPersistSession]
  );

  const handleRateChange = useCallback(
    (rate: number) => {
      audio.setPlaybackRate(rate);
      commitAndPersistSession({ playbackRate: rate });
    },
    [audio, commitAndPersistSession]
  );

  // Opening a new local audio file
  const openFilePickerDirectly = () => {
    audioFileInputRef.current?.click();
  };

  const handleRequestOpenAudio = () => {
    if (audioMeta && hasUnexportedWork) {
      setReplaceAudioModalOpen(true);
      return;
    }
    openFilePickerDirectly();
  };

  const loadNewAudioFile = async (file: File) => {
    setAudioError(null);
    const loadResult = await audio.loadAudioBlob(file, 0);
    if (!loadResult.ok) {
      const errMsg =
        loadResult.reason === 'invalid_duration' ? t.audioDurationError : t.audioLoadError;
      setAudioError(errMsg);
      showFeedback('error', errMsg);
      return;
    }

    const meta: AudioMeta = {
      name: file.name,
      type: file.type || 'audio/mpeg',
      size: file.size,
      durationMs: loadResult.durationMs,
    };

    const baseName = sanitizeFilename(stripFileExtension(file.name));
    setAudioMeta(meta);
    setRows([]);
    setOpenRowId(null);
    setUndoStack([]);
    setShowExportPanel(false);
    setExportFilename(baseName);
    setHasUnexportedWork(true);
    setFeedback(null);
    setAudioSaveFailed(false);

    commitAndPersistSession(
      {
        audioMeta: meta,
        rows: [],
        openRowId: null,
        exportFilename: baseName,
        hasUnexportedWork: true,
      },
      0
    );

    // Save audio ArrayBuffer ONCE to IndexedDB
    try {
      const buffer = await file.arrayBuffer();
      const storedAudio: StoredAudio = {
        buffer,
        name: meta.name,
        type: meta.type,
        size: meta.size,
        durationMs: meta.durationMs,
        savedAt: Date.now(),
      };
      const audioWrite = await saveAudioToDB(storedAudio);
      if (audioWrite.ok) {
        setAudioSaveFailed(false);
        setStoredWorkspace((prev) => ({ ...prev, audio: storedAudio }));
      } else {
        await deleteAudioFromDB();
        setStoredWorkspace((prev) => ({ ...prev, audio: null }));
        setAudioSaveFailed(true);
      }
    } catch {
      await deleteAudioFromDB();
      setStoredWorkspace((prev) => ({ ...prev, audio: null }));
      setAudioSaveFailed(true);
    }
  };

  const handleAudioFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (audioFileInputRef.current) {
      audioFileInputRef.current.value = '';
    }
    if (!file) return;
    await loadNewAudioFile(file);
  };

  // Restore saved session (from Resume dialog OR Open last session)
  const restoreSessionWorkspace = async (
    session: StoredSession,
    storedAudio: StoredAudio | null
  ) => {
    if (!session.audioMeta) return;

    if (!canAttachStoredAudio(session, storedAudio) || !storedAudio) {
      // Rows exist, but matching audio binary is missing: ask user to re-select same file
      setShowResumeDialog(false);
      setReattachError(null);
      setReattachSession(session);
      return;
    }

    const blob = new Blob([storedAudio.buffer], {
      type: storedAudio.type || 'audio/mpeg',
    });
    const loadResult = await audio.loadAudioBlob(
      blob,
      session.playbackPositionMs,
      session.playbackRate
    );
    if (!loadResult.ok) {
      setShowResumeDialog(false);
      setReattachError(null);
      setReattachSession(session);
      return;
    }

    const restoredMeta: AudioMeta = {
      ...session.audioMeta,
      durationMs: loadResult.durationMs,
    };
    const normalized = normalizeRestoredRowsAndOpenId(session.rows, session.openRowId);
    const restoredFilename =
      session.exportFilename || sanitizeFilename(stripFileExtension(session.audioMeta.name));

    latestStateRef.current = {
      audioMeta: restoredMeta,
      rows: normalized.rows,
      openRowId: normalized.openRowId,
      mode: session.mode,
      autoResume: session.autoResume,
      endRounding: session.endRounding,
      exportFilename: restoredFilename,
      hasUnexportedWork: session.hasUnexportedWork,
      playbackRate: session.playbackRate,
    };

    setAudioError(null);
    setReattachError(null);
    setAudioMeta(restoredMeta);
    setRows(normalized.rows);
    setOpenRowId(normalized.openRowId);
    setMode(session.mode);
    setAutoResume(session.autoResume);
    setEndRounding(session.endRounding);
    setExportFilename(restoredFilename);
    setHasUnexportedWork(session.hasUnexportedWork);
    setUndoStack([]);
    setShowExportPanel(false);
    setAudioSaveFailed(false);
    setShowResumeDialog(false);
    setSaveStatus('saved');
    saveLocalPrefs({
      mode: session.mode,
      autoResume: session.autoResume,
      endRounding: session.endRounding,
    });
  };

  const handleReattachFile = async (file: File) => {
    if (!reattachSession) return;
    setReattachError(null);
    const loadResult = await audio.loadAudioBlob(
      file,
      reattachSession.playbackPositionMs,
      reattachSession.playbackRate
    );
    if (!loadResult.ok) {
      const errMsg =
        loadResult.reason === 'invalid_duration' ? t.audioDurationError : t.audioLoadError;
      setReattachError(errMsg);
      setAudioError(errMsg);
      return;
    }

    const meta: AudioMeta = {
      name: file.name,
      type: file.type || 'audio/mpeg',
      size: file.size,
      durationMs: loadResult.durationMs,
    };
    const normalized = normalizeRestoredRowsAndOpenId(
      reattachSession.rows,
      reattachSession.openRowId
    );
    const restoredFilename =
      reattachSession.exportFilename || sanitizeFilename(stripFileExtension(file.name));

    setAudioError(null);
    setReattachError(null);
    setAudioMeta(meta);
    setRows(normalized.rows);
    setOpenRowId(normalized.openRowId);
    setMode(reattachSession.mode);
    setAutoResume(reattachSession.autoResume);
    setEndRounding(reattachSession.endRounding);
    setExportFilename(restoredFilename);
    setHasUnexportedWork(reattachSession.hasUnexportedWork);
    setUndoStack([]);
    setShowExportPanel(false);
    setReattachSession(null);

    saveLocalPrefs({
      mode: reattachSession.mode,
      autoResume: reattachSession.autoResume,
      endRounding: reattachSession.endRounding,
    });

    commitAndPersistSession(
      {
        audioMeta: meta,
        rows: normalized.rows,
        openRowId: normalized.openRowId,
        mode: reattachSession.mode,
        autoResume: reattachSession.autoResume,
        endRounding: reattachSession.endRounding,
        exportFilename: restoredFilename,
        hasUnexportedWork: reattachSession.hasUnexportedWork,
        playbackRate: reattachSession.playbackRate,
      },
      reattachSession.playbackPositionMs
    );

    try {
      const buffer = await file.arrayBuffer();
      const storedAudio: StoredAudio = {
        buffer,
        name: meta.name,
        type: meta.type,
        size: meta.size,
        durationMs: meta.durationMs,
        savedAt: Date.now(),
      };
      const res = await saveAudioToDB(storedAudio);
      if (res.ok) {
        setAudioSaveFailed(false);
        setStoredWorkspace((prev) => ({ ...prev, audio: storedAudio }));
      } else {
        await deleteAudioFromDB();
        setStoredWorkspace((prev) => ({ ...prev, audio: null }));
        setAudioSaveFailed(true);
      }
    } catch {
      await deleteAudioFromDB();
      setStoredWorkspace((prev) => ({ ...prev, audio: null }));
      setAudioSaveFailed(true);
    }
  };

  const handleDiscardSavedSession = async () => {
    writeSeqRef.current += 1;
    latestStateRef.current.audioMeta = null;
    await clearSavedWorkspace();
    setStoredWorkspace({ session: null, audio: null });
    setShowResumeDialog(false);
    setReattachSession(null);
    setReattachError(null);
  };

  const handleDeleteSavedSessionConfirmed = async () => {
    writeSeqRef.current += 1;
    latestStateRef.current.audioMeta = null;
    await clearSavedWorkspace();
    setStoredWorkspace({ session: null, audio: null });
    audio.unloadAudio();
    setAudioMeta(null);
    setRows([]);
    setOpenRowId(null);
    setUndoStack([]);
    setShowExportPanel(false);
    setHasUnexportedWork(false);
    setAudioSaveFailed(false);
    setSaveStatus('idle');
    setReattachError(null);
    setDeleteSessionConfirmOpen(false);
    showFeedback('info', t.savedSessionDeleted);
  };

  // Start / End Capture handlers (reads audio.currentTime DIRECTLY from element!)
  const handleMarkStart = useCallback(() => {
    if (!audioMeta || audio.previewingRowId !== null) return;

    const exactTimeMs = audio.getExactCurrentTimeMs();
    const currentlyPlaying = audio.getExactIsPlaying();

    const outcome = captureStart(
      { rows, openRowId },
      {
        currentTimeMs: exactTimeMs,
        durationMs: audio.durationMs,
        isPlaying: currentlyPlaying,
        mode,
        autoResume,
      }
    );

    if (outcome.type === 'pause_only') {
      audio.pause();
      showFeedback('info', t.pausedPressAgain);
      return;
    }

    if (outcome.type === 'created_start' || outcome.type === 'replaced_start') {
      pushUndo(rows, openRowId);
      setRows(outcome.state.rows);
      setOpenRowId(outcome.state.openRowId);
      setHasUnexportedWork(true);
      commitAndPersistSession(
        {
          rows: outcome.state.rows,
          openRowId: outcome.state.openRowId,
          hasUnexportedWork: true,
        },
        exactTimeMs
      );
      setLastPulse({ kind: 'start', key: Date.now() });
      highlightRowById(outcome.rowId);
      triggerHaptic();

      const timeText = formatStartMs(outcome.capturedMs);
      if (outcome.type === 'replaced_start') {
        const oldText = formatStartMs(outcome.previousStartMs);
        showFeedback('warning', t.startReplaced(oldText, timeText), true);
      } else {
        showFeedback('success', t.startRecorded(timeText));
      }

      if (outcome.shouldAutoResume && exactTimeMs < audio.durationMs - 200) {
        void audio.play();
      }
    }
  }, [
    audio,
    audioMeta,
    autoResume,
    commitAndPersistSession,
    highlightRowById,
    mode,
    openRowId,
    pushUndo,
    rows,
    showFeedback,
    t,
  ]);

  const handleMarkEnd = useCallback(() => {
    if (!audioMeta || audio.previewingRowId !== null) return;

    const exactTimeMs = audio.getExactCurrentTimeMs();
    const currentlyPlaying = audio.getExactIsPlaying();

    const outcome = captureEnd(
      { rows, openRowId },
      {
        currentTimeMs: exactTimeMs,
        durationMs: audio.durationMs,
        isPlaying: currentlyPlaying,
        mode,
        autoResume,
      }
    );

    if (outcome.type === 'pause_only') {
      audio.pause();
      showFeedback('info', t.pausedPressAgain);
      return;
    }

    if (outcome.type === 'error_no_open_row') {
      showFeedback('warning', t.markStartFirst);
      return;
    }

    if (outcome.type === 'error_end_not_after_start') {
      showFeedback('error', t.endAfterStartError);
      return;
    }

    if (outcome.type === 'closed_row') {
      const closedRow = outcome.state.rows.find((r) => r.id === outcome.rowId);
      pushUndo(rows, openRowId);
      setRows(outcome.state.rows);
      setOpenRowId(outcome.state.openRowId);
      setHasUnexportedWork(true);
      commitAndPersistSession(
        {
          rows: outcome.state.rows,
          openRowId: outcome.state.openRowId,
          hasUnexportedWork: true,
        },
        exactTimeMs
      );
      setLastPulse({ kind: 'end', key: Date.now() });
      highlightRowById(outcome.rowId);
      triggerHaptic();

      const startText = closedRow ? formatStartMs(closedRow.startMs) : '0:00';
      const endText = formatEndMs(outcome.capturedMs, endRounding);
      showFeedback('success', t.endRecorded(startText, endText));

      if (outcome.shouldAutoResume && exactTimeMs < audio.durationMs - 200) {
        void audio.play();
      }
    }
  }, [
    audio,
    audioMeta,
    autoResume,
    commitAndPersistSession,
    endRounding,
    highlightRowById,
    mode,
    openRowId,
    pushUndo,
    rows,
    showFeedback,
    t,
  ]);

  // Row edit, delete, undo, clear, import
  const handleEditRow = useCallback(
    (rowId: string, nextStartMs: number, nextEndMs: number | null): boolean => {
      const res = editRow(
        { rows, openRowId },
        {
          rowId,
          startMs: nextStartMs,
          endMs: nextEndMs,
          durationMs: audio.durationMs,
        }
      );
      if (!res.ok) return false;
      pushUndo(rows, openRowId);
      setRows(res.state.rows);
      setOpenRowId(res.state.openRowId);
      setHasUnexportedWork(true);
      commitAndPersistSession({
        rows: res.state.rows,
        openRowId: res.state.openRowId,
        hasUnexportedWork: true,
      });
      highlightRowById(rowId);
      showFeedback('success', t.rowUpdated);
      return true;
    },
    [
      audio.durationMs,
      commitAndPersistSession,
      highlightRowById,
      openRowId,
      pushUndo,
      rows,
      showFeedback,
      t,
    ]
  );

  const handleDeleteRow = useCallback(
    (rowId: string) => {
      if (audio.previewingRowId === rowId) {
        audio.stopPreview();
      }
      pushUndo(rows, openRowId);
      const next = deleteRow({ rows, openRowId }, rowId);
      setRows(next.rows);
      setOpenRowId(next.openRowId);
      setHasUnexportedWork(true);
      commitAndPersistSession({
        rows: next.rows,
        openRowId: next.openRowId,
        hasUnexportedWork: true,
      });
      showFeedback('info', t.rowDeleted, true);
    },
    [audio, commitAndPersistSession, openRowId, pushUndo, rows, showFeedback, t]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setRows(prevSnapshot.rows);
    setOpenRowId(prevSnapshot.openRowId);
    setHasUnexportedWork(true);
    commitAndPersistSession({
      rows: prevSnapshot.rows,
      openRowId: prevSnapshot.openRowId,
      hasUnexportedWork: true,
    });
    showFeedback('info', t.undoApplied);
  }, [commitAndPersistSession, showFeedback, t.undoApplied, undoStack]);

  const handleConfirmClearAll = () => {
    if (audio.previewingRowId) {
      audio.stopPreview();
    }
    pushUndo(rows, openRowId);
    setRows([]);
    setOpenRowId(null);
    setShowExportPanel(false);
    setHasUnexportedWork(true);
    commitAndPersistSession({
      rows: [],
      openRowId: null,
      hasUnexportedWork: true,
    });
    setClearConfirmOpen(false);
    showFeedback('info', t.clearedAllRows, true);
  };

  const handleConfirmImport = (imported: Array<{ startMs: number; endMs: number }>) => {
    pushUndo(rows, openRowId);
    const nextRows = sortRowsByStart(
      imported.map((item) => ({
        id: createRowId(),
        startMs: item.startMs,
        endMs: item.endMs,
      }))
    );
    setRows(nextRows);
    setOpenRowId(null);
    setShowExportPanel(false);
    setHasUnexportedWork(true);
    commitAndPersistSession({
      rows: nextRows,
      openRowId: null,
      hasUnexportedWork: true,
    });
    showFeedback('success', t.importSuccess(nextRows.length), true);
  };

  // Overlap detection
  const overlapRowIds = useMemo(
    () => getOverlapRowIds(rows, endRounding),
    [rows, endRounding]
  );

  const completedRowsCount = useMemo(
    () => rows.filter((r) => r.endMs !== null).length,
    [rows]
  );

  useEffect(() => {
    if (completedRowsCount === 0 && showExportPanel) {
      setShowExportPanel(false);
    }
  }, [completedRowsCount, showExportPanel]);

  // Generate flow (with open-row & overlap checks)
  const openExportPanelAndScroll = () => {
    setShowExportPanel(true);
    window.setTimeout(() => {
      exportPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleRequestGenerate = () => {
    if (completedRowsCount === 0) return;
    if (openRowId !== null) {
      setGenerateOpenRowModal(true);
      return;
    }
    if (overlapRowIds.size > 0) {
      setGenerateOverlapModal(true);
      return;
    }
    openExportPanelAndScroll();
  };

  const handleGenerateWithoutOpenRow = () => {
    setGenerateOpenRowModal(false);
    if (overlapRowIds.size > 0) {
      setGenerateOverlapModal(true);
      return;
    }
    openExportPanelAndScroll();
  };

  const handleExportCompleted = (msg: string) => {
    setHasUnexportedWork(false);
    commitAndPersistSession({ hasUnexportedWork: false });
    announce(msg);
  };

  // Keyboard shortcuts (section 13)
  const anyDialogOpen =
    helpOpen ||
    importOpen ||
    clearConfirmOpen ||
    deleteSessionConfirmOpen ||
    generateOpenRowModal ||
    generateOverlapModal ||
    replaceAudioModalOpen ||
    showResumeDialog ||
    reattachSession !== null ||
    editModalOpen;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!audioMeta || anyDialogOpen) return;
      if (e.repeat) return;
      if (isTypingElement(e.target)) return;

      // Ctrl/Cmd + Z = Undo
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') {
        e.preventDefault();
        e.stopPropagation();
        handleUndo();
        return;
      }

      // Ignore other modified keys except Shift+Arrow
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (audio.getExactIsPlaying()) {
          audio.pause();
        } else {
          void audio.play();
        }
        return;
      }

      if (e.code === 'KeyS') {
        e.preventDefault();
        e.stopPropagation();
        handleMarkStart();
        return;
      }

      if (e.code === 'KeyE') {
        e.preventDefault();
        e.stopPropagation();
        handleMarkEnd();
        return;
      }

      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        audio.skipSeconds(e.shiftKey ? -5 : -2);
        return;
      }

      if (e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        audio.skipSeconds(e.shiftKey ? 5 : 2);
      }
    };

    // Capture phase prevents a single key press from also triggering a focused button or seek slider
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [anyDialogOpen, audio, audioMeta, handleMarkEnd, handleMarkStart, handleUndo]);

  const openRowObj = useMemo(
    () => (openRowId ? rows.find((r) => r.id === openRowId) ?? null : null),
    [openRowId, rows]
  );

  const hasRestorableExportedSession =
    !audioMeta && getStartupSessionAction(storedWorkspace.session) === 'offer_open_last';

  const hasAnySavedSession = storedWorkspace.session !== null && storedWorkspace.session.audioMeta !== null;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Hidden local audio file picker */}
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg"
        onChange={handleAudioFileSelected}
        className="hidden"
      />

      {/* ARIA live region for screen readers */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Top Header */}
      <Header
        t={t}
        language={language}
        onLanguageChange={handleLanguageChange}
        saveStatus={saveStatus}
        hasSession={audioMeta !== null}
        onOpenHelp={() => setHelpOpen(true)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallClick={() => void promptInstall()}
      />

      {/* Offline & PWA Update Banners */}
      {(!isOnline || needRefresh || audioSaveFailed) && (
        <div className="mx-auto w-full max-w-7xl space-y-2 px-3 pt-3 sm:px-6">
          {!isOnline && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900"
            >
              <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{t.offlineBanner}</span>
            </div>
          )}

          {needRefresh && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-3.5 py-2.5 text-sm font-semibold text-[#14532D]"
            >
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                <span>{t.updateAvailable}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={dismissUpdate}
                  className="min-h-[48px] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#365344] hover:bg-white"
                >
                  {t.close}
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => void applyUpdate(() => persistSession())}
                  className="min-h-[48px] rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
                >
                  {isUpdating ? t.updating : t.updateNow}
                </button>
              </div>
            </div>
          )}

          {audioSaveFailed && audioMeta && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{t.audioNotSavedWarning}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${audioMeta ? 'pb-dock-safe lg:pb-10' : 'pb-10'}`}>
        {!audioMeta ? (
          <EmptyState
            t={t}
            onChooseAudio={handleRequestOpenAudio}
            hasRestorableExportedSession={hasRestorableExportedSession}
            lastSessionName={storedWorkspace.session?.audioMeta?.name}
            onOpenLastSession={() => {
              if (storedWorkspace.session) {
                void restoreSessionWorkspace(storedWorkspace.session, storedWorkspace.audio);
              }
            }}
            errorMessage={audioError}
          />
        ) : (
          <div className="workspace-grid mx-auto grid max-w-7xl grid-cols-1 gap-4 px-3 pt-4 sm:max-w-2xl sm:px-6 lg:max-w-7xl lg:grid-cols-[minmax(340px,380px)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:pt-6 xl:grid-cols-[minmax(380px,430px)_minmax(0,1fr)]">
            {/* Left Column: Player & Capture Controls (sticky & scrollable on desktop; static in phone landscape) */}
            <div className="compact-landscape-sticky min-w-0 space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
              {audioError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
                >
                  {audioError}
                </div>
              )}

              <AudioPlayerCard
                t={t}
                fileName={audioMeta.name}
                currentTimeMs={audio.currentTimeMs}
                durationMs={audio.durationMs}
                isPlaying={audio.isPlaying}
                playbackRate={audio.playbackRate}
                isPreviewing={audio.previewingRowId !== null}
                onPlay={() => void audio.play()}
                onPause={audio.pause}
                onStop={audio.stop}
                onSeekMs={audio.seekMs}
                onSkipSeconds={audio.skipSeconds}
                onRateChange={handleRateChange}
                onChooseAnotherAudio={handleRequestOpenAudio}
                onStopPreview={audio.stopPreview}
              />

              <CaptureControlsCard
                t={t}
                mode={mode}
                onModeChange={handleModeChange}
                autoResume={autoResume}
                onAutoResumeChange={handleAutoResumeChange}
                endRounding={endRounding}
                onEndRoundingChange={handleEndRoundingChange}
                hasOpenRow={openRowObj !== null}
                openRowStartText={openRowObj ? formatStartMs(openRowObj.startMs) : null}
                disabled={audio.previewingRowId !== null}
                onMarkStart={handleMarkStart}
                onMarkEnd={handleMarkEnd}
                lastPulse={lastPulse}
                feedback={feedback}
                onUndo={handleUndo}
              />
            </div>

            {/* Right Column: Segment List & Export Panel */}
            <div className="min-w-0 space-y-4">
              <SegmentListCard
                t={t}
                rows={rows}
                openRowId={openRowId}
                overlapRowIds={overlapRowIds}
                endRounding={endRounding}
                durationMs={audio.durationMs}
                previewingRowId={audio.previewingRowId}
                highlightedRow={highlightedRow}
                canUndo={undoStack.length > 0}
                getExactCurrentTimeMs={audio.getExactCurrentTimeMs}
                onPreviewRow={(rowId, startSec, endSec) =>
                  void audio.togglePreview(rowId, startSec, endSec)
                }
                onEditRow={handleEditRow}
                onDeleteRow={handleDeleteRow}
                onUndo={handleUndo}
                onRequestClearAll={() => setClearConfirmOpen(true)}
                onOpenImport={() => setImportOpen(true)}
                onGenerate={handleRequestGenerate}
                onEditModalOpenChange={setEditModalOpen}
                onBeforeEditOpen={audio.stopPreview}
              />

              {showExportPanel && completedRowsCount > 0 && (
                <div ref={exportPanelRef}>
                  <ExportPanel
                    t={t}
                    rows={rows}
                    endRounding={endRounding}
                    filename={exportFilename}
                    onFilenameChange={handleExportFilenameChange}
                    onClose={() => setShowExportPanel(false)}
                    onExportCompleted={handleExportCompleted}
                  />
                </div>
              )}

              {/* Quiet session utility footer inside workspace */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#4B6B5A]">
                <span>{t.privacyNote}</span>
                {hasAnySavedSession && (
                  <button
                    type="button"
                    onClick={() => setDeleteSessionConfirmOpen(true)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.deleteSavedSession}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Fixed Bottom Capture Dock on screens < 1024px (hidden when typing or modal open) */}
      <MobileDock
        t={t}
        visible={audioMeta !== null && !isInputFocused && !anyDialogOpen}
        currentTimeMs={audio.currentTimeMs}
        isPlaying={audio.isPlaying}
        isPreviewing={audio.previewingRowId !== null}
        feedback={feedback}
        onUndo={handleUndo}
        onTogglePlayPause={() => {
          if (audio.getExactIsPlaying()) audio.pause();
          else void audio.play();
        }}
        onMarkStart={handleMarkStart}
        onMarkEnd={handleMarkEnd}
        lastPulse={lastPulse}
      />

      {/* Modals & Dialogs */}
      <HelpModal
        open={helpOpen}
        t={t}
        hasSavedSession={hasAnySavedSession}
        onClose={() => setHelpOpen(false)}
        onRequestDeleteSavedSession={() => setDeleteSessionConfirmOpen(true)}
      />

      <ImportModal
        open={importOpen}
        t={t}
        durationMs={audio.durationMs}
        existingRowCount={rows.length}
        onClose={() => setImportOpen(false)}
        onConfirmImport={handleConfirmImport}
      />

      <ResumeDialog
        open={showResumeDialog}
        t={t}
        language={language}
        session={storedWorkspace.session}
        onResume={() => {
          if (storedWorkspace.session) {
            void restoreSessionWorkspace(storedWorkspace.session, storedWorkspace.audio);
          }
        }}
        onDiscardConfirmed={() => void handleDiscardSavedSession()}
      />

      <ReattachAudioDialog
        open={reattachSession !== null}
        t={t}
        session={reattachSession}
        errorMessage={reattachError}
        onAttachFile={(file) => void handleReattachFile(file)}
        onDiscard={() => void handleDiscardSavedSession()}
      />

      <ReplaceAudioDialog
        open={replaceAudioModalOpen}
        t={t}
        currentAudioName={audioMeta?.name ?? ''}
        rowCount={rows.length}
        hasCompletedRows={completedRowsCount > 0}
        onExportFirst={() => {
          setReplaceAudioModalOpen(false);
          handleRequestGenerate();
        }}
        onReplace={() => {
          setReplaceAudioModalOpen(false);
          openFilePickerDirectly();
        }}
        onCancel={() => setReplaceAudioModalOpen(false)}
      />

      {/* Clear All Confirmation */}
      <Modal
        open={clearConfirmOpen}
        title={t.clearAllConfirmTitle}
        onClose={() => setClearConfirmOpen(false)}
        closeLabel={t.close}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">{t.clearAllConfirmBody(rows.length)}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setClearConfirmOpen(false)}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmClearAll}
              className="min-h-[48px] rounded-xl bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              {t.clearAll}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Saved Session Confirmation */}
      <Modal
        open={deleteSessionConfirmOpen}
        title={t.deleteSavedSessionConfirmTitle}
        onClose={() => setDeleteSessionConfirmOpen(false)}
        closeLabel={t.close}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">{t.deleteSavedSessionConfirmBody}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteSessionConfirmOpen(false)}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteSavedSessionConfirmed()}
              className="min-h-[48px] rounded-xl bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              {t.delete}
            </button>
          </div>
        </div>
      </Modal>

      {/* Generate with Open Row Confirmation */}
      <Modal
        open={generateOpenRowModal}
        title={t.openRowConfirmTitle}
        onClose={() => setGenerateOpenRowModal(false)}
        closeLabel={t.close}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">{t.openRowConfirmBody}</p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setGenerateOpenRowModal(false)}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.goBack}
            </button>
            <button
              type="button"
              onClick={handleGenerateWithoutOpenRow}
              className="min-h-[48px] rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              {t.generateWithoutOpenRow}
            </button>
          </div>
        </div>
      </Modal>

      {/* Generate with Overlaps Warning */}
      <Modal
        open={generateOverlapModal}
        title={t.overlapConfirmTitle}
        onClose={() => setGenerateOverlapModal(false)}
        closeLabel={t.close}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">
            {t.overlapConfirmBody(overlapRowIds.size)}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setGenerateOverlapModal(false)}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.goBack}
            </button>
            <button
              type="button"
              onClick={() => {
                setGenerateOverlapModal(false);
                openExportPanelAndScroll();
              }}
              className="min-h-[48px] rounded-xl bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
            >
              {t.continueAction}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
