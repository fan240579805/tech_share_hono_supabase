# 🚀 快速开始指南

这是一个 5 分钟快速启动指南，帮助你快速运行项目。

## 📋 前置要求

确保已安装：
- Node.js >= 18
- pnpm >= 8

```bash
# 检查版本
node --version
pnpm --version
```

## 🔧 第一步：创建 Supabase 项目

### 1. 注册并创建项目

1. 访问 [https://supabase.com](https://supabase.com)
2. 注册/登录账号
3. 点击 "New Project"
4. 填写项目信息并创建

### 2. 创建数据库表

在 Supabase 控制台：
1. 点击左侧 "SQL Editor"
2. 点击 "New query"
3. 复制粘贴以下 SQL：

```sql
-- 创建消息表
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL,
  content TEXT NOT NULL,
  avatar_color TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX messages_created_at_idx ON messages(created_at DESC);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read messages"
  ON messages FOR SELECT TO anon USING (true);

CREATE POLICY "Anyone can insert messages"
  ON messages FOR INSERT TO anon WITH CHECK (true);

-- 创建在线用户表
CREATE TABLE online_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  avatar_color TEXT NOT NULL,
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE online_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read online users"
  ON online_users FOR SELECT TO anon USING (true);

CREATE POLICY "Anyone can insert online users"
  ON online_users FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Anyone can update online users"
  ON online_users FOR UPDATE TO anon USING (true);

CREATE POLICY "Anyone can delete online users"
  ON online_users FOR DELETE TO anon USING (true);
```

4. 点击 "Run" 执行

### 3. 启用 Realtime

1. 点击左侧 "Database" -> "Replication"
2. 找到 `messages` 表，启用 Realtime
3. 找到 `online_users` 表，启用 Realtime

### 4. 获取 API 密钥

1. 点击左侧 "Project Settings" (齿轮图标)
2. 点击 "API"
3. 复制：
   - **Project URL**
   - **anon public** key

## 📦 第二步：安装依赖

```bash
# 在项目根目录
pnpm install
```

## ⚙️ 第三步：配置环境变量

### 配置前端

```bash
cd frontend
cp .env.example .env
```

编辑 `frontend/.env`，填入你的 Supabase 信息：

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=你的_anon_key
VITE_API_URL=http://localhost:8787
```

### 配置 Worker

```bash
cd ../worker
cp .dev.vars.example .dev.vars
```

编辑 `worker/.dev.vars`，填入相同的 Supabase 信息：

```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=你的_anon_key
```

## 🎮 第四步：运行项目

### 方式一：分别启动（推荐用于开发）

打开两个终端：

**终端 1 - 启动 Worker**:
```bash
cd worker
pnpm dev
```

**终端 2 - 启动前端**:
```bash
cd frontend
pnpm dev
```

### 方式二：同时启动

```bash
# 在项目根目录
pnpm dev
```

## 🌐 第五步：访问应用

打开浏览器访问：[http://localhost:5173](http://localhost:5173)

## 🎉 开始使用

1. 输入用户名，点击"进入聊天室"
2. 打开多个浏览器窗口测试多人聊天
3. 发送消息，查看实时更新

## 🐛 常见问题

### 问题 1: Worker 启动失败

**解决方案**:
- 检查 `worker/.dev.vars` 文件是否存在且配置正确
- 确保 Supabase URL 和 Key 正确

### 问题 2: 前端无法连接

**解决方案**:
- 确保 Worker 正在运行（http://localhost:8787）
- 检查 `frontend/.env` 中的 `VITE_API_URL` 是否正确

### 问题 3: 消息无法实时更新

**解决方案**:
- 确认 Supabase 中 `messages` 表已启用 Realtime
- 检查浏览器控制台是否有错误
- 确认 Supabase 项目状态正常

### 问题 4: CORS 错误

**解决方案**:
- 确保 Worker 正在运行
- 检查 `worker/src/index.ts` 中的 CORS 配置

## 📚 下一步

- 查看 [README.md](./README.md) 了解完整文档
- 学习如何部署到生产环境
- 自定义和扩展功能

## 💡 技术要点

### 数据流向

```
用户浏览器 (Vue)
    ↓ 发送消息
Cloudflare Worker (Hono)
    ↓ 插入数据
Supabase (PostgreSQL)
    ↓ Realtime 推送
所有订阅的用户浏览器
```

### 关键技术

1. **Hono**: 轻量级 Web 框架，运行在边缘
2. **Cloudflare Workers**: 全球边缘计算平台
3. **Supabase Realtime**: 基于 PostgreSQL 的实时订阅
4. **Vue 3 Composition API**: 现代化的 Vue 开发方式

## 🎓 学习资源

- [Hono 文档](https://hono.dev/)
- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [Supabase 文档](https://supabase.com/docs)
- [Vue 3 文档](https://vuejs.org/)

---

**祝你使用愉快！** 🎉

如有问题，请查看完整的 [README.md](./README.md) 或提交 Issue。
