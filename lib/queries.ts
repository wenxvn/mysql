import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toInt } from "@/lib/utils";

export const pageSize = 8;

export type ListParams = {
  q?: string;
  page?: string | string[];
};

export function normalizeSearchText(value: string | string[] | null | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return String(rawValue ?? "").trim();
}

function normalizedParams(params: ListParams) {
  const q = normalizeSearchText(params.q);
  const page = toInt(params.page, 1);
  return { q, page, skip: (page - 1) * pageSize };
}

function pageMeta(total: number, page: number) {
  return {
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function buildStudentWhere(q: string): Prisma.StudentWhereInput {
  return q
    ? {
        OR: [
          { studentNo: { contains: q } },
          { name: { contains: q } },
          { grade: { contains: q } },
          { major: { contains: q } },
          { phone: { contains: q } },
          { email: { contains: q } },
        ],
      }
    : {};
}

export function buildClubWhere(q: string): Prisma.ClubWhereInput {
  return q
    ? {
        OR: [
          { name: { contains: q } },
          { category: { contains: q } },
          { adviser: { contains: q } },
          { description: { contains: q } },
        ],
      }
    : {};
}

export function buildMembershipWhere(q: string): Prisma.MembershipWhereInput {
  return q
    ? {
        OR: [
          { student: { name: { contains: q } } },
          { student: { studentNo: { contains: q } } },
          { club: { name: { contains: q } } },
        ],
      }
    : {};
}

export function buildApplicationWhere(q: string): Prisma.ApplicationWhereInput {
  return q
    ? {
        OR: [
          { student: { name: { contains: q } } },
          { student: { studentNo: { contains: q } } },
          { club: { name: { contains: q } } },
          { reason: { contains: q } },
        ],
      }
    : {};
}

export function buildActivityWhere(q: string): Prisma.ActivityWhereInput {
  return q
    ? {
        OR: [
          { title: { contains: q } },
          { location: { contains: q } },
          { club: { name: { contains: q } } },
          { description: { contains: q } },
        ],
      }
    : {};
}

export function buildRegistrationWhere(q: string): Prisma.RegistrationWhereInput {
  return q
    ? {
        OR: [
          { student: { name: { contains: q } } },
          { student: { studentNo: { contains: q } } },
          { activity: { title: { contains: q } } },
          { activity: { club: { name: { contains: q } } } },
        ],
      }
    : {};
}

export function buildFundWhere(q: string): Prisma.FundTransactionWhereInput {
  return q
    ? {
        OR: [
          { club: { name: { contains: q } } },
          { category: { contains: q } },
          { description: { contains: q } },
          { approvedBy: { contains: q } },
        ],
      }
    : {};
}

export function buildAnnouncementWhere(q: string): Prisma.AnnouncementWhereInput {
  return q
    ? {
        OR: [
          { title: { contains: q } },
          { content: { contains: q } },
          { createdBy: { contains: q } },
          { club: { name: { contains: q } } },
        ],
      }
    : {};
}

export async function getReferenceData() {
  const [students, clubs, activities] = await Promise.all([
    prisma.student.findMany({ orderBy: [{ grade: "desc" }, { studentNo: "asc" }] }),
    prisma.club.findMany({ orderBy: { name: "asc" } }),
    prisma.activity.findMany({
      include: { club: true },
      orderBy: { startTime: "desc" },
    }),
  ]);

  return { students, clubs, activities };
}

export async function getStudents(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildStudentWhere(q);

  const [items, total, activeCount] = await prisma.$transaction([
    prisma.student.findMany({
      where,
      include: { _count: { select: { memberships: true, applications: true, registrations: true } } },
      orderBy: [{ grade: "desc" }, { studentNo: "asc" }],
      skip,
      take: pageSize,
    }),
    prisma.student.count({ where }),
    prisma.student.count({ where: { status: "ACTIVE" } }),
  ]);

  return { items, q, ...pageMeta(total, page), activeCount };
}

export async function getClubs(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildClubWhere(q);

  const [items, total, activeCount] = await prisma.$transaction([
    prisma.club.findMany({
      where,
      include: {
        _count: { select: { memberships: true, applications: true, activities: true } },
      },
      orderBy: [{ status: "asc" }, { name: "asc" }],
      skip,
      take: pageSize,
    }),
    prisma.club.count({ where }),
    prisma.club.count({ where: { status: "ACTIVE" } }),
  ]);

  return { items, q, ...pageMeta(total, page), activeCount };
}

export async function getMemberships(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildMembershipWhere(q);

  const [items, total, activeCount] = await prisma.$transaction([
    prisma.membership.findMany({
      where,
      include: { student: true, club: true },
      orderBy: [{ status: "asc" }, { joinedAt: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.membership.count({ where }),
    prisma.membership.count({ where: { status: "ACTIVE" } }),
  ]);

  return { items, q, ...pageMeta(total, page), activeCount };
}

export async function getApplications(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildApplicationWhere(q);

  const [items, total, pendingCount] = await prisma.$transaction([
    prisma.application.findMany({
      where,
      include: { student: true, club: true },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.application.count({ where }),
    prisma.application.count({ where: { status: "PENDING" } }),
  ]);

  return { items, q, ...pageMeta(total, page), pendingCount };
}

export async function getActivities(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildActivityWhere(q);

  const [items, total, publishedCount] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      include: { club: true, _count: { select: { registrations: true } } },
      orderBy: { startTime: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.activity.count({ where }),
    prisma.activity.count({ where: { status: "PUBLISHED" } }),
  ]);

  return { items, q, ...pageMeta(total, page), publishedCount };
}

export async function getRegistrations(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildRegistrationWhere(q);

  const [items, total, pendingCount] = await prisma.$transaction([
    prisma.registration.findMany({
      where,
      include: { student: true, activity: { include: { club: true } } },
      orderBy: { registeredAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.registration.count({ where }),
    prisma.registration.count({ where: { status: "PENDING" } }),
  ]);

  return { items, q, ...pageMeta(total, page), pendingCount };
}

export async function getFunds(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildFundWhere(q);

  const [items, total, pendingCount, income, expense] = await prisma.$transaction([
    prisma.fundTransaction.findMany({
      where,
      include: { club: true },
      orderBy: { occurredAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.fundTransaction.count({ where }),
    prisma.fundTransaction.count({ where: { status: "PENDING" } }),
    prisma.fundTransaction.aggregate({ where: { status: "APPROVED", type: "INCOME" }, _sum: { amount: true } }),
    prisma.fundTransaction.aggregate({ where: { status: "APPROVED", type: "EXPENSE" }, _sum: { amount: true } }),
  ]);

  return {
    items,
    q,
    ...pageMeta(total, page),
    pendingCount,
    approvedIncome: Number(income._sum.amount ?? 0),
    approvedExpense: Number(expense._sum.amount ?? 0),
  };
}

export async function getAnnouncements(params: ListParams) {
  const { q, page, skip } = normalizedParams(params);
  const where = buildAnnouncementWhere(q);

  const [items, total, pinnedCount] = await prisma.$transaction([
    prisma.announcement.findMany({
      where,
      include: { club: true },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.announcement.count({ where }),
    prisma.announcement.count({ where: { pinned: true } }),
  ]);

  return { items, q, ...pageMeta(total, page), pinnedCount };
}

export async function getDashboardData() {
  const [
    studentCount,
    clubCount,
    memberCount,
    pendingApplications,
    publishedActivities,
    pendingFunds,
    latestApplications,
    latestAnnouncements,
    memberGroups,
    clubs,
    approvedIncome,
    approvedExpense,
  ] = await Promise.all([
    prisma.student.count({ where: { status: "ACTIVE" } }),
    prisma.club.count({ where: { status: "ACTIVE" } }),
    prisma.membership.count({ where: { status: "ACTIVE" } }),
    prisma.application.count({ where: { status: "PENDING" } }),
    prisma.activity.count({ where: { status: "PUBLISHED" } }),
    prisma.fundTransaction.count({ where: { status: "PENDING" } }),
    prisma.application.findMany({
      include: { student: true, club: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.announcement.findMany({
      include: { club: true },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 5,
    }),
    prisma.membership.groupBy({
      by: ["clubId"],
      where: { status: "ACTIVE" },
      _count: { _all: true },
      orderBy: { _count: { clubId: "desc" } },
      take: 6,
    }),
    prisma.club.findMany({ select: { id: true, name: true, category: true } }),
    prisma.fundTransaction.aggregate({ where: { status: "APPROVED", type: "INCOME" }, _sum: { amount: true } }),
    prisma.fundTransaction.aggregate({ where: { status: "APPROVED", type: "EXPENSE" }, _sum: { amount: true } }),
  ]);

  const clubMap = new Map(clubs.map((club) => [club.id, club]));
  const memberRanking = memberGroups.map((group) => ({
    club: clubMap.get(group.clubId)?.name ?? "未知社团",
    category: clubMap.get(group.clubId)?.category ?? "-",
    members: group._count._all,
  }));

  return {
    cards: {
      studentCount,
      clubCount,
      memberCount,
      pendingApplications,
      publishedActivities,
      pendingFunds,
      fundBalance: Number(approvedIncome._sum.amount ?? 0) - Number(approvedExpense._sum.amount ?? 0),
    },
    latestApplications,
    latestAnnouncements,
    memberRanking,
  };
}

export async function getReportsData() {
  const [clubs, registrations, activityStatus, fundGroups, memberGroups] = await Promise.all([
    prisma.club.findMany({
      include: {
        _count: {
          select: {
            memberships: true,
            activities: true,
            applications: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.registration.findMany({
      include: { activity: { include: { club: true } } },
      orderBy: { registeredAt: "asc" },
    }),
    prisma.activity.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.fundTransaction.groupBy({
      by: ["clubId", "type"],
      where: { status: "APPROVED" },
      _sum: { amount: true },
    }),
    prisma.membership.groupBy({
      by: ["clubId"],
      where: { status: "ACTIVE" },
      _count: { _all: true },
    }),
  ]);

  const fundByClub = new Map<number, { income: number; expense: number }>();
  for (const group of fundGroups) {
    const current = fundByClub.get(group.clubId) ?? { income: 0, expense: 0 };
    if (group.type === "INCOME") {
      current.income += Number(group._sum.amount ?? 0);
    } else {
      current.expense += Number(group._sum.amount ?? 0);
    }
    fundByClub.set(group.clubId, current);
  }

  const memberByClub = new Map(memberGroups.map((group) => [group.clubId, group._count._all]));
  const clubStats = clubs.map((club) => {
    const fund = fundByClub.get(club.id) ?? { income: 0, expense: 0 };
    return {
      name: club.name,
      category: club.category,
      members: memberByClub.get(club.id) ?? 0,
      activities: club._count.activities,
      applications: club._count.applications,
      balance: fund.income - fund.expense,
    };
  });

  const registrationsByActivity = registrations.reduce<Record<string, number>>((acc, item) => {
    const key = item.activity.title;
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const registrationStats = Object.entries(registrationsByActivity).map(([activity, count]) => ({
    activity,
    count,
  }));

  const statusStats = activityStatus.map((item) => ({
    status: item.status,
    count: item._count._all,
  }));

  return { clubStats, registrationStats, statusStats };
}
