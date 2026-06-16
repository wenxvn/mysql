import bcrypt from "bcryptjs";
import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const at = (value: string) => new Date(value);

const clubs = [
  ["程序设计协会", "学术科技", "王明", "组织算法训练、编程竞赛、开源项目协作和技术分享。", "2018-09-12", "ACTIVE"],
  ["人工智能协会", "学术科技", "郑予安", "开展机器学习入门、模型应用实践和论文分享活动。", "2021-04-16", "ACTIVE"],
  ["网络安全协会", "学术科技", "梁承", "组织 CTF 训练、攻防演练和安全意识宣传。", "2020-06-18", "ACTIVE"],
  ["摄影社", "文化艺术", "刘岚", "开展校园摄影、后期修图、影像展览和活动拍摄。", "2019-03-20", "ACTIVE"],
  ["音乐社", "文化艺术", "顾清", "组织乐队排练、歌手交流和校园音乐会。", "2017-05-24", "ACTIVE"],
  ["辩论社", "语言表达", "何琳", "开展辩论训练、校内赛、主题沙龙和表达训练。", "2020-11-15", "ACTIVE"],
  ["青年志愿者协会", "公益实践", "孙洁", "负责社区服务、校园志愿活动和公益项目。", "2016-05-08", "ACTIVE"],
  ["创新创业协会", "实践创新", "马骁", "组织商业计划书训练、项目路演和创业经验分享。", "2022-10-09", "ACTIVE"],
  ["篮球社", "体育竞技", "张鹏", "组织日常训练、院系友谊赛和校内联赛。", "2017-10-01", "ACTIVE"],
  ["羽毛球社", "体育竞技", "吴越", "开展羽毛球训练、双打交流和校内积分赛。", "2019-09-28", "ACTIVE"],
  ["书法社", "文化艺术", "秦墨", "开展硬笔、软笔训练和传统文化主题展览。", "2018-12-06", "PAUSED"],
  ["英语角", "语言表达", "周韵", "组织口语训练、英文演讲和跨文化交流活动。", "2021-09-19", "ACTIVE"],
] as const;

const students = [
  ["2400160401", "林书瑶", "FEMALE", "2024级", "计算机科学与技术"],
  ["2400160402", "周启航", "MALE", "2024级", "软件工程"],
  ["2400160403", "宋知微", "FEMALE", "2024级", "人工智能"],
  ["2400160404", "沈亦舟", "MALE", "2024级", "数据科学与大数据技术"],
  ["2400160405", "顾星澜", "FEMALE", "2024级", "数字媒体技术"],
  ["2400160406", "陆景行", "MALE", "2024级", "网络工程"],
  ["2400160407", "叶清禾", "FEMALE", "2024级", "信息管理与信息系统"],
  ["2400160408", "程砚秋", "MALE", "2024级", "电子信息工程"],
  ["2400160414", "韩啸", "MALE", "2024级", "计算机科学与技术"],
  ["2300160301", "赵清越", "FEMALE", "2023级", "数据科学与大数据技术"],
  ["2300160302", "陈思远", "MALE", "2023级", "网络工程"],
  ["2300160303", "孟晚晴", "FEMALE", "2023级", "软件工程"],
  ["2300160304", "许承泽", "MALE", "2023级", "人工智能"],
  ["2300160305", "唐初然", "FEMALE", "2023级", "信息安全"],
  ["2300160306", "贺云川", "MALE", "2023级", "物联网工程"],
  ["2300160307", "苏念安", "FEMALE", "2023级", "英语"],
  ["2300160308", "江临风", "MALE", "2023级", "工商管理"],
  ["2200160201", "许知夏", "FEMALE", "2022级", "数字媒体技术"],
  ["2200160202", "唐亦辰", "MALE", "2022级", "人工智能"],
  ["2200160203", "姜南星", "FEMALE", "2022级", "信息安全"],
  ["2200160204", "梁嘉树", "MALE", "2022级", "软件工程"],
  ["2200160205", "温以宁", "FEMALE", "2022级", "新闻学"],
  ["2200160206", "邵明远", "MALE", "2022级", "体育教育"],
  ["2200160207", "白若溪", "FEMALE", "2022级", "视觉传达设计"],
  ["2100160101", "秦嘉言", "MALE", "2021级", "计算机科学与技术"],
  ["2100160102", "顾南栀", "FEMALE", "2021级", "英语"],
  ["2100160103", "谢云帆", "MALE", "2021级", "工商管理"],
  ["2100160104", "乔安然", "FEMALE", "2021级", "公共事业管理"],
  ["2100160105", "罗修远", "MALE", "2021级", "电子信息工程"],
  ["2100160106", "夏听雨", "FEMALE", "2021级", "汉语言文学"],
] as const;

const activityTemplates = [
  ["程序设计协会", "算法周赛与题解复盘", "实验楼 A305", "围绕动态规划、图论和模拟题开展训练。", 60, "PUBLISHED", "2026-06-08T19:00:00+08:00"],
  ["程序设计协会", "Web 全栈项目分享", "教学楼 B201", "分享 Next.js、Prisma 和数据库建模实践。", 80, "FINISHED", "2026-05-18T19:00:00+08:00"],
  ["人工智能协会", "机器学习入门工作坊", "实验楼 C402", "讲解分类模型、特征工程和模型评估。", 50, "PUBLISHED", "2026-06-10T18:30:00+08:00"],
  ["人工智能协会", "大模型应用案例分享", "创新楼 201", "分享智能问答、RAG 和 Agent 工具调用案例。", 70, "PUBLISHED", "2026-06-19T19:00:00+08:00"],
  ["网络安全协会", "CTF 新生训练营", "实验楼 B307", "围绕 Web、Crypto、Reverse 基础题开展训练。", 45, "PUBLISHED", "2026-06-13T19:00:00+08:00"],
  ["网络安全协会", "校园安全意识宣讲", "图书馆报告厅", "讲解账号安全、钓鱼邮件识别和隐私保护。", 120, "FINISHED", "2026-05-22T15:00:00+08:00"],
  ["摄影社", "校园夜景拍摄实践", "图书馆广场", "讲解夜景参数设置并进行现场拍摄。", 30, "PUBLISHED", "2026-06-12T19:30:00+08:00"],
  ["摄影社", "毕业季影像记录", "西区草坪", "承担毕业季照片采集与影像展素材整理。", 35, "FINISHED", "2026-05-26T16:00:00+08:00"],
  ["音乐社", "草坪音乐会排练", "大学生活动中心", "开展曲目排练、舞台协作和设备调试。", 40, "PUBLISHED", "2026-06-16T18:00:00+08:00"],
  ["辩论社", "校内辩论邀请赛", "教学楼 D101", "组织主题辩论赛和评委点评。", 64, "PUBLISHED", "2026-06-20T14:00:00+08:00"],
  ["青年志愿者协会", "端午社区服务", "青云社区", "协助社区开展节日慰问和秩序维护。", 40, "PUBLISHED", "2026-06-15T08:30:00+08:00"],
  ["青年志愿者协会", "图书馆志愿导览", "图书馆一层", "协助新生熟悉馆藏、借阅流程和自习区规则。", 36, "FINISHED", "2026-05-12T09:00:00+08:00"],
  ["创新创业协会", "商业计划书训练营", "创新楼 104", "训练市场分析、商业模式和项目路演表达。", 55, "PUBLISHED", "2026-06-22T18:30:00+08:00"],
  ["篮球社", "学院杯赛前训练", "东区篮球场", "开展分组对抗和体能训练。", 24, "FINISHED", "2026-05-25T17:30:00+08:00"],
  ["篮球社", "三人篮球积分赛", "东区篮球场", "组织三人篮球积分赛与裁判培训。", 32, "PUBLISHED", "2026-06-18T17:30:00+08:00"],
  ["羽毛球社", "双打交流赛", "体育馆二层", "组织双打交流、发接发训练和积分排名。", 32, "PUBLISHED", "2026-06-11T18:30:00+08:00"],
  ["英语角", "英文演讲夜", "教学楼 E203", "围绕校园生活主题开展英文演讲和点评。", 48, "PUBLISHED", "2026-06-17T19:00:00+08:00"],
] as const;

async function main() {
  await prisma.announcement.deleteMany();
  await prisma.fundTransaction.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.application.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.club.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();

  const [adminPasswordHash, teacherPasswordHash] = await Promise.all([
    bcrypt.hash("admin123", 10),
    bcrypt.hash("teacher123", 10),
  ]);

  await prisma.user.createMany({
    data: [
      {
        username: "admin",
        passwordHash: adminPasswordHash,
        name: "社团管理老师",
        role: "ADMIN",
      },
      {
        username: "teacher",
        passwordHash: teacherPasswordHash,
        name: "审核演示教师",
        role: "TEACHER",
      },
    ],
  });

  await prisma.student.createMany({
    data: students.map(([studentNo, name, gender, grade, major], index) => ({
      studentNo,
      name,
      gender,
      grade,
      major,
      phone: `1380001${String(index + 1).padStart(4, "0")}`,
      email: `${studentNo}@example.edu`,
      status: "ACTIVE",
    })),
  });

  await prisma.club.createMany({
    data: clubs.map(([name, category, adviser, description, foundedAt, status]) => ({
      name,
      category,
      adviser,
      description,
      foundedAt: at(foundedAt),
      status,
    })),
  });

  const allStudents = await prisma.student.findMany({ orderBy: { studentNo: "asc" } });
  const allClubs = await prisma.club.findMany({ orderBy: { id: "asc" } });
  const studentByNo = Object.fromEntries(allStudents.map((student) => [student.studentNo, student]));
  const clubByName = Object.fromEntries(allClubs.map((club) => [club.name, club]));

  const membershipSet = new Set<string>();
  const memberships: Prisma.MembershipCreateManyInput[] = [];
  for (let clubIndex = 0; clubIndex < allClubs.length; clubIndex += 1) {
    const club = allClubs[clubIndex];
    const targetCount = [14, 12, 11, 9, 8, 10, 13, 7, 11, 8, 5, 6][clubIndex] ?? 6;
    for (let offset = 0; offset < targetCount; offset += 1) {
      const student = allStudents[(clubIndex * 3 + offset) % allStudents.length];
      const key = `${student.id}-${club.id}`;
      if (membershipSet.has(key)) continue;
      membershipSet.add(key);
      memberships.push({
        studentId: student.id,
        clubId: club.id,
        role: offset === 0 ? "PRESIDENT" : offset === 1 ? "VICE_PRESIDENT" : offset < 4 ? "OFFICER" : "MEMBER",
        status: "ACTIVE",
        joinedAt: at(`${2024 + (offset % 2)}-09-${String(8 + (offset % 18)).padStart(2, "0")}`),
      });
    }
  }
  await prisma.membership.createMany({ data: memberships });

  const applications: Prisma.ApplicationCreateManyInput[] = [
    ["2400160414", "程序设计协会", "希望参加算法训练并提升工程实践能力。", "APPROVED", "2025-09-09"],
    ["2400160401", "摄影社", "想学习人像摄影和校园活动拍摄。", "APPROVED", "2025-09-20"],
    ["2300160301", "辩论社", "希望参与公共表达训练。", "PENDING", "2026-05-28"],
    ["2200160201", "青年志愿者协会", "希望参与暑期社区志愿服务。", "PENDING", "2026-05-29"],
    ["2300160302", "篮球社", "想参加学院杯训练。", "REJECTED", "2026-04-10"],
    ["2400160403", "人工智能协会", "希望系统学习机器学习项目实践。", "PENDING", "2026-06-01"],
    ["2400160404", "创新创业协会", "想参加商业计划书训练营。", "PENDING", "2026-06-02"],
    ["2300160305", "网络安全协会", "希望参加 CTF 入门训练。", "APPROVED", "2026-05-21"],
    ["2200160205", "音乐社", "想参与校园音乐会策划。", "PENDING", "2026-06-02"],
    ["2100160102", "英语角", "希望提升英文演讲能力。", "APPROVED", "2026-05-18"],
    ["2400160407", "书法社", "希望学习软笔书法。", "PENDING", "2026-06-03"],
    ["2300160308", "羽毛球社", "想参加双打交流赛。", "APPROVED", "2026-05-26"],
  ].map(([studentNo, clubName, reason, status, createdAt]) => ({
    studentId: studentByNo[studentNo].id,
    clubId: clubByName[clubName].id,
    reason,
    status,
    reviewer: status === "PENDING" ? null : "社团管理老师",
    reviewedAt: status === "PENDING" ? null : at(`${createdAt}T18:00:00+08:00`),
    createdAt: at(`${createdAt}T09:00:00+08:00`),
  })) as Prisma.ApplicationCreateManyInput[];
  await prisma.application.createMany({ data: applications });

  await prisma.activity.createMany({
    data: activityTemplates.map(([clubName, title, location, description, capacity, status, startTime]) => {
      const start = at(startTime);
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      return {
        clubId: clubByName[clubName].id,
        title,
        location,
        description,
        startTime: start,
        endTime: end,
        capacity,
        status,
      };
    }),
  });

  const activities = await prisma.activity.findMany({ include: { club: true }, orderBy: { startTime: "asc" } });
  const registrations: Prisma.RegistrationCreateManyInput[] = [];
  const registrationSet = new Set<string>();
  for (let activityIndex = 0; activityIndex < activities.length; activityIndex += 1) {
    const activity = activities[activityIndex];
    const targetCount = Math.min(activity.capacity, 9 + (activityIndex % 9));
    for (let offset = 0; offset < targetCount; offset += 1) {
      const student = allStudents[(activityIndex * 4 + offset) % allStudents.length];
      const key = `${activity.id}-${student.id}`;
      if (registrationSet.has(key)) continue;
      registrationSet.add(key);
      registrations.push({
        activityId: activity.id,
        studentId: student.id,
        status: offset % 9 === 0 ? "PENDING" : offset % 13 === 0 ? "CANCELLED" : "APPROVED",
        notes: offset % 6 === 0 ? "需要现场签到" : null,
        registeredAt: at(`2026-06-${String(1 + (activityIndex % 3)).padStart(2, "0")}T${String(9 + (offset % 8)).padStart(2, "0")}:00:00+08:00`),
      });
    }
  }
  await prisma.registration.createMany({ data: registrations });

  const funds: Prisma.FundTransactionCreateManyInput[] = [];
  for (const [index, club] of allClubs.entries()) {
    const income = 3200 + index * 450;
    funds.push({
      clubId: club.id,
      type: "INCOME",
      amount: new Prisma.Decimal(income),
      category: "学校拨款",
      description: `${club.category}类社团年度活动经费`,
      status: "APPROVED",
      occurredAt: at("2026-03-01"),
      approvedBy: "社团管理老师",
    });
    funds.push({
      clubId: club.id,
      type: "EXPENSE",
      amount: new Prisma.Decimal(520 + index * 80),
      category: index % 3 === 0 ? "活动物料" : index % 3 === 1 ? "场地器材" : "宣传印刷",
      description: `${club.name}近期活动支出`,
      status: index % 5 === 0 ? "PENDING" : "APPROVED",
      occurredAt: at(`2026-05-${String(10 + index).padStart(2, "0")}`),
      approvedBy: index % 5 === 0 ? null : "社团管理老师",
    });
    if (index % 4 === 0) {
      funds.push({
        clubId: club.id,
        type: "EXPENSE",
        amount: new Prisma.Decimal(380 + index * 40),
        category: "补充申请",
        description: `${club.name}活动补充经费申请`,
        status: "PENDING",
        occurredAt: at(`2026-06-0${(index % 4) + 1}`),
        approvedBy: null,
      });
    }
  }
  await prisma.fundTransaction.createMany({ data: funds });

  await prisma.announcement.createMany({
    data: [
      { clubId: null, title: "六月社团活动备案提醒", content: "各社团须在活动开始前三天完成活动发布与场地备案。", pinned: true, createdBy: "社团管理老师", publishedAt: at("2026-06-01T09:00:00+08:00") },
      { clubId: null, title: "社团招新材料提交通知", content: "请各社团在六月十五日前提交招新海报、干部名单和活动计划。", pinned: true, createdBy: "社团管理老师", publishedAt: at("2026-06-03T10:00:00+08:00") },
      { clubId: clubByName["程序设计协会"].id, title: "算法周赛报名开放", content: "周赛面向全校开放，报名后由协会干部统一审核。", pinned: false, createdBy: "程序设计协会", publishedAt: at("2026-06-02T12:00:00+08:00") },
      { clubId: clubByName["摄影社"].id, title: "校园夜景拍摄实践集合通知", content: "请报名同学携带相机或手机，按时到图书馆广场集合。", pinned: false, createdBy: "摄影社", publishedAt: at("2026-06-02T16:30:00+08:00") },
      { clubId: clubByName["青年志愿者协会"].id, title: "端午社区服务志愿者名单确认", content: "请已报名同学在活动前一天确认交通安排和服务岗位。", pinned: false, createdBy: "青年志愿者协会", publishedAt: at("2026-06-04T08:30:00+08:00") },
      { clubId: clubByName["人工智能协会"].id, title: "机器学习工作坊设备说明", content: "参加同学请提前安装 Python 环境并携带笔记本电脑。", pinned: false, createdBy: "人工智能协会", publishedAt: at("2026-06-05T14:00:00+08:00") },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
