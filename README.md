# 🚀 Vue + Hono + Supabase + Cloudflare Workers 多人聊天室 Demo

这是一个完整的全栈聊天室应用，展示了现代 Web 技术栈的最佳实践。

## 📚 技术栈

- **前端**: Vue 3 + TypeScript + Vite + Tailwind CSS
- **边缘层**: Hono (轻量级 Web 框架) + Cloudflare Workers
- **后端服务**: Supabase (PostgreSQL + Realtime)
- **包管理**: pnpm (monorepo)

## 🏗️ 项目架构

```
hono-share/
├── frontend/          # Vue 3 前端应用
│   ├── src/
│   │   ├── components/   # Vue 组件
│   │   ├── composables/  # 组合式函数
│   │   ├── types/        # TypeScript 类型定义
│   │   └── App.vue       # 根组件
│   └── package.json
├── worker/            # Cloudflare Workers + Hono
│   ├── src/
│   │   └── index.ts      # Worker 入口文件
│   ├── wrangler.toml     # Cloudflare 配置
│   └── package.json
├── pnpm-workspace.yaml   # pnpm workspace 配置
└── README.md
```

## ✨ 功能特性

- ✅ 实时消息发送和接收（Supabase Realtime）
- ✅ 在线用户列表
- ✅ 消息历史记录
- ✅ 用户头像自动生成
- ✅ 消息时间戳
- ✅ 美观的渐变 UI
- ✅ 响应式设计

## 📋 前置要求

1. **Node.js**: >= 18.0.0
2. **pnpm**: >= 8.0.0
3. **Supabase 账号**: 免费账号即可
4. **Cloudflare 账号**: 免费账号即可

## 🔧 第一步：创建 Supabase 项目

### 1.1 注册 Supabase 账号

1. 访问 [https://supabase.com](https://supabase.com)
2. 点击 "Start your project" 注册账号（可使用 GitHub 登录）

### 1.2 创建新项目

1. 登录后，点击 "New Project"
2. 填写项目信息：
   - **Name**: `hono-chat-demo`（或任意名称）
   - **Database Password**: 设置一个强密码（请记住）
   - **Region**: 选择离你最近的区域（如 `Northeast Asia (Tokyo)`）
   - **Pricing Plan**: 选择 Free（免费版足够）
3. 点击 "Create new project"，等待 1-2 分钟初始化

### 1.3 创建数据库表

1. 在 Supabase 控制台，点击左侧 "SQL Editor"
2. 点击 "New query"
3. 复制粘贴以下 SQL 代码：

```sql
-- 创建消息表
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL,
  content TEXT NOT NULL,
  avatar_color TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX messages_created_at_idx ON messages(created_at DESC);

-- 启用 Row Level Security (RLS)
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- 创建策略：允许所有人读取消息
CREATE POLICY "Anyone can read messages"
  ON messages FOR SELECT
  TO anon
  USING (true);

-- 创建策略：允许所有人插入消息
CREATE POLICY "Anyone can insert messages"
  ON messages FOR INSERT
  TO anon
  WITH CHECK (true);

-- 创建在线用户表（使用 presence 功能）
CREATE TABLE online_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  avatar_color TEXT NOT NULL,
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 启用 RLS
ALTER TABLE online_users ENABLE ROW LEVEL SECURITY;

-- 创建策略
CREATE POLICY "Anyone can read online users"
  ON online_users FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anyone can insert online users"
  ON online_users FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Anyone can update online users"
  ON online_users FOR UPDATE
  TO anon
  USING (true);

CREATE POLICY "Anyone can delete online users"
  ON online_users FOR DELETE
  TO anon
  USING (true);
```

4. 点击 "Run" 执行 SQL

### 1.4 获取 API 密钥

1. 点击左侧 "Project Settings" (齿轮图标)
2. 点击 "API"
3. 找到以下信息：
   - **Project URL**: 类似 `https://xxxxx.supabase.co`
   - **anon public**: 这是公开的匿名密钥

### 1.5 启用 Realtime

1. 点击左侧 "Database"
2. 点击 "Replication"
3. 找到 `messages` 表，启用 Realtime（打开开关）
4. 找到 `online_users` 表，也启用 Realtime

## 🔧 第二步：配置 Cloudflare Workers

### 2.1 注册 Cloudflare 账号

1. 访问 [https://dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up)
2. 注册账号（免费）

### 2.2 安装 Wrangler CLI

Wrangler 是 Cloudflare Workers 的命令行工具，已包含在项目依赖中。

### 2.3 登录 Cloudflare

```bash
# 在项目根目录执行
cd worker
pnpm wrangler login
```

这会打开浏览器，授权 Wrangler 访问你的 Cloudflare 账号。

## 🚀 第三步：安装和配置项目

### 3.1 安装依赖

```bash
# 在项目根目录执行
pnpm install
```

### 3.2 配置前端环境变量

在 `frontend` 目录下创建 `.env` 文件：

```bash
cd frontend
```

创建 `.env` 文件，内容如下：

```env
# Supabase 配置
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=你的_anon_public_密钥

# Cloudflare Worker API 地址
# 本地开发时使用
VITE_API_URL=http://localhost:8787
# 部署后使用（部署后替换为实际地址）
# VITE_API_URL=https://your-worker.your-subdomain.workers.dev
```

**重要**: 将上面的 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_ANON_KEY` 替换为你在步骤 1.4 中获取的实际值。

### 3.3 配置 Worker 环境变量

在 `worker` 目录下创建 `.dev.vars` 文件（用于本地开发）：

```bash
cd ../worker
```

创建 `.dev.vars` 文件，内容如下：

```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=你的_anon_public_密钥
```

**重要**: 同样替换为你的实际值。

### 3.4 配置 Worker 生产环境变量

部署到 Cloudflare 时，需要设置生产环境变量：

```bash
# 在 worker 目录下执行
pnpm wrangler secret put SUPABASE_URL
# 输入你的 Supabase URL

pnpm wrangler secret put SUPABASE_ANON_KEY
# 输入你的 Supabase Anon Key
```

## 🎮 第四步：运行项目

### 4.1 启动开发服务器

在项目根目录，打开两个终端：

**终端 1 - 启动 Worker (后端)**:
```bash
pnpm dev:worker
```

Worker 会运行在 `http://localhost:8787`

**终端 2 - 启动前端**:
```bash
pnpm dev:frontend
```

前端会运行在 `http://localhost:5173`

### 4.2 访问应用

打开浏览器访问 `http://localhost:5173`，你应该能看到聊天室界面。

### 4.3 测试多人聊天

打开多个浏览器窗口或标签页，使用不同的用户名登录，即可测试实时聊天功能。

## 📦 第五步：部署到生产环境

### 5.1 部署 Worker

```bash
cd worker
pnpm deploy
```

部署成功后，会显示 Worker 的 URL，类似：
```
https://hono-chat-worker.your-subdomain.workers.dev
```

### 5.2 更新前端配置

将前端 `.env` 文件中的 `VITE_API_URL` 更新为 Worker 的实际 URL：

```env
VITE_API_URL=https://hono-chat-worker.your-subdomain.workers.dev
```

### 5.3 构建前端

```bash
cd ../frontend
pnpm build
```

### 5.4 部署前端

前端构建产物在 `frontend/dist` 目录，可以部署到：

- **Cloudflare Pages**: 推荐，与 Worker 同平台
- **Vercel**: 简单快速
- **Netlify**: 功能丰富
- 任何静态托管服务

#### 部署到 Cloudflare Pages:

```bash
# 在 frontend 目录
pnpm wrangler pages deploy dist --project-name=hono-chat-frontend
```

## 🎯 技术要点说明

### 1. Hono 框架

Hono 是一个轻量级、高性能的 Web 框架，特别适合边缘计算环境：

- **轻量**: 核心只有 ~12KB
- **快速**: 专为边缘运行时优化
- **类型安全**: 完整的 TypeScript 支持
- **中间件**: 丰富的中间件生态

### 2. Cloudflare Workers

边缘计算平台，在全球 200+ 个数据中心运行：

- **低延迟**: 在离用户最近的节点执行
- **无服务器**: 无需管理服务器
- **自动扩展**: 根据流量自动扩展
- **免费额度**: 每天 100,000 次请求

### 3. Supabase

开源的 Firebase 替代品：

- **PostgreSQL**: 强大的关系型数据库
- **Realtime**: 基于 WebSocket 的实时订阅
- **认证**: 内置用户认证系统
- **存储**: 文件存储服务
- **免费额度**: 500MB 数据库 + 1GB 存储

### 4. 数据流向

```
用户浏览器 (Vue)
    ↓ HTTP/WebSocket
Cloudflare Worker (Hono)
    ↓ HTTP API
Supabase (PostgreSQL + Realtime)
    ↓ WebSocket (Realtime)
用户浏览器 (Vue) - 实时更新
```

## 🐛 常见问题

### Q1: Worker 启动失败

**A**: 检查 `.dev.vars` 文件是否正确配置，确保 Supabase URL 和 Key 正确。

### Q2: 前端无法连接 Worker

**A**: 确保 Worker 正在运行，检查 `frontend/.env` 中的 `VITE_API_URL` 是否正确。

### Q3: 消息无法实时更新

**A**: 
1. 确认 Supabase 中 `messages` 表已启用 Realtime
2. 检查浏览器控制台是否有 WebSocket 连接错误
3. 确认 Supabase 项目状态正常

### Q4: 部署后 CORS 错误

**A**: Worker 中已配置 CORS，如果仍有问题，检查 `wrangler.toml` 中的配置。

## 📝 代码结构说明

### Frontend (Vue)

- `App.vue`: 主应用组件，包含登录和聊天界面
- `composables/useSupabase.ts`: Supabase 客户端封装
- `composables/useChat.ts`: 聊天功能逻辑
- `types/index.ts`: TypeScript 类型定义

### Worker (Hono)

- `index.ts`: Worker 入口，定义 API 路由
  - `GET /api/health`: 健康检查
  - `POST /api/messages`: 发送消息
  - `GET /api/messages`: 获取历史消息
  - `POST /api/users/online`: 用户上线
  - `DELETE /api/users/online/:username`: 用户下线

## 🎓 学习资源

- [Hono 文档](https://hono.dev/)
- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [Supabase 文档](https://supabase.com/docs)
- [Vue 3 文档](https://vuejs.org/)

## 📄 License

MIT

---

**Happy Coding! 🎉**

如有问题，欢迎提 Issue 或 PR。
