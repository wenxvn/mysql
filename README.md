# 高校社团管理系统

本项目是一个本地运行的高校社团管理后台，技术栈为 Next.js App Router + TypeScript + Tailwind CSS + Prisma + MySQL，并内置安全的智能社团助手。

## 会话密钥

生产或部署环境必须设置 `SESSION_SECRET`，建议使用足够长的随机字符串，例如：

```text
SESSION_SECRET="replace-with-a-long-random-secret"
```

开发环境未设置时会使用内置默认值便于本地启动，但不建议也不允许在生产环境使用默认值。

## 数据库启动方式

项目支持两条数据库路径，二选一即可。两者对应的 `DATABASE_URL` 不同，请根据实际启动方式写入 `.env`。

### 路径 A：Docker Compose MySQL

`docker-compose.yml` 只启动 MySQL 容器，Next.js 应用仍在本机通过 npm 启动。宿主机连接信息为：

```text
DATABASE_URL="mysql://club_admin:club_password@127.0.0.1:3307/campus_club_system"
```

启动步骤：

```bash
copy .env.example .env
docker compose up -d
npm install
npm run prisma:generate
npm run db:push
npm run db:seed:if-empty
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

Navicat 连接 Docker MySQL：

```text
主机: 127.0.0.1
端口: 3307
用户名: club_admin
密码: club_password
数据库: campus_club_system
```

Docker 容器的 root 密码为 `root_password`，应用连接建议使用上面的 `club_admin / club_password`。

### 路径 B：本机 MySQL / start.bat

如果使用本机已安装的 MySQL，默认连接信息为：

```text
DATABASE_URL="mysql://root:123456@127.0.0.1:3306/campus_club_system"
```

Navicat 连接本机 MySQL：

```text
主机: 127.0.0.1
端口: 3306
用户名: root
密码: 123456
数据库: campus_club_system
```

## 一键启动（本机 MySQL）

双击项目根目录下的：

```text
start.bat
```

脚本会自动完成：

- 复制 `.env.example` 为 `.env`
- 安装依赖
- 使用本机 MySQL `root / 123456 / 3306`
- 将 `.env` 中的 `DATABASE_URL` 写为本机 MySQL 连接串
- 自动创建 `campus_club_system` 数据库
- 生成 Prisma Client
- 创建 MySQL 表结构
- 第一次运行时导入演示数据
- 打开 `http://127.0.0.1:3000`

如果你的 MySQL 密码不是 `123456`，请修改 `start.bat` 顶部的 `DB_PASSWORD`。

## 手动运行（已有数据库）

确认 `.env` 中的 `DATABASE_URL` 已经匹配上面两条路径之一，然后执行：

```bash
npm run prisma:generate
npm run db:push
npm run db:seed:if-empty
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

默认账号：

```text
admin / admin123      管理员：拥有全部后台查看、创建、编辑、删除和审核权限
teacher / teacher123  教师：可查看所有后台模块，可审核入社申请、活动报名和经费记录，不能新增/删除核心基础数据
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
