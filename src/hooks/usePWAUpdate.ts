import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export function usePWAUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onRegisterError() {
          // Preview iframes or unsupported environments may reject SW registration; fail silently
        },
      });
      updateSWRef.current = updateSW;
    } catch {
      // Safe fallback if service worker API is unavailable
    }
  }, []);

  const applyUpdate = useCallback(async (flushBeforeReload?: () => Promise<void>) => {
    if (!updateSWRef.current) return;
    setIsUpdating(true);
    try {
      if (flushBeforeReload) {
        await flushBeforeReload();
      }
      await updateSWRef.current(true);
    } catch {
      setIsUpdating(false);
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  return {
    needRefresh,
    isUpdating,
    applyUpdate,
    dismissUpdate,
  };
}
