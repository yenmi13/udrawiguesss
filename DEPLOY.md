# 部署指南 - 你畫我來猜

## 🚀 Vercel 部署步驟

### 1. 準備工作

確保你有：
- GitHub 帳號
- Vercel 帳號（可以用 GitHub 登入）
- Gemini API Key

### 2. 推送到 GitHub

```bash
git add .
git commit -m "Add Vercel API routes for production deployment"
git push origin main
```

### 3. 在 Vercel 部署

1. 前往 [https://vercel.com](https://vercel.com)
2. 點擊 "Add New Project"
3. 選擇你的 GitHub repository: `你畫我來猜`
4. 點擊 "Import"

### 4. 設定環境變數

在 Vercel 專案設定中：
1. 前往 "Settings" → "Environment Variables"
2. 新增變數：
   - **Name**: `GEMINI_API_KEY`
   - **Value**: 你的 Gemini API Key (從 .env.local 複製)
   - **Environment**: 選擇 "Production", "Preview", "Development" 全部勾選
3. 點擊 "Save"

### 5. 部署

1. 點擊 "Deploy"
2. 等待部署完成（約 1-2 分鐘）
3. 部署完成後，Vercel 會給你一個網址，例如：`https://your-project.vercel.app`

### 6. 更新前端 API 網址

部署完成後：
1. 複製你的 Vercel 網址
2. 編輯 `services/gemini.ts` 第 3 行：
   ```typescript
   const API_BASE = import.meta.env.PROD
     ? 'https://your-project.vercel.app/api'  // 改成你的 Vercel 網址
     : '/api';
   ```
3. 推送更新：
   ```bash
   git add services/gemini.ts
   git commit -m "Update API base URL"
   git push
   ```
4. Vercel 會自動重新部署

### 7. 完成！

現在你可以分享 Vercel 網址給家人玩了！

---

## 💰 費用說明

**Vercel 免費方案包含：**
- ✅ 無限個人專案
- ✅ 每月 100GB 頻寬
- ✅ 自動 HTTPS
- ✅ 自動部署

**Gemini API 費用：**
- gemini-2.0-flash-thinking: 免費額度很高
- 預估每月使用 50 次遊戲 ≈ 2-5 TWD
- 免費額度用完才會收費

總計：**每月約 0-5 TWD**（遠低於 50 TWD 預算）

---

## 🔧 本地開發

如果要在本地測試 API：

```bash
# 安裝 Vercel CLI
npm i -g vercel

# 在專案目錄執行
vercel dev
```

這會在 `http://localhost:3000` 啟動完整的 Vercel 環境，包含 API routes。

---

## ❓ 常見問題

**Q: API 呼叫失敗怎麼辦？**
A: 檢查 Vercel 的 Environment Variables 是否正確設定 `GEMINI_API_KEY`

**Q: 如何查看 API 使用量？**
A: 在 Vercel Dashboard → Functions → Logs 可以查看 API 呼叫記錄

**Q: 想改回 GitHub Pages 部署？**
A:
1. 把 `vite.config.ts` 的 `base` 改回 `'/udrawiguesss/'`
2. 把 `services/gemini.ts` 改回直接呼叫 Gemini（但 API Key 會暴露）
3. 不建議這麼做！

**Q: 家人說遊戲太慢？**
A: Vercel 在台灣可能有延遲，可以考慮：
1. 改用 Cloudflare Pages + Workers (更快)
2. 或自己架設伺服器

---

需要幫助？隨時問我！
