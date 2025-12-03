#!/bin/bash

# ============================================
# 项目启动脚本
# ============================================
# 
# 使用方法：
# chmod +x start.sh
# ./start.sh
# ============================================

echo "🚀 启动 Hono Chat Demo..."
echo ""

# 检查 pnpm 是否安装
if ! command -v pnpm &> /dev/null; then
    echo "❌ 错误：pnpm 未安装"
    echo "请先安装 pnpm："
    echo "  npm install -g pnpm"
    exit 1
fi

echo "✅ pnpm 已安装"

# 检查依赖是否已安装
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    pnpm install
    echo "✅ 依赖安装完成"
else
    echo "✅ 依赖已安装"
fi

# 检查前端环境变量
if [ ! -f "frontend/.env" ]; then
    echo "⚠️  警告：frontend/.env 文件不存在"
    echo "请先配置环境变量："
    echo "  cd frontend"
    echo "  cp .env.example .env"
    echo "  # 编辑 .env 文件，填入 Supabase 信息"
    echo ""
    read -p "是否继续启动？(y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 检查 Worker 环境变量
if [ ! -f "worker/.dev.vars" ]; then
    echo "⚠️  警告：worker/.dev.vars 文件不存在"
    echo "请先配置环境变量："
    echo "  cd worker"
    echo "  cp .dev.vars.example .dev.vars"
    echo "  # 编辑 .dev.vars 文件，填入 Supabase 信息"
    echo ""
    read -p "是否继续启动？(y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo ""
echo "🎉 准备就绪！"
echo ""
echo "启动服务..."
echo "  - Worker: http://localhost:8787"
echo "  - Frontend: http://localhost:5173"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

# 启动服务
pnpm dev
