import { cookies } from "next/headers";
import { getAuthSession } from "@/auth";

export const guestCookieName = "pl_guest_id";

export async function getActor() {
  const session = await getAuthSession();
  const cookieStore = await cookies();

  let guestId = cookieStore.get(guestCookieName)?.value;
  let createdGuest = false;

  if (!guestId) {
    guestId = crypto.randomUUID();
    createdGuest = true;
  }

  const ownerKey = session?.user?.id
    ? `google:${session.user.id}`
    : `guest:${guestId}`;

  return {
    session,
    guestId,
    ownerKey,
    createdGuest
  };
}

export function getOwnerKeys(actor: Awaited<ReturnType<typeof getActor>>) {
  return [...new Set([`guest:${actor.guestId}`, actor.ownerKey])];
}
