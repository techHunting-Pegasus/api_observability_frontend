import { PLATFORMS, type Platform } from "@/lib/platforms";
import { platformLabel } from "@/lib/utils/format";
import { Segmented } from "./segmented";

const OPTIONS: { value: Platform | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...PLATFORMS.map((platform) => ({ value: platform, label: platformLabel(platform) })),
];

/** All / iOS / Android filter above a list. `null` means all platforms. */
export function PlatformSwitch({ value, onChange }: { value: Platform | null; onChange: (platform: Platform | null) => void }) {
  return <Segmented label="Platform" options={OPTIONS} value={value ?? "all"} onChange={(next) => onChange(next === "all" ? null : next)} />;
}
