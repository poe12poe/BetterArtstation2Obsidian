// popup.js - BetterArtstation2Obsidian

document.addEventListener("DOMContentLoaded", async () => {
  const txtVaultName = document.getElementById("vault-name");
  const txtFolderPath = document.getElementById("folder-path");
  const btnExport = document.getElementById("btn-export");
  const statusCard = document.getElementById("status-card");
  const statusIcon = document.getElementById("status-icon");
  const statusText = document.getElementById("status-text");
  const statsArea = document.getElementById("stats-area");
  
  const statTitle = document.getElementById("stat-title");
  const statArtist = document.getElementById("stat-artist");
  const statImagesCount = document.getElementById("stat-images-count");
  const lnkHelp = document.getElementById("lnk-help");

  let activeTab = null;
  let scrapedData = null;
  let lastGeneratedUri = ""; // stored for the copy-URI debug button

  // 1. Load configuration from storage
  const defaults = {
    vaultName: "MyObsidianVault",
    folderPath: "ArtStation",
    exportMethod: "uri"
  };

  chrome.storage.local.get(["vaultName", "folderPath", "exportMethod"], (res) => {
    txtVaultName.value = res.vaultName || defaults.vaultName;
    txtFolderPath.value = res.folderPath || defaults.folderPath;
    
    const method = res.exportMethod || defaults.exportMethod;
    const radio = document.querySelector(`input[name="export-method"][value="${method}"]`);
    if (radio) radio.checked = true;
  });

  // Save config on changes
  const saveConfig = () => {
    const vaultName = txtVaultName.value.trim();
    const folderPath = txtFolderPath.value.trim();
    const exportMethod = document.querySelector('input[name="export-method"]:checked').value;
    chrome.storage.local.set({ vaultName, folderPath, exportMethod });
  };

  txtVaultName.addEventListener("input", saveConfig);
  txtFolderPath.addEventListener("input", saveConfig);
  document.querySelectorAll('input[name="export-method"]').forEach(r => {
    r.addEventListener("change", saveConfig);
  });

  // Help link + Copy URI button handler
  const btnCopyUri = document.getElementById("btn-copy-uri");
  const uriDebugArea = document.getElementById("uri-debug-area");

  btnCopyUri.addEventListener("click", async () => {
    if (!lastGeneratedUri) return;
    try {
      await navigator.clipboard.writeText(lastGeneratedUri);
      btnCopyUri.innerText = "✅ 已复制！粘贴到 Chrome 地址栏回车即可";
      setTimeout(() => { btnCopyUri.innerText = "📋 复制 Obsidian URI（手动调试用）"; }, 3000);
    } catch(e) {
      prompt("请手动复制以下 URI:", lastGeneratedUri);
    }
  });
  lnkHelp.addEventListener("click", (e) => {
    e.preventDefault();
    alert(
      "BetterArtstation2Obsidian 使用说明:\n\n" +
      "1. 打开 ArtStation 任何作品的详情页面 (网址包含 /artwork/)\n" +
      "2. 确保页面中的图片已加载出来\n" +
      "3. 在本插件中填写你的 Obsidian Vault 绝对路径（如 E:\\Obsidian\\MyVault）\n" +
      "4. 点击 '导出到 Obsidian' 按钮\n\n" +
      "调试技巧: 如果 Obsidian URI 模式不成功，\n" +
      "可点击'复制 Obsidian URI'按钮，\n" +
      "然后把内容粘贴到 Chrome 地址栏按回车，\n" +
      "确认 Obsidian 是否弹出。\n\n" +
      "提示: 如果作品图片特别多(例如超过 30 张)，\n" +
      "请改用'浏览器下载'模式。"
    );
  });

  // 2. Detect page and scrape content
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || tabs.length === 0) {
      showStatus("error", "❌", "未找到活动标签页");
      return;
    }
    
    activeTab = tabs[0];
    const url = activeTab.url || "";

    if (!url.includes("artstation.com/artwork/")) {
      showStatus("error", "⚠️", "请在 ArtStation 作品详情页使用此插件");
      return;
    }

    showStatus("pending", "🔄", "正在分析作品内容...");
    
    // Inject content.js dynamically if not already loaded, then message it
    try {
      scrapedData = await executeScrape(activeTab.id);
      displayStats(scrapedData);
    } catch (err) {
      console.error(err);
      showStatus("error", "❌", "获取页面内容失败，请刷新页面重试。");
    }

  } catch (err) {
    console.error(err);
    showStatus("error", "❌", "初始化失败: " + err.message);
  }

  // Helper to execute scraping logic
  async function executeScrape(tabId) {
    return new Promise((resolve, reject) => {
      // First try sending a message (in case content script is already injected)
      chrome.tabs.sendMessage(tabId, { action: "extractArtworkData" }, (response) => {
        if (chrome.runtime.lastError) {
          // If message fails, inject script dynamically and try again
          chrome.scripting.executeScript(
            {
              target: { tabId: tabId },
              files: ["content.js"]
            },
            () => {
              if (chrome.runtime.lastError) {
                reject(new Error("无法注入脚本: " + chrome.runtime.lastError.message));
                return;
              }
              // Try messaging again
              chrome.tabs.sendMessage(tabId, { action: "extractArtworkData" }, (response2) => {
                if (chrome.runtime.lastError) {
                  reject(new Error("脚本通信失败: " + chrome.runtime.lastError.message));
                } else if (response2 && response2.success) {
                  resolve(response2.data);
                } else {
                  reject(new Error(response2?.error || "未知解析错误"));
                }
              });
            }
          );
        } else if (response && response.success) {
          resolve(response.data);
        } else {
          reject(new Error(response?.error || "未知解析错误"));
        }
      });
    });
  }

  function showStatus(type, icon, text) {
    statusCard.className = `status-card ${type}`;
    statusIcon.innerText = icon;
    statusText.innerText = text;
    
    if (type === "success") {
      btnExport.disabled = false;
    } else {
      btnExport.disabled = true;
    }
  }

  function displayStats(data) {
    if (!data || !data.images || data.images.length === 0) {
      showStatus("error", "⚠️", "未检测到作品图片，请等待页面完全加载。");
      return;
    }

    statTitle.innerText = data.title || "无标题";
    statArtist.innerText = data.artistName || "未知作者";
    statImagesCount.innerText = `${data.images.length} 张`;
    
    statsArea.classList.remove("hidden");
    showStatus("success", "✅", "已就绪，可以导出");
  }

  // 3. Export action
  btnExport.addEventListener("click", async () => {
    if (!scrapedData) return;

    // Show loading state on button
    const btnText = btnExport.querySelector(".btn-text");
    const btnLoader = btnExport.querySelector(".btn-loader");
    btnExport.disabled = true;
    btnText.innerText = "正在导出...";
    btnLoader.classList.remove("hidden");

    try {
      const vaultName = txtVaultName.value.trim();
      const folderPath = txtFolderPath.value.trim().replace(/^\/+|\/+$/g, ""); // strip leading/trailing slashes
      const exportMethod = document.querySelector('input[name="export-method"]:checked').value;

      if (!vaultName) {
        alert("请输入 Obsidian Vault 名称！");
        resetButton();
        return;
      }

      // Generate filename and markdown content
      const sanitizedArtist = sanitizeFilename(scrapedData.artistName || "Unknown Artist");
      const sanitizedTitle = sanitizeFilename(scrapedData.title || "Untitled");
      // Short date: M-DD format (e.g. 5-21)
      const now = new Date();
      const shortDate = `${now.getMonth() + 1}-${String(now.getDate()).padStart(2, '0')}`;
      const fileName = `${sanitizedArtist} - ${sanitizedTitle} ${shortDate}`;
      
      const markdown = generateMarkdown(scrapedData);

      if (exportMethod === "uri") {
        // ---------------------------------------------------------------
        // Build Obsidian URI
        // If the user typed an absolute path (e.g. E:\Obsidian\VaultName),
        // extract just the vault *folder name* and use vault + file params.
        // obsidian://new?path= is less widely supported than vault+file.
        // ---------------------------------------------------------------
        const isAbsolutePath = /^[a-zA-Z]:[\\/]/i.test(vaultName);

        let obsVault = vaultName;   // will be just the vault name
        let obsFile  = "";          // relative path inside vault

        if (isAbsolutePath) {
          // Normalise separators and split on them
          const parts = vaultName.replace(/\\/g, "/").split("/").filter(Boolean);
          obsVault = parts[parts.length - 1]; // last segment = vault folder name
        }

        obsFile = folderPath ? `${folderPath}/${fileName}.md` : `${fileName}.md`;

        const uri = `obsidian://new?vault=${encodeURIComponent(obsVault)}&file=${encodeURIComponent(obsFile)}&content=${encodeURIComponent(markdown)}`;

        // Store URI so the copy-button can access it
        lastGeneratedUri = uri;
        uriDebugArea.classList.remove("hidden");
        btnCopyUri.innerText = "📋 复制 Obsidian URI（手动调试用）";
        
        if (uri.length > 7500) {
          const proceed = confirm(
            "由于图片链接较多，生成的链接过长，可能会被系统截断导致导入失败。\n\n" +
            "建议使用【浏览器下载】方式。是否仍要尝试使用 Obsidian URI 导出？"
          );
          if (!proceed) {
            await triggerDownload(fileName, markdown, folderPath);
            resetButton();
            return;
          }
        }

        // Most reliable way to trigger a custom protocol from an extension popup:
        // navigate the popup window itself. The OS intercepts obsidian:// and
        // hands it to Obsidian; the popup just closes naturally.
        window.location.href = uri;

        showStatus("success", "🎉", "已触发 Obsidian URI，请查看 Obsidian。");
      } else {
        // Use Browser Download
        await triggerDownload(fileName, markdown, folderPath);
        showStatus("success", "📥", "已开始下载 md 文件，请将其放入 Obsidian 对应的文件夹。");
      }
    } catch (err) {
      console.error(err);
      showStatus("error", "❌", "导出失败: " + err.message);
    } finally {
      resetButton();
    }

    function resetButton() {
      btnExport.disabled = false;
      btnText.innerText = "导出到 Obsidian";
      btnLoader.classList.add("hidden");
    }
  });

  // Helper to trigger browser file download.
  // We use a plain data: URL so Chrome honours the filename field in chrome.downloads.download.
  // blob: URLs created by URL.createObjectURL() in extension popups get a UUID-based name
  // and Chrome ignores the filename parameter for them.
  async function triggerDownload(fileName, content, folderPath) {
    return new Promise((resolve, reject) => {
      // Encode content as a UTF-8 data URL (no Base64, so filename is respected)
      const dataUrl = "data:text/markdown;charset=utf-8," + encodeURIComponent(content);
      const downloadPath = folderPath ? `${folderPath}/${fileName}.md` : `${fileName}.md`;
      
      chrome.downloads.download({
        url: dataUrl,
        filename: downloadPath,
        saveAs: false
      }, (downloadId) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(downloadId);
        }
      });
    });
  }

  // Clean filename to prevent OS file naming issues
  function sanitizeFilename(name) {
    return name
      .replace(/[\r\n]+/g, " ")       // Remove line breaks
      .replace(/[\\/:*?"<>|]/g, "_") // Replace illegal characters with underscore
      .replace(/\s+/g, " ")          // Normalize spaces
      .trim();
  }

  // Format today's date (YYYY-MM-DD)
  function getTodayString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // Generate markdown structure
  function generateMarkdown(data) {
    let md = "---\n";
    md += `title: "${data.title.replace(/"/g, '\\"')}"\n`;
    md += `artist: "${data.artistName.replace(/"/g, '\\"')}"\n`;
    if (data.artistUrl) {
      md += `artist_url: "${data.artistUrl}"\n`;
    }
    md += `source: "${data.sourceUrl}"\n`;
    // Format publish date: strip time, keep date only (YYYY-MM-DD)
    if (data.publishDate) {
      const pubDate = data.publishDate.split('T')[0];
      md += `date_published: "${pubDate}"\n`;
    }
    md += `date_clipped: "${getTodayString()}"\n`;
    
    if (data.tags && data.tags.length > 0) {
      md += "tags:\n";
      data.tags.forEach(tag => {
        md += `  - ${tag}\n`;
      });
    }
    md += "---\n\n";

    // --- Property table in body (for PDF export visibility) ---
    md += `**标题**: ${data.title}\n`;
    md += `**作者**: [${data.artistName}](${data.artistUrl || data.sourceUrl})\n`;
    md += `**来源**: [ArtStation](${data.sourceUrl})\n`;
    if (data.publishDate) {
      const pubDate = data.publishDate.split('T')[0];
      md += `**发布日期**: ${pubDate}\n`;
    }
    md += `**采集日期**: ${getTodayString()}\n`;
    if (data.tags && data.tags.length > 0) {
      md += `**标签**: ${data.tags.map(t => '#' + t).join(' ')}\n`;
    }
    md += `\n---\n\n`;

    // Add description if available
    if (data.description) {
      md += `## 介绍 / Description\n\n${data.description}\n\n---\n\n`;
    }

    // Add images and videos
    if (data.images && data.images.length > 0) {
      data.images.forEach(asset => {
        if (typeof asset === 'object' && asset.type === 'video') {
          const videoId = asset.videoId;
          const caption = asset.caption;
          
          md += `![](https://www.youtube.com/watch?v=${videoId})\n`;
          md += `[![](https://img.youtube.com/vi/${videoId}/maxresdefault.jpg)](https://www.youtube.com/watch?v=${videoId})\n`;
          md += `视频链接：  \n`;
          md += `[https://www.youtube.com/watch?v=${videoId}](https://www.youtube.com/watch?v=${videoId})\n`;
          if (caption) {
            md += `*${caption}*\n`;
          }
          md += `\n`;
        } else {
          const url = typeof asset === 'object' ? asset.url : asset;
          const caption = typeof asset === 'object' ? asset.caption : "";
          
          md += `![](${url})\n`;
          if (caption) {
            md += `*${caption}*\n`;
          }
          md += `\n`;
        }
      });
    }

    return md;
  }
});
