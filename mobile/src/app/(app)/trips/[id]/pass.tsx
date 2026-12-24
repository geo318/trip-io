import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { client, messageOf, read } from "~/api";
import { loadScreen } from "~/trip";
import {
  Body,
  Button,
  Card,
  Chip,
  Eyebrow,
  Loading,
  Notice,
  Row,
  Rule,
  Screen,
  Small,
  Stats,
  Title,
} from "~/ui";
import { useLoad } from "~/use-load";

// What watching a trip is, and the one way to turn it on here: a traveller's
// first watched trip is free. This app does not sell more of them, and names no
// price and no place to pay: the stores allow a digital purchase only through
// their own billing, which the app does not have.

async function loadOffer(id: string) {
  const [{ offer }, screen] = await Promise.all([
    read(client().trips[":id"].pass.$get({ param: { id } })),
    loadScreen(id),
  ]);
  return { offer, screen };
}

const INCLUDED = [
  ["Continuous monitoring", "of weather and roads on your route"],
  ["Proactive alerts", "— only what touches your days"],
  ["Ready-made replans", "you apply in one tap, always revertible"],
  ["Daily briefing", "each morning, in the app and by email"],
] as const;

export default function WatchLayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, refreshing, refresh } = useLoad(() =>
    loadOffer(id),
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await read(client().trips[":id"].pass.$post({ param: { id } }));
    } catch (e) {
      setFailure(messageOf(e));
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const offer = data?.offer;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh} bottomInset>
      <View style={styles.head}>
        <Title>Planning is free. So is watching your first trip.</Title>
        <Body muted>
          Build as many trips as you like. When one becomes real, the watch
          layer is how I follow it until you are home.
        </Body>
      </View>
      {error ? <Notice tone="alert">{error}</Notice> : null}
      {loading ? <Loading /> : null}

      {offer ? (
        <Card tone="agent" style={styles.offer}>
          <Eyebrow>The watch layer · this trip</Eyebrow>
          {offer.kind === "paid" ? (
            <>
              <Title>Not available in the app yet</Title>
              <Small muted>
                You have used your free watch. Watching more trips is not
                available in the app yet, so this one stays a plan.
              </Small>
            </>
          ) : offer.kind === "free" ? (
            <Title>Free for your first trip</Title>
          ) : (
            <Row>
              <Title>On</Title>
              <Chip
                tone="ok"
                dot="ok"
                label={offer.pass === "free" ? "Your free watch" : "Watching"}
              />
            </Row>
          )}
          <View style={styles.list}>
            {INCLUDED.map(([lead, rest]) => (
              <Small key={lead}>
                <Small bold>{lead}</Small> <Small muted>{rest}</Small>
              </Small>
            ))}
          </View>
          {offer.kind === "free" ? (
            <Button
              label="Turn on the watch layer"
              busy={busy}
              onPress={start}
            />
          ) : null}
        </Card>
      ) : null}
      {failure ? <Notice tone="alert">{failure}</Notice> : null}

      <Card>
        <Row>
          <View style={styles.grow}>
            <Small bold>Planning · free for every trip</Small>
            <Small mini faint>
              Unlimited trips, itinerary, versions. No monitoring.
            </Small>
          </View>
          {offer && offer.kind !== "watched" ? (
            <Chip label="This trip now" />
          ) : null}
        </Row>
      </Card>

      {data ? (
        <View style={styles.list}>
          <Rule label="On this trip so far" />
          <Stats
            items={[
              ["Checks run", data.screen.alerts.checks.toLocaleString("en")],
              ["Worth telling", String(data.screen.alerts.told)],
              ["Applied", String(data.screen.alerts.applied)],
            ]}
          />
        </View>
      ) : null}

      <Small mini faint style={styles.foot}>
        The trips you built stay yours, watched or not.
      </Small>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 7 },
  offer: { padding: 15, gap: 11 },
  list: { gap: 7 },
  grow: { flex: 1, gap: 1 },
  foot: { textAlign: "center" },
});
