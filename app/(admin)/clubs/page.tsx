import { Pencil, Plus } from "lucide-react";
import { ClubFormFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteClub, saveClub } from "@/lib/actions";
import { clubStatusText, formatDate } from "@/lib/format";
import { getClubs } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function ClubsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const result = await safeDb(() => getClubs(params));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="社团管理" description="维护社团基础信息、类别、指导老师和运行状态。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const data = result.data;

  return (
    <>
      <PageHeader title="社团管理" description="支持社团信息增删改查，并展示成员、活动和申请数量。">
        <FormDialog title="新增社团" triggerLabel="新增社团" action={saveClub} icon={<Plus className="h-4 w-4" />}>
          <ClubFormFields />
        </FormDialog>
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="正常社团" value={data.activeCount} detail="可正常开展活动" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按社团名称、类别、指导老师搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">社团名称</th>
                <th className="px-3 py-3 font-medium">类别</th>
                <th className="px-3 py-3 font-medium">指导老师</th>
                <th className="px-3 py-3 font-medium">成立日期</th>
                <th className="px-3 py-3 font-medium">成员</th>
                <th className="px-3 py-3 font-medium">活动</th>
                <th className="px-3 py-3 font-medium">申请</th>
                <th className="px-3 py-3 font-medium">状态</th>
                <th className="px-3 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((club) => (
                <tr key={club.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{club.name}</td>
                  <td className="px-3 py-3 text-[#555]">{club.category}</td>
                  <td className="px-3 py-3 text-[#555]">{club.adviser}</td>
                  <td className="px-3 py-3 text-[#555]">{formatDate(club.foundedAt)}</td>
                  <td className="px-3 py-3 tabular-nums">{club._count.memberships}</td>
                  <td className="px-3 py-3 tabular-nums">{club._count.activities}</td>
                  <td className="px-3 py-3 tabular-nums">{club._count.applications}</td>
                  <td className="px-3 py-3">
                    <Badge tone={club.status === "ACTIVE" ? "dark" : "neutral"}>{clubStatusText[club.status]}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-2">
                      <FormDialog title="编辑社团" triggerLabel="编辑" action={saveClub} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                        <ClubFormFields club={club} />
                      </FormDialog>
                      <DeleteButton id={club.id} action={deleteClub} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/clubs" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
