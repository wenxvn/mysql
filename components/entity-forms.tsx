import type {
  Activity,
  Announcement,
  Application,
  Club,
  FundTransaction,
  Membership,
  Registration,
  Student,
} from "@prisma/client";
import type { ReactNode } from "react";
import {
  activityStatusText,
  applicationStatusText,
  clubStatusText,
  fundStatusText,
  fundTypeText,
  genderText,
  memberRoleText,
  membershipStatusText,
  registrationStatusText,
  studentStatusText,
  toDateInput,
  toDateTimeInput,
} from "@/lib/format";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

function HiddenId({ id }: { id?: number }) {
  return id ? <input type="hidden" name="id" value={id} /> : null;
}

function Options<T extends string>({ values, labels }: { values: readonly T[]; labels: Record<T, string> }) {
  return (
    <>
      {values.map((value) => (
        <option key={value} value={value}>
          {labels[value]}
        </option>
      ))}
    </>
  );
}

function EmptyReferenceOption({ label }: { label: string }) {
  return (
    <option value="" disabled>
      {label}
    </option>
  );
}

export function DisabledCreateButton({
  label,
  reason,
  icon,
}: {
  label: string;
  reason: string;
  icon?: ReactNode;
}) {
  return (
    <div className="grid max-w-xs gap-1 justify-items-end" title={reason}>
      <Button type="button" variant="accent" disabled>
        {icon}
        {label}
      </Button>
      <p className="text-right text-xs leading-5 text-[#666]">{reason}</p>
    </div>
  );
}

export function StudentFormFields({ student }: { student?: Student }) {
  return (
    <>
      <HiddenId id={student?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="学号">
          <Input name="studentNo" defaultValue={student?.studentNo} required />
        </Field>
        <Field label="姓名">
          <Input name="name" defaultValue={student?.name} required />
        </Field>
        <Field label="性别">
          <Select name="gender" defaultValue={student?.gender ?? "MALE"}>
            <Options values={["MALE", "FEMALE", "OTHER"] as const} labels={genderText} />
          </Select>
        </Field>
        <Field label="年级">
          <Input name="grade" defaultValue={student?.grade ?? "2024级"} required />
        </Field>
        <Field label="专业">
          <Input name="major" defaultValue={student?.major} required />
        </Field>
        <Field label="手机号">
          <Input name="phone" defaultValue={student?.phone ?? ""} />
        </Field>
        <Field label="邮箱">
          <Input name="email" type="email" defaultValue={student?.email ?? ""} />
        </Field>
        <Field label="状态">
          <Select name="status" defaultValue={student?.status ?? "ACTIVE"}>
            <Options values={["ACTIVE", "GRADUATED", "SUSPENDED"] as const} labels={studentStatusText} />
          </Select>
        </Field>
      </div>
    </>
  );
}

export function ClubFormFields({ club }: { club?: Club }) {
  return (
    <>
      <HiddenId id={club?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="社团名称">
          <Input name="name" defaultValue={club?.name} required />
        </Field>
        <Field label="类别">
          <Input name="category" defaultValue={club?.category} required />
        </Field>
        <Field label="指导老师">
          <Input name="adviser" defaultValue={club?.adviser} required />
        </Field>
        <Field label="成立日期">
          <Input name="foundedAt" type="date" defaultValue={toDateInput(club?.foundedAt)} />
        </Field>
        <Field label="状态">
          <Select name="status" defaultValue={club?.status ?? "ACTIVE"}>
            <Options values={["ACTIVE", "PAUSED", "ARCHIVED"] as const} labels={clubStatusText} />
          </Select>
        </Field>
      </div>
      <Field label="社团简介">
        <Textarea name="description" defaultValue={club?.description} required />
      </Field>
    </>
  );
}

export function MembershipFormFields({
  membership,
  students,
  clubs,
}: {
  membership?: Membership;
  students: Student[];
  clubs: Club[];
}) {
  return (
    <>
      <HiddenId id={membership?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="学生">
          <Select name="studentId" defaultValue={String(membership?.studentId ?? students[0]?.id ?? "")} required>
            {students.length === 0 ? (
              <EmptyReferenceOption label="暂无学生，请先新增学生" />
            ) : (
              students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.studentNo} {student.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="社团">
          <Select name="clubId" defaultValue={String(membership?.clubId ?? clubs[0]?.id ?? "")} required>
            {clubs.length === 0 ? (
              <EmptyReferenceOption label="暂无社团，请先新增社团" />
            ) : (
              clubs.map((club) => (
                <option key={club.id} value={club.id}>
                  {club.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="成员角色">
          <Select name="role" defaultValue={membership?.role ?? "MEMBER"}>
            <Options values={["PRESIDENT", "VICE_PRESIDENT", "OFFICER", "MEMBER"] as const} labels={memberRoleText} />
          </Select>
        </Field>
        <Field label="状态">
          <Select name="status" defaultValue={membership?.status ?? "ACTIVE"}>
            <Options values={["ACTIVE", "INACTIVE"] as const} labels={membershipStatusText} />
          </Select>
        </Field>
        <Field label="加入日期">
          <Input name="joinedAt" type="date" defaultValue={toDateInput(membership?.joinedAt ?? new Date())} required />
        </Field>
      </div>
    </>
  );
}

export function ApplicationFormFields({
  application,
  students,
  clubs,
}: {
  application?: Application;
  students: Student[];
  clubs: Club[];
}) {
  return (
    <>
      <HiddenId id={application?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="申请学生">
          <Select name="studentId" defaultValue={String(application?.studentId ?? students[0]?.id ?? "")} required>
            {students.length === 0 ? (
              <EmptyReferenceOption label="暂无学生，请先新增学生" />
            ) : (
              students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.studentNo} {student.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="申请社团">
          <Select name="clubId" defaultValue={String(application?.clubId ?? clubs[0]?.id ?? "")} required>
            {clubs.length === 0 ? (
              <EmptyReferenceOption label="暂无社团，请先新增社团" />
            ) : (
              clubs.map((club) => (
                <option key={club.id} value={club.id}>
                  {club.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="审核状态">
          <Select name="status" defaultValue={application?.status ?? "PENDING"}>
            <Options values={["PENDING", "APPROVED", "REJECTED"] as const} labels={applicationStatusText} />
          </Select>
        </Field>
        <Field label="审核人">
          <Input name="reviewer" defaultValue={application?.reviewer ?? "社团管理老师"} />
        </Field>
      </div>
      <Field label="申请理由">
        <Textarea name="reason" defaultValue={application?.reason} required />
      </Field>
    </>
  );
}

export function ApplicationReviewFields({ application }: { application: Application }) {
  return (
    <>
      <HiddenId id={application.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="审核状态">
          <Select name="status" defaultValue={application.status}>
            <Options values={["PENDING", "APPROVED", "REJECTED"] as const} labels={applicationStatusText} />
          </Select>
        </Field>
        <Field label="审核人">
          <Input name="reviewer" defaultValue={application.reviewer ?? "社团管理老师"} />
        </Field>
      </div>
    </>
  );
}

export function ActivityFormFields({ activity, clubs }: { activity?: Activity; clubs: Club[] }) {
  return (
    <>
      <HiddenId id={activity?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="所属社团">
          <Select name="clubId" defaultValue={String(activity?.clubId ?? clubs[0]?.id ?? "")} required>
            {clubs.length === 0 ? (
              <EmptyReferenceOption label="暂无社团，请先新增社团" />
            ) : (
              clubs.map((club) => (
                <option key={club.id} value={club.id}>
                  {club.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="活动名称">
          <Input name="title" defaultValue={activity?.title} required />
        </Field>
        <Field label="活动地点">
          <Input name="location" defaultValue={activity?.location} required />
        </Field>
        <Field label="容量">
          <Input name="capacity" type="number" min="1" defaultValue={activity?.capacity ?? 30} required />
        </Field>
        <Field label="开始时间">
          <Input name="startTime" type="datetime-local" defaultValue={toDateTimeInput(activity?.startTime ?? new Date())} required />
        </Field>
        <Field label="结束时间">
          <Input name="endTime" type="datetime-local" defaultValue={toDateTimeInput(activity?.endTime ?? new Date())} required />
        </Field>
        <Field label="状态">
          <Select name="status" defaultValue={activity?.status ?? "DRAFT"}>
            <Options values={["DRAFT", "PUBLISHED", "FINISHED", "CANCELLED"] as const} labels={activityStatusText} />
          </Select>
        </Field>
      </div>
      <Field label="活动说明">
        <Textarea name="description" defaultValue={activity?.description} required />
      </Field>
    </>
  );
}

export function RegistrationFormFields({
  registration,
  students,
  activities,
}: {
  registration?: Registration;
  students: Student[];
  activities: (Activity & { club?: Club })[];
}) {
  return (
    <>
      <HiddenId id={registration?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="活动">
          <Select name="activityId" defaultValue={String(registration?.activityId ?? activities[0]?.id ?? "")} required>
            {activities.length === 0 ? (
              <EmptyReferenceOption label="暂无活动，请先新增活动" />
            ) : (
              activities.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.title}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="学生">
          <Select name="studentId" defaultValue={String(registration?.studentId ?? students[0]?.id ?? "")} required>
            {students.length === 0 ? (
              <EmptyReferenceOption label="暂无学生，请先新增学生" />
            ) : (
              students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.studentNo} {student.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="报名状态">
          <Select name="status" defaultValue={registration?.status ?? "PENDING"}>
            <Options values={["PENDING", "APPROVED", "CANCELLED"] as const} labels={registrationStatusText} />
          </Select>
        </Field>
      </div>
      <Field label="备注">
        <Textarea name="notes" defaultValue={registration?.notes ?? ""} />
      </Field>
    </>
  );
}

export function RegistrationReviewFields({ registration }: { registration: Registration }) {
  return (
    <>
      <HiddenId id={registration.id} />
      <Field label="报名状态">
        <Select name="status" defaultValue={registration.status}>
          <Options values={["PENDING", "APPROVED", "CANCELLED"] as const} labels={registrationStatusText} />
        </Select>
      </Field>
    </>
  );
}

export function FundFormFields({ fund, clubs }: { fund?: FundTransaction; clubs: Club[] }) {
  return (
    <>
      <HiddenId id={fund?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="社团">
          <Select name="clubId" defaultValue={String(fund?.clubId ?? clubs[0]?.id ?? "")} required>
            {clubs.length === 0 ? (
              <EmptyReferenceOption label="暂无社团，请先新增社团" />
            ) : (
              clubs.map((club) => (
                <option key={club.id} value={club.id}>
                  {club.name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label="收支类型">
          <Select name="type" defaultValue={fund?.type ?? "EXPENSE"}>
            <Options values={["INCOME", "EXPENSE"] as const} labels={fundTypeText} />
          </Select>
        </Field>
        <Field label="金额">
          <Input name="amount" type="number" min="0" step="0.01" defaultValue={fund?.amount?.toString() ?? ""} required />
        </Field>
        <Field label="类别">
          <Input name="category" defaultValue={fund?.category} required />
        </Field>
        <Field label="发生日期">
          <Input name="occurredAt" type="date" defaultValue={toDateInput(fund?.occurredAt ?? new Date())} required />
        </Field>
        <Field label="审核状态">
          <Select name="status" defaultValue={fund?.status ?? "PENDING"}>
            <Options values={["PENDING", "APPROVED", "REJECTED"] as const} labels={fundStatusText} />
          </Select>
        </Field>
        <Field label="审核人">
          <Input name="approvedBy" defaultValue={fund?.approvedBy ?? "社团管理老师"} />
        </Field>
      </div>
      <Field label="说明">
        <Textarea name="description" defaultValue={fund?.description} required />
      </Field>
    </>
  );
}

export function FundReviewFields({ fund }: { fund: FundTransaction }) {
  return (
    <>
      <HiddenId id={fund.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="审核状态">
          <Select name="status" defaultValue={fund.status}>
            <Options values={["PENDING", "APPROVED", "REJECTED"] as const} labels={fundStatusText} />
          </Select>
        </Field>
        <Field label="审核人">
          <Input name="approvedBy" defaultValue={fund.approvedBy ?? "社团管理老师"} />
        </Field>
      </div>
    </>
  );
}

export function AnnouncementFormFields({ announcement, clubs }: { announcement?: Announcement; clubs: Club[] }) {
  return (
    <>
      <HiddenId id={announcement?.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="发布范围">
          <Select name="clubId" defaultValue={String(announcement?.clubId ?? "")}>
            <option value="">全校社团</option>
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="标题">
          <Input name="title" defaultValue={announcement?.title} required />
        </Field>
        <Field label="发布人">
          <Input name="createdBy" defaultValue={announcement?.createdBy ?? "社团管理老师"} required />
        </Field>
        <Field label="发布时间">
          <Input name="publishedAt" type="datetime-local" defaultValue={toDateTimeInput(announcement?.publishedAt ?? new Date())} required />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input name="pinned" type="checkbox" defaultChecked={announcement?.pinned ?? false} className="h-4 w-4 accent-[#E4002B]" />
        置顶公告
      </label>
      <Field label="公告内容">
        <Textarea name="content" defaultValue={announcement?.content} required />
      </Field>
    </>
  );
}
