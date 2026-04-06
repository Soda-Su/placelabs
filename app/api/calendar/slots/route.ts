import { addDays } from "date-fns";
import { NextRequest, NextResponse } from "next/server";
import { canUseRealCalendar, fetchBusyWindows, getDemoSlots } from "@/lib/calendar";
import { getActor, getOwnerKeys, guestCookieName } from "@/lib/actors";
import { getCommitmentById } from "@/lib/repository";

export async function GET(request: NextRequest) {
  const actor = await getActor();
  const commitmentId = request.nextUrl.searchParams.get("commitmentId");

  if (!commitmentId) {
    return NextResponse.json({ error: "commitmentId is required." }, { status: 400 });
  }

  const commitment = await getCommitmentById(commitmentId, getOwnerKeys(actor));

  if (!commitment) {
    return NextResponse.json({ error: "Commitment not found." }, { status: 404 });
  }

  let response: NextResponse;

  if (!canUseRealCalendar()) {
    response = NextResponse.json({
      mode: "demo",
      slots: getDemoSlots(commitment.deadline),
      message: "Google Calendar is not configured, so demo slots are shown."
    });
  } else if (!actor.session?.accessToken) {
    response = NextResponse.json(
      {
        error: "auth_required",
        mode: "google",
        slots: [],
        message: "Connect Google Calendar to see real availability."
      },
      { status: 401 }
    );
  } else {
    const busy = await fetchBusyWindows({
      accessToken: actor.session.accessToken,
      timeMin: new Date().toISOString(),
      timeMax: addDays(new Date(commitment.deadline), 1).toISOString()
    });

    response = NextResponse.json({
      mode: "google",
      slots: getDemoSlots(commitment.deadline).filter((slot) =>
        busy.every(
          (window) =>
            new Date(slot.end) <= new Date(window.start) ||
            new Date(slot.start) >= new Date(window.end)
        )
      )
    });
  }

  if (actor.createdGuest) {
    response.cookies.set(guestCookieName, actor.guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 90
    });
  }

  return response;
}
