# BetterArtstation2Obsidian

> A Chrome Extension that exports ArtStation artworks to Obsidian Markdown notes with one click.

**[中文说明在下方 ↓](#中文说明)**

---

## ✨ Features

- **One-click export** — click the extension icon on any ArtStation artwork page to export instantly
- **4K image deduplication** — filters out low-res duplicates, keeps only the highest quality version of each image
- **Full metadata** — extracts title, author, publish date, tags and generates clean YAML frontmatter
- **Image captions** — preserves per-image caption text
- **YouTube support** — detects embedded YouTube videos, inserts thumbnail and link
- **Auto date suffix** — appends month-day to filename, e.g. `Artist - Title 5-21.md`
- **Dual export modes** — Obsidian URI (recommended) + browser download fallback
- **Obsidian-compatible tags** — auto-sanitizes tags (lowercase, spaces → underscores)

---

## 🚀 Quick Install (Beginner-Friendly)

### Option A — Download ZIP from Releases (Recommended)

1. Go to the **[Releases](https://github.com/poe12poe/BetterArtstation2Obsidian/releases)** page
2. Download **`BetterArtstation2Obsidian.zip`** and unzip it anywhere
3. Open Chrome → address bar → `chrome://extensions/`
4. Top-right: enable **Developer mode**
5. Click **Load unpacked** → select the unzipped **`extension/`** folder
6. Done! The extension icon appears in your toolbar

### Option B — Clone with Git

```bash
git clone https://github.com/poe12poe/BetterArtstation2Obsidian.git
```

Then follow steps 3–6 above.

### Pin to Toolbar (Optional but Recommended)

Click the puzzle icon 🧩 in Chrome's top-right → find **BetterArtstation2Obsidian** → click **Pin**.

---

## 📖 How to Use

1. Open any ArtStation artwork page (URL like `https://www.artstation.com/artwork/xxxxxx`)
2. Click the extension icon
3. **First time only** — configure in the popup:
   - **Vault Name**: your Obsidian vault name (shown in the bottom-left of Obsidian). If your vault is on a network drive or non-default path, enter the full absolute path (e.g. `E:\Obsidian\MyVault`)
   - **Save Folder**: defaults to `ArtStation`, change as needed
4. Wait for the green **"Ready to export"** status
5. Click **"Export to Obsidian"**

> After export, open Obsidian — the new Markdown note will appear in your configured folder. Images load directly from ArtStation's CDN.

---

## ⚙️ Export Modes

| Mode | When to use |
|---|---|
| **Obsidian URI** (recommended) | Works in most cases — auto-opens Obsidian and creates the file |
| **Browser Download** | When artwork has many images (long URL) or URI mode fails — the extension will prompt you |

> The extension automatically switches to download mode when the generated URI exceeds 7500 characters.

---

## ⚠️ Notes

- **Reload the page** after reloading/updating the extension in Chrome's extensions manager (press F5 on the ArtStation tab)
- **Artwork pages only** — works only on `artstation.com/artwork/` URLs
- Images are embedded as remote links (not downloaded locally), loaded from ArtStation's CDN

---

## 📁 Project Structure

```
BetterArtstation2Obsidian/
├── extension/              # Load this folder in Chrome
│   ├── manifest.json       # MV3 config
│   ├── content.js          # Page scraping & image filtering
│   ├── popup.html          # Extension popup UI
│   ├── popup.js            # Export logic
│   ├── styles.css          # Popup styles
│   └── icons/              # Extension icons (16x16, 48x48, 128x128)
└── README.md
```

---

## 🛠️ Tech Stack

- Chrome Extension Manifest V3
- Vanilla JavaScript (zero dependencies)
- Obsidian URI Protocol
- JSON-LD structured data parsing

---

## 📄 License

MIT License — free to use, modify and distribute.

---

---

## 中文说明

> 一个 Chrome 插件，在浏览 ArtStation 作品页面时，**一键导出为 Markdown 笔记，自动保存到 Obsidian**。

---

## ✨ 功能特性

- **一键导出**：在任意 ArtStation 作品页面点击插件图标，即可完成导出
- **4K 高清去重**：自动过滤低分辨率重复图，只保留每张图的最高清版本
- **完整元数据**：自动提取作品标题、作者、发布时间、标签等信息，生成规范的 YAML frontmatter
- **图文说明**：保留每张图片附带的 Caption 文字说明
- **YouTube 视频支持**：自动提取页面中嵌入的 YouTube 视频，插入高清封面及链接
- **自动日期后缀**：文件名自动附加月-日后缀，例如 `Artist - Title 5-21.md`
- **双重导出方式**：支持 Obsidian URI 自动导入（推荐）和浏览器下载两种模式
- **Obsidian 标签合规**：标签自动清理（去空格、转小写、空格转下划线）

---

## 🚀 安装步骤（小白友好）

### 方法一：从 Releases 下载 ZIP（推荐）

1. 前往本仓库的 **[Releases](https://github.com/poe12poe/BetterArtstation2Obsidian/releases)** 页面
2. 下载 **`BetterArtstation2Obsidian.zip`** 并解压到任意位置
3. 打开 Chrome，地址栏输入 `chrome://extensions/` 回车
4. 右上角开启 **"开发者模式（Developer mode）"** 开关
5. 点击 **"加载已解压的扩展程序（Load unpacked）"**
6. 选择解压后的 **`extension/`** 文件夹（注意：选 `extension` 子文件夹，不是整个项目根目录）
7. 安装成功，插件图标出现在工具栏

### 方法二：克隆代码仓库

```bash
git clone https://github.com/poe12poe/BetterArtstation2Obsidian.git
```

然后执行上方步骤 3–7。

### 固定到工具栏（可选但推荐）

点击 Chrome 右上角拼图图标 🧩 → 找到 **BetterArtstation2Obsidian** → 点 **"固定（Pin）"**。

---

## 📖 使用方法

1. 打开任意 ArtStation 作品详情页（URL 格式：`https://www.artstation.com/artwork/xxxxxx`）
2. 点击右上角的插件图标
3. **首次使用**：在弹窗中配置以下两项（之后会自动记住）：
   - **Obsidian Vault 名称**：填写你的 Vault 名称（即 Obsidian 左下角显示的名字）。若 Vault 在网络盘或非默认路径，可直接填写完整绝对路径（例如 `E:\Obsidian\MyVault`）
   - **保存目标文件夹**：默认 `ArtStation`，可自行修改
4. 等待状态变为绿色 **"已就绪，可以导出"**
5. 点击 **"导出到 Obsidian"** 按钮

> 导出后直接打开 Obsidian，在你配置的文件夹下就能看到新建的 Markdown 笔记，图片会从 ArtStation CDN 自动加载显示。

---

## ⚙️ 导出方式说明

| 模式 | 适用场景 |
|---|---|
| **Obsidian URI**（推荐） | 绝大多数情况，自动打开 Obsidian 并创建文件 |
| **浏览器下载** | 作品图片极多导致链接过长时，或 URI 模式无效时（插件会自动提示） |

> 插件内置智能判断：当生成的链接超过 7500 字符时，会自动提示切换为浏览器下载模式。

---

## ⚠️ 注意事项

- **刷新网页**：在扩展管理页面重载插件后，请手动刷新一次 ArtStation 网页（F5）
- **仅支持作品详情页**：插件只在 `artstation.com/artwork/` 格式的页面上工作
- 图片以**远程链接**形式内嵌，不会下载到本地，依赖 ArtStation CDN 加载
