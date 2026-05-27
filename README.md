# BetterArtstation2Obsidian

> A Chrome Extension that exports ArtStation artworks to Obsidian Markdown notes with one click.

**[涓枃璇存槑鍦ㄤ笅鏂?鈫揮(#涓枃璇存槑)**

---

## 鉁?Features

- **One-click export** 鈥?click the extension icon on any ArtStation artwork page to export instantly
- **4K image deduplication** 鈥?filters out low-res duplicates, keeps only the highest quality version of each image
- **Full metadata** 鈥?extracts title, author, publish date, tags and generates clean YAML frontmatter
- **Image captions** 鈥?preserves per-image caption text
- **YouTube support** 鈥?detects embedded YouTube videos, inserts thumbnail and link
- **Auto date suffix** 鈥?appends month-day to filename, e.g. `Artist - Title 5-21.md`
- **Dual export modes** 鈥?Obsidian URI (recommended) + browser download fallback
- **Obsidian-compatible tags** 鈥?auto-sanitizes tags (lowercase, spaces 鈫?underscores)

---

## 馃殌 Quick Install (Beginner-Friendly)

### Option A 鈥?Download ZIP from Releases (Recommended)

1. Go to the **[Releases](https://github.com/poe12poe/BetterArtstation2Obsidian/releases)** page
2. Download **`BetterArtstation2Obsidian.zip`** and unzip it anywhere
3. Open Chrome 鈫?address bar 鈫?`chrome://extensions/`
4. Top-right: enable **Developer mode**
5. Click **Load unpacked** 鈫?select the unzipped **`extension/`** folder
6. Done! The extension icon appears in your toolbar

### Option B 鈥?Clone with Git

```bash
git clone https://github.com/poe12poe/BetterArtstation2Obsidian.git
```

Then follow steps 3鈥? above.

### Pin to Toolbar (Optional but Recommended)

Click the puzzle icon 馃З in Chrome's top-right 鈫?find **BetterArtstation2Obsidian** 鈫?click **Pin**.

---

## 馃摉 How to Use

1. Open any ArtStation artwork page (URL like `https://www.artstation.com/artwork/xxxxxx`)
2. Click the extension icon
3. **First time only** 鈥?configure in the popup:
   - **Vault Name**: your Obsidian vault name (shown in the bottom-left of Obsidian). If your vault is on a network drive or non-default path, enter the full absolute path (e.g. `E:\Obsidian\MyVault`)
   - **Save Folder**: defaults to `ArtStation`, change as needed
4. Wait for the green **"Ready to export"** status
5. Click **"Export to Obsidian"**

> After export, open Obsidian 鈥?the new Markdown note will appear in your configured folder. Images load directly from ArtStation's CDN.

---

## 鈿欙笍 Export Modes

| Mode | When to use |
|---|---|
| **Obsidian URI** (recommended) | Works in most cases 鈥?auto-opens Obsidian and creates the file |
| **Browser Download** | When artwork has many images (long URL) or URI mode fails 鈥?the extension will prompt you |

> The extension automatically switches to download mode when the generated URI exceeds 7500 characters.

---

## 鈿狅笍 Notes

- **Reload the page** after reloading/updating the extension in Chrome's extensions manager (press F5 on the ArtStation tab)
- **Artwork pages only** 鈥?works only on `artstation.com/artwork/` URLs
- Images are embedded as remote links (not downloaded locally), loaded from ArtStation's CDN

---

## 馃搧 Project Structure

```
BetterArtstation2Obsidian/
鈹溾攢鈹€ extension/              # Load this folder in Chrome
鈹?  鈹溾攢鈹€ manifest.json       # MV3 config
鈹?  鈹溾攢鈹€ content.js          # Page scraping & image filtering
鈹?  鈹溾攢鈹€ popup.html          # Extension popup UI
鈹?  鈹溾攢鈹€ popup.js            # Export logic
鈹?  鈹溾攢鈹€ styles.css          # Popup styles
鈹?  鈹斺攢鈹€ icons/              # Extension icons (16x16, 48x48, 128x128)
鈹斺攢鈹€ README.md
```

---

## 馃洜锔?Tech Stack

- Chrome Extension Manifest V3
- Vanilla JavaScript (zero dependencies)
- Obsidian URI Protocol
- JSON-LD structured data parsing

---

## 馃搫 License

MIT License 鈥?free to use, modify and distribute.

---

---

## 涓枃璇存槑

> 涓€涓?Chrome 鎻掍欢锛屽湪娴忚 ArtStation 浣滃搧椤甸潰鏃讹紝**涓€閿鍑轰负 Markdown 绗旇锛岃嚜鍔ㄤ繚瀛樺埌 Obsidian**銆?

---

## 鉁?鍔熻兘鐗规€?

- **涓€閿鍑?*锛氬湪浠绘剰 ArtStation 浣滃搧椤甸潰鐐瑰嚮鎻掍欢鍥炬爣锛屽嵆鍙畬鎴愬鍑?
- **4K 楂樻竻鍘婚噸**锛氳嚜鍔ㄨ繃婊や綆鍒嗚鲸鐜囬噸澶嶅浘锛屽彧淇濈暀姣忓紶鍥剧殑鏈€楂樻竻鐗堟湰
- **瀹屾暣鍏冩暟鎹?*锛氳嚜鍔ㄦ彁鍙栦綔鍝佹爣棰樸€佷綔鑰呫€佸彂甯冩椂闂淬€佹爣绛剧瓑淇℃伅锛岀敓鎴愯鑼冪殑 YAML frontmatter
- **鍥炬枃璇存槑**锛氫繚鐣欐瘡寮犲浘鐗囬檮甯︾殑 Caption 鏂囧瓧璇存槑
- **YouTube 瑙嗛鏀寔**锛氳嚜鍔ㄦ彁鍙栭〉闈腑宓屽叆鐨?YouTube 瑙嗛锛屾彃鍏ラ珮娓呭皝闈㈠強閾炬帴
- **鑷姩鏃ユ湡鍚庣紑**锛氭枃浠跺悕鑷姩闄勫姞鏈?鏃ュ悗缂€锛屼緥濡?`Artist - Title 5-21.md`
- **鍙岄噸瀵煎嚭鏂瑰紡**锛氭敮鎸?Obsidian URI 鑷姩瀵煎叆锛堟帹鑽愶級鍜屾祻瑙堝櫒涓嬭浇涓ょ妯″紡
- **Obsidian 鏍囩鍚堣**锛氭爣绛捐嚜鍔ㄦ竻鐞嗭紙鍘荤┖鏍笺€佽浆灏忓啓銆佺┖鏍艰浆涓嬪垝绾匡級

---

## 馃殌 瀹夎姝ラ锛堝皬鐧藉弸濂斤級

### 鏂规硶涓€锛氫粠 Releases 涓嬭浇 ZIP锛堟帹鑽愶級

1. 鍓嶅線鏈粨搴撶殑 **[Releases](https://github.com/poe12poe/BetterArtstation2Obsidian/releases)** 椤甸潰
2. 涓嬭浇 **`BetterArtstation2Obsidian.zip`** 骞惰В鍘嬪埌浠绘剰浣嶇疆
3. 鎵撳紑 Chrome锛屽湴鍧€鏍忚緭鍏?`chrome://extensions/` 鍥炶溅
4. 鍙充笂瑙掑紑鍚?**"寮€鍙戣€呮ā寮忥紙Developer mode锛?** 寮€鍏?
5. 鐐瑰嚮 **"鍔犺浇宸茶В鍘嬬殑鎵╁睍绋嬪簭锛圠oad unpacked锛?**
6. 閫夋嫨瑙ｅ帇鍚庣殑 **`extension/`** 鏂囦欢澶癸紙娉ㄦ剰锛氶€?`extension` 瀛愭枃浠跺す锛屼笉鏄暣涓」鐩牴鐩綍锛?
7. 瀹夎鎴愬姛锛屾彃浠跺浘鏍囧嚭鐜板湪宸ュ叿鏍?

### 鏂规硶浜岋細鍏嬮殕浠ｇ爜浠撳簱

```bash
git clone https://github.com/poe12poe/BetterArtstation2Obsidian.git
```

鐒跺悗鎵ц涓婃柟姝ラ 3鈥?銆?

### 鍥哄畾鍒板伐鍏锋爮锛堝彲閫変絾鎺ㄨ崘锛?

鐐瑰嚮 Chrome 鍙充笂瑙掓嫾鍥惧浘鏍?馃З 鈫?鎵惧埌 **BetterArtstation2Obsidian** 鈫?鐐?**"鍥哄畾锛圥in锛?**銆?

---

## 馃摉 浣跨敤鏂规硶

1. 鎵撳紑浠绘剰 ArtStation 浣滃搧璇︽儏椤碉紙URL 鏍煎紡锛歚https://www.artstation.com/artwork/xxxxxx`锛?
2. 鐐瑰嚮鍙充笂瑙掔殑鎻掍欢鍥炬爣
3. **棣栨浣跨敤**锛氬湪寮圭獥涓厤缃互涓嬩袱椤癸紙涔嬪悗浼氳嚜鍔ㄨ浣忥級锛?
   - **Obsidian Vault 鍚嶇О**锛氬～鍐欎綘鐨?Vault 鍚嶇О锛堝嵆 Obsidian 宸︿笅瑙掓樉绀虹殑鍚嶅瓧锛夈€傝嫢 Vault 鍦ㄧ綉缁滅洏鎴栭潪榛樿璺緞锛屽彲鐩存帴濉啓瀹屾暣缁濆璺緞锛堜緥濡?`E:\Obsidian\MyVault`锛?
   - **淇濆瓨鐩爣鏂囦欢澶?*锛氶粯璁?`ArtStation`锛屽彲鑷淇敼
4. 绛夊緟鐘舵€佸彉涓虹豢鑹?**"宸插氨缁紝鍙互瀵煎嚭"**
5. 鐐瑰嚮 **"瀵煎嚭鍒?Obsidian"** 鎸夐挳

> 瀵煎嚭鍚庣洿鎺ユ墦寮€ Obsidian锛屽湪浣犻厤缃殑鏂囦欢澶逛笅灏辫兘鐪嬪埌鏂板缓鐨?Markdown 绗旇锛屽浘鐗囦細浠?ArtStation CDN 鑷姩鍔犺浇鏄剧ず銆?

---

## 鈿欙笍 瀵煎嚭鏂瑰紡璇存槑

| 妯″紡 | 閫傜敤鍦烘櫙 |
|---|---|
| **Obsidian URI**锛堟帹鑽愶級 | 缁濆ぇ澶氭暟鎯呭喌锛岃嚜鍔ㄦ墦寮€ Obsidian 骞跺垱寤烘枃浠?|
| **娴忚鍣ㄤ笅杞?* | 浣滃搧鍥剧墖鏋佸瀵艰嚧閾炬帴杩囬暱鏃讹紝鎴?URI 妯″紡鏃犳晥鏃讹紙鎻掍欢浼氳嚜鍔ㄦ彁绀猴級 |

> 鎻掍欢鍐呯疆鏅鸿兘鍒ゆ柇锛氬綋鐢熸垚鐨勯摼鎺ヨ秴杩?7500 瀛楃鏃讹紝浼氳嚜鍔ㄦ彁绀哄垏鎹负娴忚鍣ㄤ笅杞芥ā寮忋€?

---

## 鈿狅笍 娉ㄦ剰浜嬮」

- **鍒锋柊缃戦〉**锛氬湪鎵╁睍绠＄悊椤甸潰閲嶈浇鎻掍欢鍚庯紝璇锋墜鍔ㄥ埛鏂颁竴娆?ArtStation 缃戦〉锛團5锛?
- **浠呮敮鎸佷綔鍝佽鎯呴〉**锛氭彃浠跺彧鍦?`artstation.com/artwork/` 鏍煎紡鐨勯〉闈笂宸ヤ綔
- 鍥剧墖浠?*杩滅▼閾炬帴**褰㈠紡鍐呭祵锛屼笉浼氫笅杞藉埌鏈湴锛屼緷璧?ArtStation CDN 鍔犺浇
