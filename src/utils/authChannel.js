const CHANNEL_NAME = 'auth';
const STORAGE_KEY = 'sb_auth_sync_event';

/**
 * Broadcasts an auth event ('LOGOUT' | 'LOGIN') to other open tabs.
 * Uses BroadcastChannel('auth') when available, with a localStorage 'storage' event fallback.
 * Note: Per browser spec, the sender tab does NOT receive its own message.
 */
export function broadcastAuthEvent(type, payload = {}) {
  if (typeof window === 'undefined') return;

  const message = {
    type,
    ...payload,
    timestamp: Date.now(),
    nonce: Math.random().toString(36).slice(2)
  };

  if (typeof window.BroadcastChannel === 'function') {
    try {
      const channel = new window.BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(message);
      channel.close();
      return;
    } catch {
      // Fall through to localStorage fallback if BroadcastChannel throws.
    }
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
  } catch {
    // Ignore storage quota/privacy-mode errors.
  }
}

/**
 * Subscribes to cross-tab auth events and returns a cleanup function
 * that closes the BroadcastChannel and removes listeners.
 */
export function subscribeAuthEvents(onEvent) {
  if (typeof window === 'undefined' || typeof onEvent !== 'function') {
    return () => {};
  }

  let channel = null;

  if (typeof window.BroadcastChannel === 'function') {
    try {
      channel = new window.BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event?.data?.type) onEvent(event.data);
      };
    } catch {
      channel = null;
    }
  }

  const handleStorage = (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const data = JSON.parse(event.newValue);
      if (data?.type) onEvent(data);
    } catch {
      // Ignore malformed storage payloads.
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener('storage', handleStorage);
    if (channel) {
      try {
        channel.close();
      } catch {
        // Ignore close errors.
      }
    }
  };
}
