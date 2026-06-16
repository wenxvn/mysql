import { ClubStatsChart, StatusPieChart } from "@/components/charts";
import { Badge, DatabaseNotice, DataPanel, PageHeader, StatCard, TableShell } from "@/components/ui";
import { requireCanView } from "@/lib/auth";
import { activityStatusText, formatMoney } from "@/lib/format";
import { getReportsData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  await requireCanView("reports");
  const result = await safeDb(getReportsData);

  if (!result.ok) {
    return (
      <>
        <PageHeader title="统计分析" description="按社团、活动、报名和经费生成统计图表。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const data = result.data;
  const totalMembers = data.clubStats.reduce((sum, item) => sum + item.members, 0);
  const totalActivities = data.clubStats.reduce((sum, item) => sum + item.activities, 0);
  const totalRegistrations = data.registrationStats.reduce((sum, item) => sum + item.count, 0);
  const totalBalance = data.clubStats.reduce((sum, item) => sum + item.balance, 0);
  const statusData = data.statusStats.map((item) => ({
    status: activityStatusText[item.status],
    count: item.count,
  }));

  return (
    <>
      <PageHeader title="统计分析" description="用图表展示社团成员规模、活动活跃度、报名情况和经费余额。" />
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="社团成员合计" value={totalMembers} detail="所有正常成员记录" />
          <StatCard label="活动合计" value={totalActivities} detail="系统登记活动数" />
          <StatCard label="报名合计" value={totalRegistrations} detail="活动报名记录数" />
          <StatCard label="经费总余额" value={formatMoney(totalBalance)} detail="审核通过经费余额" />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
          <DataPanel title="社团成员与活动对比">
            <ClubStatsChart data={data.clubStats} />
          </DataPanel>
          <DataPanel title="活动状态分布">
            <StatusPieChart data={statusData} />
            <div className="grid gap-2">
              {statusData.map((item) => (
                <div key={item.status} className="flex items-center justify-between border-t border-[#EFEFF2] pt-2 text-sm">
                  <span>{item.status}</span>
                  <span className="tabular-nums">{item.count}</span>
                </div>
              ))}
            </div>
          </DataPanel>
        </div>

        <DataPanel title="社团运营统计表">
          <TableShell>
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-[#F7F7F8]">
                <tr className="border-b border-[#D9D9DF]">
                  <th className="px-3 py-3 font-medium">社团</th>
                  <th className="px-3 py-3 font-medium">类别</th>
                  <th className="px-3 py-3 font-medium">成员</th>
                  <th className="px-3 py-3 font-medium">活动</th>
                  <th className="px-3 py-3 font-medium">申请</th>
                  <th className="px-3 py-3 font-medium">余额</th>
                  <th className="px-3 py-3 font-medium">运营判断</th>
                </tr>
              </thead>
              <tbody>
                {data.clubStats.map((club) => (
                  <tr key={club.name} className="border-b border-[#EFEFF2] last:border-0">
                    <td className="px-3 py-3 font-medium">{club.name}</td>
                    <td className="px-3 py-3 text-[#555]">{club.category}</td>
                    <td className="px-3 py-3 tabular-nums">{club.members}</td>
                    <td className="px-3 py-3 tabular-nums">{club.activities}</td>
                    <td className="px-3 py-3 tabular-nums">{club.applications}</td>
                    <td className="px-3 py-3 tabular-nums">{formatMoney(club.balance)}</td>
                    <td className="px-3 py-3">
                      <Badge tone={club.members >= 4 && club.activities >= 2 ? "dark" : "neutral"}>
                        {club.members >= 4 && club.activities >= 2 ? "活跃" : "需关注"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        </DataPanel>
      </div>
    </>
  );
}
