import { Pencil, Plus } from "lucide-react";
import { AnnouncementFormFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, ExportButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/actions";
import { requireCanView } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { canManage } from "@/lib/permissions";
import { getAnnouncements, getReferenceData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCanView("announcements");
  const canCreate = canManage(user, "announcement", "create");
  const canUpdate = canManage(user, "announcement", "update");
  const canDelete = canManage(user, "announcement", "delete");
  const hasRowActions = canUpdate || canDelete;
  const params = await searchParams;
  const result = await safeDb(() => Promise.all([getAnnouncements(params), getReferenceData()]));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="公告管理" description="维护全校或单个社团的公告内容。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const [data, refs] = result.data;

  return (
    <>
      <PageHeader title="公告管理" description="支持公告发布、置顶、编辑、删除和范围查询。">
        <ExportButton resource="announcements" q={data.q} />
        {canCreate ? (
          <FormDialog title="新增公告" triggerLabel="新增公告" action={saveAnnouncement} icon={<Plus className="h-4 w-4" />}>
            <AnnouncementFormFields clubs={refs.clubs} />
          </FormDialog>
        ) : null}
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="置顶公告" value={data.pinnedCount} detail="优先展示公告" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按标题、内容、发布人或社团搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">标题</th>
                <th className="px-3 py-3 font-medium">范围</th>
                <th className="px-3 py-3 font-medium">发布人</th>
                <th className="px-3 py-3 font-medium">发布时间</th>
                <th className="px-3 py-3 font-medium">置顶</th>
                {hasRowActions ? <th className="px-3 py-3 text-right font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {data.items.map((announcement) => (
                <tr key={announcement.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{announcement.title}</td>
                  <td className="px-3 py-3 text-[#555]">{announcement.club?.name ?? "全校社团"}</td>
                  <td className="px-3 py-3 text-[#555]">{announcement.createdBy}</td>
                  <td className="px-3 py-3 text-[#555]">{formatDateTime(announcement.publishedAt)}</td>
                  <td className="px-3 py-3">{announcement.pinned ? <Badge tone="accent">置顶</Badge> : <Badge>普通</Badge>}</td>
                  {hasRowActions ? (
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        {canUpdate ? (
                          <FormDialog title="编辑公告" triggerLabel="编辑" action={saveAnnouncement} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <AnnouncementFormFields announcement={announcement} clubs={refs.clubs} />
                          </FormDialog>
                        ) : null}
                        {canDelete ? <DeleteButton id={announcement.id} action={deleteAnnouncement} /> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/announcements" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
