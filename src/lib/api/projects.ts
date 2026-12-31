import { DEFAULT_PLATFORM, type Platform } from "@/lib/platforms";
import type {
  AddProjectAppResponse,
  AddProjectMemberResponse,
  CreateProjectInput,
  CreateProjectResponse,
  DeleteProjectResponse,
  GetProjectApiKeyResponse,
  Project,
  ProjectApp,
  ProjectApiKeyResponse,
  ProjectMember,
  ProjectMemberActionResponse,
  ProjectRole,
  UpdateProjectMemberRoleResponse,
} from "@/types";
import { apiRequest } from "./client";

export function getProjects(signal?: AbortSignal) {
  return apiRequest<Project[]>("/api/v1/projects", { signal });
}

/** One project with its feature switches (source upload, AI fixes). */
export function getProject(projectId: string, signal?: AbortSignal) {
  return apiRequest<Project>(`/api/v1/projects/${encodeURIComponent(projectId)}`, { signal });
}

/** Turns source upload / AI fix suggestions / release author email on or off. */
export function updateProjectSettings(
  projectId: string,
  settings: { sourceUploadEnabled?: boolean; aiFixEnabled?: boolean; releaseAuthorEmailEnabled?: boolean },
) {
  return apiRequest<Project>(`/api/v1/projects/${encodeURIComponent(projectId)}/settings`, { method: "PATCH", body: settings });
}

export function createProject(input: CreateProjectInput) {
  return apiRequest<CreateProjectResponse>("/api/v1/projects", { method: "POST", body: input });
}

export function deleteProject(projectId: string) {
  return apiRequest<DeleteProjectResponse>(`/api/v1/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
}

const membersPath = (projectId: string) => `/api/v1/projects/${encodeURIComponent(projectId)}/members`;

export function getProjectMembers(projectId: string, signal?: AbortSignal) {
  return apiRequest<ProjectMember[]>(membersPath(projectId), { signal });
}

export function addProjectMember(projectId: string, email: string) {
  return apiRequest<AddProjectMemberResponse>(membersPath(projectId), { method: "POST", body: { email } });
}

export function removeProjectMember(projectId: string, memberId: string) {
  return apiRequest<ProjectMemberActionResponse>(`${membersPath(projectId)}/${encodeURIComponent(memberId)}`, { method: "DELETE" });
}

export function updateProjectMemberRole(projectId: string, userId: string, role: ProjectRole) {
  return apiRequest<UpdateProjectMemberRoleResponse>(`${membersPath(projectId)}/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: { role },
  });
}

const appsPath = (projectId: string) => `/api/v1/projects/${encodeURIComponent(projectId)}/apps`;

/** The iOS and Android apps of a project. */
export function getProjectApps(projectId: string, signal?: AbortSignal) {
  return apiRequest<ProjectApp[]>(appsPath(projectId), { signal });
}

export function addProjectApp(projectId: string, input: { platform: Platform; appIdentifier: string }) {
  return apiRequest<AddProjectAppResponse>(appsPath(projectId), { method: "POST", body: input });
}

export function regenerateProjectApiKey(projectId: string, platform: Platform) {
  return apiRequest<ProjectApiKeyResponse>(`${appsPath(projectId)}/${platform}/api-key/regenerate`, { method: "POST" });
}

export function getProjectApiKey(projectId: string, platform: Platform = DEFAULT_PLATFORM) {
  return apiRequest<GetProjectApiKeyResponse>(`${appsPath(projectId)}/${platform}/api-key`);
}
