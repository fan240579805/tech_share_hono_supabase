/**
 * TypeScript 类型定义
 * 定义应用中使用的所有数据类型
 */

/**
 * 消息类型
 */
export interface Message {
  id: string
  username: string
  content: string
  avatar_color: string
  created_at: string
}

/**
 * 在线用户类型
 */
export interface OnlineUser {
  id: string
  username: string
  avatar_color: string
  last_seen: string
}

/**
 * API 响应类型
 */
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}
