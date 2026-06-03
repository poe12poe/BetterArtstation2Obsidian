// popup.js - BetterArtstation2Obsidian

document.addEventListener("DOMContentLoaded", async () => {
  const txtVaultName = document.getElementById("vault-name");
  const txtFolderPath = document.getElementById("folder-path");
  const btnExport = document.getElementById("btn-export");
  const btnExportPdf = document.getElementById("btn-export-pdf");
  const chkTranslate = document.getElementById("chk-translate"); // Translation checkbox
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
    exportMethod: "uri",
    translateEnabled: true
  };

  chrome.storage.local.get(["vaultName", "folderPath", "exportMethod", "translateEnabled"], (res) => {
    txtVaultName.value = res.vaultName || defaults.vaultName;
    txtFolderPath.value = res.folderPath || defaults.folderPath;
    chkTranslate.checked = res.translateEnabled !== undefined ? res.translateEnabled : defaults.translateEnabled;
    
    const method = res.exportMethod || defaults.exportMethod;
    const radio = document.querySelector(`input[name="export-method"][value="${method}"]`);
    if (radio) radio.checked = true;
  });

  // Save config on changes
  const saveConfig = () => {
    const vaultName = txtVaultName.value.trim();
    const folderPath = txtFolderPath.value.trim();
    const exportMethod = document.querySelector('input[name="export-method"]:checked').value;
    const translateEnabled = chkTranslate.checked;
    chrome.storage.local.set({ vaultName, folderPath, exportMethod, translateEnabled });
  };

  txtVaultName.addEventListener("input", saveConfig);
  txtFolderPath.addEventListener("input", saveConfig);
  chkTranslate.addEventListener("change", saveConfig);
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
      btnExportPdf.disabled = false;
    } else {
      btnExport.disabled = true;
      btnExportPdf.disabled = true;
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
    btnExportPdf.disabled = false;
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

      if (exportMethod === "uri" && !vaultName) {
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
      
      // Determine final filename (translating artwork title if enabled)
      let finalFileName = `${sanitizedArtist} - ${sanitizedTitle} ${shortDate}`;
      if (chkTranslate.checked) {
        const translatedTitle = await translateText(scrapedData.title);
        const sanitizedTransTitle = sanitizeFilename(translatedTitle);
        finalFileName = `${sanitizedArtist} - ${sanitizedTransTitle} ${shortDate}`;
      }
      
      const markdown = generateMarkdown(scrapedData);

      if (exportMethod === "uri") {
        // Build Obsidian URI
        const isAbsolutePath = /^[a-zA-Z]:[\\/]/i.test(vaultName);

        let obsVault = vaultName;   // will be just the vault name
        let obsFile  = "";          // relative path inside vault

        if (isAbsolutePath) {
          // Normalise separators and split on them
          const parts = vaultName.replace(/\\/g, "/").split("/").filter(Boolean);
          obsVault = parts[parts.length - 1]; // last segment = vault folder name
        }

        obsFile = folderPath ? `${folderPath}/${finalFileName}.md` : `${finalFileName}.md`;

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
            await triggerDownload(finalFileName, markdown, folderPath);
            resetButton();
            return;
          }
        }

        // navigate popup
        window.location.href = uri;
        showStatus("success", "🎉", "已触发 Obsidian URI，请查看 Obsidian。");
      } else if (exportMethod === "download") {
        // Use Browser Download (only md)
        await triggerDownload(finalFileName, markdown, folderPath);
        showStatus("success", "📥", "已开始下载 md 文件，请将其放入 Obsidian 对应的文件夹。");
      } else if (exportMethod === "zip") {
        // Use Local Bundle (ZIP containing markdown and images)
        btnText.innerText = "正在打包图片...";
        await triggerZipExport(finalFileName, folderPath, scrapedData);
        showStatus("success", "📦", "ZIP 包已开始下载，请解压到您的 Obsidian 库目录中。");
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

  // 3.5. PDF Export action
  btnExportPdf.addEventListener("click", async () => {
    if (!scrapedData) return;

    const btnText = btnExportPdf.querySelector(".btn-text");
    const btnLoader = btnExportPdf.querySelector(".btn-loader");
    btnExportPdf.disabled = true;
    btnText.innerText = "正在准备 PDF...";
    btnLoader.classList.remove("hidden");

    try {
      // Deep copy scrapedData and force 1080P resolution constraint for all images
      const downscaledData = JSON.parse(JSON.stringify(scrapedData));
      if (downscaledData.images) {
        downscaledData.images.forEach(asset => {
          if (typeof asset === 'object' && asset.type === 'image') {
            asset.url = forceLargeResolution(asset.url);
          }
        });
      }
      
      // Store translation config state
      downscaledData.translateEnabled = chkTranslate.checked;
      
      // Store modified artwork data in storage, then open printing page
      await chrome.storage.local.set({ pdfExportData: downscaledData });
      chrome.tabs.create({ url: "export_pdf.html" });
    } catch (err) {
      console.error(err);
      showStatus("error", "❌", "PDF 准备失败: " + err.message);
    } finally {
      btnExportPdf.disabled = false;
      btnText.innerText = "直接导出为 PDF";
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

  // === ZIP Packaging and Native Downloads Helper Functions ===

  function getUrlFilename(url) {
    return url.split('/').pop().split('?')[0];
  }

  async function fetchImageAsBlob(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout
    
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.blob();
    } catch (err) {
      clearTimeout(timeoutId);
      console.error(`Failed to fetch image [${url}]:`, err);
      return null; // Return null so we can degrade gracefully
    }
  }

  function generateZipMarkdown(data) {
    let md = "---\n";
    md += `title: "${data.title.replace(/"/g, '\\"')}"\n`;
    md += `artist: "${data.artistName.replace(/"/g, '\\"')}"\n`;
    if (data.artistUrl) {
      md += `artist_url: "${data.artistUrl}"\n`;
    }
    md += `source: "${data.sourceUrl}"\n`;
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

    if (data.description) {
      md += `## 介绍 / Description\n\n${data.description}\n\n---\n\n`;
    }

    if (data.images && data.images.length > 0) {
      data.images.forEach(asset => {
        if (typeof asset === 'object' && asset.type === 'video') {
          const videoId = asset.videoId;
          const caption = asset.caption;
          
          // Obsidian local image embed hyperlinked to YouTube
          md += `[![[images/video_${videoId}.jpg]]](https://www.youtube.com/watch?v=${videoId})\n`;
          md += `视频链接：  \n`;
          md += `[https://www.youtube.com/watch?v=${videoId}](https://www.youtube.com/watch?v=${videoId})\n`;
          if (caption) {
            md += `*${caption}*\n`;
          }
          md += `\n`;
        } else {
          const url = typeof asset === 'object' ? asset.url : asset;
          const caption = typeof asset === 'object' ? asset.caption : "";
          const downscaledUrl = forceLargeResolution(url);
          const filename = getUrlFilename(downscaledUrl);
          
          // Obsidian Double-Bracket Link syntax as per user request
          md += `![[images/${filename}]]\n`;
          if (caption) {
            md += `*${caption}*\n`;
          }
          md += `\n`;
        }
      });
    }

    return md;
  }

  async function triggerZipExport(fileName, folderPath, data) {
    return new Promise(async (resolve, reject) => {
      try {
        const translateEnabled = chkTranslate.checked;
        
        // Deep copy data to avoid mutating original scrapedData
        const exportData = JSON.parse(JSON.stringify(data));
        
        if (translateEnabled) {
          showStatus("pending", "🔄", "正在翻译文本中化...");
          
          exportData.title = await translateText(exportData.title);
          exportData.description = await translateText(exportData.description);
          
          if (exportData.images && exportData.images.length > 0) {
            for (let i = 0; i < exportData.images.length; i++) {
              const asset = exportData.images[i];
              if (typeof asset === 'object' && asset.type === 'video') {
                asset.caption = await translateText(asset.caption);
              } else {
                const url = typeof asset === 'object' ? asset.url : asset;
                if (asset.caption) {
                  asset.caption = await translateText(asset.caption);
                } else {
                  // No caption, translate the processed filename
                  const downscaledUrl = forceLargeResolution(url);
                  const filenameRaw = getUrlFilename(downscaledUrl).split('.')[0];
                  const spaceFilename = filenameRaw.replace(/[-_]/g, ' ');
                  asset.caption = await translateText(spaceFilename);
                }
              }
            }
          }
        }

        const zip = new JSZip();
        const imgFolder = zip.folder("images");

        // Generate customized Markdown referencing local image files
        const markdown = generateZipMarkdown(exportData);
        zip.file(`${fileName}.md`, markdown);

        const fetchPromises = [];

        if (exportData.images && exportData.images.length > 0) {
          exportData.images.forEach(asset => {
            if (typeof asset === 'object' && asset.type === 'video') {
              const videoId = asset.videoId;
              const thumbUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
              const promise = fetchImageAsBlob(thumbUrl)
                .then(blob => {
                  if (blob) {
                    imgFolder.file(`video_${videoId}.jpg`, blob);
                  }
                });
              fetchPromises.push(promise);
            } else {
              const url = typeof asset === 'object' ? asset.url : asset;
              const downscaledUrl = forceLargeResolution(url);
              const filename = getUrlFilename(downscaledUrl);
              const promise = fetchImageAsBlob(downscaledUrl)
                .then(blob => {
                  if (blob) {
                    imgFolder.file(filename, blob);
                  }
                });
              fetchPromises.push(promise);
            }
          });
        }

        // Wait for all assets downloads to complete (settle failures gracefully)
        await Promise.allSettled(fetchPromises);

        const zipBlob = await zip.generateAsync({ type: "blob" });

        // Convert blob to Base64 data URL to circumvent Chrome download filename hijacking
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result;
          const downloadPath = folderPath ? `${folderPath}/${fileName}.zip` : `${fileName}.zip`;

          chrome.downloads.download({
            url: base64data,
            filename: downloadPath,
            saveAs: false
          }, (downloadId) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(downloadId);
            }
          });
        };
        reader.onerror = () => {
          reject(new Error("Failed to read compressed zip file blob."));
        };
        reader.readAsDataURL(zipBlob);

      } catch (err) {
        reject(err);
      }
    });
  }

  function forceLargeResolution(url) {
    if (!url) return "";
    if (url.includes('/4k/')) {
      return url.replace('/4k/', '/large/');
    }
    return url;
  }

  async function translateText(text) {
    if (!text || !text.trim() || !/[a-zA-Z]/.test(text)) return text;
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(text)}`;
      const res = await fetch(url);
      if (!res.ok) return text;
      const json = await res.json();
      
      let translated = "";
      if (json && json[0]) {
        json[0].forEach(part => {
          if (part && part[0]) {
            translated += part[0];
          }
        });
      }
      return translated.trim() || text;
    } catch (e) {
      console.error("Translation request failed:", e);
      return text; // Degrade to original text
    }
  }

});
