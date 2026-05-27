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
    const ldScript = document.querySelector('div.json-ld script[type="application/ld+json"]');
    if (ldScript) {
      ldData = JSON.parse(ldScript.textContent);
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

  return {
    title: title,
    artistName: artistName,
    artistUrl: artistUrl,
    description: description,
    sourceUrl: window.location.href,
    publishDate: publishDate,
    tags: tags,
    images: assets // Array of {url, caption, rank}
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
