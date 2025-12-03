/**
 * Supabase 客户端封装
 * 
 * 这个 composable 提供了 Supabase 客户端的创建和配置
 * 使用 Vue 3 的组合式 API 模式
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { ref, readonly } from 'vue'

/**
 * Supabase 客户端实例
 * 使用 ref 包装，使其成为响应式数据
 */
const supabaseClient = ref<SupabaseClient | null>(null)

/**
 * 初始化状态
 */
const isInitialized = ref(false)

/**
 * useSupabase Composable
 * 
 * 用途：
 * 1. 创建和管理 Supabase 客户端
 * 2. 提供统一的 Supabase 访问接口
 * 3. 确保客户端只初始化一次（单例模式）
 */
export function useSupabase() {
  /**
   * 初始化 Supabase 客户端
   * 
   * 从环境变量读取配置：
   * - VITE_SUPABASE_URL: Supabase 项目 URL
   * - VITE_SUPABASE_ANON_KEY: Supabase 匿名密钥
   * 
   * 注意：Vite 要求环境变量以 VITE_ 开头才能在客户端访问
   */
  const initSupabase = () => {
    if (isInitialized.value) {
      return supabaseClient.value
    }

    // 从环境变量获取配置
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

    // 验证配置
    if (!supabaseUrl || !supabaseKey) {
      console.error('Supabase configuration missing!')
      console.error('Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env file')
      throw new Error('Supabase configuration missing')
    }

    // 创建 Supabase 客户端
    // 配置选项：
    // - auth.persistSession: 是否持久化会话（这里不需要，因为是简单聊天室）
    // - realtime: Realtime 配置
    supabaseClient.value = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,  // 不持久化会话
      },
      realtime: {
        params: {
          eventsPerSecond: 10,  // 限制每秒事件数
        },
      },
    })

    isInitialized.value = true
    console.log('✅ Supabase client initialized')
    
    return supabaseClient.value
  }

  /**
   * 获取 Supabase 客户端
   * 如果未初始化，则先初始化
   */
  const getClient = () => {
    if (!supabaseClient.value) {
      initSupabase()
    }
    return supabaseClient.value!
  }

  return {
    initSupabase,
    getClient,
    isInitialized: readonly(isInitialized),
  }
}
