import { Pencil, Plus } from "lucide-react";
import { ApplicationFormFields, ApplicationReviewFields, DisabledCreateButton } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, ExportButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteApplication, reviewApplication, saveApplication } from "@/lib/actions";
import { requireCanView } from "@/lib/auth";
import { applicationStatusText, formatDateTime } from "@/lib/format";
import { canManage } from "@/lib/permissions";
import { getApplications, getReferenceData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCanView("applications");
  const canCreate = canManage(user, "application", "create");
  const canUpdate = canManage(user, "application", "update");
  const canReview = canManage(user, "application", "review");
  const canDelete = canManage(user, "application", "delete");
  const hasRowActions = canUpdate || canReview || canDelete;
  const params = await searchParams;
  const result = await safeDb(() => Promise.all([getApplications(params), getReferenceData()]));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="入社申请审核" description="处理学生提交的入社申请。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const [data, refs] = result.data;
  const createBlockedReason =
    refs.students.length === 0 && refs.clubs.length === 0
      ? "请先新增学生和社团后再新增申请。"
      : refs.students.length === 0
        ? "请先新增学生后再新增申请。"
        : refs.clubs.length === 0
          ? "请先新增社团后再新增申请。"
          : null;

  return (
    <>
      <PageHeader title="入社申请审核" description="支持申请提交、审核通过、审核拒绝；通过后自动写入社团成员表。">
        <ExportButton resource="applications" q={data.q} />
        {canCreate && createBlockedReason ? (
          <DisabledCreateButton label="新增申请" reason={createBlockedReason} icon={<Plus className="h-4 w-4" />} />
        ) : canCreate ? (
          <FormDialog title="新增申请" triggerLabel="新增申请" action={saveApplication} icon={<Plus className="h-4 w-4" />}>
            <ApplicationFormFields students={refs.students} clubs={refs.clubs} />
          </FormDialog>
        ) : null}
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="待审核" value={data.pendingCount} detail="需要处理的申请" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按学生、学号、社团或理由搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">学生</th>
                <th className="px-3 py-3 font-medium">学号</th>
                <th className="px-3 py-3 font-medium">社团</th>
                <th className="px-3 py-3 font-medium">理由</th>
                <th className="px-3 py-3 font-medium">状态</th>
                <th className="px-3 py-3 font-medium">提交时间</th>
                {hasRowActions ? <th className="px-3 py-3 text-right font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {data.items.map((application) => (
                <tr key={application.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{application.student.name}</td>
                  <td className="px-3 py-3 tabular-nums text-[#555]">{application.student.studentNo}</td>
                  <td className="px-3 py-3 text-[#555]">{application.club.name}</td>
                  <td className="max-w-xs truncate px-3 py-3 text-[#555]">{application.reason}</td>
                  <td className="px-3 py-3">
                    <Badge tone={application.status === "PENDING" ? "accent" : application.status === "APPROVED" ? "dark" : "neutral"}>
                      {applicationStatusText[application.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-[#555]">{formatDateTime(application.createdAt)}</td>
                  {hasRowActions ? (
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        {canUpdate ? (
                          <FormDialog title="审核申请" triggerLabel="审核" action={saveApplication} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <ApplicationFormFields application={application} students={refs.students} clubs={refs.clubs} />
                          </FormDialog>
                        ) : canReview ? (
                          <FormDialog title="审核申请" triggerLabel="审核" action={reviewApplication} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <ApplicationReviewFields application={application} />
                          </FormDialog>
                        ) : null}
                        {canDelete ? <DeleteButton id={application.id} action={deleteApplication} /> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/applications" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
