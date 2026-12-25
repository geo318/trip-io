"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/hono-client";
import { SkeletonLine } from "@/ui/bars";
import { Eyebrow, Headline, Prose } from "@/ui/text";
import { PlaceVoices } from "./place-voices";
import { Popup } from "./popup";

// A catalogue place opened from Explore: how to reach it, its pictures and what
// reviewers say (place-voices.tsx), and the websites that also list it, each
// linked so the rest of what they say is read there. Pictures and reviews are
// for a session, because asking for them costs money; the rest is anyone's.

type Listing = {
  source: string;
  name: string;
  phone: string | null;
  address: string | null;
  url: string;
};

type Detail = {
  id: string;
  name: string;
  nameKa: string | null;
  category: string;
  address: string | null;
  website: string | null;
  phone: string | null;
  listings: Listing[];
};

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

const digits = (phone: string) => phone.replace(/\D/g, "").slice(-9);

const link = "text-small font-medium text-agent";

function Contacts({ place }: { place: Detail }) {
  const address =
    place.address ?? place.listings.find((l) => l.address)?.address ?? null;
  // Every number once, however each source writes it.
  const phones = new Map<string, string>();
  for (const phone of [place.phone, ...place.listings.map((l) => l.phone)]) {
    if (phone && !phones.has(digits(phone))) phones.set(digits(phone), phone);
  }
  if (!address && !place.website && phones.size === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 border-b border-hairline px-[18px] py-3.5">
      <Eyebrow>Contact</Eyebrow>
      {address ? <Prose>{address}</Prose> : null}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {[...phones.values()].map((phone) => (
          <a key={phone} href={`tel:${phone}`} className={link}>
            {phone}
          </a>
        ))}
        {place.website ? (
          <a
            href={place.website}
            target="_blank"
            rel="noreferrer"
            className={link}
          >
            Website
          </a>
        ) : null}
      </div>
    </div>
  );
}

function ListedOn({ listings }: { listings: Listing[] }) {
  if (listings.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 px-[18px] py-3.5">
      <Eyebrow>Also listed on</Eyebrow>
      {listings.map((l) => (
        <a
          key={`${l.source}-${l.name}`}
          href={l.url}
          target="_blank"
          rel="noreferrer"
          className={link}
        >
          {hostOf(l.url)} · {l.name}
        </a>
      ))}
    </div>
  );
}

function SignInForVoices() {
  return (
    <div className="border-b border-hairline px-[18px] py-3.5">
      <Link href="/sign-in?next=/explore" className={link}>
        Sign in to see photos and reviews
      </Link>
    </div>
  );
}

function Body({
  placeId,
  signedIn,
}: {
  placeId: string;
  signedIn: boolean | null;
}) {
  const [place, setPlace] = useState<Detail | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const gone = new AbortController();
    apiClient.api.places[":id"]
      .$get({ param: { id: placeId } }, { init: { signal: gone.signal } })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { place: Detail };
        setPlace(body.place);
      })
      .catch(() => {
        if (!gone.signal.aborted) setFailed(true);
      });
    return () => gone.abort();
  }, [placeId]);

  if (failed) {
    return (
      <div className="px-[18px] pb-8 pt-2">
        <Prose>This place could not be loaded. Close it and try again.</Prose>
      </div>
    );
  }
  if (!place) {
    return (
      <div className="flex flex-col gap-3 px-[18px] pb-8 pt-2">
        <SkeletonLine width="60%" />
        <SkeletonLine width="40%" />
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-col gap-1 border-b border-hairline px-[18px] pb-3.5">
        <Eyebrow>{place.category.replace(/_/g, " ")}</Eyebrow>
        <Headline>{place.name}</Headline>
        {place.nameKa ? <Prose>{place.nameKa}</Prose> : null}
      </div>
      <Contacts place={place} />
      {signedIn ? (
        <PlaceVoices placeId={place.id} name={place.name} />
      ) : signedIn === false ? (
        <SignInForVoices />
      ) : null}
      <ListedOn listings={place.listings} />
    </>
  );
}

export function PlaceDetail({
  placeId,
  signedIn,
  onClose,
}: {
  placeId: string;
  /** Null while it is not known. */
  signedIn: boolean | null;
  onClose: () => void;
}) {
  return (
    <Popup label="Place" onClose={onClose}>
      <Body key={placeId} placeId={placeId} signedIn={signedIn} />
    </Popup>
  );
}
