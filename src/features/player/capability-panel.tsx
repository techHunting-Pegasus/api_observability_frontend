import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { Capabilities, SupportState } from "@/types/player";

function Mark({ state }: { state: SupportState | boolean }) {
  const value = typeof state === "boolean" ? (state ? "yes" : "no") : state;
  if (value === "yes") return <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="supported" />;
  if (value === "no") return <XCircle className="h-4 w-4 text-red-500" aria-label="not supported" />;
  return <HelpCircle className="h-4 w-4 text-ink-faint" aria-label="unknown" />;
}

function Row({ label, state }: { label: string; state: SupportState | boolean }) {
  return (
    <li className="flex items-center justify-between gap-3 py-1 text-sm">
      <span className="text-ink-soft">{label}</span>
      <Mark state={state} />
    </li>
  );
}

/** What this browser supports. Compare it across Chrome and Safari to see why a stream fails in one. */
export function CapabilityPanel({ caps }: { caps: Capabilities }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">Playback</p>
        <ul className="divide-y divide-line">
          <Row label="MediaSource (MSE)" state={caps.mse} />
          <Row label="Managed MSE (iOS 17+)" state={caps.managedMse} />
          <Row label="Native HLS" state={caps.nativeHls} />
          <Row label="EME (DRM API)" state={caps.eme} />
          <Row label="Secure page (https)" state={caps.secureContext} />
        </ul>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">DRM</p>
        <ul className="divide-y divide-line">
          <Row label="Widevine" state={caps.drm.widevine} />
          <Row label="FairPlay" state={caps.drm.fairplay} />
          <Row label="PlayReady" state={caps.drm.playready} />
          <Row label="ClearKey" state={caps.drm.clearkey} />
        </ul>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">Codecs</p>
        <ul className="divide-y divide-line">
          {caps.codecs.map((codec) => (
            <Row key={codec.label} label={codec.label} state={codec.supported} />
          ))}
        </ul>
      </div>
    </div>
  );
}
