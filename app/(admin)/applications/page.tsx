import { Pencil, Plus } from "lucide-react";
import { ApplicationFormFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteApplication, saveApplication } from "@/lib/actions";
import { applicationStatusText, formatDateTime } from "@/lib/format";
import { getApplications, getReferenceData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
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

  return (
    <>
      <PageHeader title="入社申请审核" description="支持申请提交、审核通过、审核拒绝；通过后自动写入社团成员表。">
        <FormDialog title="新增申请" triggerLabel="新增申请" action={saveApplication} icon={<Plus className="h-4 w-4" />}>
          <ApplicationFormFields students={refs.students} clubs={refs.clubs} />
        </FormDialog>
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
                <th className="px-3 py-3 text-right font-medium">操作</th>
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
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-2">
                      <FormDialog title="审核申请" triggerLabel="审核" action={saveApplication} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                        <ApplicationFormFields application={application} students={refs.students} clubs={refs.clubs} />
                      </FormDialog>
                      <DeleteButton id={application.id} action={deleteApplication} />
                    </div>
                  </td>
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
