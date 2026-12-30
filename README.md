# 🎄聖誕節嚕 6塊肌猛男💪💪🎄

純前端 H5 搞笑療癒小遊戲。不需要後端、不需要 API 金鑰，**雙擊 `index.html` 就能玩**，手機和電腦都可以。

### 👉 [線上直接玩](https://dorasql.github.io/xmas-abs-game/)

## 遊戲畫面

<p align="center">
  <img src="docs/screenshots/1-home.jpg" width="240" alt="開場畫面">
  <img src="docs/screenshots/2-rub.jpg" width="240" alt="嚕腹肌：連擊、愛心雪花粒子、台詞氣泡">
  <img src="docs/screenshots/3-levelup.jpg" width="240" alt="升級到 Lv.2 外套半開">
</p>
<p align="center">
  <img src="docs/screenshots/4-challenge.jpg" width="240" alt="30 秒狂嚕挑戰">
  <img src="docs/screenshots/5-result.jpg" width="240" alt="挑戰結果與聖誕稱號">
  <img src="docs/screenshots/6-card.jpg" width="240" alt="IG 限動戰績分享圖卡">
</p>

| 開場 | 嚕腹肌 | 升級 |
|:---:|:---:|:---:|
| 害羞聖誕帽登場，虛線框就是腹肌區 | 連擊數字、愛心雪花、搞笑台詞 | 心動熱度條滿了就換裝 |
| **30 秒挑戰** | **結果** | **戰績圖卡** |
| 倒數 3、2、1 開始比手速 | 依分數給聖誕稱號 | 1080×1920，可下載分享 |

### 4 個階段

![Lv.1 害羞聖誕帽、Lv.2 外套半開、Lv.3 閃耀六塊肌、Lv.4 終極聖誕告白](docs/screenshots/0-stages.jpg)

Lv.1 害羞聖誕帽 → Lv.2 外套半開 → Lv.3 閃耀油光六塊肌 → Lv.4 終極聖誕告白彩蛋

## 怎麼玩
- 用手指（或滑鼠按住）在猛男的**腹肌區**左右摩擦，或連續點擊。
- 每嚕一下：腹肌 Q 彈晃動、噴出雪花／愛心／閃光、連擊數字、隨機聖誕台詞、俏皮音效。
- 心動熱度條集滿就升級，共 4 階段：Lv.1 害羞聖誕帽 → Lv.2 外套半開 → Lv.3 閃耀油光六塊肌 → Lv.4 終極聖誕告白彩蛋。
- 已解鎖的階段可以用上方 Lv 按鈕自由切換回顧。
- 右上角「🎵 音樂開／關」是背景音樂開關，🔊 是互動音效開關，兩個分開、都會記住。
- 背景音樂 `assets/bgm_lite.mp3` 會循環播放，音量 0.45（比音效小聲）。第一次點畫面才開始放，不會一打開網頁就突然有聲音。檔案找不到就安靜跳過，按鈕會顯示「🎵 沒音樂」。

## 兩種模式
| 模式 | 說明 |
|---|---|
| 🛋️ 無限療癒 | 沒有時間限制，累計嚕了幾下存在瀏覽器（localStorage），下次打開還在。 |
| ⏱️ 30 秒狂嚕挑戰 | 倒數 3、2、1 後開始 30 秒比手速，結束給搞笑稱號，可以一鍵產生 1080×1920（IG 限動尺寸）戰績圖卡下載或分享。 |

## 檔案
```
xmas-abs-game/
├─ index.html              遊戲頁面
├─ style.css               畫面樣式（紅金聖誕風、手機直式滿版）
├─ config.js               ★ 想改的東西都在這：圖片檔名、腹肌區位置、升級門檻、台詞、稱號
├─ characters.js           內建 4 階段 SVG 猛男插畫
├─ game.js                 遊戲主程式（觸控、粒子特效、音效、挑戰、圖卡）
├─ assets/                 4 階段圖片 stage1~4.webp、背景音樂 bgm_lite.mp3
├─ docs/screenshots/       README 用的遊戲畫面截圖
├─ 如何換成自己的圖.txt     3 步驟換圖教學
├─ README.md               就是這份
└─ HANDOVER.md             進度交接
```

## 換成自己的圖
看 `如何換成自己的圖.txt`。簡單說：把 `stage1.png`～`stage4.png` 丟進 `assets/`，重新整理就好；沒放的階段會自動用內建插畫。

## 可以調的設定（config.js）
- `zenLevels`：療癒模式升到 Lv.2/3/4 要累計幾下（預設 50 / 150 / 300）
- `challengeLevels`：挑戰模式一局內升級門檻（預設 40 / 100 / 180）
- `challengeSeconds`：挑戰秒數（預設 30）
- `stages[n].lines`：每個階段的台詞；`commonLines`、`missLines`、`comboShouts`
- `titles`：挑戰稱號與分數門檻
- `customZones`：你自己的圖每個階段的腹肌區位置（比例 0～1）

## 小規則
- 每秒最多算 20 下，避免亂刷。
- 點到腹肌以外的地方會提醒「腹肌在下面啦」，不算分。
- 頁面已禁止雙擊縮放、反白文字、滑動時跟著捲動。
- iPhone 實體靜音鍵打開時，網頁音效也會沒聲音，這是 iPhone 的限制。

## 放上網路
這個 repository 已經開了 GitHub Pages，網址是 https://dorasql.github.io/xmas-abs-game/ 。
改了檔案、推上 GitHub 之後，等 1～2 分鐘網址就會更新。

😺 如果覺得這個專案還不錯，歡迎幫我點一顆 ⭐ Star！  
😺 If you find this project helpful, feel free to leave a ⭐ Star!
