const SESSION_KEY = "orv_session_id";

function getSessionId(): string {
  let sid = sessionStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

export function trackEvent(
  eventType: string,
  data: {
    listingId?: number;
    dealerId?: number;
    metadata?: Record<string, unknown>;
  } = {}
) {
  const baseUrl = import.meta.env.BASE_URL || "/";
  const apiUrl = `${baseUrl}api/analytics/event`;

  try {
    fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType,
        sessionId: getSessionId(),
        listingId: data.listingId ?? null,
        dealerId: data.dealerId ?? null,
        metadata: data.metadata ?? {},
      }),
    }).catch(() => {});
  } catch {
    // silently fail
  }
}
