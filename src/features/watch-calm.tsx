import { cx } from "@/ui/cx";
import { Icon } from "@/ui/icon";
import { Eyebrow } from "@/ui/text";

// The head of the calm card, the same on a phone and on a wide screen.

/** The all-clear's tick, or a plain mark where nothing is checked yet. */
export function CalmMark({ watched }: { watched: boolean }) {
  return (
    <span
      className={cx(
        "flex size-[26px] shrink-0 items-center justify-center rounded-full",
        watched ? "bg-ok-tint text-ok" : "bg-fill text-ink-faint",
      )}
    >
      <Icon name={watched ? "check" : "info"} size={14} strokeWidth={2.2} />
    </span>
  );
}

export function CalmEyebrow({ watched }: { watched: boolean }) {
  return watched ? (
    <Eyebrow tone="ok">Nothing needs your attention</Eyebrow>
  ) : (
    <Eyebrow>Not watching yet</Eyebrow>
  );
}
