import { Pencil, Plus } from "lucide-react";
import { DisabledCreateButton, RegistrationFormFields, RegistrationReviewFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, ExportButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteRegistration, reviewRegistration, saveRegistration } from "@/lib/actions";
import { requireCanView } from "@/lib/auth";
import { formatDateTime, registrationStatusText } from "@/lib/format";
import { canManage } from "@/lib/permissions";
import { getReferenceData, getRegistrations } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function RegistrationsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCanView("registrations");
  const canCreate = canManage(user, "registration", "create");
  const canUpdate = canManage(user, "registration", "update");
  const canReview = canManage(user, "registration", "review");
  const canDelete = canManage(user, "registration", "delete");
  const hasRowActions = canUpdate || canReview || canDelete;
  const params = await searchParams;
  const result = await safeDb(() => Promise.all([getRegistrations(params), getReferenceData()]));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="活动报名管理" description="维护学生报名活动的审核状态。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const [data, refs] = result.data;
  const createBlockedReason =
    refs.students.length === 0 && refs.activities.length === 0
      ? "请先新增学生和活动后再新增报名。"
      : refs.students.length === 0
        ? "请先新增学生后再新增报名。"
        : refs.activities.length === 0
          ? "请先新增活动后再新增报名。"
          : null;

  return (
    <>
      <PageHeader title="活动报名管理" description="支持活动报名新增、状态确认、取消和分页查询。">
        <ExportButton resource="registrations" q={data.q} />
        {canCreate && createBlockedReason ? (
          <DisabledCreateButton label="新增报名" reason={createBlockedReason} icon={<Plus className="h-4 w-4" />} />
        ) : canCreate ? (
          <FormDialog title="新增报名" triggerLabel="新增报名" action={saveRegistration} icon={<Plus className="h-4 w-4" />}>
            <RegistrationFormFields students={refs.students} activities={refs.activities} />
          </FormDialog>
        ) : null}
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="待确认报名" value={data.pendingCount} detail="状态为待确认" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按学生、学号、活动或社团搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">活动</th>
                <th className="px-3 py-3 font-medium">社团</th>
                <th className="px-3 py-3 font-medium">学生</th>
                <th className="px-3 py-3 font-medium">学号</th>
                <th className="px-3 py-3 font-medium">状态</th>
                <th className="px-3 py-3 font-medium">报名时间</th>
                {hasRowActions ? <th className="px-3 py-3 text-right font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {data.items.map((registration) => (
                <tr key={registration.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{registration.activity.title}</td>
                  <td className="px-3 py-3 text-[#555]">{registration.activity.club.name}</td>
                  <td className="px-3 py-3">{registration.student.name}</td>
                  <td className="px-3 py-3 tabular-nums text-[#555]">{registration.student.studentNo}</td>
                  <td className="px-3 py-3">
                    <Badge tone={registration.status === "PENDING" ? "accent" : registration.status === "APPROVED" ? "dark" : "neutral"}>
                      {registrationStatusText[registration.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-[#555]">{formatDateTime(registration.registeredAt)}</td>
                  {hasRowActions ? (
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        {canUpdate ? (
                          <FormDialog title="编辑报名" triggerLabel="编辑" action={saveRegistration} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <RegistrationFormFields registration={registration} students={refs.students} activities={refs.activities} />
                          </FormDialog>
                        ) : canReview ? (
                          <FormDialog title="审核报名" triggerLabel="审核" action={reviewRegistration} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <RegistrationReviewFields registration={registration} />
                          </FormDialog>
                        ) : null}
                        {canDelete ? <DeleteButton id={registration.id} action={deleteRegistration} /> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/registrations" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
