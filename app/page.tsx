import { getAuthSession } from "@/auth";
import { PlaceLabsApp } from "@/components/place-labs-app";
import { isGoogleConfigured } from "@/lib/env";

export default async function HomePage() {
  const session = await getAuthSession();

  return (
    <PlaceLabsApp
      initialAuthState={{
        signedIn: Boolean(session?.user?.id),
        googleConnected: Boolean(session?.googleConnected),
        googleAvailable: isGoogleConfigured(),
        userName: session?.user?.name,
        userEmail: session?.user?.email
      }}
    />
  );
}
