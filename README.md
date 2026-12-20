<p align="center">
  <img src="docs/social-preview.png" alt="NZBridge — Gemini Notebook ↔ Zotero Bridge" width="720">
</p>

<p align="center">
  <a href="https://github.com/Rafael-Silva-Oliveira/NZBridge/releases"><img src="https://img.shields.io/github/downloads/Rafael-Silva-Oliveira/NZBridge/total?label=downloads&logo=github" alt="GitHub all releases"></a>
  <a href="https://github.com/Rafael-Silva-Oliveira/NZBridge/releases/latest"><img src="https://img.shields.io/github/v/release/Rafael-Silva-Oliveira/NZBridge?label=latest&logo=github" alt="Latest release"></a>
  <a href="https://github.com/Rafael-Silva-Oliveira/NZBridge/releases/latest"><img src="https://img.shields.io/github/downloads/Rafael-Silva-Oliveira/NZBridge/latest/total?label=latest%20downloads&logo=github" alt="Latest release downloads"></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/nzbridge-%E2%80%94-notebooklm-zot/hkmphghembjnkakgpffjkgfgkgccench"><img src="https://img.shields.io/badge/Edge%20Add--ons-Install%20Extension-0078D7?logo=microsoftedge&logoColor=white" alt="Install on Edge Add-ons"></a>
  <a href="https://www.buymeacoffee.com/rafaeloliveira"><img src="https://img.shields.io/badge/sponsor-Buy%20Me%20a%20Coffee-orange?logo=buy-me-a-coffee&logoColor=white" alt="Buy Me a Coffee"></a>
</p>

---

**NZBridge** enables fast, local **bidirectional sync** between [Zotero](https://www.zotero.org/) and [Gemini Notebook (NotebookLM)](https://notebook.google.com/). Push your Zotero PDFs and web sources straight into Gemini Notebook for AI-powered research, then bring your saved notes and Studio outputs cleanly back into Zotero — **100% locally with no NZBridge servers**.

- The **Zotero plugin** (in this repository) is **free and open source** (`AGPL-3.0-or-later`).
- The **browser extension** is installed **exclusively from the official Microsoft Edge Add-ons Store and Chrome Web Store** (core sync is **Free forever**, with optional **NZBridge Pro** plans starting at **€2.49/month**).

---

## Free vs. NZBridge Pro

<p align="center">
  <img src="docs/store-images/02-free-vs-pro-comparison.png" alt="Free vs. NZBridge Pro feature comparison" width="840">
</p>

| Feature | Free | NZBridge Pro |
|---------|:----:|:------------:|
| Import PDFs & web URLs from Zotero collections or tags | ✓ Included | ✓ Included |
| Per-attachment picker (`▸`), duplicate detection (`✓`) & Check notebook | ✓ Included | ✓ Included |
| Export saved Gemini Notebook text notes to Zotero | ✓ Included | ✓ Included |
| Movable popped-out floating window | ✓ Included | ✓ Included |
| PDF upload speed & batching | 4 files per batch | **All-at-once + per-file progress bars** |
| Export Audio & Video Overviews, Slide Decks (PDF/PPTX), Reports & Infographics | — | **✓ Full Studio Export** |
| Vector Mind Maps (PDF/PNG), multi-slide Flashcards & Quizzes (Landscape PDF / CSV) | — | **✓ Searchable Vector & Slides** |
| Automatic Zotero **Related** links & clickable inline citations (`zotero://`) | — | **✓ Auto-linked References** |
| **Relate** notes & artifacts across notebooks with citation-aware suggestions | — | **✓ Cross-Notebook Graph** |
| **Always-on-Top sticky floating window** (stays above Gemini Notebook & Zotero) | — | **✓ Sticky Window** |
| Custom note templates, default tags, sync history retry & auto-sync (`60s–30m`) | — | **✓ Full Automation** |

> **NZBridge Pro Pricing:** **€2.49/month** *(includes a 3-day free trial)* · **€19.99/year** *(Save 33%)* · **€49.99** *(One-time Lifetime)*  
> Activate on up to **3 devices** · Cancel anytime directly in **Settings → Pro** or the Creem Customer Portal.

---

## Screenshots & Pro Highlights

<p align="center">
  <img src="docs/store-images/01-cover-nzbridge-pro.png" alt="NZBridge v1.0 overview" width="840">
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/store-images/03-export-studio-artifacts.png" alt="Export Studio artifacts to Zotero">
      <p align="center"><strong>Studio Artifacts → Zotero</strong><br>Export Audio/Video Overviews, Slide Decks (PDF/PPTX), Study Guides, Vector Mind Maps, Infographics, and multi-slide Flashcards &amp; Quizzes with automatic Zotero Related links.</p>
    </td>
    <td width="50%">
      <img src="docs/store-images/04-import-from-zotero.png" alt="Import from Zotero all-at-once uploads">
      <p align="center"><strong>Import from Zotero</strong><br>Browse by collections or tags, pick individual attachments (<code>▸</code>), skip already-synced sources (<code>✓</code>), and upload all selected PDFs at once with Pro.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/store-images/05-relate-across-notebooks.png" alt="Relate notes across notebooks">
      <p align="center"><strong>Relate Across Notebooks (Pro)</strong><br>Build a connected research graph in Zotero with bidirectional Related links and citation-aware suggestions based on shared sources.</p>
    </td>
    <td width="50%">
      <img src="docs/store-images/06-settings-and-automation.png" alt="Settings hub, templates, and auto-sync">
      <p align="center"><strong>Settings, Templates &amp; Auto-Sync (Pro)</strong><br>Customize default tags, HTML note headers/footers, sticky always-on-top preference, sync history retry, and configurable 60s–30m background checks.</p>
    </td>
  </tr>
</table>

---

## Demo

<div align="center">
  <table>
    <tr>
      <td align="center" valign="middle" style="border: none; padding: 0 20px;">
        <a href="https://www.youtube.com/watch?v=RCJhwf-Kwto"><img src="https://img.shields.io/badge/YouTube-Watch%20Demo-red?style=for-the-badge&logo=youtube" alt="Watch the demo on YouTube"></a>
      </td>
      <td align="center" valign="middle" style="border: none; padding: 0 20px;">
        <a href="https://buymeacoffee.com/rafaeloliveira" target="_blank">
          <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="50">
        </a>
      </td>
    </tr>
  </table>
</div>

> See NZBridge in action — walkthrough of Zotero plugin setup, forward sync, and backward sync.

---

## Requirements

Before installing NZBridge, make sure you have:

- **Zotero 7.0 – 10.x** — Download from [zotero.org](https://www.zotero.org/download/)
- **Google Chrome or Microsoft Edge** (version **116+**) — Manifest V3 & Document Picture-in-Picture support
- **A Google account** with access to [Gemini Notebook](https://notebook.google.com/) (also supports legacy [NotebookLM](https://notebooklm.google.com/))

> [!IMPORTANT]
> **English interface required:** NZBridge only works reliably when Gemini Notebook / NotebookLM is set to **English**.

> [!NOTE]
> On **Chrome/Edge 142+**, you must allow the extension to reach Zotero on `localhost`: `chrome://extensions` (or `edge://extensions`) → **NZBridge** → **Details** → **Site settings** → **Local network access** → **Allow**. See [Troubleshooting](#chromeedge-142-blocks-the-zotero-connection-local-network-access) if collections won't load.

---

## Installation

NZBridge has **two components** that work together — you need to install **both**:

| Component | Where to get it | What it does |
|-----------|----------------|--------------|
| **1. Zotero Plugin** *(Free & Open Source)* | Download `nz-bridge.xpi` from [GitHub Releases](https://github.com/Rafael-Silva-Oliveira/NZBridge/releases) | Runs inside Zotero, exposing your collections, attachments, and note/artifact import APIs locally on `localhost:23119` |
| **2. Browser Extension** *(Free + Optional Pro)* | Install from the **Edge Add-ons Store** or **Chrome Web Store** | Runs in Chrome/Edge, providing the popup UI, syncing sources, and exporting notes & Studio artifacts |

### Step 1 — Install the Zotero Plugin

1. Download the latest `nz-bridge.xpi` file from the [Releases](https://github.com/Rafael-Silva-Oliveira/NZBridge/releases) page

   ![The nz-bridge.xpi file](docs/12-xpi-file.png)

2. Open Zotero and go to **Tools → Plugins**

   ![Zotero menu — Tools > Plugins](docs/09-zotero-tools-plugins.png)

3. In the Plugins Manager, click the **gear icon** (⚙) in the top-right corner

   ![Gear icon menu](docs/11-zotero-install-from-file.png)

4. Select **Install Plugin From File...**, choose the downloaded `nz-bridge.xpi`, and click **Open**
5. NZBridge will appear in the Plugins Manager as enabled — restart Zotero if prompted

   ![NZBridge installed in Plugins Manager](docs/10-zotero-plugins-manager.png)

The plugin starts a local HTTP server automatically whenever Zotero is running. No additional configuration is needed.

> **Building the Zotero plugin from source** (optional):
> ```bash
> cd zotero-plugin
> npm install
> npm run build
> ```
> The built `.xpi` will be at `zotero-plugin/.scaffold/build/nz-bridge.xpi`.

### Step 2 — Install the Browser Extension (Official Store Only)

> [!IMPORTANT]
> **Install the browser extension from the official store:** Starting with **v1.0.0**, the NZBridge browser extension is distributed **exclusively through the Microsoft Edge Add-ons Store and the Chrome Web Store**. It is no longer provided as a `.zip` download or unpacked folder in GitHub Releases — this ensures automatic updates, store verification, and Pro license support.

- **Microsoft Edge:** [Install from the Microsoft Edge Add-ons Store](https://microsoftedge.microsoft.com/addons/detail/nzbridge-%E2%80%94-notebooklm-zot/hkmphghembjnkakgpffjkgfgkgccench)
- **Google Chrome:** Chrome Web Store *(listing link coming soon)*

After installing, pin the **NZBridge** icon to your browser toolbar for one-click access. Core sync is free right away; you can unlock **NZBridge Pro** anytime from **Settings → Pro** inside the extension.

---

## Usage

> **Tip:** If you store PDFs outside Zotero's default storage, [ZotMoov](https://github.com/wileyyugioh/zotmoov) works well alongside NZBridge. Keeping PDFs as local attachments is strongly recommended, since many publisher websites block automated URL scraping.

The extension has four focused tabs — **Import from Zotero**, **Export to Zotero**, **Relate**, and **Settings** (*General*, *History*, *Pro*, *Updates*) — plus a **`?` Help Drawer** in the header and a **Pin** button to pop out a movable floating window.

### 1. Import from Zotero (Zotero → Gemini Notebook)

Upload PDFs and web URLs from any Zotero collection or tag into your open notebook:

1. Make sure **Zotero is running** with the NZBridge plugin installed.
2. Open [Gemini Notebook](https://notebook.google.com/) (or legacy NotebookLM) and create or open a notebook.
3. Click the **NZBridge** icon in your toolbar and stay on **Import from Zotero**.
4. Pick a **Library** and choose a **Collection** — or switch **Search by** to **Tags** to sync everything with a given tag.
5. Review the item list:
   - Click **`▸`** on any paper with multiple files to pick individual attachments (main attachment is labeled `Main ·`).
   - Already-uploaded items show a green **`✓`** and are skipped automatically. Click **Check notebook** to clear markers for sources you deleted in Gemini Notebook.
6. Click **Sync to Gemini Notebook**:
   - **Free:** uploads local PDFs in batches of 4 and pastes web URLs together.
   - **Pro:** uploads **all selected PDFs at once** with individual per-file progress bars (automatically falling back to size-aware batches if needed).

> **Source limit:** Standard Gemini Notebook accounts allow up to **50 sources** per notebook (Google AI Pro/Ultra accounts may allow more). NZBridge warns you before syncing if your selection exceeds 50 items so you can untick items or split collections.

### 2. Export to Zotero (Gemini Notebook → Zotero)

Bring saved notes and Studio creations back into Zotero cleanly:

1. Open your notebook in Gemini Notebook and go to the **Export to Zotero** tab.
2. Pick a **Target Zotero Collection** and add optional **Custom Tags** (choose existing tags or create new ones inline).
3. Click **Find Saved Notes** *(Free)* or **Find Notes & Artifacts** *(Pro)*.
4. Filter by category chips (**Notes**, **Audio**, **Video**, **Slides**, **Reports**, **Mind Maps**, **Infographics**, **Flashcards**, **Quizzes**) or search by title, choose your preferred output format where available (e.g., **PDF** or **PPTX** for Slide Decks, **Vector PDF** or **PNG** for Mind Maps, **Slide PDF** or **CSV** for Flashcards & Quizzes), and click **Export Selected**.
5. Watch live per-item progress bars and retry any single failed item in one click.

Each exported **Pro** artifact is saved as a Zotero Document item with:
- The file attached directly inside Zotero (native multi-page PDF, PPTX, audio/video file, vector PDF/PNG, or CSV)
- A **Sources referenced** child note listing the papers used to create it
- Automatic bidirectional Zotero **Related** links to those reference items

Each exported **Pro** text note preserves clickable inline citation numbers (`[7]`, `[8]`), appends a **References** list with `zotero://` links, and automatically relates the note to the exact Zotero sources it cites. *(Free note exports convert citations to readable `(7,8)` text and create clean Zotero Document items compatible with Notero/Notion.)*

### 3. Relate Notes Across Notebooks (Pro)

1. Open the **Relate** tab.
2. Search or scroll your imported notes and Studio artifacts, select any two items, and click **Link as Related** (or click **Link** on a citation-aware suggestion).
3. Links appear natively in Zotero's **Related** tab on both items.
4. Enable **Auto-relate new notes to other notes that share cited references** in **Settings → General** to connect new imports automatically.

### 4. Floating Window & Always-on-Top Sticky Mode (Pro)

- **Floating window (Free & Pro):** Click the **pin** icon in the popup header to detach NZBridge into a resizable, movable floating window.
- **Sticky Always-on-Top (Pro):** Inside the floating window, click the **Always-on-Top** icon in the header to keep NZBridge floating above Gemini Notebook, Zotero, PDFs, and every other window — even while you click around other apps. Click it again anytime to return to a normal floating window, or set your default preference in **Settings → General**.

### 5. NZBridge Pro Plans, Activation & Cancellation

NZBridge Pro is available in three flexible plans billed by **Creem** (merchant of record handling VAT and receipts):

- **Monthly:** **€2.49/month** *(includes a 3-day free trial)*
- **Yearly:** **€19.99/year** *(Save 33%)*
- **Lifetime:** **€49.99** *(one-time purchase, no recurring billing)*

**How to activate:**
1. Open **Settings → Pro** inside the browser extension and choose a plan.
2. After checkout, copy your license key from the receipt page, email, or [Creem Customer Portal](https://www.creem.io/portal/login).
3. Paste the key into **License key** and click **Activate** — all Pro features unlock immediately on up to 3 devices.

**How to manage or cancel:**
- Click **Manage or cancel subscription** in **Settings → Pro** (or visit [creem.io/portal/login](https://www.creem.io/portal/login) with your checkout email) to update billing, download invoices, or cancel anytime.
- Use **Deactivate this device** in **Settings → Pro** to free up an activation slot when switching computers.
- Validation runs at most once every 24 hours with a **7-day offline grace period**. Free features always continue working even without Pro.

---

## Architecture

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Zotero Plugin** | Zotero 7–10 plugin (TypeScript, AGPL-3.0-or-later) | Local HTTP server on `localhost:23119` exposing collections, files, artifact/note import, and item-relation APIs |
| **Browser Extension** | Chrome/Edge MV3 extension (Proprietary, store-distributed) | Popup/floating UI + background service worker orchestrating sync, Studio extraction, relations, and Creem licensing |

All research data stays on your machine — NZBridge runs no backend servers. See [PRIVACY.md](PRIVACY.md) for complete details.

---

## Permissions

### Browser Extension
- `activeTab` — Interact with the active Gemini Notebook / NotebookLM tab
- `scripting` — Inject automation helpers on notebook pages
- `debugger` — Chrome DevTools Protocol for reliable PDF/artifact upload and extraction
- `storage` — Persist settings, mappings, cached extractions, and license status locally
- `alarms` — Optional Pro scheduled auto-sync checks (`60s–30 min`) when a mapped notebook tab is open
- `declarativeNetRequestWithHostAccess` — Scoped strictly to extension background fetches so authenticated Google CDN redirects succeed without CORS errors
- Host permissions: `http://localhost:23119/*` (local Zotero plugin), `https://notebook.google.com/*` & `https://notebooklm.google.com/*` (notebook pages), `https://*.scf.usercontent.goog/*` (Studio interactive viewer iframe), Google asset/media CDNs (`*.googleusercontent.com`, `*.usercontent.google.com`, `lh3–lh6.google.com`, `*.googlevideo.com`, `storage.googleapis.com`) for exporting your own artifacts, and `https://api.creem.io/*` for Pro license verification

### Zotero Plugin
- Runs a local HTTP server on `localhost:23119` (Zotero's built-in connector port)
- Read access to collections, items, and file attachments
- Write access to create/update imported notes, artifact attachments, and item relations

---

## Development

### Zotero Plugin
```bash
cd zotero-plugin
npm install
npm run start    # Dev mode with hot reload
npm run build    # Production build (.xpi)
```

### Browser Extension
The browser extension source is proprietary and maintained in a separate private repository; it is distributed exclusively through the Microsoft Edge Add-ons Store and Chrome Web Store.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Red dot (disconnected) in popup | Make sure Zotero is running with NZBridge installed. On Chrome/Edge 142+, also allow **"Local Network Access"** below |
| "Cannot connect to Zotero" / collections won't load | Almost always the Chrome/Edge 142+ **Local Network Access** setting below (or a firewall blocking `localhost:23119`) |
| PDFs not uploading | Ensure your Gemini Notebook tab is open and its interface language is set to **English** |
| No notes or artifacts found | Make sure the notebook has saved notes or finished Studio artifacts, and your interface is in **English** |
| Artifact export fails | Confirm the artifact finished generating, your Pro license is active, and the Zotero plugin is updated to `v0.7.0+` |
| Something broke after a Google UI update | Go to **Settings → General** and click **Copy Diagnostics** to copy a privacy-safe report (no note text or license keys) when opening an issue |

### Chrome/Edge 142+ blocks the Zotero connection (Local Network Access)

Starting with **Chrome/Edge 142**, a browser security feature called **Local Network Access (LNA)** blocks extensions from reaching `localhost` (where the Zotero plugin runs) until you grant permission. **This affects all operating systems (Windows, macOS, and Linux).**

**Fix (per user):**
1. Open `chrome://extensions` (Edge: `edge://extensions`)
2. Find **NZBridge** and click **Details**
3. Scroll to **Site settings** and set **Local network access** to **Allow**
4. Reopen the NZBridge popup — the status dot should turn green

**For IT / managed deployments:**
Administrators can allow-list the extension via [`LocalNetworkAccessAllowedForUrls`](https://chromeenterprise.google/policies/#LocalNetworkAccessAllowedForUrls) using `chrome-extension://<EXTENSION_ID>/*`.

---

## License

NZBridge uses a split license:

- **Zotero plugin** (`zotero-plugin/`): **AGPL-3.0-or-later** — free and open source (see `zotero-plugin/LICENSE`).
- **Browser extension**: **Proprietary commercial license — all rights reserved** (maintained in a separate private repository and distributed exclusively through official Edge/Chrome stores). Prior public AGPL releases of the extension (through `v0.6.0`) remain AGPL-3.0-or-later.
- **NZBridge** name and logo are trademarks of Rafael Oliveira; not licensed for use by forks except as required for attribution.
- **Privacy Policy:** [PRIVACY.md](PRIVACY.md).
