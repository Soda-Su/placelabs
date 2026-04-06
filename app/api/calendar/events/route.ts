import { NextResponse } from "next/server";
import { calendarEventRequestSchema } from "@/lib/schemas";
import {
  canUseRealCalendar,
  createCalendarEvent,
  getCalendarDescription
} from "@/lib/calendar";
import { getActor, getOwnerKeys, guestCookieName } from "@/lib/actors";
import {
  assignCommitmentOwner,
  getCommitmentById,
  updateCommitmentSchedule
} from "@/lib/repository";
import { trackServerEvent } from "@/lib/analytics";
import { parseJson } from "@/lib/utils";

export async function POST(request: Request) {
  const actor = await getActor();
  const body = calendarEventRequestSchema.parse(await parseJson(request));
  const commitment = await getCommitmentById(body.commitmentId, getOwnerKeys(actor));

  if (!commitment) {
    return NextResponse.json({ error: "Commitment not found." }, { status: 404 });
  }

  const currentOwnerKey =
    actor.session?.user?.id ? `google:${actor.session.user.id}` : commitment.ownerKey;

  let eventId = crypto.randomUUID();
  let htmlLink: string | null = null;

  if (canUseRealCalendar()) {
    if (!actor.session?.accessToken) {
      return NextResponse.json(
        { error: "Google Calendar connection required." },
        { status: 401 }
      );
    }

    const event = await createCalendarEvent({
      accessToken: actor.session.accessToken,
      title: `Place Labs: ${commitment.actionTitle}`,
      description: getCalendarDescription(
        commitment.actionTitle,
        commitment.actionOutput
      ),
      slotStart: body.slotStart,
      slotEnd: body.slotEnd
    });

    eventId = event.id;
    htmlLink = event.htmlLink;
  }

  if (commitment.ownerKey !== currentOwnerKey && actor.session?.user?.id) {
    await assignCommitmentOwner(body.commitmentId, commitment.ownerKey, currentOwnerKey);
  }

  await updateCommitmentSchedule({
    commitmentId: body.commitmentId,
    scheduledStart: body.slotStart,
    scheduledEnd: body.slotEnd,
    calendarEventId: eventId,
    calendarUrl: htmlLink,
    ownerKey: currentOwnerKey
  });

  trackServerEvent("event_created", {
    commitmentId: body.commitmentId,
    ownerKey: currentOwnerKey
  });

  const response = NextResponse.json({
    commitmentId: body.commitmentId,
    eventId,
    calendarUrl: htmlLink,
    mode: canUseRealCalendar() ? "google" : "demo"
  });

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
