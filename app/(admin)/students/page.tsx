import { Pencil, Plus } from "lucide-react";
import { StudentFormFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, ExportButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteStudent, saveStudent } from "@/lib/actions";
import { requireCanView } from "@/lib/auth";
import { genderText, studentStatusText } from "@/lib/format";
import { canManage } from "@/lib/permissions";
import { getStudents } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function StudentsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCanView("students");
  const canCreate = canManage(user, "student", "create");
  const canUpdate = canManage(user, "student", "update");
  const canDelete = canManage(user, "student", "delete");
  const hasRowActions = canUpdate || canDelete;
  const params = await searchParams;
  const result = await safeDb(() => getStudents(params));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="学生管理" description="维护学生基础信息和学籍状态。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const data = result.data;

  return (
    <>
      <PageHeader title="学生管理" description="支持学生信息新增、编辑、删除、搜索和分页查询。">
        <ExportButton resource="students" q={data.q} />
        {canCreate ? (
          <FormDialog title="新增学生" triggerLabel="新增学生" action={saveStudent} icon={<Plus className="h-4 w-4" />}>
            <StudentFormFields />
          </FormDialog>
        ) : null}
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="在读学生" value={data.activeCount} detail="学生状态为在读" />
          <StatCard label="分页大小" value={data.pageSize} detail="每页显示记录数" />
        </div>
        <div className="flex flex-col gap-3 rounded-[4px] border border-[#D9D9DF] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <SearchBox q={data.q} placeholder="按学号、姓名、专业、手机号搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">学号</th>
                <th className="px-3 py-3 font-medium">姓名</th>
                <th className="px-3 py-3 font-medium">性别</th>
                <th className="px-3 py-3 font-medium">年级</th>
                <th className="px-3 py-3 font-medium">专业</th>
                <th className="px-3 py-3 font-medium">手机号</th>
                <th className="px-3 py-3 font-medium">社团数</th>
                <th className="px-3 py-3 font-medium">状态</th>
                {hasRowActions ? <th className="px-3 py-3 text-right font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {data.items.map((student) => (
                <tr key={student.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 tabular-nums">{student.studentNo}</td>
                  <td className="px-3 py-3 font-medium">{student.name}</td>
                  <td className="px-3 py-3 text-[#555]">{genderText[student.gender]}</td>
                  <td className="px-3 py-3 text-[#555]">{student.grade}</td>
                  <td className="px-3 py-3 text-[#555]">{student.major}</td>
                  <td className="px-3 py-3 text-[#555]">{student.phone ?? "-"}</td>
                  <td className="px-3 py-3 tabular-nums">{student._count.memberships}</td>
                  <td className="px-3 py-3">
                    <Badge tone={student.status === "ACTIVE" ? "dark" : "neutral"}>{studentStatusText[student.status]}</Badge>
                  </td>
                  {hasRowActions ? (
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        {canUpdate ? (
                          <FormDialog title="编辑学生" triggerLabel="编辑" action={saveStudent} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <StudentFormFields student={student} />
                          </FormDialog>
                        ) : null}
                        {canDelete ? <DeleteButton id={student.id} action={deleteStudent} /> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/students" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
