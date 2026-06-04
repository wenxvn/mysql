"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { sessionCookieName } from "@/lib/auth";
import { emptyToNull, requiredString } from "@/lib/utils";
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

function idFrom(formData: FormData) {
  const id = Number(formData.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

function numberFrom(formData: FormData, name: string, fallback = 0) {
  const value = Number(formData.get(name));
  return Number.isFinite(value) ? value : fallback;
}

function dateFrom(formData: FormData, name: string) {
  const raw = requiredString(formData.get(name));
  return raw ? new Date(raw) : new Date();
}

export async function loginAction(formData: FormData) {
  const username = requiredString(formData.get("username"));
  const password = requiredString(formData.get("password"));
  const user = await prisma.user.findUnique({ where: { username } });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    redirect("/login?error=1");
  }

  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  redirect("/dashboard");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
  redirect("/login");
}

export async function saveStudent(formData: FormData) {
  const id = idFrom(formData);
  const data = {
    studentNo: requiredString(formData.get("studentNo")),
    name: requiredString(formData.get("name")),
    gender: requiredString(formData.get("gender")) as Gender,
    grade: requiredString(formData.get("grade")),
    major: requiredString(formData.get("major")),
    phone: emptyToNull(formData.get("phone")),
    email: emptyToNull(formData.get("email")),
    status: requiredString(formData.get("status")) as StudentStatus,
  };

  if (id) {
    await prisma.student.update({ where: { id }, data });
  } else {
    await prisma.student.create({ data });
  }

  revalidatePath("/students");
  revalidatePath("/dashboard");
}

export async function deleteStudent(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.student.delete({ where: { id } });
  }
  revalidatePath("/students");
  revalidatePath("/dashboard");
}

export async function saveClub(formData: FormData) {
  const id = idFrom(formData);
  const foundedAt = emptyToNull(formData.get("foundedAt"));
  const data = {
    name: requiredString(formData.get("name")),
    category: requiredString(formData.get("category")),
    adviser: requiredString(formData.get("adviser")),
    description: requiredString(formData.get("description")),
    foundedAt: foundedAt ? new Date(foundedAt) : null,
    status: requiredString(formData.get("status")) as ClubStatus,
  };

  if (id) {
    await prisma.club.update({ where: { id }, data });
  } else {
    await prisma.club.create({ data });
  }

  revalidatePath("/clubs");
  revalidatePath("/dashboard");
}

export async function deleteClub(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.club.delete({ where: { id } });
  }
  revalidatePath("/clubs");
  revalidatePath("/dashboard");
}

export async function saveMembership(formData: FormData) {
  const id = idFrom(formData);
  const data = {
    studentId: numberFrom(formData, "studentId"),
    clubId: numberFrom(formData, "clubId"),
    role: requiredString(formData.get("role")) as MemberRole,
    status: requiredString(formData.get("status")) as MembershipStatus,
    joinedAt: dateFrom(formData, "joinedAt"),
  };

  if (id) {
    await prisma.membership.update({ where: { id }, data });
  } else {
    await prisma.membership.upsert({
      where: { studentId_clubId: { studentId: data.studentId, clubId: data.clubId } },
      update: data,
      create: data,
    });
  }

  revalidatePath("/members");
  revalidatePath("/dashboard");
}

export async function deleteMembership(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.membership.delete({ where: { id } });
  }
  revalidatePath("/members");
  revalidatePath("/dashboard");
}

export async function saveApplication(formData: FormData) {
  const id = idFrom(formData);
  const status = requiredString(formData.get("status")) as ApplicationStatus;
  const studentId = numberFrom(formData, "studentId");
  const clubId = numberFrom(formData, "clubId");
  const reviewedAt = status === "PENDING" ? null : new Date();
  const reviewer = status === "PENDING" ? null : emptyToNull(formData.get("reviewer")) ?? "社团管理老师";
  const data = {
    studentId,
    clubId,
    reason: requiredString(formData.get("reason")),
    status,
    reviewer,
    reviewedAt,
  };

  if (id) {
    await prisma.application.update({ where: { id }, data });
  } else {
    await prisma.application.create({ data });
  }

  if (status === "APPROVED") {
    await prisma.membership.upsert({
      where: { studentId_clubId: { studentId, clubId } },
      update: { status: "ACTIVE" },
      create: { studentId, clubId, role: "MEMBER", status: "ACTIVE", joinedAt: new Date() },
    });
  }

  revalidatePath("/applications");
  revalidatePath("/members");
  revalidatePath("/dashboard");
}

export async function deleteApplication(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.application.delete({ where: { id } });
  }
  revalidatePath("/applications");
  revalidatePath("/dashboard");
}

export async function saveActivity(formData: FormData) {
  const id = idFrom(formData);
  const data = {
    clubId: numberFrom(formData, "clubId"),
    title: requiredString(formData.get("title")),
    location: requiredString(formData.get("location")),
    description: requiredString(formData.get("description")),
    startTime: dateFrom(formData, "startTime"),
    endTime: dateFrom(formData, "endTime"),
    capacity: numberFrom(formData, "capacity", 20),
    status: requiredString(formData.get("status")) as ActivityStatus,
  };

  if (id) {
    await prisma.activity.update({ where: { id }, data });
  } else {
    await prisma.activity.create({ data });
  }

  revalidatePath("/activities");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function deleteActivity(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.activity.delete({ where: { id } });
  }
  revalidatePath("/activities");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function saveRegistration(formData: FormData) {
  const id = idFrom(formData);
  const data = {
    activityId: numberFrom(formData, "activityId"),
    studentId: numberFrom(formData, "studentId"),
    status: requiredString(formData.get("status")) as RegistrationStatus,
    notes: emptyToNull(formData.get("notes")),
  };

  if (id) {
    await prisma.registration.update({ where: { id }, data });
  } else {
    await prisma.registration.upsert({
      where: { activityId_studentId: { activityId: data.activityId, studentId: data.studentId } },
      update: data,
      create: data,
    });
  }

  revalidatePath("/registrations");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function deleteRegistration(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.registration.delete({ where: { id } });
  }
  revalidatePath("/registrations");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function saveFund(formData: FormData) {
  const id = idFrom(formData);
  const data = {
    clubId: numberFrom(formData, "clubId"),
    type: requiredString(formData.get("type")) as FundType,
    amount: requiredString(formData.get("amount")),
    category: requiredString(formData.get("category")),
    description: requiredString(formData.get("description")),
    status: requiredString(formData.get("status")) as FundStatus,
    occurredAt: dateFrom(formData, "occurredAt"),
    approvedBy: emptyToNull(formData.get("approvedBy")),
  };

  if (id) {
    await prisma.fundTransaction.update({ where: { id }, data });
  } else {
    await prisma.fundTransaction.create({ data });
  }

  revalidatePath("/funds");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function deleteFund(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.fundTransaction.delete({ where: { id } });
  }
  revalidatePath("/funds");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function saveAnnouncement(formData: FormData) {
  const id = idFrom(formData);
  const clubId = emptyToNull(formData.get("clubId"));
  const data = {
    clubId: clubId ? Number(clubId) : null,
    title: requiredString(formData.get("title")),
    content: requiredString(formData.get("content")),
    pinned: formData.get("pinned") === "on",
    createdBy: requiredString(formData.get("createdBy")),
    publishedAt: dateFrom(formData, "publishedAt"),
  };

  if (id) {
    await prisma.announcement.update({ where: { id }, data });
  } else {
    await prisma.announcement.create({ data });
  }

  revalidatePath("/announcements");
  revalidatePath("/dashboard");
}

export async function deleteAnnouncement(formData: FormData) {
  const id = idFrom(formData);
  if (id) {
    await prisma.announcement.delete({ where: { id } });
  }
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
}
