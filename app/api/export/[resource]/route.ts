import { csvResponse, type CsvColumn } from "@/lib/export";
import {
  activityStatusText,
  applicationStatusText,
  clubStatusText,
  formatDate,
  formatDateTime,
  fundStatusText,
  fundTypeText,
  genderText,
  memberRoleText,
  membershipStatusText,
  registrationStatusText,
  studentStatusText,
} from "@/lib/format";
import { getCurrentUser } from "@/lib/auth";
import { canView, type ViewResource } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  buildActivityWhere,
  buildAnnouncementWhere,
  buildApplicationWhere,
  buildClubWhere,
  buildFundWhere,
  buildMembershipWhere,
  buildRegistrationWhere,
  buildStudentWhere,
  normalizeSearchText,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ resource: string }>;
};

async function exportStudents(q: string) {
  const rows = await prisma.student.findMany({
    where: buildStudentWhere(q),
    include: { _count: { select: { memberships: true, applications: true, registrations: true } } },
    orderBy: [{ grade: "desc" }, { studentNo: "asc" }],
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "学号", value: (row) => row.studentNo },
    { header: "姓名", value: (row) => row.name },
    { header: "性别", value: (row) => genderText[row.gender] },
    { header: "年级", value: (row) => row.grade },
    { header: "专业", value: (row) => row.major },
    { header: "手机号", value: (row) => row.phone },
    { header: "邮箱", value: (row) => row.email },
    { header: "状态", value: (row) => studentStatusText[row.status] },
    { header: "社团数", value: (row) => row._count.memberships },
    { header: "申请数", value: (row) => row._count.applications },
    { header: "报名数", value: (row) => row._count.registrations },
    { header: "创建时间", value: (row) => formatDateTime(row.createdAt) },
    { header: "更新时间", value: (row) => formatDateTime(row.updatedAt) },
  ];

  return csvResponse("学生管理导出", columns, rows);
}

async function exportClubs(q: string) {
  const rows = await prisma.club.findMany({
    where: buildClubWhere(q),
    include: { _count: { select: { memberships: true, applications: true, activities: true } } },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "社团名称", value: (row) => row.name },
    { header: "类别", value: (row) => row.category },
    { header: "指导老师", value: (row) => row.adviser },
    { header: "简介", value: (row) => row.description },
    { header: "成立日期", value: (row) => formatDate(row.foundedAt) },
    { header: "状态", value: (row) => clubStatusText[row.status] },
    { header: "成员数", value: (row) => row._count.memberships },
    { header: "活动数", value: (row) => row._count.activities },
    { header: "申请数", value: (row) => row._count.applications },
    { header: "创建时间", value: (row) => formatDateTime(row.createdAt) },
    { header: "更新时间", value: (row) => formatDateTime(row.updatedAt) },
  ];

  return csvResponse("社团管理导出", columns, rows);
}

async function exportMemberships(q: string) {
  const rows = await prisma.membership.findMany({
    where: buildMembershipWhere(q),
    include: { student: true, club: true },
    orderBy: [{ status: "asc" }, { joinedAt: "desc" }],
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "学生姓名", value: (row) => row.student.name },
    { header: "学号", value: (row) => row.student.studentNo },
    { header: "社团名称", value: (row) => row.club.name },
    { header: "角色", value: (row) => memberRoleText[row.role] },
    { header: "状态", value: (row) => membershipStatusText[row.status] },
    { header: "加入日期", value: (row) => formatDate(row.joinedAt) },
  ];

  return csvResponse("成员管理导出", columns, rows);
}

async function exportApplications(q: string) {
  const rows = await prisma.application.findMany({
    where: buildApplicationWhere(q),
    include: { student: true, club: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "学生姓名", value: (row) => row.student.name },
    { header: "学号", value: (row) => row.student.studentNo },
    { header: "社团名称", value: (row) => row.club.name },
    { header: "申请理由", value: (row) => row.reason },
    { header: "状态", value: (row) => applicationStatusText[row.status] },
    { header: "审核人", value: (row) => row.reviewer },
    { header: "审核时间", value: (row) => formatDateTime(row.reviewedAt) },
    { header: "提交时间", value: (row) => formatDateTime(row.createdAt) },
    { header: "更新时间", value: (row) => formatDateTime(row.updatedAt) },
  ];

  return csvResponse("入社申请导出", columns, rows);
}

async function exportActivities(q: string) {
  const rows = await prisma.activity.findMany({
    where: buildActivityWhere(q),
    include: { club: true, _count: { select: { registrations: true } } },
    orderBy: { startTime: "desc" },
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "活动名称", value: (row) => row.title },
    { header: "社团名称", value: (row) => row.club.name },
    { header: "地点", value: (row) => row.location },
    { header: "开始时间", value: (row) => formatDateTime(row.startTime) },
    { header: "结束时间", value: (row) => formatDateTime(row.endTime) },
    { header: "容量", value: (row) => row.capacity },
    { header: "报名数", value: (row) => row._count.registrations },
    { header: "状态", value: (row) => activityStatusText[row.status] },
    { header: "活动说明", value: (row) => row.description },
    { header: "创建时间", value: (row) => formatDateTime(row.createdAt) },
    { header: "更新时间", value: (row) => formatDateTime(row.updatedAt) },
  ];

  return csvResponse("活动管理导出", columns, rows);
}

async function exportRegistrations(q: string) {
  const rows = await prisma.registration.findMany({
    where: buildRegistrationWhere(q),
    include: { student: true, activity: { include: { club: true } } },
    orderBy: { registeredAt: "desc" },
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "活动名称", value: (row) => row.activity.title },
    { header: "社团名称", value: (row) => row.activity.club.name },
    { header: "学生姓名", value: (row) => row.student.name },
    { header: "学号", value: (row) => row.student.studentNo },
    { header: "状态", value: (row) => registrationStatusText[row.status] },
    { header: "备注", value: (row) => row.notes },
    { header: "报名时间", value: (row) => formatDateTime(row.registeredAt) },
  ];

  return csvResponse("报名管理导出", columns, rows);
}

async function exportFunds(q: string) {
  const rows = await prisma.fundTransaction.findMany({
    where: buildFundWhere(q),
    include: { club: true },
    orderBy: { occurredAt: "desc" },
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "社团名称", value: (row) => row.club.name },
    { header: "类型", value: (row) => fundTypeText[row.type] },
    { header: "金额", value: (row) => row.amount.toString() },
    { header: "类别", value: (row) => row.category },
    { header: "说明", value: (row) => row.description },
    { header: "状态", value: (row) => fundStatusText[row.status] },
    { header: "发生日期", value: (row) => formatDate(row.occurredAt) },
    { header: "审核人", value: (row) => row.approvedBy },
    { header: "创建时间", value: (row) => formatDateTime(row.createdAt) },
  ];

  return csvResponse("经费管理导出", columns, rows);
}

async function exportAnnouncements(q: string) {
  const rows = await prisma.announcement.findMany({
    where: buildAnnouncementWhere(q),
    include: { club: true },
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
  });
  const columns: CsvColumn<(typeof rows)[number]>[] = [
    { header: "标题", value: (row) => row.title },
    { header: "范围", value: (row) => row.club?.name ?? "全校社团" },
    { header: "内容", value: (row) => row.content },
    { header: "发布人", value: (row) => row.createdBy },
    { header: "发布时间", value: (row) => formatDateTime(row.publishedAt) },
    { header: "置顶", value: (row) => (row.pinned ? "是" : "否") },
    { header: "创建时间", value: (row) => formatDateTime(row.createdAt) },
  ];

  return csvResponse("公告管理导出", columns, rows);
}

const exporters = {
  students: exportStudents,
  clubs: exportClubs,
  members: exportMemberships,
  applications: exportApplications,
  activities: exportActivities,
  registrations: exportRegistrations,
  funds: exportFunds,
  announcements: exportAnnouncements,
};

const exportViewResources = {
  students: "students",
  clubs: "clubs",
  members: "members",
  applications: "applications",
  activities: "activities",
  registrations: "registrations",
  funds: "funds",
  announcements: "announcements",
} as const satisfies Record<keyof typeof exporters, ViewResource>;

export async function GET(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { resource } = await context.params;
  const exporter = exporters[resource as keyof typeof exporters];
  const viewResource = exportViewResources[resource as keyof typeof exportViewResources];
  if (!exporter || !viewResource) {
    return Response.json({ message: "Export resource not found." }, { status: 404 });
  }

  if (!canView(user, viewResource)) {
    return Response.json({ message: "Forbidden." }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const q = normalizeSearchText(url.searchParams.get("q"));
    return await exporter(q);
  } catch (error) {
    console.error("Export route failed", error);
    return Response.json({ message: "Export failed." }, { status: 500 });
  }
}
