export type AnalyticsEventName =
  | "plan_generated"
  | "commit_clicked"
  | "calendar_connected"
  | "slot_selected"
  | "event_created"
  | "checkin_done"
  | "checkin_not_yet";

export async function trackClientEvent(
  event: AnalyticsEventName,
  payload: Record<string, unknown> = {}
) {
  try {
    await fetch("/api/analytics", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ event, payload })
    });
  } catch {
    // Analytics should never block the product loop.
  }
}

export function trackServerEvent(
  event: AnalyticsEventName,
  payload: Record<string, unknown> = {}
) {
  console.info(`[analytics] ${event}`, payload);
}
