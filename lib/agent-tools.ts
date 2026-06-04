import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";

export type AgentPayload = {
  tool: string;
  title: string;
  metrics: { label: string; value: string | number }[];
  rows: Record<string, string | number>[];
  narrative: string;
};

function payload(input: AgentPayload): AgentPayload {
  return input;
}

function monthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}

export async function getAssistantGuide(): Promise<AgentPayload> {
  return payload({
    tool: "getAssistantGuide",
    title: "智能助手使用说明",
    metrics: [
      { label: "安全工具", value: 10 },
      { label: "SQL 执行", value: "不开放" },
      { label: "回答方式", value: "流式输出" },
    ],
    rows: [
      { 可问问题: "查询成员人数最多的社团", 说明: "返回社团成员排行和规模判断" },
      { 可问问题: "统计本月活动报名情况", 说明: "返回活动报名数、报名率和审核状态" },
      { 可问问题: "查看待审核事项", 说明: "汇总入社申请、报名、经费待办" },
      { 可问问题: "分析社团经费使用情况", 说明: "返回收入、支出、余额和支出占比" },
      { 可问问题: "生成社团运营总结", 说明: "生成适合写入报告的文字总结" },
    ],
    narrative:
      "你好，我可以帮你查询社团数据、统计活动报名、分析经费、生成运营总结和给出管理建议。为了安全，我只调用固定工具函数获取数据上下文，不会执行任意 SQL，最终回答由 MiMo API 生成。",
  });
}

export async function getDashboardOverview(): Promise<AgentPayload> {
  const [students, clubs, members, activities, registrations, pendingApplications, pendingRegistrations, pendingFunds] =
    await Promise.all([
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.club.count({ where: { status: "ACTIVE" } }),
      prisma.membership.count({ where: { status: "ACTIVE" } }),
      prisma.activity.count(),
      prisma.registration.count(),
      prisma.application.count({ where: { status: "PENDING" } }),
      prisma.registration.count({ where: { status: "PENDING" } }),
      prisma.fundTransaction.count({ where: { status: "PENDING" } }),
    ]);

  return payload({
    tool: "getDashboardOverview",
    title: "系统运营概览",
    metrics: [
      { label: "在读学生", value: students },
      { label: "正常社团", value: clubs },
      { label: "在社成员", value: members },
      { label: "活动数量", value: activities },
      { label: "报名记录", value: registrations },
      { label: "待审核事项", value: pendingApplications + pendingRegistrations + pendingFunds },
    ],
    rows: [
      { 模块: "入社申请", 当前待办: pendingApplications, 建议: "优先处理提交时间较早的申请" },
      { 模块: "活动报名", 当前待办: pendingRegistrations, 建议: "活动开始前完成确认" },
      { 模块: "经费审核", 当前待办: pendingFunds, 建议: "核对票据和活动关联" },
    ],
    narrative: `当前系统覆盖 ${clubs} 个正常社团、${members} 条在社成员记录和 ${activities} 场活动。管理重点是处理 ${pendingApplications + pendingRegistrations + pendingFunds} 条待审核事项。`,
  });
}

export async function getClubMemberRanking(): Promise<AgentPayload> {
  const [groups, clubs] = await Promise.all([
    prisma.membership.groupBy({
      by: ["clubId"],
      where: { status: "ACTIVE" },
      _count: { _all: true },
      orderBy: { _count: { clubId: "desc" } },
      take: 10,
    }),
    prisma.club.findMany({ select: { id: true, name: true, category: true, adviser: true } }),
  ]);

  const clubMap = new Map(clubs.map((club) => [club.id, club]));
  const rows = groups.map((group, index) => ({
    排名: index + 1,
    社团: clubMap.get(group.clubId)?.name ?? "未知社团",
    类别: clubMap.get(group.clubId)?.category ?? "-",
    指导老师: clubMap.get(group.clubId)?.adviser ?? "-",
    成员数: group._count._all,
  }));

  const top = rows[0];
  return payload({
    tool: "getClubMemberRanking",
    title: "社团成员人数排行",
    metrics: [
      { label: "纳入排行社团", value: rows.length },
      { label: "最高成员数", value: top?.成员数 ?? 0 },
      { label: "成员总数", value: rows.reduce((sum, row) => sum + Number(row.成员数), 0) },
    ],
    rows,
    narrative: top ? `当前成员人数最多的是${top.社团}，在社成员 ${top.成员数} 人。` : "当前还没有成员记录。",
  });
}

export async function getClubActivityStats(): Promise<AgentPayload> {
  const clubs = await prisma.club.findMany({
    include: {
      activities: { include: { _count: { select: { registrations: true } } } },
      _count: { select: { activities: true } },
    },
    orderBy: { name: "asc" },
  });

  const rows = clubs.map((club) => ({
    社团: club.name,
    类别: club.category,
    活动数: club._count.activities,
    已发布: club.activities.filter((activity) => activity.status === "PUBLISHED").length,
    已结束: club.activities.filter((activity) => activity.status === "FINISHED").length,
    报名合计: club.activities.reduce((sum, activity) => sum + activity._count.registrations, 0),
  }));

  return payload({
    tool: "getClubActivityStats",
    title: "社团活动发布统计",
    metrics: [
      { label: "社团总数", value: clubs.length },
      { label: "活动总数", value: rows.reduce((sum, row) => sum + Number(row.活动数), 0) },
      { label: "报名合计", value: rows.reduce((sum, row) => sum + Number(row.报名合计), 0) },
    ],
    rows,
    narrative: "活动统计已按社团汇总，可用于观察哪些社团近期运营更活跃。",
  });
}

export async function getActivityRegistrationStats(): Promise<AgentPayload> {
  const { start, end } = monthRange();
  const activities = await prisma.activity.findMany({
    include: {
      club: true,
      registrations: { where: { registeredAt: { gte: start, lt: end } } },
      _count: { select: { registrations: true } },
    },
    orderBy: { startTime: "desc" },
    take: 12,
  });

  const rows = activities.map((activity) => {
    const approved = activity.registrations.filter((item) => item.status === "APPROVED").length;
    const pending = activity.registrations.filter((item) => item.status === "PENDING").length;
    return {
      活动: activity.title,
      社团: activity.club.name,
      容量: activity.capacity,
      本月报名: activity.registrations.length,
      已确认: approved,
      待确认: pending,
      总报名率: `${Math.round((activity._count.registrations / Math.max(activity.capacity, 1)) * 100)}%`,
    };
  });

  return payload({
    tool: "getActivityRegistrationStats",
    title: "活动报名情况",
    metrics: [
      { label: "活动数量", value: rows.length },
      { label: "本月报名", value: rows.reduce((sum, row) => sum + Number(row.本月报名), 0) },
      { label: "待确认报名", value: rows.reduce((sum, row) => sum + Number(row.待确认), 0) },
    ],
    rows,
    narrative: "报名率较高的活动可以优先安排场地和审核，待确认报名较多的活动需要在开始前完成确认。",
  });
}

export async function getPendingApplications(): Promise<AgentPayload> {
  const applications = await prisma.application.findMany({
    where: { status: "PENDING" },
    include: { student: true, club: true },
    orderBy: { createdAt: "asc" },
    take: 12,
  });

  const rows = applications.map((application) => ({
    学号: application.student.studentNo,
    学生: application.student.name,
    社团: application.club.name,
    申请理由: application.reason,
  }));

  return payload({
    tool: "getPendingApplications",
    title: "待审核入社申请",
    metrics: [{ label: "待审核数量", value: rows.length }],
    rows,
    narrative: rows.length > 0 ? `当前共有 ${rows.length} 条入社申请需要审核。` : "当前没有待审核入社申请。",
  });
}

export async function getClubFundBalance(): Promise<AgentPayload> {
  const [groups, clubs, pending] = await Promise.all([
    prisma.fundTransaction.groupBy({
      by: ["clubId", "type"],
      where: { status: "APPROVED" },
      _sum: { amount: true },
    }),
    prisma.club.findMany({ select: { id: true, name: true, category: true } }),
    prisma.fundTransaction.count({ where: { status: "PENDING" } }),
  ]);

  const fundMap = new Map<number, { income: number; expense: number }>();
  for (const group of groups) {
    const current = fundMap.get(group.clubId) ?? { income: 0, expense: 0 };
    if (group.type === "INCOME") current.income += Number(group._sum.amount ?? 0);
    if (group.type === "EXPENSE") current.expense += Number(group._sum.amount ?? 0);
    fundMap.set(group.clubId, current);
  }

  const rows = clubs.map((club) => {
    const fund = fundMap.get(club.id) ?? { income: 0, expense: 0 };
    const balance = fund.income - fund.expense;
    const useRate = fund.income > 0 ? Math.round((fund.expense / fund.income) * 100) : 0;
    return {
      社团: club.name,
      类别: club.category,
      收入: formatMoney(fund.income),
      支出: formatMoney(fund.expense),
      余额: formatMoney(balance),
      使用率: `${useRate}%`,
    };
  });

  const totalIncome = Array.from(fundMap.values()).reduce((sum, fund) => sum + fund.income, 0);
  const totalExpense = Array.from(fundMap.values()).reduce((sum, fund) => sum + fund.expense, 0);

  return payload({
    tool: "getClubFundBalance",
    title: "社团经费余额",
    metrics: [
      { label: "审核通过收入", value: formatMoney(totalIncome) },
      { label: "审核通过支出", value: formatMoney(totalExpense) },
      { label: "总余额", value: formatMoney(totalIncome - totalExpense) },
      { label: "待审核经费", value: pending },
    ],
    rows,
    narrative: "经费余额只统计审核通过的收入和支出，待审核记录不会计入可用余额。",
  });
}

export async function recommendClubsForStudent(message: string): Promise<AgentPayload> {
  const studentNo = message.match(/\d{10}/)?.[0];
  const student = studentNo ? await prisma.student.findUnique({ where: { studentNo } }) : null;
  const clubs = await prisma.club.findMany({
    where: { status: "ACTIVE" },
    include: { _count: { select: { memberships: true, activities: true } } },
  });

  const major = student?.major ?? message;
  const rows = clubs
    .map((club) => {
      let score = club._count.activities * 2 + club._count.memberships;
      if (/计算机|软件|数据|人工智能|网络|信息安全/.test(major) && club.category === "学术科技") score += 18;
      if (/媒体|摄影|设计|艺术|音乐/.test(major) && club.category === "文化艺术") score += 18;
      if (/公益|实践|志愿|公共/.test(major) && club.category === "公益实践") score += 18;
      if (/体育|篮球|羽毛球|运动/.test(major) && club.category === "体育竞技") score += 18;
      if (/英语|语言|表达|演讲/.test(major) && club.category === "语言表达") score += 18;
      return {
        社团: club.name,
        类别: club.category,
        成员数: club._count.memberships,
        活动数: club._count.activities,
        推荐分: score,
      };
    })
    .sort((a, b) => Number(b.推荐分) - Number(a.推荐分))
    .slice(0, 5);

  return payload({
    tool: "recommendClubsForStudent",
    title: "社团推荐",
    metrics: [
      { label: "推荐社团", value: rows.length },
      { label: "匹配依据", value: student ? `${student.name} / ${student.major}` : "输入内容关键词" },
    ],
    rows,
    narrative: student
      ? `根据 ${student.name} 的专业方向，优先推荐与专业能力和近期活动活跃度匹配的社团。`
      : "根据输入内容中的兴趣关键词和社团活跃度进行推荐。",
  });
}

export async function getClubHealthAnalysis(): Promise<AgentPayload> {
  const clubs = await prisma.club.findMany({
    include: {
      _count: { select: { memberships: true, activities: true, applications: true } },
      fundTransactions: true,
    },
  });

  const rows = clubs.map((club) => {
    const approvedIncome = club.fundTransactions
      .filter((fund) => fund.status === "APPROVED" && fund.type === "INCOME")
      .reduce((sum, fund) => sum + Number(fund.amount), 0);
    const approvedExpense = club.fundTransactions
      .filter((fund) => fund.status === "APPROVED" && fund.type === "EXPENSE")
      .reduce((sum, fund) => sum + Number(fund.amount), 0);
    const score = club._count.memberships * 2 + club._count.activities * 8 + club._count.applications * 3 - (club.status === "PAUSED" ? 15 : 0);
    return {
      社团: club.name,
      成员: club._count.memberships,
      活动: club._count.activities,
      申请: club._count.applications,
      经费余额: formatMoney(approvedIncome - approvedExpense),
      健康分: score,
      判断: score >= 55 ? "活跃" : score >= 35 ? "稳定" : "需关注",
    };
  });

  return payload({
    tool: "getClubHealthAnalysis",
    title: "社团健康度分析",
    metrics: [
      { label: "纳入社团", value: rows.length },
      { label: "活跃社团", value: rows.filter((row) => row.判断 === "活跃").length },
      { label: "需关注社团", value: rows.filter((row) => row.判断 === "需关注").length },
    ],
    rows: rows.sort((a, b) => Number(b.健康分) - Number(a.健康分)),
    narrative: "健康分综合成员规模、活动数量、申请热度和社团状态，适合用于社团年度评估。",
  });
}

export async function getRiskAlerts(): Promise<AgentPayload> {
  const [pendingApplications, pendingRegistrations, pendingFunds, lowActivityClubs] = await Promise.all([
    prisma.application.count({ where: { status: "PENDING" } }),
    prisma.registration.count({ where: { status: "PENDING" } }),
    prisma.fundTransaction.count({ where: { status: "PENDING" } }),
    prisma.club.findMany({
      include: { _count: { select: { activities: true, memberships: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const rows = [
    { 风险项: "待审核入社申请", 数量: pendingApplications, 建议: "按提交时间优先审核，避免申请积压" },
    { 风险项: "待确认活动报名", 数量: pendingRegistrations, 建议: "活动开始前完成确认和名单导出" },
    { 风险项: "待审核经费记录", 数量: pendingFunds, 建议: "核对票据、活动关联和预算余额" },
    ...lowActivityClubs
      .filter((club) => club._count.activities <= 1 || club._count.memberships <= 6)
      .slice(0, 5)
      .map((club) => ({
        风险项: `${club.name}运营活跃度`,
        数量: club._count.activities,
        建议: "安排一次公开活动或招新宣传，提高社团可见度",
      })),
  ];

  return payload({
    tool: "getRiskAlerts",
    title: "社团管理风险预警",
    metrics: [
      { label: "待办总数", value: pendingApplications + pendingRegistrations + pendingFunds },
      { label: "低活跃提示", value: rows.length - 3 },
    ],
    rows,
    narrative: "预警结果根据审核积压、报名确认和社团活跃度生成，适合管理员每天进入系统后快速查看。",
  });
}

export async function getUpcomingActivities(): Promise<AgentPayload> {
  const activities = await prisma.activity.findMany({
    where: { status: "PUBLISHED" },
    include: { club: true, _count: { select: { registrations: true } } },
    orderBy: { startTime: "asc" },
    take: 10,
  });

  const rows = activities.map((activity) => ({
    活动: activity.title,
    社团: activity.club.name,
    地点: activity.location,
    时间: new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(activity.startTime),
    报名: activity._count.registrations,
    容量: activity.capacity,
  }));

  return payload({
    tool: "getUpcomingActivities",
    title: "近期活动安排",
    metrics: [
      { label: "已发布活动", value: rows.length },
      { label: "预计参与", value: rows.reduce((sum, row) => sum + Number(row.报名), 0) },
    ],
    rows,
    narrative: "近期活动可按时间顺序安排场地、物料和报名审核，报名接近容量的活动应提前确认名单。",
  });
}

export async function generateClubSummary(): Promise<AgentPayload> {
  const overview = await getDashboardOverview();
  return payload({
    ...overview,
    tool: "generateClubSummary",
    title: "社团运营总结",
    narrative: `${overview.narrative} 从成员、活动、报名和经费四个方面看，系统已经具备完整的社团管理闭环。后续可重点关注待审核事项、低活跃社团和活动报名率。`,
  });
}

export async function resolveAgentTool(message: string) {
  const text = message.trim();
  if (/^(你好|您好|hi|hello|嗨|哈喽|在吗|你好呀)[!！。.\s]*$/i.test(text)) return getAssistantGuide();
  if (/帮助|能做什么|你会什么|怎么用|说明/.test(text)) return getAssistantGuide();
  if (/概览|看板|整体|总览/.test(text)) return getDashboardOverview();
  if (/风险|预警|异常|待办|积压/.test(text)) return getRiskAlerts();
  if (/健康|活跃|运营质量|评估/.test(text)) return getClubHealthAnalysis();
  if (/近期|即将|日程|安排|下周/.test(text)) return getUpcomingActivities();
  if (/成员|人数|排行|最多|规模/.test(text)) return getClubMemberRanking();
  if (/报名|活动报名|参加/.test(text)) return getActivityRegistrationStats();
  if (/待审核|申请|审核/.test(text)) return getPendingApplications();
  if (/经费|余额|收入|支出|预算/.test(text)) return getClubFundBalance();
  if (/推荐|适合|加入|招新|纳新/.test(text)) return recommendClubsForStudent(text);
  if (/总结|报告|运营/.test(text)) return generateClubSummary();
  if (/活动|发布|举办/.test(text)) return getClubActivityStats();
  return getAssistantGuide();
}
