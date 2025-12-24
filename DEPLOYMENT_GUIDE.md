# 素材管理系統 - 部署指南

## 🎯 系統概述

這是一個完整的素材管理與防重複系統，具備以下功能：
- ✅ 素材上傳與自動編號
- ✅ AI 以圖搜圖 (防重複)
- ✅ 素材庫瀏覽與管理
- ✅ 使用狀態標記
- ✅ 統計資料分析
- ✅ 三級權限管理 (管理員/上傳者/查詢者)

---

## 📋 部署前準備

您已完成的設定：
- ✅ Supabase 帳號與專案
- ✅ Replicate 帳號與 API Token ($10 已充值)
- ✅ Vercel 帳號
- ✅ GitHub 帳號

---

## 🚀 部署步驟

### 步驟 1: 設定 Supabase 資料庫 (5 分鐘)

1. **登入 Supabase**: https://supabase.com
2. **進入您的專案**: `material-system`
3. **開啟 SQL Editor**: 左側選單 → SQL Editor
4. **執行資料庫設定**:
   - 新增查詢 → 貼上 `supabase-setup.sql` 的內容
   - 點擊 **RUN** 執行
   - 等待完成 (約 10 秒)

5. **設定 Storage Buckets**:
   - 新增查詢 → 貼上 `storage-setup.sql` 的內容
   - 點擊 **RUN** 執行

### 步驟 2: 上傳程式碼到 GitHub (5 分鐘)

1. **登入 GitHub**: https://github.com
2. **建立新專案**:
   - 點擊右上角 `+` → New repository
   - Repository name: `material-management-system`
   - 選擇 **Public** 或 **Private**
   - 不要勾選任何初始化選項
   - 點擊 **Create repository**

3. **上傳檔案**:
   - 下載並解壓縮 `material-system-production.zip`
   - 在 GitHub 專案頁面，點擊 **uploading an existing file**
   - 拖放整個 `material-system-production` 資料夾的所有檔案
   - Commit message 輸入: `Initial commit`
   - 點擊 **Commit changes**

### 步驟 3: 部署到 Vercel (5 分鐘)

1. **登入 Vercel**: https://vercel.com
2. **匯入專案**:
   - 點擊 **Add New...** → **Project**
   - 找到 `material-management-system` 專案
   - 點擊 **Import**

3. **設定環境變數**:
   在 Environment Variables 區域，新增以下 4 個變數：

   ```
   NEXT_PUBLIC_SUPABASE_URL
   值: https://rrptkhmtnekccbqvsiof.supabase.co

   NEXT_PUBLIC_SUPABASE_ANON_KEY
   值: sb_publishable_fgNPTem95p1N782iIPmwRg_ArpUwSda

   SUPABASE_SERVICE_ROLE_KEY
   值: sb_secret_MIzY1MOf3vz4MBipP52i8Q_WBz9WFRU

   REPLICATE_API_TOKEN
   值: r8_8cGRbo1r9I4FFinzV6wnhvUz1NJywOR2eNhT5
   ```

4. **開始部署**:
   - 點擊 **Deploy**
   - 等待 2-3 分鐘完成部署
   - 部署成功後，複製您的網站網址

### 步驟 4: 建立管理員帳號 (3 分鐘)

1. **前往 Supabase → Authentication → Users**
2. **點擊 Add user → Create new user**
3. **輸入您的 Email 和密碼**，例如：
   - Email: `admin@yourcompany.com`
   - Password: `YourSecurePassword123`
   - Auto Confirm User: **勾選**

4. **複製 User UID**: 點擊新建的使用者，複製 UID (格式: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

5. **設定為管理員**:
   - 前往 SQL Editor
   - 執行以下 SQL (替換 YOUR_USER_UID):
   ```sql
   INSERT INTO user_roles (user_id, role)
   VALUES ('YOUR_USER_UID_HERE', 'admin');
   ```

---

## ✅ 測試系統

1. **開啟您的 Vercel 網址**
2. **使用管理員帳號登入**
3. **測試功能**:
   - 上傳素材 → 檢查自動編號
   - 瀏覽素材庫 → 標記已使用
   - 以圖搜圖 → 上傳圖片測試防重複
   - 統計資料 → 查看數據

---

## 👥 新增其他使用者

### 新增上傳者 (Uploader)
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('USER_UID_HERE', 'uploader');
```

### 新增查詢者 (Viewer)
```sql
INSERT INTO user_roles (user_id, role)
VALUES ('USER_UID_HERE', 'viewer');
```

---

## 💰 費用說明

- **Supabase**: 免費額度 (500MB 資料庫 + 1GB 儲存)
- **Replicate**: $10 已充值，預計可使用數個月
- **Vercel**: 免費額度 (100GB 流量/月)

**預估月費**: $0-10 (初期免費額度足夠)

---

## 🆘 常見問題

### Q: 登入後看不到任何功能？
A: 確認已執行步驟 4，將使用者設定為管理員角色

### Q: 上傳圖片後沒有反應？
A: 檢查 Vercel 環境變數是否正確設定

### Q: 以圖搜圖失敗？
A: 確認 Replicate API Token 正確，且已充值 $10

### Q: 忘記密碼？
A: 前往 Supabase → Authentication → Users → 點擊使用者 → Send password recovery email

---

## 📞 需要協助

如果部署過程遇到問題：
1. 檢查錯誤訊息
2. 確認所有環境變數正確
3. 確認 Supabase SQL 腳本已執行
4. 確認使用者已設定角色

---

## 🎉 部署完成！

恭喜！您的素材管理系統已成功部署。
現在您的團隊可以開始使用完整的防重複素材管理功能了！
