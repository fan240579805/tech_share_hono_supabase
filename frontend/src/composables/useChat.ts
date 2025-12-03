/**
 * 聊天功能 Composable
 * 
 * 这个 composable 封装了所有聊天相关的功能：
 * 1. 发送消息
 * 2. 接收实时消息
 * 3. 获取历史消息
 * 4. 管理在线用户
 */

import { ref, onUnmounted } from 'vue'
import { useSupabase } from './useSupabase'
import type { Message, OnlineUser } from '../types'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * API 基础 URL
 * 从环境变量读取，支持本地开发和生产环境
 */
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787'

export function useChat() {
  const { getClient } = useSupabase()
  
  // 响应式状态
  const messages = ref<Message[]>([])           // 消息列表
  const onlineUsers = ref<OnlineUser[]>([])     // 在线用户列表
  const isLoading = ref(false)                  // 加载状态
  const error = ref<string | null>(null)        // 错误信息
  
  // Realtime 订阅频道
  let messagesChannel: RealtimeChannel | null = null
  let usersChannel: RealtimeChannel | null = null

  /**
   * 获取历史消息
   * 
   * 流程：
   * 1. 调用 Worker API 获取历史消息
   * 2. 更新本地消息列表
   * 
   * @param limit 获取的消息数量
   */
  const fetchMessages = async (limit = 50) => {
    try {
      isLoading.value = true
      error.value = null

      // 调用 Worker API
      const response = await fetch(`${API_URL}/api/messages?limit=${limit}`)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch messages: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success) {
        messages.value = data.messages
        console.log(`📥 Loaded ${data.messages.length} messages`)
      } else {
        throw new Error(data.error || 'Failed to fetch messages')
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('❌ Failed to fetch messages:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 发送消息
   * 
   * 流程：
   * 1. 调用 Worker API 发送消息
   * 2. Worker 将消息插入 Supabase
   * 3. Supabase Realtime 自动推送给所有订阅者
   * 4. 订阅者通过 subscribeToMessages 接收消息
   * 
   * @param username 用户名
   * @param content 消息内容
   * @param avatarColor 头像颜色
   */
  const sendMessage = async (username: string, content: string, avatarColor: string) => {
    try {
      error.value = null

      // 调用 Worker API
      const response = await fetch(`${API_URL}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          content,
          avatar_color: avatarColor,
        }),
      })

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to send message')
      }

      console.log('✅ Message sent successfully')
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error'
      console.error('❌ Failed to send message:', err)
      throw err
    }
  }

  /**
   * 订阅实时消息
   * 
   * 使用 Supabase Realtime 功能：
   * 1. 创建一个频道（channel）
   * 2. 监听 postgres_changes 事件
   * 3. 当数据库有新消息插入时，自动接收
   * 
   * 技术要点：
   * - event: 'INSERT' - 只监听插入事件
   * - schema: 'public' - 数据库 schema
   * - table: 'messages' - 监听的表
   */
  const subscribeToMessages = () => {
    const supabase = getClient()

    // 创建频道并订阅
    messagesChannel = supabase
      .channel('messages-channel')  // 频道名称（可自定义）
      .on(
        'postgres_changes',  // 监听 PostgreSQL 变更
        {
          event: 'INSERT',   // 只监听插入事件
          schema: 'public',  // schema 名称
          table: 'messages', // 表名
        },
        (payload) => {
          // 收到新消息时的回调
          console.log('📨 New message received:', payload.new)
          
          // 将新消息添加到列表
          const newMessage = payload.new as Message
          messages.value.push(newMessage)
        }
      )
      .subscribe((status) => {
        // 订阅状态回调
        console.log('📡 Messages subscription status:', status)
      })
  }

  /**
   * 订阅在线用户变化
   * 
   * 监听 online_users 表的所有变化：
   * - INSERT: 用户上线
   * - UPDATE: 用户状态更新
   * - DELETE: 用户下线
   */
  const subscribeToOnlineUsers = () => {
    const supabase = getClient()

    usersChannel = supabase
      .channel('online-users-channel')
      .on(
        'postgres_changes',
        {
          event: '*',  // 监听所有事件（INSERT, UPDATE, DELETE）
          schema: 'public',
          table: 'online_users',
        },
        async () => {
          // 任何变化都重新获取在线用户列表
          await fetchOnlineUsers()
        }
      )
      .subscribe((status) => {
        console.log('📡 Online users subscription status:', status)
      })
  }

  /**
   * 获取在线用户列表
   */
  const fetchOnlineUsers = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/online`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch online users')
      }

      const data = await response.json()
      
      if (data.success) {
        onlineUsers.value = data.users
        console.log(`👥 Online users: ${data.users.length}`)
      }
    } catch (err) {
      console.error('❌ Failed to fetch online users:', err)
    }
  }

  /**
   * 用户上线
   * 
   * @param username 用户名
   * @param avatarColor 头像颜色
   */
  const setUserOnline = async (username: string, avatarColor: string) => {
    try {
      const response = await fetch(`${API_URL}/api/users/online`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          avatar_color: avatarColor,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to set user online')
      }

      console.log('✅ User set online')
    } catch (err) {
      console.error('❌ Failed to set user online:', err)
    }
  }

  /**
   * 用户下线
   * 
   * @param username 用户名
   */
  const setUserOffline = async (username: string) => {
    try {
      const response = await fetch(`${API_URL}/api/users/online/${username}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to set user offline')
      }

      console.log('✅ User set offline')
    } catch (err) {
      console.error('❌ Failed to set user offline:', err)
    }
  }

  /**
   * 取消订阅
   * 
   * 重要：组件卸载时必须取消订阅，避免内存泄漏
   */
  const unsubscribe = () => {
    if (messagesChannel) {
      messagesChannel.unsubscribe()
      console.log('🔌 Unsubscribed from messages')
    }
    if (usersChannel) {
      usersChannel.unsubscribe()
      console.log('🔌 Unsubscribed from online users')
    }
  }

  /**
   * 组件卸载时自动取消订阅
   * 这是 Vue 3 的生命周期钩子
   */
  onUnmounted(() => {
    unsubscribe()
  })

  return {
    // 状态
    messages,
    onlineUsers,
    isLoading,
    error,
    
    // 方法
    fetchMessages,
    sendMessage,
    subscribeToMessages,
    subscribeToOnlineUsers,
    fetchOnlineUsers,
    setUserOnline,
    setUserOffline,
    unsubscribe,
  }
}
