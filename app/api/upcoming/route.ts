import { NextResponse } from "next/server";
import { getActor, getOwnerKeys, guestCookieName } from "@/lib/actors";
import { listUpcomingActions } from "@/lib/repository";

export async function GET() {
  const actor = await getActor();
  const items = await listUpcomingActions(getOwnerKeys(actor));
  const response = NextResponse.json({ items });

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
