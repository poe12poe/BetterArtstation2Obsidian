// export_pdf.js - BetterArtstation2Obsidian

document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("pages-container");
  const overlay = document.getElementById("loading-overlay");
  const lblStatus = document.getElementById("loading-status");

  // 0. 谷歌翻译免 Key 公共接口
  const translateText = async (text) => {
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
      return text; // 降级返回原文
    }
  };

  // 1. 获取 local storage 中转的数据
  chrome.storage.local.get("pdfExportData", async (res) => {
    const data = res.pdfExportData;
    if (!data) {
      alert("未找到作品数据，请在插件弹窗中重新点击导出。");
      overlay.style.display = "none";
      return;
    }

    const translateEnabled = data.translateEnabled;

    // 格式化今日日期
    const getTodayString = () => {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    // 确保 URL 为 1080P/Large (双重防线)
    const forceLargeResolution = (url) => {
      if (!url) return "";
      if (url.includes('/4k/')) {
        return url.replace('/4k/', '/large/');
      }
      return url;
    };

    // 从 URL 提取文件名
    const getUrlFilename = (url) => {
      if (!url) return "";
      return url.split('/').pop().split('?')[0];
    };

    // ========================================================
    // 阶段一：前置阻塞式异步翻译 (彻底解决渲染太快导致标题未刷新的 Bug)
    // ========================================================
    overlay.style.display = "flex";
    lblStatus.innerText = "正在智能翻译中文化文本...";

    // 1. 获取翻译后的中文标题 (用于 PDF 保存文件名及封面中文副标题)
    const translatedTitle = await translateText(data.title);

    // 2. 简介翻译 (双语或纯中文)
    const originalDesc = data.description || "";
    let translatedDesc = "";
    const hasEnglishDesc = /[a-zA-Z]/.test(originalDesc);

    if (originalDesc && hasEnglishDesc) {
      // 无论开没开开关，只要是英文简介，我们都在后台翻译，以便非中文化模式展示“左英右中”
      translatedDesc = await translateText(originalDesc);
    }

    // 3. 图片 Caption 及无描述文件名翻译
    if (data.images && data.images.length > 0) {
      for (let i = 0; i < data.images.length; i++) {
        const asset = data.images[i];
        if (typeof asset === 'object') {
          if (asset.type === 'video') {
            if (translateEnabled) {
              asset.caption = await translateText(asset.caption);
            }
          } else {
            const url = typeof asset === 'object' ? asset.url : asset;
            const downscaledUrl = forceLargeResolution(url);
            if (asset.caption) {
              if (translateEnabled) {
                asset.caption = await translateText(asset.caption);
              }
            } else {
              // 没有描述时：提取文件名，将中划线/下划线转化为空格进行翻译
              const filenameRaw = getUrlFilename(downscaledUrl).split('.')[0];
              const spaceFilename = filenameRaw.replace(/[-_]/g, ' ');
              if (translateEnabled) {
                asset.caption = await translateText(spaceFilename);
              } else {
                asset.caption = getUrlFilename(downscaledUrl); // 不翻译则直接展示文件名
              }
            }
          }
        }
      }
    }

    // ========================================================
    // 阶段二：正式渲染 DOM 节点 (此时大图标签才会被创建插入)
    // ========================================================
    lblStatus.innerText = "正在排版电子画册页...";
    document.title = `${data.artistName || 'Artist'} - ${translatedTitle || 'Untitled'}`;

    // 收集所有需要预加载的图片元素
    const imagesToLoad = [];

    // ------------------------------------------
    // 渲染 Slide 1：画册封面页
    // ------------------------------------------
    const coverSlide = document.createElement("div");
    coverSlide.className = "slide-page cover-page";

    // 选取首图或视频封面作为背景图，没有则留白
    let coverBgUrl = "";
    if (data.images && data.images.length > 0) {
      const firstAsset = data.images[0];
      if (typeof firstAsset === 'object' && firstAsset.type === 'video') {
        coverBgUrl = `https://img.youtube.com/vi/${firstAsset.videoId}/maxresdefault.jpg`;
      } else {
        const rawUrl = typeof firstAsset === 'object' ? firstAsset.url : firstAsset;
        coverBgUrl = forceLargeResolution(rawUrl || "");
      }
    }

    if (coverBgUrl) {
      const bgDiv = document.createElement("div");
      bgDiv.className = "cover-background";
      bgDiv.style.backgroundImage = `url('${coverBgUrl}')`;
      coverSlide.appendChild(bgDiv);

      const overlayDiv = document.createElement("div");
      overlayDiv.className = "cover-overlay";
      coverSlide.appendChild(overlayDiv);
    }

    // 磨砂玻璃卡片
    const coverCard = document.createElement("div");
    coverCard.className = "cover-card";
    
    const formattedDate = data.publishDate ? data.publishDate.split('T')[0] : "未知";
    const tagsString = (data.tags && data.tags.length > 0) 
      ? data.tags.map(t => '#' + t).join(' ') 
      : "无标签";

    const originalTitle = data.title || "Untitled";
    const titleGroupHTML = (originalTitle.toLowerCase() !== translatedTitle.toLowerCase())
      ? `<div class="cover-title-group">
           <h1 class="cover-title">${originalTitle}</h1>
           <h2 class="cover-subtitle">${translatedTitle}</h2>
         </div>`
      : `<div class="cover-title-group">
           <h1 class="cover-title">${originalTitle}</h1>
         </div>`;

    coverCard.innerHTML = `
      ${titleGroupHTML}
      <div class="cover-artist">作者：${data.artistName || '未知作者'}</div>
      <div class="cover-meta">
        <div class="meta-item">
          <span class="meta-label">来源链接</span>
          <span class="meta-value allow-wrap"><a href="${data.sourceUrl}" target="_blank">${data.sourceUrl}</a></span>
        </div>
        <div class="meta-item">
          <span class="meta-label">发布日期</span>
          <span class="meta-value">${formattedDate}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">采集日期</span>
          <span class="meta-value">${getTodayString()}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">标签</span>
          <span class="meta-value allow-wrap">${tagsString}</span>
        </div>
      </div>
    `;
    coverSlide.appendChild(coverCard);
    container.appendChild(coverSlide);

    // ------------------------------------------
    // 渲染 Slide 2：介绍描述页 (双语/单语自适应排版)
    // ------------------------------------------
    if (originalDesc && originalDesc.trim()) {
      const descSlide = document.createElement("div");
      descSlide.className = "slide-page description-page";
      
      if (hasEnglishDesc) {
        if (translateEnabled) {
          // 开启翻译：直接显示中文译文，不留英文
          descSlide.innerHTML = `
            <h2>介绍 / Description</h2>
            <div class="desc-col-text" style="font-size: 15px;">${translatedDesc}</div>
          `;
        } else {
          // 未开启翻译：左英右中双语并排排版
          descSlide.innerHTML = `
            <h2>介绍 / Description (Bilingual)</h2>
            <div class="desc-bilingual-container">
              <div class="desc-col" style="border-right: 1px solid #edf2f7; padding-right: 20px;">
                <div class="desc-col-title">Original (English)</div>
                <div class="desc-col-text">${originalDesc}</div>
              </div>
              <div class="desc-col">
                <div class="desc-col-title">中文翻译</div>
                <div class="desc-col-text">${translatedDesc}</div>
              </div>
            </div>
          `;
        }
      } else {
        // 本身非英文（如纯中文）：单栏正常排版展示
        descSlide.innerHTML = `
          <h2>介绍 / Description</h2>
          <div class="desc-col-text" style="font-size: 15px;">${originalDesc}</div>
        `;
      }
      container.appendChild(descSlide);
    }

    // ------------------------------------------
    // 辅助算法：求解及排列布局方案
    // ------------------------------------------
    const getPageLayoutPartition = (M, P) => {
      let bestSol = null;
      let bestScore = -1;
      for (let x4 = 0; x4 <= P; x4++) {
        for (let x3 = 0; x3 <= P - x4; x3++) {
          for (let x2 = 0; x2 <= P - x4 - x3; x2++) {
            const x1 = P - x4 - x3 - x2;
            if (4 * x4 + 3 * x3 + 2 * x2 + x1 === M) {
              let score = 0;
              if (x4 > 0) score += 10;
              if (x3 > 0) score += 10;
              if (x2 > 0) score += 10;
              if (x1 > 0) score += 10;
              
              const avg = P / 4;
              const variance = Math.pow(x4 - avg, 2) + Math.pow(x3 - avg, 2) + Math.pow(x2 - avg, 2) + Math.pow(x1 - avg, 2);
              score -= variance;
              
              if (score > bestScore) {
                bestScore = score;
                bestSol = { x4, x3, x2, x1 };
              }
            }
          }
        }
      }
      return bestSol;
    };

    const interleaveLayouts = (sol) => {
      const groups = [
        Array(sol.x4).fill(4),
        Array(sol.x3).fill(3),
        Array(sol.x2).fill(2),
        Array(sol.x1).fill(1)
      ].filter(g => g.length > 0);
      
      const result = [];
      while (groups.length > 0) {
        for (let i = 0; i < groups.length; i++) {
          result.push(groups[i].pop());
        }
        for (let i = groups.length - 1; i >= 0; i--) {
          if (groups[i].length === 0) {
            groups.splice(i, 1);
          }
        }
      }
      return result;
    };

    // ------------------------------------------
    // 渲染 Slide 3+：图片与视频 自适应排版页 (Rhythm/Single Mode Switcher)
    // ------------------------------------------
    if (data.images && data.images.length > 0) {
      const assetChunks = [];
      const tempAssets = [...data.images];
      
      // 1. 统计普通图片与视频数量
      const numVideos = data.images.filter(asset => typeof asset === 'object' && asset.type === 'video').length;
      const numImages = data.images.length - numVideos;
      
      // 2. 统计固定页面数量 (封面 = 1, 描述页 = hasDesc, 视频页 = numVideos)
      const hasDesc = (originalDesc && originalDesc.trim()) ? 1 : 0;
      const constantPages = 1 + hasDesc + numVideos;
      
      // 3. 计算排版节拍
      let chunkSizes = [];
      if (numImages <= 10) {
        // 普通图片不超过 10 张，强制“一图一页”
        chunkSizes = Array(numImages).fill(1);
      } else {
        // 普通图片超过 10 张，动态组合使总页数在 10 页左右
        const targetImagePages = Math.max(3, 10 - constantPages);
        let targetP = Math.max(Math.ceil(numImages / 4), targetImagePages);
        targetP = Math.min(targetP, numImages);
        
        const sol = getPageLayoutPartition(numImages, targetP);
        if (sol) {
          chunkSizes = interleaveLayouts(sol);
        } else {
          chunkSizes = Array(targetP).fill(4);
        }
      }
      
      let chunkIdx = 0;

      while (tempAssets.length > 0) {
        // 如果当前头部资产是视频，强制独占一页，不消耗图片排版节拍
        if (typeof tempAssets[0] === 'object' && tempAssets[0].type === 'video') {
          assetChunks.push([tempAssets.shift()]);
          continue;
        }

        // 按照排版节拍切割图片，中途遇到视频则提前截断
        const pageSize = chunkSizes[chunkIdx] || 4;
        chunkIdx++;

        const currentChunk = [];
        for (let i = 0; i < pageSize; i++) {
          if (tempAssets.length === 0) break;
          if (typeof tempAssets[0] === 'object' && tempAssets[0].type === 'video') {
            break; // 遇到视频，在此截断
          }
          currentChunk.push(tempAssets.shift());
        }

        if (currentChunk.length > 0) {
          assetChunks.push(currentChunk);
        }
      }

      assetChunks.forEach(chunk => {
        const slide = document.createElement("div");
        slide.className = "slide-page";

        const grid = document.createElement("div");
        grid.className = `grid-container layout-${chunk.length}`;

        chunk.forEach(asset => {
          const item = document.createElement("div");
          item.className = "grid-item";

          const imgBox = document.createElement("div");
          imgBox.className = "img-box";

          const captionBox = document.createElement("div");
          captionBox.className = "caption-box";

          if (typeof asset === 'object' && asset.type === 'video') {
            // 视频类型资产
            const videoId = asset.videoId;
            const caption = asset.caption;

            // 视频专属红色角标
            const badge = document.createElement("div");
            badge.className = "video-badge";
            badge.innerText = "📺 YouTube 视频";
            item.appendChild(badge);

            const videoImg = document.createElement("img");
            const thumbUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            videoImg.src = thumbUrl;
            videoImg.alt = `YouTube Video Cover - ${videoId}`;
            imgBox.appendChild(videoImg);
            imagesToLoad.push(videoImg);

            // 视频的 Caption 里提供原视频直链
            const videoLink = `https://www.youtube.com/watch?v=${videoId}`;
            captionBox.innerHTML = `
              <span class="caption-text">
                <a href="${videoLink}" target="_blank">播放视频：${videoLink}</a>
                ${caption ? ` | ${caption}` : ""}
              </span>
            `;
          } else {
            // 普通图像资产
            const url = typeof asset === 'object' ? asset.url : asset;
            const caption = typeof asset === 'object' ? asset.caption : "";
            const downscaledUrl = forceLargeResolution(url);

            const img = document.createElement("img");
            img.src = downscaledUrl;
            img.alt = "Artwork Image";
            imgBox.appendChild(img);
            imagesToLoad.push(img);

            // 直接输出预处理好的 Caption
            captionBox.innerHTML = `<span class="caption-text">${caption}</span>`;
          }

          item.appendChild(imgBox);
          item.appendChild(captionBox);
          grid.appendChild(item);
        });

        slide.appendChild(grid);
        container.appendChild(slide);
      });
    }

    // ========================================================
    // 阶段三：监听大图加载，并在加载后正式呼起打印 (防卡死超时保障)
    // ========================================================
    const preloadImages = (imgs) => {
      const promises = imgs.map(img => {
        return new Promise((resolve) => {
          if (img.complete && img.naturalWidth !== 0) {
            resolve();
            return;
          }
          img.addEventListener("load", () => resolve());
          img.addEventListener("error", () => {
            console.warn(`图片加载失败: ${img.src}`);
            resolve(); // 失败也继续，防卡死
          });
        });
      });

      // 设置 8 秒最大预加载超时
      const timeoutPromise = new Promise(resolve => {
        setTimeout(() => {
          console.warn("图片预加载超时，强制开始打印。");
          resolve();
        }, 8000);
      });

      return Promise.race([
        Promise.all(promises),
        timeoutPromise
      ]);
    };

    if (imagesToLoad.length === 0) {
      triggerPrintFlow();
    } else {
      lblStatus.innerText = `正在下载高清资源以确保画质 (0/${imagesToLoad.length})...`;
      
      await preloadImages(imagesToLoad);
      
      triggerPrintFlow();
    }

    function triggerPrintFlow() {
      lblStatus.innerText = "排版渲染完成，正在准备打印预览，请稍候...";
      
      // 注册打印后 Tab 自动关闭逻辑 (极其关键：防止用户手动关闭页面)
      window.onafterprint = () => {
        window.close();
      };
      
      // 延时 1500ms 确保浏览器完成所有页面绘制、字体加载与布局重塑
      setTimeout(() => {
        overlay.style.display = "none";
        // 再次微延时 100ms 确保加载遮罩隐藏的过程被浏览器完全绘制完毕
        setTimeout(() => {
          window.print();
        }, 100);
      }, 1500);
    }
  });
});
