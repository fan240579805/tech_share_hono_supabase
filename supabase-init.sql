-- ============================================
-- Supabase 数据库初始化脚本
-- ============================================
-- 
-- 使用方法：
-- 1. 登录 Supabase 控制台
-- 2. 点击左侧 "SQL Editor"
-- 3. 点击 "New query"
-- 4. 复制粘贴本文件内容
-- 5. 点击 "Run" 执行
--
-- 注意：执行后记得启用 Realtime！
-- Database -> Replication -> 启用 messages 和 online_users 表
-- ============================================

-- ============================================
-- 1. 创建消息表
-- ============================================

-- 删除已存在的表（如果需要重新创建）
-- DROP TABLE IF EXISTS messages CASCADE;

CREATE TABLE IF NOT EXISTS messages (
  -- 主键：使用 UUID 自动生成
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- 用户名：不能为空
  username TEXT NOT NULL,
  
  -- 消息内容：不能为空，最大 1000 字符
  content TEXT NOT NULL CHECK (char_length(content) <= 1000),
  
  -- 头像颜色：存储十六进制颜色代码
  avatar_color TEXT NOT NULL,
  
  -- 创建时间：自动设置为当前时间
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引：按创建时间倒序排列，提高查询性能
CREATE INDEX IF NOT EXISTS messages_created_at_idx 
  ON messages(created_at DESC);

-- 创建索引：按用户名查询
CREATE INDEX IF NOT EXISTS messages_username_idx 
  ON messages(username);

-- 添加表注释
COMMENT ON TABLE messages IS '聊天消息表';
COMMENT ON COLUMN messages.id IS '消息唯一标识';
COMMENT ON COLUMN messages.username IS '发送消息的用户名';
COMMENT ON COLUMN messages.content IS '消息内容';
COMMENT ON COLUMN messages.avatar_color IS '用户头像颜色（十六进制）';
COMMENT ON COLUMN messages.created_at IS '消息创建时间';

-- ============================================
-- 2. 创建在线用户表
-- ============================================

-- 删除已存在的表（如果需要重新创建）
-- DROP TABLE IF EXISTS online_users CASCADE;

CREATE TABLE IF NOT EXISTS online_users (
  -- 主键：使用 UUID 自动生成
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- 用户名：唯一，不能为空
  username TEXT NOT NULL UNIQUE,
  
  -- 头像颜色：存储十六进制颜色代码
  avatar_color TEXT NOT NULL,
  
  -- 最后活跃时间：自动设置为当前时间
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引：按最后活跃时间排序
CREATE INDEX IF NOT EXISTS online_users_last_seen_idx 
  ON online_users(last_seen DESC);

-- 添加表注释
COMMENT ON TABLE online_users IS '在线用户表';
COMMENT ON COLUMN online_users.id IS '用户唯一标识';
COMMENT ON COLUMN online_users.username IS '用户名（唯一）';
COMMENT ON COLUMN online_users.avatar_color IS '用户头像颜色（十六进制）';
COMMENT ON COLUMN online_users.last_seen IS '最后活跃时间';

-- ============================================
-- 3. 启用 Row Level Security (RLS)
-- ============================================

-- 为 messages 表启用 RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- 为 online_users 表启用 RLS
ALTER TABLE online_users ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. 创建 RLS 策略 - messages 表
-- ============================================

-- 删除已存在的策略（如果需要重新创建）
-- DROP POLICY IF EXISTS "Anyone can read messages" ON messages;
-- DROP POLICY IF EXISTS "Anyone can insert messages" ON messages;

-- 策略 1：允许所有人读取消息
CREATE POLICY "Anyone can read messages"
  ON messages
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 策略 2：允许所有人插入消息
CREATE POLICY "Anyone can insert messages"
  ON messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- 可选：允许用户删除自己的消息
-- CREATE POLICY "Users can delete own messages"
--   ON messages
--   FOR DELETE
--   TO authenticated
--   USING (username = current_user);

-- ============================================
-- 5. 创建 RLS 策略 - online_users 表
-- ============================================

-- 删除已存在的策略（如果需要重新创建）
-- DROP POLICY IF EXISTS "Anyone can read online users" ON online_users;
-- DROP POLICY IF EXISTS "Anyone can insert online users" ON online_users;
-- DROP POLICY IF EXISTS "Anyone can update online users" ON online_users;
-- DROP POLICY IF EXISTS "Anyone can delete online users" ON online_users;

-- 策略 1：允许所有人读取在线用户
CREATE POLICY "Anyone can read online users"
  ON online_users
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 策略 2：允许所有人插入在线用户
CREATE POLICY "Anyone can insert online users"
  ON online_users
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- 策略 3：允许所有人更新在线用户
CREATE POLICY "Anyone can update online users"
  ON online_users
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 策略 4：允许所有人删除在线用户
CREATE POLICY "Anyone can delete online users"
  ON online_users
  FOR DELETE
  TO anon, authenticated
  USING (true);

-- ============================================
-- 6. 创建函数：清理离线用户
-- ============================================

-- 创建函数：删除超过 5 分钟未活跃的用户
CREATE OR REPLACE FUNCTION cleanup_offline_users()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM online_users
  WHERE last_seen < NOW() - INTERVAL '5 minutes';
END;
$$;

-- 添加函数注释
COMMENT ON FUNCTION cleanup_offline_users IS '清理超过 5 分钟未活跃的在线用户';

-- 可选：创建定时任务（需要 pg_cron 扩展）
-- SELECT cron.schedule(
--   'cleanup-offline-users',
--   '*/5 * * * *',  -- 每 5 分钟执行一次
--   'SELECT cleanup_offline_users();'
-- );

-- ============================================
-- 7. 插入测试数据（可选）
-- ============================================

-- 插入一些测试消息
-- INSERT INTO messages (username, content, avatar_color) VALUES
--   ('Alice', '大家好！这是第一条消息 👋', '#FF6B6B'),
--   ('Bob', '你好 Alice！欢迎来到聊天室', '#4ECDC4'),
--   ('Charlie', '这个聊天室真不错！', '#45B7D1');

-- 插入一些测试在线用户
-- INSERT INTO online_users (username, avatar_color) VALUES
--   ('Alice', '#FF6B6B'),
--   ('Bob', '#4ECDC4'),
--   ('Charlie', '#45B7D1');

-- ============================================
-- 8. 验证创建结果
-- ============================================

-- 查看所有表
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE';

-- 查看 messages 表结构
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'messages'
ORDER BY ordinal_position;

-- 查看 online_users 表结构
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'online_users'
ORDER BY ordinal_position;

-- 查看所有策略
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename IN ('messages', 'online_users');

-- ============================================
-- 9. 性能优化建议
-- ============================================

-- 如果消息量很大，可以考虑分区表
-- CREATE TABLE messages_2024_01 PARTITION OF messages
--   FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- 如果需要全文搜索，可以创建全文索引
-- CREATE INDEX messages_content_search_idx 
--   ON messages 
--   USING gin(to_tsvector('english', content));

-- ============================================
-- 10. 清理脚本（谨慎使用！）
-- ============================================

-- 如果需要完全重置数据库，取消注释以下代码：
-- 
-- DROP TABLE IF EXISTS messages CASCADE;
-- DROP TABLE IF EXISTS online_users CASCADE;
-- DROP FUNCTION IF EXISTS cleanup_offline_users CASCADE;

-- ============================================
-- 完成！
-- ============================================

-- 执行成功后，你应该看到：
-- ✅ messages 表已创建
-- ✅ online_users 表已创建
-- ✅ 索引已创建
-- ✅ RLS 已启用
-- ✅ 策略已创建
-- ✅ 清理函数已创建

-- 下一步：
-- 1. 在 Supabase 控制台启用 Realtime
--    Database -> Replication -> 启用 messages 和 online_users
-- 
-- 2. 获取 API 密钥
--    Settings -> API -> 复制 URL 和 anon key
-- 
-- 3. 配置应用环境变量
--    frontend/.env 和 worker/.dev.vars

-- 祝你使用愉快！🚀
