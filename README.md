# ZongyanDev 的個人網站

[首頁](https://zongyandev.github.io/) · [技術筆記](https://zongyandev.github.io/blog/) · [公開作品](https://zongyandev.github.io/projects/) · [開發工具](https://zongyandev.github.io/tools/) · [關於](https://zongyandev.github.io/about/)

## 發布一篇文章

1. 在 [posts](posts/) 新增 UTF-8 Markdown 檔。檔名用 `YYYY-MM-DD-英文短名.md`，例如 `2026-12-14-first-note.md`。短名只用小寫英數及連字號，同一個短名只能用一次。
2. 第一行是 `# 標題`，空一行後寫一段摘要，然後開始正文。列表會使用首段作為摘要。日期來自檔名，不代表排程日期。
3. 文章放入 `main` 後，[Publish site](https://github.com/ZongyanDev/ZongyanDev.github.io/actions/workflows/pages.yml) 會自動測試、建置與部署。上例會出現在 `/blog/first-note/`。更新同一篇文章時，保留英文短名就能沿用原網址。

```markdown
# 我的第一篇開發筆記

這裡用一句話說明遇到的問題和解法。

## 重現問題

寫下可以重現的輸入、實際輸出和預期結果。
```

支援 Markdown 表格、程式碼區塊與一般連結。圖片放在 `assets/` 裡，使用 `![替代文字](/assets/example.webp)`。原始 HTML 會當作文字顯示。這是公開 Repo，請把草稿和機密留在本機。底線開頭的檔案雖然不會生成文章，提交到 Repo 後仍可被讀取。

## 本機預覽

使用 Node.js 24、npm 和 PowerShell 7。在網站根目錄執行以下指令。

```powershell
npm.cmd ci --ignore-scripts
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

開啟 [本機預覽](http://127.0.0.1:5188/)。編輯後在另一個終端機再次執行 `npm.cmd run build`，再重新整理。按 Ctrl+C 停止預覽。網站使用根路徑，請透過 HTTP 開啟。

## 維護方式

- `index.html` 提供共用頁首、頁尾及首頁，`scripts/build.mjs` 生成各頁、列表與 sitemap。主題選擇保存在訪客瀏覽器。
- `posts/` 依日期新到舊排序。同日以短名排序，首頁顯示最新三篇。
- `projects.js` 於建置及瀏覽作品頁時取得公開 Repo，不使用訪客憑證。排除 Fork、已封存及個人首頁 Repo。若 GitHub API 無法連線，瀏覽器保留建置結果，建置時則有 `scripts/public-repos.json` 可用。若專案轉為私人或移除，請同步檢查這份備援資料。
- `tools.js` 負責 JSON 和標題轉網址工具。處理輸入時不做網路傳送，使用者按複製才寫入剪貼簿。
- 只部署 `dist/`。建置會檢查內部連結、重複網址與檔名日期。既有發行版保留到下一次成功部署。工作流程可手動重新執行，不需在原始碼填入金鑰。
