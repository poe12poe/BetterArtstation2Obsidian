# BetterArtstation2Obsidian

一个 Chrome 插件，在浏览 ArtStation 作品页面时，**一键导出为 Markdown 笔记，自动保存到 Obsidian**。

---

## ✨ 功能特性

- **一键导出**：在任意 ArtStation 作品页面点击插件图标，即可完成导出
- **4K 高清去重**：自动过滤低分辨率重复图，只保留每张图的最高清版本
- **完整元数据**：自动提取作品标题、作者、发布时间、标签等信息，生成规范的 YAML frontmatter
- **图文说明**：保留每张图片附带的 Caption 文字说明
- **YouTube 视频支持**：自动提取页面中嵌入的 YouTube 视频，插入高清封面及链接
- **自动日期后缀**：文件名自动附加月-日后缀，例如 `Nadun Mandalawalli - Karnaca Street Gate 5-21.md`
- **双重导出方式**：支持 Obsidian URI 自动导入（推荐）和浏览器下载两种模式
- **Obsidian 标签合规**：标签自动清理（去空格、转小写、空格转下划线），与 Obsidian 标签语法完全兼容

---

## 📁 项目结构

```
BetterArtstation2Obsidian/
├── extension/              # 插件运行代码目录（在 Chrome 中加载此文件夹）
│   ├── manifest.json       # MV3 配置文件
│   ├── content.js          # 页面内容提取与图片过滤脚本
│   ├── popup.html          # 插件弹窗 UI
│   ├── popup.js            # 弹窗控制逻辑与文件导出逻辑
│   ├── styles.css          # 弹窗样式
│   └── icons/              # 插件图标（16x16, 48x48, 128x128）
└── README.md
```

---

## 🚀 安装步骤（小白友好）

### 第一步：下载插件

点击本页右上角的 **Code → Download ZIP**，下载后解压到你喜欢的位置。

或者如果你熟悉 git：

```bash
git clone https://github.com/poe12poe/BetterArtstation2Obsidian.git
```

### 第二步：在 Chrome 中加载插件

1. 打开 Chrome，在地址栏输入 `chrome://extensions/` 并回车
2. 右上角开启 **"开发者模式"（Developer mode）** 开关
3. 点击左上角 **"加载已解压的扩展程序"（Load unpacked）**
4. 在弹出的文件夹选择框中，选择你解压后的 **`extension/` 文件夹**（注意：选的是 `extension` 这个子文件夹，不是整个项目根目录）
5. 安装成功后，插件会出现在列表中

### 第三步：固定到工具栏（可选但推荐）

点击 Chrome 右上角的拼图图标 🧩，找到 **BetterArtstation2Obsidian**，点 **"固定"（Pin）** 让它常驻显示。

---

## 📖 使用方法

1. 打开任意 ArtStation 作品详情页（URL 格式如：`https://www.artstation.com/artwork/xxxxxx`）
2. 点击右上角的插件图标
3. **首次使用**：在弹窗中配置以下两项（之后会自动记住）：
   - **Obsidian Vault 名称**：填写你的 Vault 名称（就是 Obsidian 左下角显示的那个名字），**如果 Vault 存放在网络映射盘或非默认路径，可以直接填入 Vault 的完整绝对路径**（例如 `E:\Obsidian\MyVault`）
   - **保存目标文件夹**：默认 `ArtStation`，可自行修改
4. 等待状态变为绿色 **"已就绪，可以导出"**
5. 点击 **"导出到 Obsidian"** 按钮

> **导出后**：直接打开 Obsidian，在你配置的文件夹下就能看到新建的 Markdown 笔记，图片会从 ArtStation CDN 自动加载显示。

---

## ⚙️ 导出方式说明

| 模式 | 适用场景 |
|---|---|
| **Obsidian URI**（推荐） | 绝大多数情况，自动打开 Obsidian 并创建文件 |
| **浏览器下载** | 作品图片极多导致链接过长时（插件会自动提示），或 URI 模式无效时 |

> 插件内置智能判断：当生成的链接超过 7500 字符时，会自动提示切换为浏览器下载模式。

---

## ⚠️ 注意事项

- **刷新网页**：在 Chrome 扩展管理页面刷新/重载插件后，请手动刷新一次 ArtStation 网页（F5），确保脚本重新生效
- **仅支持作品详情页**：插件只在 `artstation.com/artwork/` 格式的页面上工作
- 图片以**远程链接**形式内嵌，不会下载到本地，依赖 ArtStation CDN 加载

---

## 🛠️ 技术栈

- Chrome Extension Manifest V3
- 原生 JavaScript（无任何外部依赖）
- Obsidian URI Protocol
- JSON-LD 结构化数据解析

---

## 📄 License

MIT License — 随意使用、修改和分发。
