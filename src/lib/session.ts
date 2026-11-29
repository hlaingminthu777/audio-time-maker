import type { AudioMeta, SegmentRow, StoredAudio, StoredSession } from '../types';
import { sortRowsByStart } from './capture';

export type StartupSessionAction = 'none' | 'prompt_resume' | 'offer_open_last';

/**
 * Determines what startup UI to present based on the saved IndexedDB session.
 */
export function getStartupSessionAction(
  session: StoredSession | null
): StartupSessionAction {
  if (!session || !session.audioMeta) {
    return 'none';
  }
  return session.hasUnexportedWork ? 'prompt_resume' : 'offer_open_last';
}

/**
 * Normalizes restored rows and ensures openRowId always points to an actual open row (endMs === null).
 */
export function normalizeRestoredRowsAndOpenId(
  rows: SegmentRow[],
  openRowId: string | null
): { rows: SegmentRow[]; openRowId: string | null } {
  const sorted = sortRowsByStart(rows);
  if (openRowId) {
    const match = sorted.find((r) => r.id === openRowId && r.endMs === null);
    if (match) {
      return { rows: sorted, openRowId: match.id };
    }
  }
  const fallbackOpen = sorted.find((r) => r.endMs === null);
  return {
    rows: sorted,
    openRowId: fallbackOpen ? fallbackOpen.id : null,
  };
}

/**
 * Verifies that a stored IndexedDB audio record matches the saved session's audio metadata.
 */
export function canAttachStoredAudio(
  session: StoredSession,
  storedAudio: StoredAudio | null
): boolean {
  if (!session.audioMeta || !storedAudio) return false;
  return (
    storedAudio.name === session.audioMeta.name &&
    storedAudio.size === session.audioMeta.size &&
    storedAudio.buffer.byteLength > 0
  );
}

/**
 * Compares a user-selected file against the expected audio metadata when reattaching after quota failure.
 */
export function doesReattachFileMatch(
  expected: AudioMeta,
  candidate: { name: string; size: number }
): boolean {
  return candidate.name === expected.name && candidate.size === expected.size;
}
