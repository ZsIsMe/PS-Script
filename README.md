# LabelPlus PS-Script

![img](pic.jpg)

## 🆕 新增功能：涂白文件夾 (overlay-manual)

### 功能特點
- **智能圖層管理**：新增 `overlay-manual` 圖層，用於手動編輯和背景處理
- **涂白文件夾支援**：可指定專門存放預處理圖片的文件夾
- **智能文件匹配**：支援不同後綴名匹配（如 `page01.png` 可匹配 `page01.jpg`）
- **自動回退機制**：找不到涂白圖片時自動使用背景圖層內容

### 使用方式
1. 在UI的"輸入"面板中設定**涂白文件夾**路徑（可選）
2. 在涂白文件夾中放置與原圖同名的預處理圖片
3. 執行導入，系統會自動使用涂白圖片作為 `overlay-manual` 圖層

### 適用場景
- 複雜背景需要手動預處理
- 自動涂白效果不理想時的補充方案
- 批量處理已預先涂白的圖片
- 對背景處理品質有特殊要求的專業翻譯

### 圖層結構

```mermaid
graph TD
    A["PSD檔案結構"] --> B["文本圖層"]
    A --> C["功能圖層"]
    
    B --> B1["框內 (圖層分組)"]
    B --> B2["框外 (圖層分組)"]
    B --> B3["旁白 (圖層分組)"]
    B --> B4["_Label (序號分組) [可選]"]
    
    B1 --> B1a["翻譯文本1"]
    B1 --> B1b["翻譯文本2"]
    B2 --> B2a["標題文本"]
    B4 --> B4a["1, 2, 3... (序號標記)"]
    
    C --> C1["dialog-overlay (自動涂白圖層) [可選]"]
    C --> C2["overlay-manual (手動編輯圖層) [新增]"]
    C --> C3["bg (背景圖層)"]
    
    C2 --> C2a["來源1: 涂白文件夾中的圖片 [優先]"]
    C2 --> C2b["來源2: 複製背景圖層 [回退]"]
    
    style C2 fill:#e8f5e8,stroke:#2e7d32,stroke-width:3px
    style C2a fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    style C2b fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
```

---

## 概述

### 直接導入已有 PSD（與圖源模式互斥）

在「輸入」面板填寫 **PSD導入路徑**，即可直接以已有 PSD 的副本添加翻譯文字。

1. 選擇翻譯文本和 PSD 文件夾。文件按主檔名匹配，例如文本中的 `001.png` 對應 `001.psd`；只匹配所選文件夾，不搜尋子文件夾。
2. 點擊「檢查匹配結果」，並選擇需要導入的圖片和翻譯分組。
3. 選擇與 PSD 來源不同的輸出目錄，輸出類型選 PSD，執行導入。

填寫 PSD 路徑後，圖源、涂白文件夾、按順序匹配、替換後綴、模板和自動涂白設定會停用；清空 PSD 路徑即可恢復原流程。

PSD 模式複製整份文檔，保留原圖層、分組及蒙版，並在原內容上方建立翻譯文字。輸出分辨率由 PPI 設定控制；取消勾選時保留原 PSD 分辨率。不新增 `bg`、`overlay-manual` 或 `dialog-overlay`；原 PSD 中已有的同名圖層會保留。原始 PSD 不會被保存修改。若原 PSD 已在 Photoshop 打開，也不會將其關閉。

### OpenType 文字選項

在「樣式」的「字體」下方，可分別勾選「自由連字」和「舊樣式」。預設開啟自由連字，關閉舊樣式。舊設定檔若缺少這兩項也會使用預設值，之後會記住上次選擇。

兩項設定只套用到新匯入的譯文，不必勾選「字體」。使用 Meo 或模板字體時也能設定，實際字形取決於所選字體的支援。

### 共用的輸出 PPI 與文字抗鋸齒設定

- **設定輸出 PPI**：位於「輸出」面板，預設勾選、數值為 **72**。可改成其他正整數；取消勾選時，PSD 模式保留原 PSD 分辨率，圖源模式沿用圖源分辨率。兩種模式都在底圖裝配完成後、添加譯文之前套用設定，不重新採樣、不改變畫布像素尺寸。原有強制 72 PPI 的處理已移除。
- **消除鋸齒**：位於「樣式」面板，可選無、銳利、犀利、渾厚、平滑。預設不勾選，下拉選項預設平滑；勾選後只覆寫新導入譯文的抗鋸齒方式，保留原 PSD 已有文字的抗鋸齒設定。
- 兩項都記住啟用狀態及上次選擇。舊設定檔缺少 PPI 欄位時，使用預設的 72 PPI。字號維持以 pt 設定，因此改變 PPI 會改變相同指定字號對應的像素大小。

LabelPlus是一个用于图片翻译的工具包，本工程是其中的Photoshop文本导入工具，它读入翻译文本，并将文本逐条添加到PSD档中。

脚本用到的开源项目：
* [xtools(BSD license)](http://ps-scripts.sourceforge.net/xtools.html)中部分工具函数及UI框架
* [JSON Action Manager](http://www.tonton-pixel.com/json-photoshop-scripting/json-action-manager/index.html)中的JSON解析库

功能一览：

* 解析LabelPlus文本 创建对应文本图层
* 允许选择性导入部分文件、分组
* 允许更换图源：可使用不同尺寸、可根据顺序自动匹配文件名（图片顺序、数量必须相同）、可替换图源后缀名
* **🆕 涂白文件夹支援**：可指定涂白文件夹，自動載入預處理圖片到overlay-manual圖層
* **🆕 智能文件匹配**：支援不同後綴名的文件匹配（如.png匹配.jpg）
* 自定义自动替换文本规则（如自动将`！？`替换为`!?`）
* 格式设置：字体、字号、行距、文本方向
* 可设置自定义动作：每导入一段文字后，执行动作；打开、关闭文档时执行动作
* 根据标号位置自动涂白（实验功能）

## 开发方法

### requirement
* typescript
* python

```
$ sudo apt install python nodejs
$ sudo npm install -g typescript yarn
$ npm config set registry https://registry.npmmirror.com
$ yarn config set registry https://registry.npmmirror.com
```

### build

```
$ cd PS-Script
$ yarn install
$ ./build.sh
```

建置完成後，會在 `build/` 目錄生成 `LabelPlus_Ps_Script_ZS.jsx` 腳本文件，可直接在 Photoshop 中使用。

PSD 導入邏輯的模擬檢查（不啟動 Photoshop）：

```sh
node node_modules/typescript/bin/tsc -p . --outFile build/app.js
node tests/psd_import.test.js
```

勾選「居中對齊」時，譯文以文字自身邊界的中心對齊標記的 `(x, y)`；文字旋轉後仍保持此中心，描邊等圖層效果不參與中心計算。這項定位共用於 PSD 及一般圖源模式。

如需在本機 Photoshop 驗證旋轉定位，先建置 `build/app.js`，再執行 `python tests/prepare_rotation_test.py`，並在 Photoshop 執行生成的 `build/rotation-test.jsx`。測試會建立及關閉臨時文檔，驗證橫排／直排、6 種角度、72／300 PPI 共 24 組，並在 `build/` 寫入 `rotation-results.json` 和修正前後對比 PNG。


### Meo 著重號與注釋

文字條目可附加 `customStyles.annotations`，保留原有 `transMap` 和正文。每段以原文 UTF-16 的 `start`（含）、`end`（不含）指定範圍。`type: "emphasis"` 加上逐字著重號，`type: "ruby", text: "CAMBRIDGE"` 加上小字。未知樣式忽略，沒有標註的文字沿用原匯入流程。

匯入後，正文與標註保留在同一個可編輯文字圖層。注釋使用有效文字字級和字體，英文數字轉全形，以 `2.5 + 0.33 × 注釋字數 / 正文字數` 計算縮放。額外標註行與相鄰正文使用 `0.7 × 0.9` 和 `0.7 / 0.9` 倍行距。著重號採 Adobe Fan Heiti Std 的 `·`，排除半形文字、空白及 CJK 標點。重疊著重號與注釋分列，其他同列標註合併排列。範圍若跨行，注釋按有效正文比例分配一次。

標註依 Meo 原文字元範圍運作。若匯入時的自訂文字替換改變原文，會記錄訊息並略過該框標註，避免標錯文字。CRLF 會轉成單個 Photoshop 換行並映射範圍。

驗證指令 `node tests/annotations.test.js`。這些檢查含資料、行距與樣式規劃，Photoshop 實機效果另以隔離文件驗證。執行 `python3 tests/prepare_annotation_test.py` 準備 `build/annotations-test.jsx`，在 Photoshop 執行該檔會新建並關閉臨時文件，輸出 `build/annotations-result.png` 與 `build/annotations-report.json`。橫排標註和相鄰正文採 1.12 倍行距，保持旋轉後可讀。注釋縮放換算為實際 point size，使 Photoshop 的混合字級行正確排版。
