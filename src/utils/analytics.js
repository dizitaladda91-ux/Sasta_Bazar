const VISITOR_KEY = 'sb_analytics_visitor';

export function getAnalyticsVisitorId() {
  if (typeof window === 'undefined') return '';
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = window.crypto?.randomUUID?.();
      if (!id) return '';
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return '';
  }
}

export async function trackAnalyticsEvent(eventType, { pagePath = '', productHandle = '' } = {}) {
  const visitorId = getAnalyticsVisitorId();
  if (!visitorId) return;
  try {
    await fetch(`${(process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '')}/analytics/events`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType, visitorId, pagePath, productHandle })
    });
  } catch {
    // Analytics must not interrupt shopping when the API is unavailable.
  }
}
