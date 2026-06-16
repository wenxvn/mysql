import { Pencil, Plus } from "lucide-react";
import { DisabledCreateButton, FundFormFields, FundReviewFields } from "@/components/entity-forms";
import { Badge, DatabaseNotice, DeleteButton, ExportButton, FormDialog, PageHeader, Pagination, SearchBox, StatCard, TableShell } from "@/components/ui";
import { deleteFund, reviewFund, saveFund } from "@/lib/actions";
import { requireCanView } from "@/lib/auth";
import { formatDate, formatMoney, fundStatusText, fundTypeText } from "@/lib/format";
import { canManage } from "@/lib/permissions";
import { getFunds, getReferenceData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; page?: string | string[] }>;

export const dynamic = "force-dynamic";

export default async function FundsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCanView("funds");
  const canCreate = canManage(user, "fund", "create");
  const canUpdate = canManage(user, "fund", "update");
  const canReview = canManage(user, "fund", "review");
  const canDelete = canManage(user, "fund", "delete");
  const hasRowActions = canUpdate || canReview || canDelete;
  const params = await searchParams;
  const result = await safeDb(() => Promise.all([getFunds(params), getReferenceData()]));

  if (!result.ok) {
    return (
      <>
        <PageHeader title="经费管理" description="维护社团经费收入、支出和审核状态。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const [data, refs] = result.data;
  const createBlockedReason = refs.clubs.length === 0 ? "请先新增社团后再新增经费记录。" : null;

  return (
    <>
      <PageHeader title="经费管理" description="支持经费收入、支出、审核和余额统计，审核通过后计入报表。">
        <ExportButton resource="funds" q={data.q} />
        {canCreate && createBlockedReason ? (
          <DisabledCreateButton label="新增记录" reason={createBlockedReason} icon={<Plus className="h-4 w-4" />} />
        ) : canCreate ? (
          <FormDialog title="新增经费记录" triggerLabel="新增记录" action={saveFund} icon={<Plus className="h-4 w-4" />}>
            <FundFormFields clubs={refs.clubs} />
          </FormDialog>
        ) : null}
      </PageHeader>
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="查询结果" value={data.total} detail="当前条件匹配记录" />
          <StatCard label="待审核" value={data.pendingCount} detail="经费记录待确认" />
          <StatCard label="审核通过收入" value={formatMoney(data.approvedIncome)} detail="收入记录合计" />
          <StatCard label="审核通过支出" value={formatMoney(data.approvedExpense)} detail="支出记录合计" />
        </div>
        <div className="rounded-[4px] border border-[#D9D9DF] bg-white p-4">
          <SearchBox q={data.q} placeholder="按社团、类别、说明或审核人搜索" />
        </div>
        <TableShell>
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-[#F7F7F8]">
              <tr className="border-b border-[#D9D9DF]">
                <th className="px-3 py-3 font-medium">社团</th>
                <th className="px-3 py-3 font-medium">类型</th>
                <th className="px-3 py-3 font-medium">金额</th>
                <th className="px-3 py-3 font-medium">类别</th>
                <th className="px-3 py-3 font-medium">发生日期</th>
                <th className="px-3 py-3 font-medium">状态</th>
                <th className="px-3 py-3 font-medium">审核人</th>
                {hasRowActions ? <th className="px-3 py-3 text-right font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {data.items.map((fund) => (
                <tr key={fund.id} className="border-b border-[#EFEFF2] last:border-0">
                  <td className="px-3 py-3 font-medium">{fund.club.name}</td>
                  <td className="px-3 py-3">{fundTypeText[fund.type]}</td>
                  <td className="px-3 py-3 tabular-nums">{formatMoney(fund.amount)}</td>
                  <td className="px-3 py-3 text-[#555]">{fund.category}</td>
                  <td className="px-3 py-3 text-[#555]">{formatDate(fund.occurredAt)}</td>
                  <td className="px-3 py-3">
                    <Badge tone={fund.status === "PENDING" ? "accent" : fund.status === "APPROVED" ? "dark" : "neutral"}>
                      {fundStatusText[fund.status]}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-[#555]">{fund.approvedBy ?? "-"}</td>
                  {hasRowActions ? (
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        {canUpdate ? (
                          <FormDialog title="编辑经费记录" triggerLabel="编辑" action={saveFund} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <FundFormFields fund={fund} clubs={refs.clubs} />
                          </FormDialog>
                        ) : canReview ? (
                          <FormDialog title="审核经费记录" triggerLabel="审核" action={reviewFund} triggerVariant="outline" icon={<Pencil className="h-4 w-4" />}>
                            <FundReviewFields fund={fund} />
                          </FormDialog>
                        ) : null}
                        {canDelete ? <DeleteButton id={fund.id} action={deleteFund} /> : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination basePath="/funds" page={data.page} pageCount={data.pageCount} q={data.q} />
        </TableShell>
      </div>
    </>
  );
}
