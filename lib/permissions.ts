import type { UserRole } from "@prisma/client";

export type PermissionUser = {
  role: UserRole;
};

export const viewResources = [
  "dashboard",
  "students",
  "clubs",
  "members",
  "applications",
  "activities",
  "registrations",
  "funds",
  "announcements",
  "reports",
  "assistant",
] as const;

export type ViewResource = (typeof viewResources)[number];

export const manageResources = [
  "student",
  "club",
  "membership",
  "application",
  "activity",
  "registration",
  "fund",
  "announcement",
] as const;

export type ManageResource = (typeof manageResources)[number];
export type ManageAction = "create" | "update" | "delete" | "review";

export const roleLabels = {
  ADMIN: "管理员",
  TEACHER: "教师",
} as const satisfies Record<UserRole, string>;

const teacherManagePermissions: Partial<Record<ManageResource, readonly ManageAction[]>> = {
  application: ["review"],
  registration: ["review"],
  fund: ["review"],
};

export function getRoleLabel(role: string) {
  return role === "ADMIN" || role === "TEACHER" ? roleLabels[role] : role;
}

export function canView(user: PermissionUser | null | undefined, resource: ViewResource) {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.role === "TEACHER") return viewResources.includes(resource);
  return false;
}

export function canManage(
  user: PermissionUser | null | undefined,
  resource: ManageResource,
  action: ManageAction,
) {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.role !== "TEACHER") return false;

  const allowedActions = teacherManagePermissions[resource];
  return allowedActions?.includes(action) ?? false;
}
