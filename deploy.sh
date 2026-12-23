#!/bin/bash
set -e

cd /www/wwwroot/codexplus.site

echo "📥 Pulling latest changes from main..."
git fetch origin main
git reset --hard origin/main

echo "🎨 Building Frontend first (zero broken dist window)..."
cd /www/wwwroot/codexplus.site/Frontend
npm ci --no-audit --no-fund || npm install --no-audit --no-fund
npm run build

echo "⚙️ Building & restarting Backend..."
cd /www/wwwroot/codexplus.site/Backend
npm ci --no-audit --no-fund || npm install --no-audit --no-fund
npm run build
pm2 restart codexplus-backend

echo "🚀 codexplus.site deployed successfully!"
