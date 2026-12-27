import Link from "next/link";
import type { Trip } from "@/data/trip";
import { Chip, WatchChip } from "@/ui/chip";
import { cx } from "@/ui/cx";
import { Icon } from "@/ui/icon";
import { BottomNav, type NavItem, PillNav, tripTabs } from "@/ui/nav";
import { Eyebrow, Title } from "@/ui/text";
import { ThemeToggle } from "@/ui/theme";
import { AccountMenu } from "./account-menu";

export function Brand({
  size = 20,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cx("touch-target flex items-center gap-[9px]", className)}
    >
      <Icon name="signal" size={size} className="text-agent" />
      <span className="text-[16px] font-bold tracking-[-0.035em]">trip.io</span>
    </Link>
  );
}

/**
 * The way into your account, and what is kept there: the AI's record, the
 * watch's settings, sign-in and out. It opens in place rather than leaving the
 * page, and carries the trip's own pages when a trip is open. The person glyph
 * keeps it from reading as an empty placeholder waiting for a photo.
 */
export function AccountButton({
  size = 30,
  floating = false,
  tripId,
  className,
}: {
  size?: number;
  /** Over the map: surface fill and lift, like the other floating controls. */
  floating?: boolean;
  tripId?: string;
  className?: string;
}) {
  return (
    <AccountMenu
      tripId={tripId}
      size={size}
      floating={floating}
      className={className}
    />
  );
}

/** The phone's tab bar inside a trip: its two views, and the account menu. */
export function TripBottomNav({
  tripId,
  active,
}: {
  tripId: string;
  active: string;
}) {
  return (
    <BottomNav
      items={tripTabs(tripId)}
      active={active}
      menu={<AccountMenu variant="tab" tripId={tripId} />}
    />
  );
}

/** The desktop bar's frame: one place for its height, its rule and its gutters. */
export function BarShell({
  transparent = false,
  children,
}: {
  transparent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <header
      className={cx(
        "relative z-30 hidden h-[58px] shrink-0 items-center gap-5 px-6 lg:flex",
        transparent ? "bg-transparent" : "border-b border-hairline bg-surface",
      )}
    >
      {children}
    </header>
  );
}

/** Whether this trip is watched. Outside a trip there is nothing to say it of. */
export function TripWatchChip({ trip }: { trip: Trip }) {
  return trip.watched ? (
    <WatchChip
      state="watching"
      label={`Watching · ${trip.sourceCount} sources`}
    />
  ) : (
    <WatchChip state="paused" label="Not watched" />
  );
}

/**
 * The desktop bar. When a trip is open it carries the trip's identity and the
 * view switcher; everywhere else it is the product's own navigation.
 */
export function TopBar({
  trip,
  tabs,
  active,
  transparent = false,
}: {
  trip?: Trip;
  tabs?: NavItem[];
  active?: string;
  transparent?: boolean;
}) {
  return (
    <BarShell transparent={transparent}>
      <Brand />

      {trip ? (
        <>
          <span className="h-5 w-px bg-hairline" />
          <div className="flex items-center gap-2.5">
            <Title>{trip.title}</Title>
            <Chip size="sm">
              Day {trip.currentDay} / {trip.dayCount}
            </Chip>
          </div>
        </>
      ) : (
        <nav className="ml-3.5 flex items-center gap-5">
          {[
            { label: "Trips", href: "/" },
            { label: "Routes", href: "/routes" },
            { label: "Explore", href: "/explore" },
            { label: "Saved", href: "/saved" },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={cx(
                "text-small transition-colors hover:text-ink",
                active === item.label
                  ? "font-semibold text-ink"
                  : "text-ink-muted",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}

      <div className="flex-1" />
      {tabs ? <PillNav items={tabs} active={active ?? ""} /> : null}
      <div className="flex-1" />

      {trip ? <TripWatchChip trip={trip} /> : null}
      <ThemeToggle />
      <AccountButton tripId={trip?.id} />
    </BarShell>
  );
}

/** The floating mobile header that sits over the map. */
export function MobileHeader({
  trip,
  day,
  paused = false,
}: {
  trip: Trip;
  day: string;
  paused?: boolean;
}) {
  return (
    <div className="absolute inset-x-3 top-13 z-20 flex h-12 items-center gap-2.5 rounded-[13px] border border-hairline-strong bg-surface px-3 shadow-panel lg:hidden">
      <Icon name="signal" size={18} className="text-agent" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-small font-semibold">
          {trip.title.split(" · ")[0]} · Day {trip.currentDay}
        </div>
        <Eyebrow>{day}</Eyebrow>
      </div>
      {trip.watched && !paused ? (
        <div className="flex items-center gap-1.5">
          <span className="size-1.5 animate-breathe rounded-full bg-ok" />
          <span className="text-mini text-ink-faint">{trip.sourceCount}</span>
        </div>
      ) : (
        <Chip size="sm">
          <span className="size-1.5 rounded-full bg-ink-faint" />
          {paused ? "Paused" : "Not watched"}
        </Chip>
      )}
    </div>
  );
}

/** A plain mobile screen header with a back affordance. */
export function MobileTitleBar({
  back,
  title,
  eyebrow,
  trailing,
}: {
  /** Without one the arrow is drawn but goes nowhere: the shell before it is known. */
  back?: string;
  title: string;
  eyebrow: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-20 border-b border-hairline bg-surface lg:hidden">
      <div className="flex items-center gap-2.5 px-4 pb-2.5 pt-2">
        {back ? (
          <Link
            href={back}
            aria-label="Back"
            className="touch-target -ml-1 p-1 text-ink-muted"
          >
            <Icon name="chevronLeft" size={20} strokeWidth={1.7} />
          </Link>
        ) : (
          <span className="-ml-1 p-1 text-ink-muted">
            <Icon name="chevronLeft" size={20} strokeWidth={1.7} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <Title className="truncate text-[16px]">{title}</Title>
          <Eyebrow>{eyebrow}</Eyebrow>
        </div>
        {trailing}
      </div>
    </div>
  );
}
