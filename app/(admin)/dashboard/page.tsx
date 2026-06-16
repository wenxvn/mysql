import { CalendarDays, ClipboardCheck, School, UserRound, Users, WalletCards } from "lucide-react";
import { DatabaseNotice, DataPanel, PageHeader, StatCard, TableShell, Badge } from "@/components/ui";
import { MemberRankingChart } from "@/components/charts";
import { requireCanView } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";
import { safeDb } from "@/lib/prisma";
import { applicationStatusText, formatDateTime, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireCanView("dashboard");
  const result = await safeDb(getDashboardData);

  if (!result.ok) {
    return (
      <>
        <PageHeader title="数据看板" description="社团管理系统的核心数据概览。" />
        <DatabaseNotice error={result.error} />
      </>
    );
  }

  const data = result.data;

  return (
    <>
      <PageHeader title="数据看板" description="汇总学生、社团、成员、活动、经费和审核事项，便于快速了解当前运营状态。" />
      <div className="grid gap-4 p-4 lg:p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="在读学生" value={data.cards.studentCount} detail="状态为在读的学生记录" icon={<UserRound className="h-4 w-4" />} />
          <StatCard label="正常社团" value={data.cards.clubCount} detail="处于正常状态的社团" icon={<School className="h-4 w-4" />} />
          <StatCard label="在社成员" value={data.cards.memberCount} detail="成员状态为在社" icon={<Users className="h-4 w-4" />} />
          <StatCard label="经费余额" value={formatMoney(data.cards.fundBalance)} detail="审核通过收入 - 支出" icon={<WalletCards className="h-4 w-4" />} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="待审核申请" value={data.cards.pendingApplications} detail="需要管理员处理" icon={<ClipboardCheck className="h-4 w-4" />} />
          <StatCard label="已发布活动" value={data.cards.publishedActivities} detail="可报名或进行中的活动" icon={<CalendarDays className="h-4 w-4" />} />
          <StatCard label="待审核经费" value={data.cards.pendingFunds} detail="收入或支出待确认" icon={<WalletCards className="h-4 w-4" />} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
          <DataPanel title="社团成员人数排行">
            <MemberRankingChart data={data.memberRanking} />
          </DataPanel>

          <DataPanel title="最新入社申请">
            <TableShell>
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-[#F7F7F8]">
                  <tr className="border-b border-[#D9D9DF]">
                    <th className="px-3 py-3 font-medium">学生</th>
                    <th className="px-3 py-3 font-medium">社团</th>
                    <th className="px-3 py-3 font-medium">状态</th>
                    <th className="px-3 py-3 font-medium">提交时间</th>
                  </tr>
                </thead>
                <tbody>
                  {data.latestApplications.map((item) => (
                    <tr key={item.id} className="border-b border-[#EFEFF2] last:border-0">
                      <td className="px-3 py-3">{item.student.name}</td>
                      <td className="px-3 py-3 text-[#555]">{item.club.name}</td>
                      <td className="px-3 py-3">
                        <Badge tone={item.status === "PENDING" ? "accent" : "neutral"}>{applicationStatusText[item.status]}</Badge>
                      </td>
                      <td className="px-3 py-3 text-[#555]">{formatDateTime(item.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableShell>
          </DataPanel>
        </div>

        <DataPanel title="最新公告">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.latestAnnouncements.map((announcement) => (
              <article key={announcement.id} className="min-h-32 rounded-[4px] border border-[#D9D9DF] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium">{announcement.title}</h3>
                  {announcement.pinned ? <Badge tone="accent">置顶</Badge> : null}
                </div>
                <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#555]">{announcement.content}</p>
                <div className="mt-4 text-xs text-[#666]">
                  {announcement.club?.name ?? "全校社团"} · {formatDateTime(announcement.publishedAt)}
                </div>
              </article>
            ))}
          </div>
        </DataPanel>
      </div>
    </>
  );
}
