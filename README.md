# 高校社团管理系统

本项目是一个本地运行的高校社团管理后台，技术栈为 Next.js App Router + TypeScript + Tailwind CSS + Prisma + MySQL，并内置安全的智能社团助手。

## 一键启动

双击项目根目录下的：

```text
start.bat
```

脚本会自动完成：

- 复制 `.env.example` 为 `.env`
- 安装依赖
- 使用本机 MySQL `root / 123456 / 3306`
- 自动创建 `campus_club_system` 数据库
- 生成 Prisma Client
- 创建 MySQL 表结构
- 第一次运行时导入演示数据
- 打开 `http://127.0.0.1:3000`

如果你的 MySQL 密码不是 `123456`，请修改 `start.bat` 顶部的 `DB_PASSWORD`。

## 手动运行

```bash
npm run prisma:generate
npm run db:push
npm run db:seed
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

默认账号：

```text
admin / admin123
```

## Navicat Premium 17 查看数据库

Navicat 新建 MySQL 连接：

```text
主机: 127.0.0.1
端口: 3306
用户名: root
密码: 123456
数据库: campus_club_system
```

连接后可以直接看到表结构和数据。表结构包括：

- `User`
- `Student`
- `Club`
- `Membership`
- `Application`
- `Activity`
- `Registration`
- `FundTransaction`
- `Announcement`

项目根目录的 `database.sql` 是 MySQL 建表语句，可用于作业报告展示，也可在 Navicat 查询窗口中执行。

## 页面

- `/login`
- `/dashboard`
- `/students`
- `/clubs`
- `/members`
- `/applications`
- `/activities`
- `/registrations`
- `/funds`
- `/announcements`
- `/reports`
- `/assistant`

## 智能助手

助手只调用固定工具函数，不支持任意 SQL 执行。当前支持：

- `getClubMemberRanking`
- `getClubActivityStats`
- `getActivityRegistrationStats`
- `getPendingApplications`
- `getClubFundBalance`
- `recommendClubsForStudent`
- `generateClubSummary`

已支持流式回答。所有有效问题都会调用 MiMo 或其他 OpenAI 兼容 API 生成回答；固定工具函数只负责提供安全的数据上下文。在 `.env` 中设置：

```text
OPENAI_API_KEY=你的 API key
OPENAI_BASE_URL=https://token-plan-cn.xiaomimimo.com/v1
OPENAI_MODEL=mimo-v2.5-pro
```

如果 API Key 或模型配置缺失，助手会直接提示配置问题，不再改用内置模板答案。
