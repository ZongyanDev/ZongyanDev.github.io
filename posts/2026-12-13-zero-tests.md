# CI 亮綠燈，真的有跑到測試嗎？

我在 TDD 專案裡多加了一道檢查。即使測試指令正常結束，只要報告裡沒有任何實際執行的測試，這次建置就會失敗。

## 把「有跑」和「通過」分開看

這個專案最早有 5 個 NUnit 案例，[重構後](/blog/budget-refactor/)增加到 22 個。調整專案路徑或測試套件時，我會先檢查有幾個案例被執行，再看其中有幾個通過。

假設這次結果是 0 個失敗。這句話同時容許兩種結果。

- 執行 5 個，通過 5 個。
- 執行 0 個，沒有任何案例可以失敗。

要讓第二種情況也被發現，工作流程需要一個代表實際執行數量的訊號。

## 先產生這一次的 TRX

以下指令可在 [TDD 專案](https://github.com/ZongyanDev/TDD) 根目錄用 PowerShell 7 執行。每次建立新的報告目錄，可以避免讀到前一次留下的檔案。

```powershell
$results = Join-Path $PWD ("TestResults/" + [guid]::NewGuid())
dotnet test ./TDD/TDD.sln -c Release `
  --collect "XPlat Code Coverage" `
  --logger trx --results-directory $results
if ($LASTEXITCODE -ne 0) { throw 'Test command failed.' }
```

這個版本使用 .NET 10 SDK。`--logger trx` 產生測試結果，`--collect` 另外收集程式碼覆蓋率。

## 再檢查實際執行數

TRX 是 XML 檔。讀取每份報告裡的 `Counters.executed` 再加總，就能判斷這次有沒有跑到測試。

```powershell
$executed = 0
foreach ($file in Get-ChildItem -LiteralPath $results -Filter *.trx) {
    [xml]$report = Get-Content -LiteralPath $file.FullName -Raw
    $executed += [int]$report.TestRun.ResultSummary.Counters.executed
}
if ($executed -lt 1) { throw 'No tests executed.' }
Write-Output "Executed $executed tests."
```

[GitHub Actions 工作流程](https://github.com/ZongyanDev/TDD/blob/main/.github/workflows/dotnet.yml)使用乾淨的 runner，呼叫[檢查腳本](https://github.com/ZongyanDev/TDD/blob/main/scripts/Test-Results.ps1)讀取執行數和覆蓋率，再將報告另存為可下載的檔案。指令失敗和執行數為零，兩者都會讓工作流程失敗。

## 這道檢查的界線

如果原本 5 個案例只跑了 1 個，總數仍然大於零。尤其當一份 solution 有多個測試專案時，其中一個專案完全沒跑，其他專案還是可能讓總數過關。

這時可以為每個測試專案分開產生報告，逐一檢查。先確定每個專案都有執行，再決定哪些關鍵案例必須出現在報告裡。
