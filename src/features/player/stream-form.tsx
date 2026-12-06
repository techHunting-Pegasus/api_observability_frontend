"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Play, Save, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, inputClass } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { loadPresets, savePresets, upsertPreset } from "@/lib/player/presets";
import { EMPTY_STREAM_INPUT, streamInputSchema } from "@/lib/player/stream-input";
import { cn } from "@/lib/utils/cn";
import type { PlayerPreset, StreamInput } from "@/types/player";

interface StreamFormProps {
  ready: boolean;
  playing: boolean;
  onPlay: (input: StreamInput) => void;
  onStop: () => void;
}

/** Free / DRM stream form with presets saved in this browser only. */
export function StreamForm({ ready, playing, onPlay, onStop }: StreamFormProps) {
  const toast = useToast();
  const { register, handleSubmit, watch, setValue, reset, trigger, getValues, formState } = useForm<StreamInput>({
    resolver: zodResolver(streamInputSchema),
    defaultValues: EMPTY_STREAM_INPUT,
  });
  const errors = formState.errors;
  const mode = watch("mode");
  const system = watch("drm.system");
  const [presets, setPresets] = useState<PlayerPreset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [presetName, setPresetName] = useState("");

  useEffect(() => setPresets(loadPresets()), []);

  function choosePreset(id: string) {
    setSelectedId(id);
    const preset = presets.find((item) => item.id === id);
    if (!preset) return;
    reset(preset.input);
    setPresetName(preset.name);
  }

  async function savePreset() {
    if (!presetName.trim()) return toast.error("Give the stream a name first.");
    if (!(await trigger())) return toast.error("Fix the highlighted fields before saving.");
    const next = upsertPreset(presets, presetName, getValues(), new Date(), crypto.randomUUID());
    if (!savePresets(next)) return toast.error("This browser blocked saving (private mode or storage full).");
    setPresets(next);
    setSelectedId(next[0].id);
    toast.success(`Saved "${next[0].name}" in this browser.`);
  }

  function deletePreset() {
    const next = presets.filter((preset) => preset.id !== selectedId);
    savePresets(next);
    setPresets(next);
    setSelectedId("");
  }

  return (
    <form onSubmit={handleSubmit(onPlay)} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Stream type"
          value={mode}
          onChange={(value) => setValue("mode", value)}
          options={[
            { value: "free", label: "Free (clear)" },
            { value: "drm", label: "DRM" },
          ]}
        />
        {presets.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Select aria-label="Saved streams" className="h-8 w-48 text-xs" value={selectedId} onChange={(event) => choosePreset(event.target.value)}>
              <option value="">Saved streams…</option>
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name} ({preset.input.mode === "drm" ? "DRM" : "free"})
                </option>
              ))}
            </Select>
            {selectedId && (
              <Button size="sm" variant="ghost" onClick={deletePreset} aria-label="Delete saved stream">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>

      <Field label="Stream URL (.m3u8, .mpd or .mp4)" htmlFor="streamUrl" error={errors.streamUrl?.message}>
        <Input id="streamUrl" placeholder="https://example.com/master.m3u8" aria-invalid={!!errors.streamUrl} {...register("streamUrl")} />
      </Field>

      {mode === "drm" && <DrmFields register={register} errors={errors} system={system} />}

      <div className="flex flex-wrap items-end gap-2">
        <Button type="submit" variant="primary" disabled={!ready}>
          <Play className="h-4 w-4" /> {ready ? "Play" : "Loading player…"}
        </Button>
        {playing && (
          <Button onClick={onStop}>
            <Square className="h-4 w-4" /> Stop
          </Button>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <Input aria-label="Name for saved stream" placeholder="Name, e.g. Prod FairPlay" className="h-9 w-44" value={presetName} onChange={(event) => setPresetName(event.target.value)} />
          <Button onClick={savePreset} title="Saved only in this browser">
            <Save className="h-4 w-4" /> Save
          </Button>
        </div>
      </div>
    </form>
  );
}

type FormApi = ReturnType<typeof useForm<StreamInput>>;

function DrmFields({ register, errors, system }: { register: FormApi["register"]; errors: FormApi["formState"]["errors"]; system: StreamInput["drm"]["system"] }) {
  return (
    <div className="space-y-4 rounded-md border border-line bg-canvas/60 p-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="DRM system" htmlFor="drmSystem" hint="Auto tries every DRM this browser supports.">
          <Select id="drmSystem" {...register("drm.system")}>
            <option value="auto">Auto</option>
            <option value="widevine">Widevine (Chrome, Brave, Firefox, Edge)</option>
            <option value="fairplay">FairPlay (Safari)</option>
            <option value="playready">PlayReady (Edge)</option>
          </Select>
        </Field>
        {(system === "fairplay" || system === "auto") && (
          <Field label="FairPlay license request format" htmlFor="fpFormat" hint="Try another one if the license is rejected.">
            <Select id="fpFormat" {...register("drm.fairPlayRequestFormat")}>
              <option value="raw">Raw SPC bytes</option>
              <option value="spc-form">spc=&lt;base64&gt; form</option>
              <option value="json">JSON {"{ spc }"}</option>
            </Select>
          </Field>
        )}
      </div>
      <Field label="License URL" htmlFor="licenseUrl" error={errors.drm?.licenseUrl?.message}>
        <Input id="licenseUrl" placeholder="https://license.example.com/…" aria-invalid={!!errors.drm?.licenseUrl} {...register("drm.licenseUrl")} />
      </Field>
      <Field label={system === "fairplay" ? "Certificate URL" : "Certificate URL (FairPlay; optional otherwise)"} htmlFor="certificateUrl" error={errors.drm?.certificateUrl?.message}>
        <Input id="certificateUrl" placeholder="https://license.example.com/fairplay.cer" aria-invalid={!!errors.drm?.certificateUrl} {...register("drm.certificateUrl")} />
      </Field>
      <Field label="License headers (optional)" htmlFor="headersText" hint="One per line, e.g. Authorization: Bearer … They are masked in logs.">
        <textarea id="headersText" rows={3} spellCheck={false} className={cn(inputClass, "h-auto py-2 font-mono text-xs")} placeholder="x-dt-auth-token: …" {...register("drm.headersText")} />
      </Field>
    </div>
  );
}
