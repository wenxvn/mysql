import { Pencil, Plus } from "lucide-react";
import { ActivityFormFields, DisabledCreateButton } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, ExportButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteActivity, saveActivity } from "@/lib/actions";
import { requireCanView } from "@/lib/auth";
import { activityStatusText, formatDateTime } from "@/lib/format";
import { canManage } from "@/lib/permissions";
import { getActivities, getReferenceData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function ActivitiesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCanView("activities");
  const canCreate = canManage(user, "activity", "create");
  const canUpdate = canManage(user, "activity", "update");
  const canDelete = canManage(user, "activity", "delete");
  const hasRowActions = canUpdate || canDelete;
  const params = await searchParams;
  const result = await safeDb(() => Promise.all([getActivities(params), getReferenceData()]));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="社团活动管理" description="发布和维护社团活动。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const [data, refs] = result.data;
  const createBlockedReason = refs.clubs.length === 0 ? "请先新增社团后再新增活动。" : null;

  return (
    <>
      <PageHeader title="社团活动管理" description="支持活动发布、容量设置、时间地点维护和活动状态管理。">
        <ExportButton resource="activities" q={data.q} />
        {canCreate && createBlockedReason ? (
          <DisabledCreateButton label="新增活动" reason={createBlockedReason} icon={<Plus className="h-4 w-4" />} />
        ) : canCreate ? (
          <FormDialog title="新增活动" triggerLabel="新增活动" action={saveActivity} icon={<Plus className="h-4 w-4" />}>
            <ActivityFormFields clubs={refs.clubs} />
          </FormDialog>
        ) : null}
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="已发布活动" value={data.publishedCount} detail="状态为已发布" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按活动、地点、社团搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">活动名称</th>
                <th className="px-3 py-3 font-medium">社团</th>
                <th className="px-3 py-3 font-medium">地点</th>
                <th className="px-3 py-3 font-medium">开始时间</th>
                <th className="px-3 py-3 font-medium">容量</th>
                <th className="px-3 py-3 font-medium">报名</th>
                <th className="px-3 py-3 font-medium">状态</th>
                {hasRowActions ? <th className="px-3 py-3 text-right font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {data.items.map((activity) => (
                <tr key={activity.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{activity.title}</td>
                  <td className="px-3 py-3 text-[#555]">{activity.club.name}</td>
                  <td className="px-3 py-3 text-[#555]">{activity.location}</td>
                  <td className="px-3 py-3 text-[#555]">{formatDateTime(activity.startTime)}</td>
                  <td className="px-3 py-3 tabular-nums">{activity.capacity}</td>
                  <td className="px-3 py-3 tabular-nums">{activity._count.registrations}</td>
                  <td className="px-3 py-3">
                    <Badge tone={activity.status === "PUBLISHED" ? "dark" : activity.status === "DRAFT" ? "accent" : "neutral"}>
                      {activityStatusText[activity.status]}
                    </Badge>
                  </td>
                  {hasRowActions ? (
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        {canUpdate ? (
                          <FormDialog title="编辑活动" triggerLabel="编辑" action={saveActivity} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <ActivityFormFields activity={activity} clubs={refs.clubs} />
                          </FormDialog>
                        ) : null}
                        {canDelete ? <DeleteButton id={activity.id} action={deleteActivity} /> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/activities" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
