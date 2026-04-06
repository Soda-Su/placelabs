import { NextResponse } from "next/server";
import { generateSimplifiedAction } from "@/lib/ai";
import { trackServerEvent } from "@/lib/analytics";
import { getActor, getOwnerKeys, guestCookieName } from "@/lib/actors";
import { getCommitmentById, saveCheckIn } from "@/lib/repository";
import { checkInRequestSchema } from "@/lib/schemas";
import { parseJson } from "@/lib/utils";

export async function POST(request: Request) {
  const actor = await getActor();
  const body = checkInRequestSchema.parse(await parseJson(request));
  const commitment = await getCommitmentById(body.commitmentId, getOwnerKeys(actor));

  if (!commitment) {
    return NextResponse.json({ error: "Commitment not found." }, { status: 404 });
  }

  const simplified =
    body.response === "not_yet"
      ? await generateSimplifiedAction(commitment.actionTitle, commitment.actionOutput)
      : null;

  await saveCheckIn({
    commitmentId: body.commitmentId,
    ownerKey: commitment.ownerKey,
    response: body.response,
    simplifiedAction: simplified
  });

  trackServerEvent(
    body.response === "done" ? "checkin_done" : "checkin_not_yet",
    { commitmentId: body.commitmentId }
  );

  const response = NextResponse.json({
    ok: true,
    simplifiedAction: simplified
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
