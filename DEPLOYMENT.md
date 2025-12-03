# 🚀 部署指南

本指南将帮助你将应用部署到生产环境。

## 📋 部署架构

```
前端 (Cloudflare Pages / Vercel)
    ↓
Worker (Cloudflare Workers)
    ↓
Supabase (云端数据库)
```

## 🔧 第一步：部署 Cloudflare Worker

### 1. 登录 Cloudflare

```bash
cd worker
pnpm wrangler login
```

这会打开浏览器，授权 Wrangler 访问你的 Cloudflare 账号。

### 2. 设置生产环境变量

```bash
# 设置 Supabase URL
pnpm wrangler secret put SUPABASE_URL
# 输入: https://xxxxx.supabase.co

# 设置 Supabase Key
pnpm wrangler secret put SUPABASE_ANON_KEY
# 输入: 你的 anon key
```

### 3. 部署 Worker

```bash
pnpm deploy
```

部署成功后，会显示 Worker URL，例如：
```
https://hono-chat-worker.your-subdomain.workers.dev
```

**重要**: 记下这个 URL，后面配置前端时需要用到。

### 4. 测试 Worker

访问健康检查端点：
```
https://hono-chat-worker.your-subdomain.workers.dev/api/health
```

应该返回：
```json
{
  "status": "ok",
  "message": "Worker is running and Supabase is connected",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 🌐 第二步：部署前端

### 方式一：部署到 Cloudflare Pages（推荐）

#### 1. 更新前端配置

编辑 `frontend/.env`，将 `VITE_API_URL` 改为 Worker 的实际 URL：

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=你的_anon_key
VITE_API_URL=https://hono-chat-worker.your-subdomain.workers.dev
```

#### 2. 构建前端

```bash
cd frontend
pnpm build
```

#### 3. 部署到 Cloudflare Pages

```bash
pnpm wrangler pages deploy dist --project-name=hono-chat-frontend
```

首次部署会提示创建项目，按提示操作即可。

#### 4. 配置环境变量（Cloudflare Pages）

1. 访问 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 进入 Pages -> 你的项目
3. 点击 "Settings" -> "Environment variables"
4. 添加以下变量：
   - `VITE_SUPABASE_URL`: 你的 Supabase URL
   - `VITE_SUPABASE_ANON_KEY`: 你的 Supabase Key
   - `VITE_API_URL`: Worker URL

5. 重新部署以应用环境变量

### 方式二：部署到 Vercel

#### 1. 安装 Vercel CLI

```bash
npm i -g vercel
```

#### 2. 登录 Vercel

```bash
vercel login
```

#### 3. 部署

```bash
cd frontend
vercel
```

按提示操作，首次部署会创建项目。

#### 4. 配置环境变量

```bash
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel env add VITE_API_URL
```

#### 5. 重新部署

```bash
vercel --prod
```

### 方式三：部署到 Netlify

#### 1. 安装 Netlify CLI

```bash
npm i -g netlify-cli
```

#### 2. 登录 Netlify

```bash
netlify login
```

#### 3. 初始化项目

```bash
cd frontend
netlify init
```

#### 4. 配置构建设置

在 Netlify 控制台或 `netlify.toml` 中配置：

```toml
[build]
  command = "pnpm build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "18"
```

#### 5. 设置环境变量

在 Netlify 控制台：
1. Site settings -> Environment variables
2. 添加：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL`

#### 6. 部署

```bash
netlify deploy --prod
```

## 🔒 第三步：配置 CORS（重要）

部署后，需要更新 Worker 的 CORS 配置以允许前端域名访问。

### 1. 编辑 Worker 代码

打开 `worker/src/index.ts`，找到 CORS 配置：

```typescript
app.use('/*', cors({
  origin: '*',  // 开发环境
  // ...
}))
```

### 2. 改为具体域名

```typescript
app.use('/*', cors({
  origin: 'https://your-frontend-domain.com',  // 替换为你的前端域名
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
  credentials: true,
}))
```

如果有多个域名：

```typescript
app.use('/*', cors({
  origin: [
    'https://your-frontend-domain.com',
    'https://www.your-frontend-domain.com'
  ],
  // ...
}))
```

### 3. 重新部署 Worker

```bash
cd worker
pnpm deploy
```

## ✅ 第四步：验证部署

### 1. 测试 Worker

```bash
curl https://your-worker-url.workers.dev/api/health
```

### 2. 测试前端

访问你的前端 URL，测试以下功能：
- ✅ 用户登录
- ✅ 发送消息
- ✅ 接收实时消息
- ✅ 在线用户列表
- ✅ 消息历史记录

### 3. 多设备测试

在不同设备/浏览器打开应用，测试实时聊天功能。

## 📊 第五步：监控和日志

### Cloudflare Workers 日志

1. 访问 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Workers & Pages -> 你的 Worker
3. 点击 "Logs" 查看实时日志

### Supabase 监控

1. 访问 Supabase 控制台
2. 点击 "Database" -> "Logs"
3. 查看数据库查询日志

## 🔧 常见部署问题

### 问题 1: Worker 部署失败

**错误**: `Authentication error`

**解决方案**:
```bash
pnpm wrangler logout
pnpm wrangler login
```

### 问题 2: 前端无法连接 Worker

**错误**: `CORS policy` 或 `Network error`

**解决方案**:
1. 检查 Worker CORS 配置
2. 确认 `VITE_API_URL` 正确
3. 检查 Worker 是否正常运行

### 问题 3: 环境变量未生效

**解决方案**:
1. 确认环境变量已正确设置
2. 重新构建和部署
3. 清除浏览器缓存

### 问题 4: Realtime 连接失败

**解决方案**:
1. 检查 Supabase 项目状态
2. 确认 Realtime 已启用
3. 检查 Supabase Key 是否正确

## 🎯 性能优化建议

### 1. 启用 Cloudflare CDN

Cloudflare Pages 自动启用 CDN，无需额外配置。

### 2. 配置缓存

在 Worker 中添加缓存头：

```typescript
app.get('/api/messages', async (c) => {
  // ...
  return c.json(data, 200, {
    'Cache-Control': 'public, max-age=60'  // 缓存 60 秒
  })
})
```

### 3. 压缩资源

前端构建时自动压缩，确保 Vite 配置正确：

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true  // 生产环境移除 console
      }
    }
  }
})
```

### 4. 限制消息数量

在 Worker 中限制返回的消息数量：

```typescript
const limit = Math.min(parseInt(limitParam), 100)  // 最多 100 条
```

## 📈 扩展建议

### 1. 添加用户认证

使用 Supabase Auth：
```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password'
})
```

### 2. 添加文件上传

使用 Supabase Storage：
```typescript
const { data, error } = await supabase.storage
  .from('avatars')
  .upload('public/avatar.png', file)
```

### 3. 添加消息搜索

在 Supabase 中创建全文搜索索引：
```sql
CREATE INDEX messages_content_idx ON messages 
USING gin(to_tsvector('english', content));
```

### 4. 添加速率限制

在 Worker 中使用 Cloudflare KV 实现速率限制。

## 🎓 学习资源

- [Cloudflare Workers 部署文档](https://developers.cloudflare.com/workers/platform/deployments/)
- [Cloudflare Pages 文档](https://developers.cloudflare.com/pages/)
- [Supabase 生产环境最佳实践](https://supabase.com/docs/guides/platform/going-into-prod)

---

**部署成功！** 🎉

现在你的应用已经运行在全球边缘网络上，享受低延迟和高可用性！
