import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Linking } from "react-native";
import { authClient } from "~/auth";
import { onForeground } from "~/foreground";
import {
  connectPush,
  pushReach,
  type Reach,
  registerForPush,
  unregisterPush,
} from "~/push";
import {
  Body,
  Button,
  Card,
  Eyebrow,
  Field,
  Heading,
  Notice,
  Screen,
  Title,
} from "~/ui";

export default function Account() {
  const { data: session } = authClient.useSession();
  const [push, setPush] = useState<Reach | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const [refused, setRefused] = useState<string | null>(null);

  // Read again on every return: permission is given and taken away in the
  // phone's settings, which is outside the app.
  useFocusEffect(
    useCallback(() => {
      const readPush = () =>
        void connectPush().then(setPush, () => setPush("unavailable"));
      readPush();
      return onForeground(AppState, readPush);
    }, []),
  );

  const turnOn = async () => {
    setBusy(true);
    setNotice(null);
    try {
      if ((await registerForPush(true)) === "not-configured") {
        setNotice("This build is not set up for notifications yet.");
      }
    } catch {
      setNotice("Could not turn notifications on. Try again in a moment.");
    } finally {
      setPush(await pushReach().catch(() => "unavailable" as const));
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    // While the session still exists: the server only lets a token's own user
    // sign it out, and the next person to hold this phone must not receive the
    // last one's interrupts.
    await unregisterPush();
    // The client drops the session from the phone before it asks the server, so
    // a failure here has still signed them out.
    await authClient.signOut().catch(() => undefined);
    setBusy(false);
  };

  const deleteAccount = async () => {
    setBusy(true);
    setRefused(null);
    try {
      // The account's phones go with it on the server, so there is no token to
      // release first: a wrong password must leave notifications as they were.
      const { error } = await authClient.deleteUser({ password });
      if (error) {
        setRefused(error.message ?? "That did not work. Try again.");
        return;
      }
      await unregisterPush();
      // The session is gone from the server; this drops it from the phone.
      await authClient.signOut().catch(() => undefined);
    } catch {
      setRefused("Could not reach trip.io. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title>Account</Title>
      <Card>
        <Heading>{session?.user.name}</Heading>
        <Body muted>{session?.user.email}</Body>
      </Card>

      <Eyebrow>Notifications</Eyebrow>
      <Card>
        {push === null ? <Body muted>Checking this phone…</Body> : null}
        {push === "on" ? (
          <Body>
            On. I will reach this phone when something changes on a trip. Set
            each trip’s limits and quiet hours from the trip.
          </Body>
        ) : null}
        {push === "disconnected" ? (
          <>
            <Body muted>
              Allowed, but not connected. This phone is not registered with
              trip.io, so I cannot reach it yet.
            </Body>
            <Button label="Try again" onPress={turnOn} busy={busy} />
          </>
        ) : null}
        {push === "undetermined" ? (
          <>
            <Body muted>
              Off. Turn notifications on to be told about a change while it
              still matters.
            </Body>
            <Button
              label="Turn on notifications"
              onPress={turnOn}
              busy={busy}
            />
          </>
        ) : null}
        {push === "off" ? (
          <>
            <Body muted>
              Off in this phone’s settings. Allow them there and I can reach
              you.
            </Body>
            <Button
              label="Open settings"
              variant="secondary"
              onPress={() => Linking.openSettings()}
            />
          </>
        ) : null}
        {push === "unavailable" ? (
          <Body muted>
            This device cannot receive notifications. A simulator cannot; a
            phone can.
          </Body>
        ) : null}
      </Card>
      {notice && push !== "on" ? <Notice tone="alert">{notice}</Notice> : null}

      <Body faint>The app follows your phone’s light or dark setting.</Body>
      <Button
        label="Sign out"
        variant="secondary"
        onPress={signOut}
        busy={busy}
      />

      <Eyebrow>Your data</Eyebrow>
      <Card>
        {deleting ? (
          <>
            <Body>
              This deletes your account, your trips, your saved places and your
              watches. It cannot be undone.
            </Body>
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
            />
            {refused ? <Notice tone="alert">{refused}</Notice> : null}
            <Button
              label="Delete my account"
              onPress={deleteAccount}
              busy={busy}
              disabled={!password}
            />
            <Button
              label="Keep it"
              variant="secondary"
              onPress={() => {
                setDeleting(false);
                setPassword("");
                setRefused(null);
              }}
              disabled={busy}
            />
          </>
        ) : (
          <>
            <Body muted>
              Delete your account and every trip in it, for good.
            </Body>
            <Button
              label="Delete account"
              variant="secondary"
              onPress={() => setDeleting(true)}
            />
          </>
        )}
      </Card>
    </Screen>
  );
}
