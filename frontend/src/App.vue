<template>
  <!-- 
    主应用组件
    包含登录界面和聊天界面两个状态
  -->
  <div class="min-h-screen gradient-bg flex items-center justify-center p-4">
    <!-- 登录界面 -->
    <div 
      v-if="!isLoggedIn" 
      class="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md animate-fade-in"
    >
      <div class="text-center mb-8">
        <h1 class="text-4xl font-bold text-gray-800 mb-2">💬 聊天室</h1>
        <p class="text-gray-600">Vue + Hono + Supabase + Cloudflare Workers</p>
      </div>

      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label for="username" class="block text-sm font-medium text-gray-700 mb-2">
            输入你的用户名
          </label>
          <input
            id="username"
            v-model="username"
            type="text"
            required
            maxlength="20"
            placeholder="请输入用户名..."
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
          />
        </div>

        <button
          type="submit"
          :disabled="!username.trim()"
          class="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition transform hover:scale-105"
        >
          进入聊天室
        </button>
      </form>

      <div class="mt-6 text-center text-sm text-gray-500">
        <p>🚀 技术栈演示项目</p>
      </div>
    </div>

    <!-- 聊天界面 -->
    <div 
      v-else 
      class="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[600px] flex overflow-hidden animate-fade-in"
    >
      <!-- 侧边栏 - 在线用户 -->
      <div class="w-64 bg-gradient-to-b from-gray-50 to-gray-100 border-r border-gray-200 flex flex-col">
        <div class="p-4 border-b border-gray-200">
          <h2 class="text-lg font-semibold text-gray-800 flex items-center">
            <span class="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
            在线用户 ({{ onlineUsers.length }})
          </h2>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-2">
          <div
            v-for="user in onlineUsers"
            :key="user.id"
            class="flex items-center space-x-3 p-2 rounded-lg hover:bg-white transition"
          >
            <!-- 用户头像 -->
            <div
              class="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
              :style="{ backgroundColor: user.avatar_color }"
            >
              {{ user.username.charAt(0).toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-800 truncate">
                {{ user.username }}
                <span v-if="user.username === username" class="text-xs text-gray-500">(你)</span>
              </p>
            </div>
          </div>

          <div v-if="onlineUsers.length === 0" class="text-center text-gray-500 text-sm py-8">
            暂无在线用户
          </div>
        </div>

        <!-- 当前用户信息 -->
        <div class="p-4 border-t border-gray-200 bg-white">
          <div class="flex items-center space-x-3 mb-3">
            <div
              class="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
              :style="{ backgroundColor: avatarColor }"
            >
              {{ username.charAt(0).toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-gray-800 truncate">{{ username }}</p>
              <p class="text-xs text-gray-500">当前用户</p>
            </div>
          </div>
          <button
            @click="handleLogout"
            class="w-full px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition"
          >
            退出登录
          </button>
        </div>
      </div>

      <!-- 主聊天区域 -->
      <div class="flex-1 flex flex-col">
        <!-- 聊天头部 -->
        <div class="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-purple-600">
          <h1 class="text-xl font-bold text-white">💬 多人聊天室</h1>
          <p class="text-sm text-blue-100">实时消息 · 在线聊天</p>
        </div>

        <!-- 消息列表 -->
        <div 
          ref="messagesContainer"
          class="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50"
        >
          <!-- 加载状态 -->
          <div v-if="isLoading" class="text-center text-gray-500 py-8">
            <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <p class="mt-2">加载中...</p>
          </div>

          <!-- 错误提示 -->
          <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            ❌ {{ error }}
          </div>

          <!-- 消息列表 -->
          <div
            v-for="message in messages"
            :key="message.id"
            class="animate-slide-up"
          >
            <!-- 判断是否是当前用户的消息 -->
            <div :class="message.username === username ? 'flex justify-end' : 'flex justify-start'">
              <div :class="message.username === username ? 'flex flex-row-reverse items-end space-x-reverse space-x-2' : 'flex items-end space-x-2'">
                <!-- 头像 -->
                <div
                  class="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0"
                  :style="{ backgroundColor: message.avatar_color }"
                >
                  {{ message.username.charAt(0).toUpperCase() }}
                </div>

                <!-- 消息内容 -->
                <div :class="message.username === username ? 'items-end' : 'items-start'" class="flex flex-col max-w-md">
                  <div class="flex items-center space-x-2 mb-1">
                    <span class="text-xs font-medium text-gray-700">{{ message.username }}</span>
                    <span class="text-xs text-gray-500">{{ formatTime(message.created_at) }}</span>
                  </div>
                  <div
                    :class="message.username === username 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-l-2xl rounded-tr-2xl' 
                      : 'bg-white text-gray-800 rounded-r-2xl rounded-tl-2xl shadow-sm'"
                    class="px-4 py-2 break-words"
                  >
                    {{ message.content }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-if="!isLoading && messages.length === 0" class="text-center text-gray-500 py-8">
            <p class="text-4xl mb-2">💬</p>
            <p>还没有消息，发送第一条消息吧！</p>
          </div>
        </div>

        <!-- 消息输入框 -->
        <div class="p-4 border-t border-gray-200 bg-white">
          <form @submit.prevent="handleSendMessage" class="flex space-x-2">
            <input
              v-model="messageInput"
              type="text"
              required
              maxlength="1000"
              placeholder="输入消息..."
              class="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            />
            <button
              type="submit"
              :disabled="!messageInput.trim() || isSending"
              class="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition transform hover:scale-105"
            >
              {{ isSending ? '发送中...' : '发送' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * App.vue - 主应用组件
 * 
 * 功能：
 * 1. 用户登录/登出
 * 2. 显示聊天界面
 * 3. 发送和接收消息
 * 4. 显示在线用户
 */

import { ref, onMounted, nextTick, watch } from 'vue'
import { useChat } from './composables/useChat'

// 使用聊天功能
const {
  messages,
  onlineUsers,
  isLoading,
  error,
  fetchMessages,
  sendMessage,
  subscribeToMessages,
  subscribeToOnlineUsers,
  fetchOnlineUsers,
  setUserOnline,
  setUserOffline,
} = useChat()

// 组件状态
const isLoggedIn = ref(false)           // 是否已登录
const username = ref('')                // 用户名
const avatarColor = ref('')             // 头像颜色
const messageInput = ref('')            // 消息输入框内容
const isSending = ref(false)            // 是否正在发送消息
const messagesContainer = ref<HTMLElement | null>(null)  // 消息容器引用

/**
 * 生成随机头像颜色
 */
const generateAvatarColor = () => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
    '#F8B739', '#52B788', '#E63946', '#457B9D'
  ]
  return colors[Math.floor(Math.random() * colors.length)]
}

/**
 * 格式化时间
 * 将 ISO 时间字符串转换为易读格式
 */
const formatTime = (timestamp: string) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  // 如果是今天，只显示时间
  if (diff < 24 * 60 * 60 * 1000) {
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }
  
  // 否则显示日期和时间
  return date.toLocaleString('zh-CN', { 
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

/**
 * 滚动到消息列表底部
 */
const scrollToBottom = async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

/**
 * 处理登录
 */
const handleLogin = async () => {
  if (!username.value.trim()) return

  // 生成头像颜色
  avatarColor.value = generateAvatarColor()
  
  // 设置登录状态
  isLoggedIn.value = true

  // 初始化聊天功能
  try {
    // 1. 获取历史消息
    await fetchMessages()
    
    // 2. 订阅实时消息
    subscribeToMessages()
    
    // 3. 订阅在线用户变化
    subscribeToOnlineUsers()
    
    // 4. 设置用户在线状态
    await setUserOnline(username.value, avatarColor.value)
    
    // 5. 获取在线用户列表
    await fetchOnlineUsers()
    
    // 6. 滚动到底部
    await scrollToBottom()
    
    console.log('✅ Logged in successfully')
  } catch (err) {
    console.error('❌ Failed to initialize chat:', err)
  }
}

/**
 * 处理登出
 */
const handleLogout = async () => {
  try {
    // 设置用户离线
    await setUserOffline(username.value)
    
    // 重置状态
    isLoggedIn.value = false
    username.value = ''
    avatarColor.value = ''
    
    console.log('✅ Logged out successfully')
  } catch (err) {
    console.error('❌ Failed to logout:', err)
  }
}

/**
 * 处理发送消息
 */
const handleSendMessage = async () => {
  if (!messageInput.value.trim() || isSending.value) return

  try {
    isSending.value = true
    
    // 发送消息到服务器
    await sendMessage(username.value, messageInput.value, avatarColor.value)
    
    // 清空输入框
    messageInput.value = ''
    
    // 滚动到底部
    await scrollToBottom()
  } catch (err) {
    console.error('❌ Failed to send message:', err)
  } finally {
    isSending.value = false
  }
}

/**
 * 监听消息变化，自动滚动到底部
 */
watch(messages, () => {
  scrollToBottom()
}, { deep: true })

/**
 * 页面卸载时自动登出
 */
onMounted(() => {
  window.addEventListener('beforeunload', () => {
    if (isLoggedIn.value) {
      setUserOffline(username.value)
    }
  })
})
</script>

<style scoped>
/* 组件特定样式 */
</style>
