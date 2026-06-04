import type {
  ActivityStatus,
  ApplicationStatus,
  ClubStatus,
  FundStatus,
  FundType,
  Gender,
  MemberRole,
  MembershipStatus,
  RegistrationStatus,
  StudentStatus,
} from "@prisma/client";

export const genderText: Record<Gender, string> = {
  MALE: "男",
  FEMALE: "女",
  OTHER: "其他",
};

export const studentStatusText: Record<StudentStatus, string> = {
  ACTIVE: "在读",
  GRADUATED: "已毕业",
  SUSPENDED: "停用",
};

export const clubStatusText: Record<ClubStatus, string> = {
  ACTIVE: "正常",
  PAUSED: "暂停招新",
  ARCHIVED: "归档",
};

export const memberRoleText: Record<MemberRole, string> = {
  PRESIDENT: "社长",
  VICE_PRESIDENT: "副社长",
  OFFICER: "干部",
  MEMBER: "成员",
};

export const membershipStatusText: Record<MembershipStatus, string> = {
  ACTIVE: "在社",
  INACTIVE: "离社",
};

export const applicationStatusText: Record<ApplicationStatus, string> = {
  PENDING: "待审核",
  APPROVED: "已通过",
  REJECTED: "已拒绝",
};

export const activityStatusText: Record<ActivityStatus, string> = {
  DRAFT: "草稿",
  PUBLISHED: "已发布",
  FINISHED: "已结束",
  CANCELLED: "已取消",
};

export const registrationStatusText: Record<RegistrationStatus, string> = {
  PENDING: "待确认",
  APPROVED: "已确认",
  CANCELLED: "已取消",
};

export const fundTypeText: Record<FundType, string> = {
  INCOME: "收入",
  EXPENSE: "支出",
};

export const fundStatusText: Record<FundStatus, string> = {
  PENDING: "待审核",
  APPROVED: "已通过",
  REJECTED: "已拒绝",
};

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function toDateInput(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return date.toISOString().slice(0, 10);
}

export function toDateTimeInput(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function formatMoney(value: number | string | { toString(): string } | null | undefined) {
  const amount = Number(value?.toString() ?? 0);
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2,
  }).format(amount);
}
