import { NextResponse } from "next/server";
import { generatePlan } from "@/lib/ai";
import { trackServerEvent } from "@/lib/analytics";
import { getActor, guestCookieName } from "@/lib/actors";
import { createPlanRecord } from "@/lib/repository";
import { parseJson } from "@/lib/utils";

export async function POST(request: Request) {
  const body = await parseJson<{ goal?: string }>(request);
  const goal = body.goal?.trim();

  if (!goal) {
    return NextResponse.json({ error: "Goal is required." }, { status: 400 });
  }

  const actor = await getActor();
  const generated = await generatePlan(goal);
  const record = await createPlanRecord({
    ownerKey: actor.ownerKey,
    prompt: goal,
    plan: generated.plan
  });

  trackServerEvent("plan_generated", {
    ownerKey: actor.ownerKey,
    generationMode: generated.generationMode,
    provider: generated.provider
  });

  const response = NextResponse.json({
    planId: record.id,
    plan: generated.plan,
    generationMode: generated.generationMode,
    provider: generated.provider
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
