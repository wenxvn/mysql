import { Pencil, Plus } from "lucide-react";
import { MembershipFormFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteMembership, saveMembership } from "@/lib/actions";
import { formatDate, memberRoleText, membershipStatusText } from "@/lib/format";
import { getMemberships, getReferenceData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const result = await safeDb(() => Promise.all([getMemberships(params), getReferenceData()]));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="社团成员管理" description="维护学生与社团之间的成员关系。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const [data, refs] = result.data;

  return (
    <>
      <PageHeader title="社团成员管理" description="记录成员所属社团、成员角色、加入日期和在社状态。">
        <FormDialog title="新增成员" triggerLabel="新增成员" action={saveMembership} icon={<Plus className="h-4 w-4" />}>
          <MembershipFormFields students={refs.students} clubs={refs.clubs} />
        </FormDialog>
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="在社成员" value={data.activeCount} detail="状态为在社" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按学生、学号或社团搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">学生</th>
                <th className="px-3 py-3 font-medium">学号</th>
                <th className="px-3 py-3 font-medium">社团</th>
                <th className="px-3 py-3 font-medium">角色</th>
                <th className="px-3 py-3 font-medium">加入日期</th>
                <th className="px-3 py-3 font-medium">状态</th>
                <th className="px-3 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((membership) => (
                <tr key={membership.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{membership.student.name}</td>
                  <td className="px-3 py-3 tabular-nums text-[#555]">{membership.student.studentNo}</td>
                  <td className="px-3 py-3 text-[#555]">{membership.club.name}</td>
                  <td className="px-3 py-3">{memberRoleText[membership.role]}</td>
                  <td className="px-3 py-3 text-[#555]">{formatDate(membership.joinedAt)}</td>
                  <td className="px-3 py-3">
                    <Badge tone={membership.status === "ACTIVE" ? "dark" : "neutral"}>{membershipStatusText[membership.status]}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-2">
                      <FormDialog title="编辑成员" triggerLabel="编辑" action={saveMembership} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                        <MembershipFormFields membership={membership} students={refs.students} clubs={refs.clubs} />
                      </FormDialog>
                      <DeleteButton id={membership.id} action={deleteMembership} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/members" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
