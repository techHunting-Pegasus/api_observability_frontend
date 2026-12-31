"use client";
import { useState } from "react";
import Link from "next/link";
import { FileCode2, Rocket, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { errorMessage } from "@/lib/api/client";
import { getProject, updateProjectSettings } from "@/lib/api/projects";
import type { Project } from "@/types";

type FeatureKey = "sourceUploadEnabled" | "aiFixEnabled" | "releaseAuthorEmailEnabled";

/** Switches that are on until someone turns them off. */
const ON_BY_DEFAULT: FeatureKey[] = ["aiFixEnabled", "releaseAuthorEmailEnabled"];

const FEATURES: { key: FeatureKey; title: string; description: string; icon: typeof FileCode2 }[] = [
  {
    key: "sourceUploadEnabled",
    title: "Upload source code at archive",
    description:
      "Lets the build script send your source files (Swift, Objective-C, Kotlin, Java), so crash and performance pages show the lines around the problem. Off by default.",
    icon: FileCode2,
  },
  {
    key: "aiFixEnabled",
    title: "AI fix suggestions",
    description: 'Shows "Explain and suggest a fix" on issue pages (only when the server has an AI key). About 20 redacted lines are sent to the AI.',
    icon: Sparkles,
  },
  {
    key: "releaseAuthorEmailEnabled",
    title: "Record commit author email on releases",
    description:
      "Release Monitor shows the last commit's author name and email for each release build. Turn off to drop the email (personal data) before it is saved. On by default.",
    icon: Rocket,
  },
];

/** Settings switches for source upload and AI fixes. Saved as soon as one is changed. */
export function ProjectFeatures({ projectId }: { projectId: string }) {
  const project = useAsync((signal) => getProject(projectId, signal), [projectId]);
  const toast = useToast();
  const [saving, setSaving] = useState<FeatureKey | null>(null);

  const toggle = async (key: FeatureKey, enabled: boolean) => {
    setSaving(key);
    try {
      const updated = await updateProjectSettings(projectId, { [key]: enabled });
      project.setData((current) => (current ? { ...current, ...pickFeatures(updated) } : current));
      toast.success("Setting saved.");
    } catch (error) {
      toast.error(`Could not save the setting: ${errorMessage(error)}`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <section className="mt-6 rounded-lg border border-line bg-white">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold">Source code, AI and releases</h2>
        <p className="text-xs text-ink-faint">
          Code snippets next to issues, AI fix suggestions and release author email.{" "}
          <Link href={`/docs?project=${projectId}&tab=source`} className="text-brand hover:underline">
            How it works
          </Link>
        </p>
      </div>
      {project.loading && !project.data ? (
        <div className="p-4">
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {FEATURES.map((feature) => (
            <FeatureRow
              key={feature.key}
              feature={feature}
              checked={project.data?.[feature.key] ?? ON_BY_DEFAULT.includes(feature.key)}
              disabled={saving !== null || !project.data}
              onChange={(enabled) => void toggle(feature.key, enabled)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function FeatureRow({
  feature,
  checked,
  disabled,
  onChange,
}: {
  feature: (typeof FEATURES)[number];
  checked: boolean;
  disabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const Icon = feature.icon;
  const id = `feature-${feature.key}`;
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-medium">{feature.title}</span>
        <span className="block text-xs leading-5 text-ink-soft">{feature.description}</span>
      </label>
      <input
        id={id}
        type="checkbox"
        className="mt-1 h-4 w-4 shrink-0 accent-brand"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </li>
  );
}

function pickFeatures(project: Project): Pick<Project, FeatureKey> {
  return {
    sourceUploadEnabled: project.sourceUploadEnabled,
    aiFixEnabled: project.aiFixEnabled,
    releaseAuthorEmailEnabled: project.releaseAuthorEmailEnabled,
  };
}
