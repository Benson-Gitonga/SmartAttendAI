import { useEffect, useRef } from 'react';

/**
 * Keep open tabs in step. Each tab can be signed in as someone different
 * (see auth/session.js), but they all read the same server. When one tab
 * saves something (an admin edits a class, the system admin approves a
 * school, a teacher's register syncs), it says so here, and every other tab
 * loads its page again from the server, as its own account.
 */

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('smartattend-data') : null;

/** Tell the other tabs that something on the server changed. */
export function announceChange(topic = 'data') {
  try {
    channel?.postMessage({ topic, at: Date.now() });
  } catch { /* channel closed: nothing to tell */ }
}

/** Run `onChange` when another tab saved something. Returns an unsubscribe. */
export function onChangeElsewhere(onChange) {
  if (!channel) return () => {};
  const listener = (e) => onChange(e.data?.topic ?? 'data');
  channel.addEventListener('message', listener);
  return () => channel.removeEventListener('message', listener);
}

/**
 * Re-run `refresh` when another tab saves something, and when this tab is
 * looked at again after being in the background. Bursts are folded into one
 * call. Pass `enabled: false` to pause it (e.g. while offline).
 */
export function useLiveRefresh(refresh, { enabled = true, delayMs = 250 } = {}) {
  const latest = useRef(refresh);
  useEffect(() => { latest.current = refresh; }, [refresh]);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current?.(), delayMs);
    };
    const onVisible = () => { if (document.visibilityState === 'visible') soon(); };
    const stop = onChangeElsewhere(soon);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, delayMs]);
}
