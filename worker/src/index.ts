/**
 * Cloudflare Workers + Hono API
 * 
 * 这是一个运行在 Cloudflare Workers 上的边缘 API 服务
 * 使用 Hono 框架处理 HTTP 请求，并与 Supabase 交互
 * 
 * 技术要点：
 * 1. Hono: 轻量级 Web 框架，专为边缘计算优化
 * 2. Cloudflare Workers: 在全球 200+ 个边缘节点运行
 * 3. Supabase: 提供数据库和实时功能
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { createClient } from '@supabase/supabase-js'

/**
 * 定义环境变量类型
 * Cloudflare Workers 通过 Bindings 传递环境变量
 */
type Bindings = {
  SUPABASE_URL: string      // Supabase 项目 URL
  SUPABASE_ANON_KEY: string // Supabase 匿名密钥（公开密钥）
}

/**
 * 定义消息类型
 */
interface Message {
  id?: string
  username: string
  content: string
  avatar_color: string
  created_at?: string
}

/**
 * 定义在线用户类型
 */
interface OnlineUser {
  id?: string
  username: string
  avatar_color: string
  last_seen?: string
}

/**
 * 创建 Hono 应用实例
 * 泛型参数指定环境变量类型，提供类型安全
 */
const app = new Hono<{ Bindings: Bindings }>()

/**
 * 配置 CORS 中间件
 * 允许前端跨域访问 API
 * 
 * 重要：生产环境应该限制 origin 为具体的前端域名
 */
app.use('/*', cors({
  origin: '*',  // 允许所有来源（开发环境）。生产环境应改为具体域名，如: 'https://your-frontend.com'
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,  // 预检请求缓存时间（秒）
  credentials: true,
}))

/**
 * 健康检查端点
 * GET /api/health
 * 
 * 用途：
 * - 检查 Worker 是否正常运行
 * - 验证 Supabase 连接是否正常
 */
app.get('/api/health', async (c) => {
  try {
    // 从环境变量获取 Supabase 配置
    const supabaseUrl = c.env.SUPABASE_URL
    const supabaseKey = c.env.SUPABASE_ANON_KEY

    // 创建 Supabase 客户端
    // 注意：每次请求都创建新客户端，因为 Workers 是无状态的
    const supabase = createClient(supabaseUrl, supabaseKey)

    // 测试数据库连接：查询消息表
    const { error } = await supabase
      .from('messages')
      .select('id')
      .limit(1)

    if (error) {
      throw error
    }

    return c.json({
      status: 'ok',
      message: 'Worker is running and Supabase is connected',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Health check failed:', error)
    return c.json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

/**
 * 发送消息端点
 * POST /api/messages
 * 
 * 请求体：
 * {
 *   "username": "用户名",
 *   "content": "消息内容",
 *   "avatar_color": "#颜色代码"
 * }
 * 
 * 流程：
 * 1. 接收前端发送的消息数据
 * 2. 插入到 Supabase 数据库
 * 3. Supabase Realtime 自动推送给所有订阅者
 */
app.post('/api/messages', async (c) => {
  try {
    // 解析请求体
    const body = await c.req.json<Message>()
    
    // 验证必填字段
    if (!body.username || !body.content || !body.avatar_color) {
      return c.json({
        error: 'Missing required fields: username, content, avatar_color'
      }, 400)
    }

    // 验证消息长度
    if (body.content.length > 1000) {
      return c.json({
        error: 'Message content too long (max 1000 characters)'
      }, 400)
    }

    // 创建 Supabase 客户端
    const supabase = createClient(
      c.env.SUPABASE_URL,
      c.env.SUPABASE_ANON_KEY
    )

    // 插入消息到数据库
    // Supabase 会自动生成 id 和 created_at
    const { data, error } = await supabase
      .from('messages')
      .insert({
        username: body.username,
        content: body.content,
        avatar_color: body.avatar_color
      })
      .select()  // 返回插入的数据
      .single()  // 只返回一条记录

    if (error) {
      throw error
    }

    // 返回成功响应
    return c.json({
      success: true,
      message: data
    }, 201)

  } catch (error) {
    console.error('Failed to send message:', error)
    return c.json({
      error: error instanceof Error ? error.message : 'Failed to send message'
    }, 500)
  }
})

/**
 * 获取历史消息端点
 * GET /api/messages?limit=50
 * 
 * 查询参数：
 * - limit: 返回的消息数量（默认 50，最大 100）
 * 
 * 返回：按时间倒序排列的消息列表
 */
app.get('/api/messages', async (c) => {
  try {
    // 获取查询参数
    const limitParam = c.req.query('limit') || '50'
    const limit = Math.min(parseInt(limitParam), 100) // 最多返回 100 条

    // 创建 Supabase 客户端
    const supabase = createClient(
      c.env.SUPABASE_URL,
      c.env.SUPABASE_ANON_KEY
    )

    // 查询消息
    // order: 按创建时间倒序排列（最新的在前）
    // limit: 限制返回数量
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      throw error
    }

    // 返回消息列表（反转顺序，使最旧的在前）
    return c.json({
      success: true,
      messages: data?.reverse() || []
    })

  } catch (error) {
    console.error('Failed to fetch messages:', error)
    return c.json({
      error: error instanceof Error ? error.message : 'Failed to fetch messages'
    }, 500)
  }
})

/**
 * 用户上线端点
 * POST /api/users/online
 * 
 * 请求体：
 * {
 *   "username": "用户名",
 *   "avatar_color": "#颜色代码"
 * }
 * 
 * 功能：
 * - 记录用户上线状态
 * - 使用 upsert 避免重复记录
 */
app.post('/api/users/online', async (c) => {
  try {
    const body = await c.req.json<OnlineUser>()
    
    if (!body.username || !body.avatar_color) {
      return c.json({
        error: 'Missing required fields: username, avatar_color'
      }, 400)
    }

    const supabase = createClient(
      c.env.SUPABASE_URL,
      c.env.SUPABASE_ANON_KEY
    )

    // 使用 upsert 插入或更新用户状态
    // onConflict: 如果 username 已存在，则更新 last_seen
    const { data, error } = await supabase
      .from('online_users')
      .upsert({
        username: body.username,
        avatar_color: body.avatar_color,
        last_seen: new Date().toISOString()
      }, {
        onConflict: 'username'  // 根据 username 判断冲突
      })
      .select()

    if (error) {
      throw error
    }

    return c.json({
      success: true,
      user: data
    })

  } catch (error) {
    console.error('Failed to set user online:', error)
    return c.json({
      error: error instanceof Error ? error.message : 'Failed to set user online'
    }, 500)
  }
})

/**
 * 用户下线端点
 * DELETE /api/users/online/:username
 * 
 * 路径参数：
 * - username: 要下线的用户名
 * 
 * 功能：从在线用户表中删除用户记录
 */
app.delete('/api/users/online/:username', async (c) => {
  try {
    const username = c.req.param('username')
    
    if (!username) {
      return c.json({
        error: 'Username is required'
      }, 400)
    }

    const supabase = createClient(
      c.env.SUPABASE_URL,
      c.env.SUPABASE_ANON_KEY
    )

    // 删除用户记录
    const { error } = await supabase
      .from('online_users')
      .delete()
      .eq('username', username)

    if (error) {
      throw error
    }

    return c.json({
      success: true,
      message: 'User set offline'
    })

  } catch (error) {
    console.error('Failed to set user offline:', error)
    return c.json({
      error: error instanceof Error ? error.message : 'Failed to set user offline'
    }, 500)
  }
})

/**
 * 获取在线用户列表端点
 * GET /api/users/online
 * 
 * 返回：所有在线用户列表
 */
app.get('/api/users/online', async (c) => {
  try {
    const supabase = createClient(
      c.env.SUPABASE_URL,
      c.env.SUPABASE_ANON_KEY
    )

    // 查询所有在线用户
    // 可以添加时间过滤，删除长时间未活动的用户
    const { data, error } = await supabase
      .from('online_users')
      .select('*')
      .order('last_seen', { ascending: false })

    if (error) {
      throw error
    }

    return c.json({
      success: true,
      users: data || []
    })

  } catch (error) {
    console.error('Failed to fetch online users:', error)
    return c.json({
      error: error instanceof Error ? error.message : 'Failed to fetch online users'
    }, 500)
  }
})

/**
 * 404 处理
 * 所有未匹配的路由返回 404
 */
app.notFound((c) => {
  return c.json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist'
  }, 404)
})

/**
 * 全局错误处理
 * 捕获所有未处理的错误
 */
app.onError((err, c) => {
  console.error('Unhandled error:', err)
  return c.json({
    error: 'Internal Server Error',
    message: err.message
  }, 500)
})

/**
 * 导出 Worker
 * Cloudflare Workers 要求导出一个默认对象，包含 fetch 方法
 * 
 * app.fetch 是 Hono 提供的标准 fetch 处理器
 * 它会：
 * 1. 接收 Request 对象
 * 2. 路由到对应的处理函数
 * 3. 返回 Response 对象
 */
export default app
