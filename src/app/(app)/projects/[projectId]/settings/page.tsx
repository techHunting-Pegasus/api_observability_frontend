"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MailPlus, RefreshCw, ShieldCheck, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageHeader, Skeleton } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { errorMessage } from "@/lib/api/client";
import {
  addProjectMember,
  getProjectMembers,
  getProjects,
  removeProjectMember,
  updateProjectMemberRole,
} from "@/lib/api/projects";
import { useAuth } from "@/features/auth/auth-provider";
import { DsymList } from "@/features/crashes/dsym-list";
import { MappingList } from "@/features/crashes/mapping-list";
import { AppsSection } from "@/features/projects/apps-section";
import { ProjectFeatures } from "@/features/projects/project-features";
import type { Platform } from "@/lib/platforms";
import { formatDate } from "@/lib/utils/format";
import type { ProjectMember, ProjectRole } from "@/types";

export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const projects = useAsync((signal) => getProjects(signal), []);
  const members = useAsync((signal) => getProjectMembers(projectId, signal), [projectId]);
  const project = projects.data?.find((item) => item.id === projectId) ?? null;
  const currentMember = members.data?.find((member) => member.userId === user?.id || member.user.id === user?.id);
  const isOwner = currentMember?.role === "OWNER";

  const [email, setEmail] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<ProjectMember | null>(null);
  const [memberToPromote, setMemberToPromote] = useState<ProjectMember | null>(null);
  const canViewApiKey = currentMember?.role === "OWNER" || currentMember?.role === "APP_MANAGER";

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddError(null);
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setAddError("Enter a valid email address.");
      return;
    }

    setAdding(true);
    try {
      const response = await addProjectMember(projectId, normalizedEmail);
      setEmail("");
      toast.success(response.message || "Member added to the project.");
      members.reload();
    } catch (error) {
      setAddError(errorMessage(error));
    } finally {
      setAdding(false);
    }
  }

  async function changeMemberRole(member: ProjectMember, role: ProjectRole) {
    setActionError(null);
    setBusyMemberId(member.id);
    try {
      const response = await updateProjectMemberRole(projectId, member.userId, role);
      toast.success(response.message || "Member role updated.");
      members.reload();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusyMemberId(null);
      setMemberToPromote(null);
    }
  }

  async function handleRemoveMember() {
    if (!memberToRemove) return;
    const member = memberToRemove;
    const response = await removeProjectMember(projectId, member.id);
    setMemberToRemove(null);
    toast.success(response.message || "Member removed from the project.");
    members.reload();
  }

  if (projects.loading) {
    return (
      <div aria-busy="true" aria-label="Loading project settings">
        <Skeleton className="mb-4 h-4 w-32" />
        <Skeleton className="mb-6 h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (projects.error) {
    return <ErrorState error={projects.error} title="Unable to load project" description="Project settings could not be loaded." onRetry={projects.reload} />;
  }

  if (!project) {
    return <EmptyState title="Project not found" description="This project may have been deleted or you may not have access to it." />;
  }

  const hasApp = (platform: Platform) => project.apps.some((app) => app.platform === platform);

  return (
    <>
      <Link href={`/projects/${projectId}`} className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to project
      </Link>
      <PageHeader
        title="Project settings"
        subtitle={<span className="font-medium text-ink">{project.name}</span>}
      />

      {actionError && (
        <div role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </div>
      )}

      <section className="mb-5 rounded-lg border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-soft" />
            <div>
              <h2 className="text-sm font-semibold">Project members</h2>
              <p className="text-xs text-ink-faint">People who can access this project and its API logs.</p>
            </div>
          </div>
          <Button onClick={members.reload} disabled={members.loading} aria-label="Refresh project members">
            <RefreshCw className={members.loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> Refresh
          </Button>
        </div>

        {isOwner && (
          <form onSubmit={(event) => void handleAddMember(event)} className="grid gap-3 border-b border-line bg-canvas/40 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field label="Add an app manager" htmlFor="member-email" error={addError ?? undefined} hint="They must already have an account.">
              <Input
                id="member-email"
                type="email"
                autoComplete="email"
                placeholder="teammate@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={adding}
                aria-invalid={!!addError}
              />
            </Field>
            <Button type="submit" variant="primary" loading={adding}>
              <MailPlus className="h-4 w-4" /> {adding ? "Adding..." : "Add member"}
            </Button>
          </form>
        )}

        {members.loading ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading members">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : members.error ? (
          <div className="p-4">
            <ErrorState error={members.error} title="Unable to load members" description="Project membership could not be loaded." onRetry={members.reload} />
          </div>
        ) : members.data?.length ? (
          <ul className="divide-y divide-line">
            {members.data.map((member) => {
              const isSelf = member.userId === user?.id || member.user.id === user?.id;
              return (
                <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
                      {member.user.email.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {member.user.email}
                        {isSelf && <span className="ml-2 text-xs font-normal text-ink-faint">You</span>}
                      </p>
                      <p className="text-xs text-ink-faint">Added {formatDate(member.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isOwner && !isSelf ? (
                      <>
                        <select
                          aria-label={`Role for ${member.user.email}`}
                          className="h-8 rounded-md border border-line-strong bg-white px-2 text-xs"
                          value={member.role}
                          disabled={busyMemberId === member.id}
                          onChange={(event) => {
                            const role = event.target.value as ProjectRole;
                            if (role === "OWNER") setMemberToPromote(member);
                            else void changeMemberRole(member, role);
                          }}
                        >
                          <option value="APP_MANAGER">App manager</option>
                          <option value="OWNER">Owner</option>
                        </select>
                        <Button
                          size="sm"
                          aria-label={`Remove ${member.user.email}`}
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setMemberToRemove(member)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </Button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-xs font-medium text-ink-soft">
                        {member.role === "OWNER" && <ShieldCheck className="h-3.5 w-3.5" />}
                        {member.role === "OWNER" ? "Owner" : "App manager"}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-4 text-sm text-ink-soft">No project members found.</div>
        )}
        {!isOwner && !members.loading && !members.error && (
          <p className="border-t border-line px-4 py-3 text-xs text-ink-faint">
            Only the project owner can add or remove members, change roles, or regenerate API keys.
          </p>
        )}
      </section>

      {/* Every member may read the keys: the server checks the role again. */}
      {canViewApiKey && <AppsSection projectId={projectId} isOwner={isOwner} />}

      <ProjectFeatures projectId={projectId} />

      {/* Debug symbols live here, not on the Crashes page: they are setup, not daily data. */}
      <div className="mt-6 space-y-6">
        {(hasApp("ios") || !hasApp("android")) && <DsymList projectId={projectId} />}
        {hasApp("android") && <MappingList projectId={projectId} />}
      </div>

      <ConfirmDialog
        open={!!memberToRemove}
        title="Remove project member?"
        confirmLabel="Remove member"
        pendingLabel="Removing..."
        errorTitle="Unable to remove member"
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleRemoveMember}
      >
        <p>
          Remove <strong className="text-ink">{memberToRemove?.user.email}</strong> from this project? They will lose access to its logs.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!memberToPromote}
        title="Transfer project ownership?"
        confirmLabel="Transfer ownership"
        pendingLabel="Transferring..."
        errorTitle="Unable to transfer ownership"
        onClose={() => setMemberToPromote(null)}
        onConfirm={async () => {
          if (!memberToPromote) return;
          await changeMemberRole(memberToPromote, "OWNER");
        }}
      >
        <p>
          Make <strong className="text-ink">{memberToPromote?.user.email}</strong> the project owner? They will gain owner permissions and you will become an app manager.
        </p>
      </ConfirmDialog>
    </>
  );
}
