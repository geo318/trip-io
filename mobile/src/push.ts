import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { client, read } from "~/api";
import { turns, within } from "~/turns";

// Push registration: ask for permission, get this phone's Expo push token, and
// tell the server so an interrupt can reach it (POST /api/devices). The server
// treats a re-registration as "this app is still installed", so it is repeated
// on every launch and every return to the app, not only at the first.
//
// The push itself is sent through Expo's service; APNs and FCM credentials
// live in EAS (context/running-the-pipeline.md).

const TOKEN_KEY = "trip-io.push-token";
const ASKED_KEY = "trip-io.push-asked";
/** Set while a signed-out phone may still be receiving push. */
const RELEASE_KEY = "trip-io.push-release";

/** How long a registration may take before it counts as failed. */
const REGISTER_MS = 15_000;
/** How long signing out waits for push to be turned off. */
const SIGN_OUT_MS = 5_000;

// One at a time: iOS fails an earlier request for the token when a second is
// made, and two screens may ask as the app comes back.
const inTurn = turns();

/** Whether the server has taken this phone's token since the app started. */
let registered = false;

/** Where notification permission stands, as the screens need to say it. */
export type PushState =
  /** Allowed: this phone can be reached. */
  | "on"
  /** Not asked yet, so the system will still show its prompt. */
  | "undetermined"
  /** Refused, in the system prompt or later in Settings. */
  | "off"
  /** A simulator, or a platform with no push: there is nothing to turn on. */
  | "unavailable";

export type Registration = PushState | "not-configured";

/** "disconnected": allowed on this phone, but the server cannot reach it. */
export type Reach = PushState | "disconnected";

/** What the app does with a notification that arrives while it is open. */
export function showNotificationsInApp() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

const canReceive = () =>
  Device.isDevice && (Platform.OS === "ios" || Platform.OS === "android");

export async function pushState(): Promise<PushState> {
  if (!canReceive()) return "unavailable";
  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return "on";
  return permission.status === "undetermined" ? "undetermined" : "off";
}

/**
 * Register this phone for push, asking for permission first when `ask` is set
 * and the system will still show its prompt. Returns where that left things.
 */
export const registerForPush = (ask: boolean): Promise<Registration> =>
  inTurn(() => register(ask));

async function register(ask: boolean): Promise<Registration> {
  if (!canReceive()) return "unavailable";

  // Android 13 wants the channel to exist before it will hand out a token.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Changes to your trip",
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  let state = await pushState();
  if (state === "undetermined" && ask) {
    await Notifications.requestPermissionsAsync();
    state = await pushState();
  }
  if (state !== "on") return state;

  // `eas init` writes the project id into the config; a build made before that
  // has none, and Expo cannot issue a token without it.
  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) return "not-configured";

  await within(REGISTER_MS, sendToken(projectId));
  registered = true;
  return "on";
}

async function sendToken(projectId: string): Promise<void> {
  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId,
  });
  await read(
    client().devices.$post({
      json: { token, platform: Platform.OS as "ios" | "android" },
    }),
  );
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  // The token is this person's now; nothing of the last one's is left to drop.
  await SecureStore.deleteItemAsync(RELEASE_KEY);
}

/** Whether an alert can reach this phone, as far as is known now. */
export async function pushReach(): Promise<Reach> {
  const state = await pushState();
  return state === "on" && !registered ? "disconnected" : state;
}

/** The same, after another try at registering a phone that allows it. */
export async function connectPush(): Promise<Reach> {
  if ((await pushReach()) === "disconnected") {
    // In turn, so a registration already under way settles it first.
    await inTurn(async () => {
      if (!registered) await register(false);
    }).catch(() => undefined);
  }
  return pushReach();
}

/**
 * Sign this phone out of push. Called before the session ends, because the
 * server only lets a token's own user unregister it. The phone is released as
 * well, so that someone who signs out with no connection does not leave their
 * alerts coming to it. Neither may hold up signing out: both are given a few
 * seconds, and a failure is swallowed.
 */
export async function unregisterPush(): Promise<void> {
  if (!canReceive()) return;
  forgetLastTap();
  await Promise.allSettled([
    within(SIGN_OUT_MS, withdrawToken()),
    within(SIGN_OUT_MS, inTurn(releasePhone)),
  ]);
}

async function withdrawToken(): Promise<void> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (!token) return;
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await read(client().devices.unregister.$post({ json: { token } }));
}

/**
 * Stop the phone itself from receiving push, whatever the server believes. The
 * library is told too: left alone, it asks for a token again at every launch.
 * Android can only give its token up with a connection, so what is unfinished
 * is written down for `finishRelease`.
 */
async function releasePhone(): Promise<void> {
  registered = false;
  await SecureStore.setItemAsync(RELEASE_KEY, "1");
  await Promise.all([
    Notifications.setAutoServerRegistrationEnabledAsync(false),
    Notifications.unregisterForNotificationsAsync(),
  ]);
  await SecureStore.deleteItemAsync(RELEASE_KEY);
}

/** While nobody is signed in: finish a release that signing out could not. */
export async function finishRelease(): Promise<void> {
  if (!canReceive()) return;
  await inTurn(async () => {
    registered = false;
    if ((await SecureStore.getItemAsync(RELEASE_KEY)) === "1") {
      await releasePhone();
    }
  }).catch(() => undefined);
}

/**
 * Drop the last tapped notification. The system keeps it, and would hand it to
 * the next screen that asks: the same alert, opened again at the next sign-in.
 */
export function forgetLastTap() {
  try {
    Notifications.clearLastNotificationResponse();
  } catch {
    // A platform with no notifications has none to forget.
  }
}

/** Whether the app has already explained push and asked, once. */
export const pushAsked = async () =>
  (await SecureStore.getItemAsync(ASKED_KEY)) === "1";

export const markPushAsked = () => SecureStore.setItemAsync(ASKED_KEY, "1");
