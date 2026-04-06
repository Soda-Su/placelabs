import { NextResponse } from "next/server";
import { trackServerEvent, type AnalyticsEventName } from "@/lib/analytics";
import { parseJson } from "@/lib/utils";

export async function POST(request: Request) {
  const body = await parseJson<{
    event: AnalyticsEventName;
    payload?: Record<string, unknown>;
  }>(request);

  trackServerEvent(body.event, body.payload ?? {});
  return NextResponse.json({ ok: true });
}
