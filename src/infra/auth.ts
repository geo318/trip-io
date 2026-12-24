import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous } from "better-auth/plugins/anonymous";
import { db } from "../dal/client.ts";
import { account, session, user, verification } from "../dal/schema/index.ts";
import { deleteTripsOf, reassignTrips } from "../dal/trips.ts";

let instance: ReturnType<typeof build> | undefined;

// Built on first request, not at import: `next build` imports route modules to
// collect their config, and constructing the Drizzle adapter reaches for
// DATABASE_URL. Deferring keeps the build hermetic while still failing loudly
// on a real request when the env is missing.
export function getAuth() {
  instance ??= build();
  return instance;
}

/**
 * Whether Google sign-in is registered. The auth pages read this to show the
 * button as unavailable rather than letting it fail after a redirect.
 */
export function isGoogleConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
}

function build() {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      // Only the auth tables: passing the whole schema barrel would let a future
      // domain table collide with a Better Auth model name.
      schema: { user, session, account, verification },
    }),
    // Google stays unregistered until credentials are supplied (Phase 0
    // procurement). Anonymous sessions work without it.
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          }
        : {},
    // Email and password sit alongside Google so an account doesn't depend on
    // a Google login. No verification or reset emails yet: both need a sender,
    // which arrives with Resend in Phase 4. Until then sign-up signs straight in.
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    // Deleting an account deletes what it made. The trips go first: the user's
    // own row only sets their owner to null. Better Auth asks for the password,
    // or for a sign-in within the last day when there is none (Google).
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: (user) => deleteTripsOf(user.id),
      },
    },
    // The native shell signs in over the same endpoints, carrying its session
    // in a cookie it keeps in the keychain. Its requests come from the app's
    // URL scheme, not from a web origin, so Better Auth must be told that
    // origin is ours. Expo Go's own `exp://` origins are allowed in
    // development only: a production build has no reason to accept them.
    trustedOrigins: [
      "trip-io://",
      ...(process.env.NODE_ENV === "development"
        ? ["exp://", "exp://**", "exp://192.168.*.*:*/**"]
        : []),
    ],
    plugins: [
      expo(),
      anonymous({
        // "No accounts until save": the visitor plans a trip anonymously, and
        // signing up hands it over (src/dal/trips.ts).
        onLinkAccount: ({ anonymousUser, newUser }) =>
          reassignTrips(anonymousUser.user.id, newUser.user.id),
      }),
    ],
  });
}
