import type { Platform } from "@/lib/platforms";
import { cn } from "@/lib/utils/cn";
import { platformLabel } from "@/lib/utils/format";

const COLORS: Record<Platform, string> = {
  ios: "bg-slate-100 text-slate-700 ring-slate-200",
  android: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

/** Small "iOS" / "Android" label next to a user, release or app. */
export function PlatformBadge({ platform, className }: { platform: Platform; className?: string }) {
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium ring-1", COLORS[platform], className)}>
      {platformLabel(platform)}
    </span>
  );
}
