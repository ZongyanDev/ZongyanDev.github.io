# 兩天的預算，為什麼少了 0.67 元？

11 月有 1,000 元預算，查兩天，程式回傳 66 元。我先用一個失敗的測試找出小數在哪裡消失，再用一個跨月案例，決定什麼時候才該四捨五入。

## 讓原本的五個測試露出盲點

原本的例子把 11 月預算設成 3,000 元、12 月設成 3,100 元。兩個月都能整除，每天都是 100 元。即使程式把每天的零頭捨去，這五個測試也全會通過。

我把 11 月的預算改成 1,000 元，只查 1 日和 2 日。新測試在舊版得到這個結果。

```text
Expected: 66.67m
But was:  66m
```

[舊版計算](https://github.com/ZongyanDev/TDD/blob/c333a11a128ea0a02f7dee4f3e48e8920cb57bbd/TDD/TDD_Budget/BudgetService.cs)先用兩個整數相除，得到 33，再乘以 2。即使方法回傳的是 `decimal`，那時小數已經消失了。

## 跨月時，差一分錢就能看出順序

把計算換成 `decimal`，還有一個問題。每個月算完就取到小數第 2 位，會跟整筆查詢最後才取位得到相同答案嗎？

試著查 11 月 30 日和 12 月 1 日，每個月各用一天。

| 月份 | 月預算 | 當月天數 | 一天的預算 |
| --- | ---: | ---: | ---: |
| 11 月 | 1,000 | 30 | 33.33333… |
| 12 月 | 1,003 | 31 | 32.35483… |

逐月取位會得到 33.33 ＋ 32.35 ＝ **65.68 元**。保留小數加總，得到 65.68817…，最後四捨五入是 **65.69 元**。我把第二個答案寫進[跨月測試](https://github.com/ZongyanDev/TDD/blob/b3cd0656ed2b1a7e25900578367f8c748f0fab95/TDD/TDD_Budget/BudgetServiceTests.cs#L67-L72)。如果日後有人把進位搬進迴圈，這個測試就會失敗。

## 用同一個公式算每個月

升級到 .NET 10 後，我把計算搬到獨立的 `Budget.Core`。對外仍然接受 `DateTime`，通過起訖檢查後，就用 `DateOnly.DayNumber` 比較日曆日。

先取查詢起日和月初之中較晚的那天，再取查詢迄日和月底之中較早的那天。兩端都算進去，沒有交集就算零天。

```csharp
var from = Math.Max(firstDay, month.DayNumber);
var to = Math.Min(lastDay, month.DayNumber + daysInMonth - 1);
var coveredDays = Math.Max(0, to - from + 1);

total += (decimal)budget.Amount * coveredDays / daysInMonth;
```

在乘法之前轉型，還能避免大額預算乘上天數時超出 `int` 範圍。所有月份加完後，[BudgetService](https://github.com/ZongyanDev/TDD/blob/main/TDD/Budget.Core/BudgetService.cs) 才執行這一行。

```csharp
return decimal.Round(total, 2, MidpointRounding.AwayFromZero);
```

## 一次查兩天，跟查兩次單日有差嗎？

有。11 月每天各查一次，得到 33.33 ＋ 33.33 ＝ 66.66 元。一次查兩天則是 66.67 元。若要把每一天的金額入帳、月底又得剛好加回 1,000 元，還要另外決定剩下的 10 分錢分給哪些日子。

這次的 [22 個測試](https://github.com/ZongyanDev/TDD/blob/b3cd0656ed2b1a7e25900578367f8c748f0fab95/TDD/TDD_Budget/BudgetServiceTests.cs)涵蓋閏日、跨年和金額取位。想再看日期怎麼算，可以從[跨月查六天](/blog/counting-days/)開始。
