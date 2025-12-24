# 素材管理系統

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

一個專為團隊設計的智慧素材管理平台，具備 AI 以圖搜圖功能，有效防止素材重複使用。

## ✨ 核心功能

- 🎯 **自動編號管理** - 上傳即自動生成唯一編號 (YYYYMMDD-0001)
- 🔍 **AI 以圖搜圖** - 使用 CLIP 模型檢測圖片相似度，防止重複
- 📚 **素材庫管理** - 瀏覽、搜尋、篩選所有素材
- ✅ **使用狀態追蹤** - 標記已使用/未使用，避免重複利用
- 📊 **統計分析** - 管理員查看使用趨勢和數據
- 👥 **三級權限** - 管理員/上傳者/查詢者角色管理

## 🛠️ 技術架構

### 前端
- **Next.js 14** - React 框架
- **TypeScript** - 類型安全
- **Tailwind CSS** - UI 樣式
- **Lucide React** - 圖示庫

### 後端
- **Supabase** - 資料庫 + 認證 + 儲存
- **PostgreSQL** - 關聯式資料庫
- **pgvector** - 向量搜尋擴充

### AI 服務
- **Replicate** - AI 模型託管
- **CLIP** - 圖像特徵提取
- **Cosine Similarity** - 相似度計算

### 部署
- **Vercel** - 前端部署
- **GitHub** - 版本控制

## 📋 系統需求

- Node.js 18+
- npm 或 yarn
- Supabase 帳號
- Replicate 帳號 (需充值 $10)
- Vercel 帳號 (可選)

## 🚀 快速開始

### 1. 克隆專案
```bash
git clone https://github.com/your-username/material-management-system.git
cd material-management-system
```

### 2. 安裝依賴
```bash
npm install
```

### 3. 設定環境變數
複製 `.env.example` 為 `.env.local`，並填入您的 API 金鑰：

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
REPLICATE_API_TOKEN=your_replicate_token
```

### 4. 設定資料庫
在 Supabase SQL Editor 中執行：
1. `supabase-setup.sql` - 建立資料表
2. `storage-setup.sql` - 設定儲存空間

### 5. 啟動開發伺服器
```bash
npm run dev
```

開啟 http://localhost:3000

## 📖 文件

- [部署指南](./DEPLOYMENT_GUIDE.md) - 完整部署步驟
- [使用手冊](./USER_MANUAL.md) - 功能使用說明

## 👥 使用者角色

| 角色 | 上傳 | 標記使用 | 瀏覽 | 搜圖 | 統計 |
|------|------|----------|------|------|------|
| 管理員 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 上傳者 | ✅ | ✅ | ✅ | ✅ | ❌ |
| 查詢者 | ❌ | ❌ | ✅ | ✅ | ❌ |

## 💰 費用估算

| 服務 | 免費額度 | 預估月費 |
|------|----------|----------|
| Supabase | 500MB DB + 1GB 儲存 | $0-25 |
| Replicate | - | $5-20 |
| Vercel | 100GB 流量/月 | $0 |
| **總計** | | **$5-45** |

## 🔒 安全性

- ✅ Row Level Security (RLS) 啟用
- ✅ JWT 身份驗證
- ✅ 角色權限控制
- ✅ API 金鑰環境變數隔離

## 📊 資料庫架構

### 主要資料表

- `materials` - 素材主表
- `material_groups` - 素材群組
- `user_roles` - 使用者角色
- `material_usage_history` - 使用歷史

### Storage Buckets

- `materials` - 原始檔案
- `thumbnails` - 縮圖

## 🤝 貢獻

歡迎提交 Issue 和 Pull Request！

## 📄 授權

MIT License

## 🙏 致謝

- [Next.js](https://nextjs.org/)
- [Supabase](https://supabase.com/)
- [Replicate](https://replicate.com/)
- [Tailwind CSS](https://tailwindcss.com/)

---

Made with ❤️ for efficient team collaboration
