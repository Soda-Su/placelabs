import NextAuth, { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import env, { isGoogleConfigured } from "@/lib/env";
import { getGoogleScopes } from "@/lib/calendar";
import { saveGoogleConnection } from "@/lib/repository";

async function refreshGoogleAccessToken(refreshToken: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken
    })
  });

  if (!response.ok) {
    throw new Error("Unable to refresh Google access token.");
  }

  return (await response.json()) as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
    scope?: string;
  };
}

export const authOptions: NextAuthOptions = {
  secret: env.authSecret,
  session: {
    strategy: "jwt"
  },
  providers: isGoogleConfigured()
    ? [
        GoogleProvider({
          clientId: env.googleClientId,
          clientSecret: env.googleClientSecret,
          authorization: {
            params: {
              scope: getGoogleScopes(),
              access_type: "offline",
              prompt: "consent"
            }
          }
        })
      ]
    : [],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        await saveGoogleConnection({
          ownerKey: `google:${account.providerAccountId}`,
          email: user.email,
          providerAccountId: account.providerAccountId,
          scopes: account.scope
        });
      }

      return true;
    },
    async jwt({ token, account, user }) {
      if (account?.provider === "google") {
        token.providerAccountId = account.providerAccountId;
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token ?? token.refreshToken;
        token.expiresAt = account.expires_at;
        token.scope = account.scope;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
      }

      if (token.expiresAt && Date.now() / 1000 < token.expiresAt - 60) {
        return token;
      }

      if (!token.refreshToken || !isGoogleConfigured()) {
        return token;
      }

      try {
        const refreshed = await refreshGoogleAccessToken(
          token.refreshToken as string
        );
        token.accessToken = refreshed.access_token;
        token.expiresAt = Math.floor(Date.now() / 1000 + refreshed.expires_in);
        token.refreshToken = refreshed.refresh_token ?? token.refreshToken;
        token.scope = refreshed.scope ?? token.scope;
      } catch {
        token.error = "RefreshAccessTokenError";
      }

      return token;
    },
    async session({ session, token }) {
      session.user.id =
        (token.providerAccountId as string | undefined) ??
        (token.sub as string | undefined) ??
        "";
      session.user.email =
        (token.email as string | undefined) ?? session.user.email;
      session.user.name =
        (token.name as string | undefined) ?? session.user.name;
      session.user.image =
        (token.picture as string | undefined) ?? session.user.image;
      session.googleConnected = Boolean(token.providerAccountId);
      session.hasGoogleAccess = Boolean(token.accessToken);
      session.accessToken = token.accessToken as string | undefined;
      session.error = token.error as string | undefined;
      return session;
    }
  }
};

export const authHandler = NextAuth(authOptions);

export function getAuthSession() {
  return getServerSession(authOptions);
}
