import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CaptureMode, EndRoundingMode, Language, StoredAudio, StoredSession } from '../types';

interface AudioTimeMarkerDB extends DBSchema {
  audio: {
    key: string;
    value: StoredAudio;
  };
  session: {
    key: string;
    value: StoredSession;
  };
}

const DB_NAME = 'audio-time-marker-db';
const DB_VERSION = 1;
const CURRENT_KEY = 'current';

const PREFS_KEY = 'audio-time-marker-prefs-v1';

export interface UserPrefs {
  language: Language;
  mode: CaptureMode;
  autoResume: boolean;
  endRounding: EndRoundingMode;
}

const DEFAULT_PREFS: UserPrefs = {
  language: 'en',
  mode: 'precise',
  autoResume: true,
  endRounding: 'floor',
};

let dbPromise: Promise<IDBPDatabase<AudioTimeMarkerDB>> | null = null;
let persistRequested = false;
let sessionWriteChain: Promise<void> = Promise.resolve();

function getDB(): Promise<IDBPDatabase<AudioTimeMarkerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AudioTimeMarkerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('audio')) {
          db.createObjectStore('audio');
        }
        if (!db.objectStoreNames.contains('session')) {
          db.createObjectStore('session');
        }
      },
    }).catch((err) => {
      // Never cache a rejected openDB promise permanently
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

/**
 * Exposed for unit tests to reset cached DB handle between isolated test runs.
 */
export function resetStorageInternalsForTest(): void {
  dbPromise = null;
  persistRequested = false;
  sessionWriteChain = Promise.resolve();
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (persistRequested) return true;
  persistRequested = true;
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported storage persistence errors
  }
  return false;
}

export function loadLocalPrefs(): UserPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      language: parsed.language === 'my' ? 'my' : 'en',
      mode: parsed.mode === 'quick' ? 'quick' : 'precise',
      autoResume: typeof parsed.autoResume === 'boolean' ? parsed.autoResume : true,
      endRounding: parsed.endRounding === 'ceil' ? 'ceil' : 'floor',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveLocalPrefs(prefs: Partial<UserPrefs>): void {
  try {
    const current = loadLocalPrefs();
    const merged: UserPrefs = { ...current, ...prefs };
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  } catch {
    // Private browsing or blocked storage — keep app usable
  }
}

export interface StorageWriteResult {
  ok: boolean;
  savedAt?: number;
  error?: string;
}

export async function saveAudioToDB(audio: StoredAudio): Promise<StorageWriteResult> {
  try {
    void requestPersistentStorage();
    const db = await getDB();
    await db.put('audio', audio, CURRENT_KEY);
    return { ok: true, savedAt: audio.savedAt };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save audio';
    return { ok: false, error: message };
  }
}

export async function deleteAudioFromDB(): Promise<void> {
  try {
    const db = await getDB();
    await db.delete('audio', CURRENT_KEY);
  } catch {
    // Ignore delete error if IndexedDB is unavailable
  }
}

/**
 * Serializes session writes in FIFO order so rapid mutations (e.g. pause -> capture -> export)
 * never commit out of order in IndexedDB.
 */
export function saveSessionToDB(session: StoredSession): Promise<StorageWriteResult> {
  const runWrite = async (): Promise<StorageWriteResult> => {
    try {
      const db = await getDB();
      await db.put('session', session, CURRENT_KEY);
      return { ok: true, savedAt: session.updatedAt };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save session';
      return { ok: false, error: message };
    }
  };

  const resultPromise = sessionWriteChain.then(runWrite, runWrite);
  sessionWriteChain = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

export async function loadSavedWorkspace(): Promise<{
  session: StoredSession | null;
  audio: StoredAudio | null;
  error?: string;
}> {
  try {
    const db = await getDB();
    const [session, audio] = await Promise.all([
      db.get('session', CURRENT_KEY),
      db.get('audio', CURRENT_KEY),
    ]);
    return {
      session: session ?? null,
      audio: audio ?? null,
    };
  } catch (err) {
    return {
      session: null,
      audio: null,
      error: err instanceof Error ? err.message : 'Failed to read saved session',
    };
  }
}

export async function clearSavedWorkspace(): Promise<StorageWriteResult> {
  const runClear = async (): Promise<StorageWriteResult> => {
    try {
      const db = await getDB();
      const tx = db.transaction(['audio', 'session'], 'readwrite');
      await Promise.all([
        tx.objectStore('audio').delete(CURRENT_KEY),
        tx.objectStore('session').delete(CURRENT_KEY),
        tx.done,
      ]);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to clear saved session',
      };
    }
  };

  const resultPromise = sessionWriteChain.then(runClear, runClear);
  sessionWriteChain = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}
