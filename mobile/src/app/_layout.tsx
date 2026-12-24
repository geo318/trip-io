import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { authClient } from "~/auth";
import { baseUrl } from "~/config";
import { onForeground } from "~/foreground";
import { finishRelease } from "~/push";
import { Body, Notice, Screen, Title } from "~/ui";

// Keep the splash up until the stored session has been read: without that the
// sign-in screen flashes for a moment before a signed-in traveller's trips.
// The stored one is enough to open on. `isPending` lasts until the server has
// answered, which on a mountain road can be a long time or never.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { data: session, isPending } = authClient.useSession();

  const waiting = isPending && !session;

  useEffect(() => {
    if (!waiting) SplashScreen.hide();
  }, [waiting]);

  // A sign-out made with no connection may have left push to turn off.
  const signedOut = !isPending && !session;
  useEffect(() => {
    if (!signedOut) return;
    void finishRelease();
    return onForeground(AppState, () => void finishRelease());
  }, [signedOut]);

  if (waiting) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {baseUrl ? (
        // Signed out, only the auth screens exist; signed in, only the app's.
        // A screen that stops being allowed redirects to the first allowed one.
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={Boolean(session)}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!session}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
      ) : (
        <NotConfigured />
      )}
    </SafeAreaProvider>
  );
}

/** A build made without EXPO_PUBLIC_API_URL: say so, rather than fail oddly. */
function NotConfigured() {
  return (
    <Screen>
      <Title>trip.io</Title>
      <Notice tone="alert">
        <Body>
          This build has no server to talk to. Set EXPO_PUBLIC_API_URL
          (mobile/.env.example) and build again.
        </Body>
      </Notice>
    </Screen>
  );
}
