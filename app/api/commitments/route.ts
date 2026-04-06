import { NextResponse } from "next/server";
import { commitmentRequestSchema } from "@/lib/schemas";
import { getActor, guestCookieName } from "@/lib/actors";
import { createCommitmentRecord } from "@/lib/repository";
import { trackServerEvent } from "@/lib/analytics";
import { parseJson } from "@/lib/utils";

export async function POST(request: Request) {
  const actor = await getActor();
  const body = commitmentRequestSchema.parse(await parseJson(request));
  const record = await createCommitmentRecord({
    ownerKey: actor.ownerKey,
    planId: body.planId,
    actionTitle: body.action.action,
    actionOutput: body.action.output,
    outputType: body.action.output_type,
    estimatedMinutes: body.action.estimated_minutes,
    deadline: body.deadline
  });

  trackServerEvent("commit_clicked", { commitmentId: record.id });

  const response = NextResponse.json({
    commitment: record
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
