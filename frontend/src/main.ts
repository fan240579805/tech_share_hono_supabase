/**
 * Vue 应用入口文件
 * 
 * 职责：
 * 1. 创建 Vue 应用实例
 * 2. 初始化 Supabase 客户端
 * 3. 挂载应用到 DOM
 */

import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { useSupabase } from './composables/useSupabase'

// 创建 Vue 应用实例
const app = createApp(App)

// 初始化 Supabase
// 在应用启动时就初始化，确保后续使用时已准备好
const { initSupabase } = useSupabase()
try {
  initSupabase()
  console.log('🚀 Application initialized')
} catch (error) {
  console.error('❌ Failed to initialize application:', error)
}

// 挂载应用
app.mount('#app')
