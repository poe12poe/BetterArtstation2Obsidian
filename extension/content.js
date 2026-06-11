// content.js - BetterArtstation2Obsidian
// Injected into artstation.com/artwork/*

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extractArtworkData") {
    try {
      const data = extractData();
      sendResponse({ success: true, data: data });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }
  return true; // Keep message channel open for async response
});

function extractData() {
  // Try to parse structured JSON-LD first (extremely robust, immune to UI/class changes)
  let ldData = null;
  try {
    const ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of ldScripts) {
      const parsed = JSON.parse(script.textContent);
      // 作品详情的 JSON-LD 通常为 CreativeWork / ImageObject / VisualArtwork 类型，或者包含作者 (author) 与发布日期
      const type = parsed["@type"] || "";
      if (type.includes("CreativeWork") || type.includes("ImageObject") || type.includes("VisualArtwork") || parsed.author || parsed.datePublished) {
        ldData = parsed;
        break;
      }
    }
  } catch (e) {
    console.error("JSON-LD parsing failed:", e);
  }

  // 0. Extract publish date from JSON-LD (ISO 8601)
  let publishDate = ldData?.datePublished || ldData?.dateCreated || "";

  // 1. Extract Title
  let title = ldData?.name || ldData?.headline || "";
  if (!title) {
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    const twitterTitle = document.querySelector('meta[name="twitter:title"]')?.getAttribute('content');
    const h1Title = document.querySelector('h1.page-header-title')?.innerText || document.querySelector('.project-title')?.innerText;
    
    if (ogTitle) {
      title = ogTitle;
    } else if (twitterTitle) {
      title = twitterTitle;
    } else if (h1Title) {
      title = h1Title;
    } else {
      title = document.title.replace("ArtStation - ", "").trim();
    }
  }
  title = title.trim();

  // 清除 Explore 等单页路由切换时的脏标题，强制读取页面真实渲染的 H1/标题元素
  const dirtyTitles = ["Explore", "ArtStation", "ArtStation - Explore", "探索", ""];
  if (dirtyTitles.includes(title)) {
    const realH1 = document.querySelector('.project-title, h1.page-header-title, .page-header-title');
    if (realH1 && realH1.innerText.trim() && !realH1.innerText.includes("Explore") && !realH1.innerText.includes("ArtStation")) {
      title = realH1.innerText.trim();
    } else {
      // document.title 格式通常为: "ArtStation - {title}, {artist_name}"
      // 例如: "ArtStation - 埃尔登法环：血蚁刺剑&指纹石盾/ELDEN RING：蟻棘のレイピア&指紋石の盾, zerozsh"
      const titleMatch = document.title.match(/^ArtStation\s*[-–—]\s*(.+?)\s*,\s*.+$/);
      title = titleMatch ? titleMatch[1].trim() : "Untitled Artwork";
    }
  }

  // 1.5. Extract Description / Artist Intro text
  let description = ldData?.description || "";
  if (!description) {
    const ogDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
    const twitterDesc = document.querySelector('meta[name="twitter:description"]')?.getAttribute('content');
    // Avoid [class*="description"] since it matches promo banners like "Mobile Legends description".
    // Use precise selectors only.
    const pageDesc = document.querySelector('.project-description, .description, .project-description-text')?.innerText;
    description = (pageDesc || ogDesc || twitterDesc || "").trim();
  } else {
    // Strip leading/trailing quote characters often wrapped in schema descriptions
    description = description.replace(/^["'\u201c\u201d]/, "").replace(/["'\u201c\u201d]$/, "").trim();
  }

  // 2. Extract Artist
  let artistName = ldData?.author || "";
  let artistUrl  = "";

  // Verify and match DOM profile selectors
  const artistSelectors = [
    'a.full-name',
    '.artist-name a',
    '.artist-meta h3 a',
    '.artist-info a',
  ];

  for (const sel of artistSelectors) {
    const el = document.querySelector(sel);
    if (el && el.innerText.trim()) {
      // If we didn't get a name from JSON-LD, grab it from DOM
      if (!artistName) {
        artistName = el.innerText.trim();
      }
      artistUrl = el.href || "";
      break;
    }
  }

  // Fallback if no artist profile element matched
  if (!artistName) {
    const allLinks = document.querySelectorAll('a[href*="artstation.com/"]');
    const skipPatterns = ['/artwork/', '/community/', '/marketplace/', '/blogs/',
                          '/analytics/', '/myartstation/', '/themes/', '/manage',
                          '/promote', '#'];
    for (const link of allLinks) {
      const href = link.href || "";
      const text = link.innerText.trim();
      if (!text) continue;
      if (skipPatterns.some(p => href.includes(p))) continue;
      const m = href.match(/artstation\.com\/([^/?#]+)\/?$/);
      if (m && text.length > 1 && text.length < 60) {
        artistName = text;
        artistUrl  = href;
        break;
      }
    }
  }

  if (!artistName) {
    artistName = "Unknown Artist";
  }

  // 3. Extract Tags
  const tagsSet = new Set();
  
  // Seed tags from JSON-LD keywords first
  if (ldData?.keywords) {
    ldData.keywords.split(',').forEach(k => {
      const sanitized = sanitizeObsidianTag(k);
      if (sanitized && sanitized !== 'artstation' && sanitized !== 'artwork') {
        tagsSet.add(sanitized);
      }
    });
  }

  // Fallback/Supplement tags from DOM elements
  const tagElements = document.querySelectorAll('.tag a, .tags a, .tag-list a, [class*="tags"] a, [class*="tag"] a');
  tagElements.forEach(el => {
    const text = el.innerText.trim();
    if (text && text.length < 50) {
      const sanitized = sanitizeObsidianTag(text);
      if (sanitized && sanitized !== 'artstation' && sanitized !== 'artwork') {
        tagsSet.add(sanitized);
      }
    }
  });
  
  // Check meta keywords if available
  const metaKeywords = document.querySelector('meta[name="keywords"]')?.getAttribute('content');
  if (metaKeywords) {
    metaKeywords.split(',').forEach(k => {
      const sanitized = sanitizeObsidianTag(k);
      if (sanitized && sanitized !== 'artstation' && sanitized !== 'artwork') {
        tagsSet.add(sanitized);
      }
    });
  }
  
  const tags = Array.from(tagsSet);

  // 4. Extract Images and Captions (with 4K Deduplication)
  const assets = [];
  const seenFilenames = new Map(); // filename -> index in assets array
  const seenVideoIds = new Set();  // videoId deduplication set
  
  function getUrlSizeRank(url) {
    if (url.includes('/4k/')) return 4;
    if (url.includes('/large/')) return 3;
    if (url.includes('/medium/')) return 2;
    if (url.includes('/small/')) return 1;
    return 3; // default large
  }

  // Attempt to find images and videos within project asset containers so we can pair them with captions
  const assetContainers = document.querySelectorAll('.project-asset, .asset, [class*="project-asset"]');
  
  if (assetContainers.length > 0) {
    assetContainers.forEach(container => {
      // Check for YouTube iframe videos first
      const iframe = container.querySelector('iframe[src*="youtube"], iframe[src*="youtu.be"]');
      if (iframe) {
        const src = iframe.src || iframe.getAttribute('src') || "";
        const youtubeMatch = src.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
        if (youtubeMatch) {
          const videoId = youtubeMatch[1];
          if (seenVideoIds.has(videoId)) return; // Deduplicate
          seenVideoIds.add(videoId);

          const captionEl = container.querySelector('.asset-caption, .caption, figcaption, .asset-description, [class*="caption"]');
          const caption = captionEl ? captionEl.innerText.trim() : "";
          assets.push({
            type: 'video',
            videoId: videoId,
            caption: caption,
            url: `https://www.youtube.com/watch?v=${videoId}`
          });
          return;
        }
      }

      // Check for images
      const img = container.querySelector('img');
      if (!img) return;
      
      let url = "";
      const attrs = ['src', 'data-src', 'data-lazy-src', 'srcset', 'original-src', 'data-original'];
      for (let attr of attrs) {
        let val = img.getAttribute(attr);
        if (val) {
          if (attr === 'srcset') {
            const firstPart = val.split(',')[0].trim().split(' ')[0];
            if (firstPart && firstPart.includes('/assets/images/images/')) {
              url = cleanUrl(firstPart);
              break;
            }
          } else if (val.includes('/assets/images/images/')) {
            url = cleanUrl(val);
            break;
          }
        }
      }
      
      if (!url) return;
      
      // Try to find captions inside the same asset container
      const captionEl = container.querySelector('.asset-caption, .caption, figcaption, .asset-description, [class*="caption"]');
      let caption = captionEl ? captionEl.innerText.trim() : "";
      
      const filename = url.split('/').pop().split('?')[0];
      const rank = getUrlSizeRank(url);
      
      if (seenFilenames.has(filename)) {
        const existingIdx = seenFilenames.get(filename);
        const existingAsset = assets[existingIdx];
        if (existingAsset.rank < rank) {
          existingAsset.url = url;
          existingAsset.rank = rank;
        }
        // If the new version has a caption but existing didn't, save it
        if (!existingAsset.caption && caption) {
          existingAsset.caption = caption;
        }
      } else {
        seenFilenames.set(filename, assets.length);
        assets.push({
          type: 'image',
          url: url,
          caption: caption,
          rank: rank
        });
      }
    });
  }
  
  // Fallback: if no assets were found via container class, scan all img elements and iframes
  if (assets.length === 0) {
    // 1. Scan for YouTube iframes first
    const allIframes = document.querySelectorAll('iframe');
    allIframes.forEach(iframe => {
      const src = iframe.src || iframe.getAttribute('src') || "";
      const youtubeMatch = src.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (youtubeMatch) {
        const videoId = youtubeMatch[1];
        if (seenVideoIds.has(videoId)) return; // Deduplicate
        seenVideoIds.add(videoId);

        const parent = iframe.parentElement;
        const captionEl = parent ? parent.querySelector('.asset-caption, .caption, figcaption') : null;
        const caption = captionEl ? captionEl.innerText.trim() : "";
        assets.push({
          type: 'video',
          videoId: videoId,
          caption: caption,
          url: `https://www.youtube.com/watch?v=${videoId}`
        });
      }
    });

    // 2. Scan all images
    const allImgs = document.querySelectorAll('img');
    allImgs.forEach(img => {
      let url = "";
      const attrs = ['src', 'data-src', 'data-lazy-src', 'srcset', 'original-src', 'data-original'];
      for (let attr of attrs) {
        let val = img.getAttribute(attr);
        if (val) {
          if (attr === 'srcset') {
            const firstPart = val.split(',')[0].trim().split(' ')[0];
            if (firstPart && firstPart.includes('/assets/images/images/')) {
              url = cleanUrl(firstPart);
              break;
            }
          } else if (val.includes('/assets/images/images/')) {
            url = cleanUrl(val);
            break;
          }
        }
      }
      
      if (!url) return;
      
      // Sibling or parent-level caption search fallback
      const parent = img.parentElement;
      const captionEl = parent ? parent.querySelector('.asset-caption, .caption, figcaption') : null;
      let caption = captionEl ? captionEl.innerText.trim() : "";
      
      const filename = url.split('/').pop().split('?')[0];
      const rank = getUrlSizeRank(url);
      
      if (seenFilenames.has(filename)) {
        const existingIdx = seenFilenames.get(filename);
        const existingAsset = assets[existingIdx];
        if (existingAsset.rank < rank) {
          existingAsset.url = url;
          existingAsset.rank = rank;
        }
        if (!existingAsset.caption && caption) {
          existingAsset.caption = caption;
        }
      } else {
        seenFilenames.set(filename, assets.length);
        assets.push({
          type: 'image',
          url: url,
          caption: caption,
          rank: rank
        });
      }
    });
  }

  // Scan picture source elements for any missing images (e.g. dynamic responsive images)
  const allSources = document.querySelectorAll('picture source');
  allSources.forEach(source => {
    const srcset = source.getAttribute('srcset');
    if (srcset && srcset.includes('/assets/images/images/')) {
      const firstPart = srcset.split(',')[0].trim().split(' ')[0];
      if (firstPart) {
        const url = cleanUrl(firstPart);
        const filename = url.split('/').pop().split('?')[0];
        const rank = getUrlSizeRank(url);
        
        if (!seenFilenames.has(filename)) {
          seenFilenames.set(filename, assets.length);
          assets.push({
            type: 'image',
            url: url,
            caption: "",
            rank: rank
          });
        } else {
          // If we saw it but the source has a higher resolution (e.g., 4k source)
          const existingIdx = seenFilenames.get(filename);
          const existingAsset = assets[existingIdx];
          if (existingAsset.rank < rank) {
            existingAsset.url = url;
            existingAsset.rank = rank;
          }
        }
      }
    }
  });

  // 3.2. 提取分类 (Categories / Channels)
  let category = "";
  try {
    // 方案 A：通过在 DOM 中寻找 "Medium" / "Subject Matter" / "分类" 等文本标题旁的第一个链接 (抗混淆，最稳定)
    const allElements = document.querySelectorAll('strong, h3, h4, h5, span, div, .project-details-item-title');
    for (const el of allElements) {
      if (el.children.length > 2) continue; // 避免太大容器
      const text = el.innerText.trim();
      if (/^(medium|subject\s+matter|categories|分类|分类标签|题材|分类频道)$/i.test(text)) {
        const parent = el.closest('div, li, section, .project-details-item');
        if (parent) {
          const links = parent.querySelectorAll('a');
          for (const link of links) {
            const linkText = link.innerText.trim();
            if (linkText && linkText.toLowerCase() !== text.toLowerCase() && linkText.length < 40) {
              category = linkText;
              break;
            }
          }
        }
        if (category) break;
      }
    }

    // 方案 B：如果方案 A 没找到，寻找详情区特定的 channels 链接
    if (!category) {
      const detailArea = document.querySelector('.project-details, .project-meta, .project-sidebar, .sidebar, [class*="sidebar"], .project-channels, .project-software');
      if (detailArea) {
        const firstCategoryLink = detailArea.querySelector('a[href*="/channels/"]');
        if (firstCategoryLink) {
          category = firstCategoryLink.innerText.trim();
        }
      }
    }
    
    // 方案 C：全局兜底扫描 channels 链接
    if (!category) {
      const allCategoryLinks = document.querySelectorAll('a[href*="/channels/"]');
      for (const link of allCategoryLinks) {
        if (link.closest('header, nav, .navigation, .nav, footer, .main-nav, .menu')) continue;
        const href = link.getAttribute('href') || "";
        const m = href.match(/\/channels\/([^/?#]+)/);
        if (m && m[1] !== 'all' && m[1] !== 'trending' && m[1] !== 'latest' && m[1] !== 'community') {
          category = link.innerText.trim();
          break;
        }
      }
    }
  } catch (err) {
    console.error("Failed to extract category:", err);
  }

  return {
    title: title,
    artistName: artistName,
    artistUrl: artistUrl,
    description: description,
    sourceUrl: window.location.href,
    publishDate: publishDate,
    tags: tags,
    images: assets, // Array of {url, caption, rank}
    category: category // 新增分类字段
  };
}

// Clean and normalize URLs (e.g. resolve relative URLs, keep large version if possible)
function cleanUrl(url) {
  if (url.startsWith('//')) {
    url = window.location.protocol + url;
  } else if (url.startsWith('/')) {
    url = window.location.origin + url;
  }
  
  // Normalize size to large if it is small or medium
  // e.g. change /small/ to /large/ or /medium/ to /large/
  if (url.includes('/small/') || url.includes('/medium/')) {
    url = url.replace('/small/', '/large/').replace('/medium/', '/large/');
  }
  
  return url;
}

// Clean and normalize tags for Obsidian compatibility (no spaces, replace with underscores, remove special chars)
function sanitizeObsidianTag(tag) {
  return tag
    .trim()
    .replace(/#/g, '')                      // Remove prefix # if present
    .replace(/\s+/g, '_')                   // Replace spaces with underscores
    .replace(/[^\w\/\u4e00-\u9fa5\-]/g, '') // Keep letters, digits, underscores, slashes, hyphens, and Chinese characters
    .toLowerCase();
}
