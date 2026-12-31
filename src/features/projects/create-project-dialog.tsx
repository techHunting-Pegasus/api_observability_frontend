"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/overlay";
import { createProject } from "@/lib/api/projects";
import { errorMessage } from "@/lib/api/client";

const schema = z.object({
  name: z.string().trim().min(2, "Enter a project name (2+ characters)").max(80, "Keep it under 80 characters"),
});
type Values = z.infer<typeof schema>;

/** Asks only for a name: the iOS and Android apps (with their keys) are added in the project's settings right after. */
export function CreateProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!open) {
      setServerError(null);
      reset();
    }
  }, [open, reset]);

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      const { project } = await createProject(values);
      router.push(`/projects/${project.id}/settings?addPlatform=1`);
    } catch (error) {
      setServerError(errorMessage(error));
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create project" dismissible={!isSubmitting}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </div>
        )}
        <Field label="Project name" htmlFor="name" error={errors.name?.message} hint="One project holds the iOS and the Android version of an app.">
          <Input id="name" data-autofocus placeholder="Observer Demo" aria-invalid={!!errors.name} {...register("name")} />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
