import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vite 配置文件
// 文档: https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  
  // 开发服务器配置
  server: {
    port: 5173,
    host: true,  // 允许外部访问
  },
  
  // 构建配置
  build: {
    outDir: 'dist',
    sourcemap: false,
  }
})
