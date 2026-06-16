"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ActionError, runAction, runFormAction } from "@/lib/action-errors";
import { clearSessionCookie, requireCanManage, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requiredString } from "@/lib/utils";
import {
  activityFormSchema,
  announcementFormSchema,
  applicationFormSchema,
  applicationReviewFormSchema,
  clubFormSchema,
  deleteFormSchema,
  fundFormSchema,
  fundReviewFormSchema,
  membershipFormSchema,
  parseFormData,
  registrationFormSchema,
  registrationReviewFormSchema,
  studentFormSchema,
} from "@/lib/validation";
import type { Prisma } from "@prisma/client";

const DEFAULT_REVIEWER = "社团管理老师";

type TransactionClient = Prisma.TransactionClient;
type ApplicationMembershipState = {
  status: "PENDING" | "APPROVED" | "REJECTED";
  studentId: number;
  clubId: number;
};

function revalidate(paths: string[]) {
  for (const path of paths) {
    revalidatePath(path);
  }
}

async function assertClubExists(tx: TransactionClient, clubId: number) {
  const club = await tx.club.findUnique({ where: { id: clubId }, select: { id: true } });
  if (!club) {
    throw new ActionError("社团不存在，请刷新后重试。");
  }
}

async function assertStudentAndClubExist(tx: TransactionClient, studentId: number, clubId: number) {
  const [student, club] = await Promise.all([
    tx.student.findUnique({ where: { id: studentId }, select: { id: true } }),
    tx.club.findUnique({ where: { id: clubId }, select: { id: true } }),
  ]);

  if (!student) {
    throw new ActionError("学生不存在，请刷新后重试。");
  }

  if (!club) {
    throw new ActionError("社团不存在，请刷新后重试。");
  }
}

async function syncApplicationMembership(
  tx: TransactionClient,
  applicationId: number | undefined,
  previous: ApplicationMembershipState | null,
  next: ApplicationMembershipState,
) {
  if (next.status === "APPROVED") {
    await tx.membership.upsert({
      where: { studentId_clubId: { studentId: next.studentId, clubId: next.clubId } },
      update: { status: "ACTIVE" },
      create: {
        studentId: next.studentId,
        clubId: next.clubId,
        role: "MEMBER",
        status: "ACTIVE",
        joinedAt: new Date(),
      },
    });
  }

  if (previous?.status !== "APPROVED") {
    return;
  }

  const sameApprovedPair =
    next.status === "APPROVED" && next.studentId === previous.studentId && next.clubId === previous.clubId;

  if (sameApprovedPair) {
    return;
  }

  const where: Prisma.ApplicationWhereInput = {
    studentId: previous.studentId,
    clubId: previous.clubId,
    status: "APPROVED",
  };

  if (applicationId) {
    where.id = { not: applicationId };
  }

  const otherApprovedApplications = await tx.application.count({ where });
  if (otherApprovedApplications === 0) {
    await tx.membership.updateMany({
      where: { studentId: previous.studentId, clubId: previous.clubId },
      data: { status: "INACTIVE" },
    });
  }
}

export type LoginActionState = {
  success: boolean;
  message: string | null;
};

const invalidLoginMessage = "用户名或密码错误，请确认数据库已初始化。";

export async function loginAction(_state: LoginActionState, formData: FormData): Promise<LoginActionState> {
  const username = requiredString(formData.get("username"));
  const password = requiredString(formData.get("password"));
  const user = await prisma.user.findUnique({ where: { username } });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { success: false, message: invalidLoginMessage };
  }

  await setSessionCookie(user.id);

  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}

export async function saveStudent(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("student", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(studentFormSchema, formData);

    if (id) {
      await prisma.student.update({ where: { id }, data });
    } else {
      await prisma.student.create({ data });
    }
  });

  if (!result.ok) return result;

  revalidate(["/students", "/dashboard"]);

  return result;
}

export async function deleteStudent(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("student", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.student.delete({ where: { id } });
  });

  revalidate(["/students", "/dashboard"]);
}

export async function saveClub(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("club", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(clubFormSchema, formData);

    if (id) {
      await prisma.club.update({ where: { id }, data });
    } else {
      await prisma.club.create({ data });
    }
  });

  if (!result.ok) return result;

  revalidate(["/clubs", "/dashboard"]);

  return result;
}

export async function deleteClub(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("club", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.club.delete({ where: { id } });
  });

  revalidate(["/clubs", "/dashboard"]);
}

export async function saveMembership(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("membership", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(membershipFormSchema, formData);

    await prisma.$transaction(async (tx) => {
      await assertStudentAndClubExist(tx, data.studentId, data.clubId);

      if (id) {
        await tx.membership.update({ where: { id }, data });
      } else {
        await tx.membership.upsert({
          where: { studentId_clubId: { studentId: data.studentId, clubId: data.clubId } },
          update: data,
          create: data,
        });
      }
    });
  });

  if (!result.ok) return result;

  revalidate(["/members", "/dashboard"]);

  return result;
}

export async function deleteMembership(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("membership", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.membership.delete({ where: { id } });
  });

  revalidate(["/members", "/dashboard"]);
}

export async function saveApplication(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("application", isUpdate ? "update" : "create");
    const { id, reviewer: rawReviewer, ...values } = parseFormData(applicationFormSchema, formData);
    const reviewedAt = values.status === "PENDING" ? null : new Date();
    const reviewer = values.status === "PENDING" ? null : rawReviewer ?? DEFAULT_REVIEWER;
    const data = { ...values, reviewer, reviewedAt };

    await prisma.$transaction(async (tx) => {
      await assertStudentAndClubExist(tx, values.studentId, values.clubId);

      const previous = id
        ? await tx.application.findUnique({
            where: { id },
            select: { status: true, studentId: true, clubId: true },
          })
        : null;

      if (id && !previous) {
        throw new ActionError("申请记录不存在，请刷新后重试。");
      }

      if (id) {
        await tx.application.update({ where: { id }, data });
      } else {
        await tx.application.create({ data });
      }

      await syncApplicationMembership(tx, id, previous, {
        status: values.status,
        studentId: values.studentId,
        clubId: values.clubId,
      });
    });
  });

  if (!result.ok) return result;

  revalidate(["/applications", "/members", "/dashboard"]);

  return result;
}

export async function reviewApplication(formData: FormData) {
  const result = await runFormAction(async () => {
    const user = await requireCanManage("application", "review");
    const { id, reviewer: rawReviewer, status } = parseFormData(applicationReviewFormSchema, formData);
    const reviewedAt = status === "PENDING" ? null : new Date();
    const reviewer = status === "PENDING" ? null : rawReviewer ?? user.name ?? DEFAULT_REVIEWER;

    await prisma.$transaction(async (tx) => {
      const previous = await tx.application.findUnique({
        where: { id },
        select: { status: true, studentId: true, clubId: true },
      });

      if (!previous) {
        throw new ActionError("申请记录不存在，请刷新后重试。");
      }

      await tx.application.update({
        where: { id },
        data: { status, reviewer, reviewedAt },
      });

      await syncApplicationMembership(tx, id, previous, {
        status,
        studentId: previous.studentId,
        clubId: previous.clubId,
      });
    });
  });

  if (!result.ok) return result;

  revalidate(["/applications", "/members", "/dashboard"]);

  return result;
}

export async function deleteApplication(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("application", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.application.delete({ where: { id } });
  });

  revalidate(["/applications", "/dashboard"]);
}

export async function saveActivity(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("activity", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(activityFormSchema, formData);

    await prisma.$transaction(async (tx) => {
      await assertClubExists(tx, data.clubId);

      if (id) {
        const approvedRegistrations = await tx.registration.count({
          where: { activityId: id, status: "APPROVED" },
        });

        if (approvedRegistrations > data.capacity) {
          throw new ActionError("活动容量不能小于当前已确认报名人数。");
        }

        await tx.activity.update({ where: { id }, data });
      } else {
        await tx.activity.create({ data });
      }
    });
  });

  if (!result.ok) return result;

  revalidate(["/activities", "/dashboard", "/reports"]);

  return result;
}

export async function deleteActivity(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("activity", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.activity.delete({ where: { id } });
  });

  revalidate(["/activities", "/dashboard", "/reports"]);
}

export async function saveRegistration(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("registration", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(registrationFormSchema, formData);

    await prisma.$transaction(async (tx) => {
      const [activity, student] = await Promise.all([
        tx.activity.findUnique({
          where: { id: data.activityId },
          select: { id: true, status: true, capacity: true },
        }),
        tx.student.findUnique({ where: { id: data.studentId }, select: { id: true } }),
      ]);

      if (!activity) {
        throw new ActionError("活动不存在，请刷新后重试。");
      }

      if (!student) {
        throw new ActionError("学生不存在，请刷新后重试。");
      }

      const existingRegistration = id
        ? await tx.registration.findUnique({ where: { id }, select: { id: true, status: true } })
        : await tx.registration.findUnique({
            where: { activityId_studentId: { activityId: data.activityId, studentId: data.studentId } },
            select: { id: true, status: true },
          });

      if (id && !existingRegistration) {
        throw new ActionError("报名记录不存在，请刷新后重试。");
      }

      if (data.status === "APPROVED" && (activity.status === "CANCELLED" || activity.status === "DRAFT")) {
        throw new ActionError("草稿或已取消活动不允许保存为已确认报名。");
      }

      if (data.status === "APPROVED") {
        const approvedWhere: Prisma.RegistrationWhereInput = {
          activityId: data.activityId,
          status: "APPROVED",
        };

        if (existingRegistration?.id) {
          approvedWhere.id = { not: existingRegistration.id };
        }

        const approvedCount = await tx.registration.count({ where: approvedWhere });
        if (approvedCount + 1 > activity.capacity) {
          throw new ActionError("已确认报名人数不能超过活动容量。");
        }
      }

      if (id) {
        await tx.registration.update({ where: { id }, data });
      } else {
        await tx.registration.upsert({
          where: { activityId_studentId: { activityId: data.activityId, studentId: data.studentId } },
          update: data,
          create: data,
        });
      }
    });
  });

  if (!result.ok) return result;

  revalidate(["/registrations", "/dashboard", "/reports"]);

  return result;
}

export async function reviewRegistration(formData: FormData) {
  const result = await runFormAction(async () => {
    await requireCanManage("registration", "review");
    const { id, status } = parseFormData(registrationReviewFormSchema, formData);

    await prisma.$transaction(async (tx) => {
      const registration = await tx.registration.findUnique({
        where: { id },
        select: {
          id: true,
          activityId: true,
          activity: { select: { status: true, capacity: true } },
        },
      });

      if (!registration) {
        throw new ActionError("报名记录不存在，请刷新后重试。");
      }

      if (status === "APPROVED" && (registration.activity.status === "CANCELLED" || registration.activity.status === "DRAFT")) {
        throw new ActionError("草稿或已取消活动不允许保存为已确认报名。");
      }

      if (status === "APPROVED") {
        const approvedCount = await tx.registration.count({
          where: { activityId: registration.activityId, status: "APPROVED", id: { not: id } },
        });

        if (approvedCount + 1 > registration.activity.capacity) {
          throw new ActionError("已确认报名人数不能超过活动容量。");
        }
      }

      await tx.registration.update({ where: { id }, data: { status } });
    });
  });

  if (!result.ok) return result;

  revalidate(["/registrations", "/dashboard", "/reports"]);

  return result;
}

export async function deleteRegistration(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("registration", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.registration.delete({ where: { id } });
  });

  revalidate(["/registrations", "/dashboard", "/reports"]);
}

export async function saveFund(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("fund", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(fundFormSchema, formData);

    await prisma.$transaction(async (tx) => {
      await assertClubExists(tx, data.clubId);

      if (id) {
        await tx.fundTransaction.update({ where: { id }, data });
      } else {
        await tx.fundTransaction.create({ data });
      }
    });
  });

  if (!result.ok) return result;

  revalidate(["/funds", "/dashboard", "/reports"]);

  return result;
}

export async function reviewFund(formData: FormData) {
  const result = await runFormAction(async () => {
    const user = await requireCanManage("fund", "review");
    const { id, approvedBy: rawApprovedBy, status } = parseFormData(fundReviewFormSchema, formData);
    const approvedBy = status === "PENDING" ? null : rawApprovedBy ?? user.name ?? DEFAULT_REVIEWER;

    await prisma.fundTransaction.update({
      where: { id },
      data: { status, approvedBy },
    });
  });

  if (!result.ok) return result;

  revalidate(["/funds", "/dashboard", "/reports"]);

  return result;
}

export async function deleteFund(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("fund", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.fundTransaction.delete({ where: { id } });
  });

  revalidate(["/funds", "/dashboard", "/reports"]);
}

export async function saveAnnouncement(formData: FormData) {
  const result = await runFormAction(async () => {
    const isUpdate = requiredString(formData.get("id")).length > 0;
    await requireCanManage("announcement", isUpdate ? "update" : "create");
    const { id, ...data } = parseFormData(announcementFormSchema, formData);

    await prisma.$transaction(async (tx) => {
      if (data.clubId !== null) {
        await assertClubExists(tx, data.clubId);
      }

      if (id) {
        await tx.announcement.update({ where: { id }, data });
      } else {
        await tx.announcement.create({ data });
      }
    });
  });

  if (!result.ok) return result;

  revalidate(["/announcements", "/dashboard"]);

  return result;
}

export async function deleteAnnouncement(formData: FormData) {
  await runAction(async () => {
    await requireCanManage("announcement", "delete");
    const { id } = parseFormData(deleteFormSchema, formData);
    await prisma.announcement.delete({ where: { id } });
  });

  revalidate(["/announcements", "/dashboard"]);
}


