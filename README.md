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

**NZBridge** connects your [Zotero](https://www.zotero.org/) library directly to [Gemini Notebook (NotebookLM)](https://notebook.google.com/). Send your papers into a notebook in seconds, and save your AI notes and Studio creations right back into Zotero — **100% locally on your computer, with no external servers**.

<div align="center">
  <table>
    <tr>
      <td align="center" valign="middle" style="border: none; padding: 0 20px;">
        <a href="https://www.youtube.com/watch?v=RCJhwf-Kwto"><img src="https://img.shields.io/badge/YouTube-Watch%20Demo-red?style=for-the-badge&logo=youtube" alt="Watch the demo on YouTube"></a>
      </td>
      <td align="center" valign="middle" style="border: none; padding: 0 20px;">
        <a href="https://buymeacoffee.com/rafaeloliveira" target="_blank">
          <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="44">
        </a>
      </td>
    </tr>
  </table>
</div>

---

## Free vs. NZBridge Pro

Core two-way sync is **free forever**. Upgrade to **NZBridge Pro** anytime inside the extension to unlock full Studio exports, all-at-once uploads, cross-notebook linking, an always-on-top sticky window, and automation.

<p align="center">
  <img src="docs/store-images/02-free-vs-pro-comparison.png" alt="Free vs. NZBridge Pro feature comparison" width="840">
</p>

> **NZBridge Pro Plans:** **€2.49/month** *(3-day free trial)* · **€19.99/year** *(Save 33%)* · **€49.99** *(One-time Lifetime)*  
> Works on up to **3 devices** · Cancel anytime in **Settings → Pro** · Refunds accepted within **5 days of purchase** *(subject to mandatory local consumer law)*.

---

## Quick Setup (2 Minutes)

You need **both** parts installed so your browser can talk to Zotero on your computer:

### Step 1 — Install the Zotero Plugin *(Free)*

1. Download the latest **`nz-bridge.xpi`** file from the [**Releases page**](https://github.com/Rafael-Silva-Oliveira/NZBridge/releases).
2. Open **Zotero** and go to **Tools → Plugins**.
3. Click the **gear icon (⚙)** in the top-right corner and choose **Install Plugin From File…**
4. Pick the downloaded **`nz-bridge.xpi`** file and click **Open** (restart Zotero if asked).

That's it — NZBridge starts automatically whenever Zotero is open.

<details>
<summary>Show step-by-step Zotero installation screenshots</summary>
<br>
<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/09-zotero-tools-plugins.png" alt="Open Tools > Plugins in Zotero" width="380"><br>
      <sub>1. Open <strong>Tools → Plugins</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/11-zotero-install-from-file.png" alt="Click gear icon and Install Plugin From File" width="380"><br>
      <sub>2. Click <strong>⚙ → Install Plugin From File…</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/12-xpi-file.png" alt="Select nz-bridge.xpi" width="380"><br>
      <sub>3. Pick <code>nz-bridge.xpi</code></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/10-zotero-plugins-manager.png" alt="NZBridge enabled in Plugins Manager" width="380"><br>
      <sub>4. Confirm NZBridge is enabled</sub>
    </td>
  </tr>
</table>
</details>

### Step 2 — Install the Browser Extension *(Official Store)*

> [!IMPORTANT]
> Install the browser extension directly from your browser's official store (it is no longer distributed as a `.zip` file here). This keeps you updated automatically and includes both **Free** and **Pro** features in one extension.

- **Microsoft Edge:** [**Install from Microsoft Edge Add-ons**](https://microsoftedge.microsoft.com/addons/detail/nzbridge-%E2%80%94-notebooklm-zot/hkmphghembjnkakgpffjkgfgkgccench)
- **Google Chrome:** Chrome Web Store *(coming soon)*

Pin the **NZBridge** icon to your browser toolbar so it's always one click away.

### Before You Start

- **Zotero 7–10** and **Chrome or Edge 116+** are required.
- **Keep Gemini Notebook in English:** NZBridge currently requires Gemini Notebook's interface language to be set to **English**.
- **Using Chrome or Edge 142+?** If the dot in the top-right corner stays red while Zotero is open, allow local access once: open `chrome://extensions` (or `edge://extensions`) → **NZBridge** → **Details** → **Site settings** → set **Local network access** to **Allow**.

---

## How to Use NZBridge

### 1. Send Papers to Gemini Notebook (`Import from Zotero`)

1. Make sure **Zotero is running** and open a notebook in [Gemini Notebook](https://notebook.google.com/).
2. Click the **NZBridge** icon in your toolbar.
3. Pick your **Library** and **Collection** (or switch to **Tags** to find items by tag).
4. Tick the PDFs and web links you want to send:
   - Click **`▸`** next to any paper with multiple files to choose individual attachments.
   - Items already in your notebook show a green **`✓`** and are skipped automatically.
5. Click **Sync to Gemini Notebook**.
   - **Free:** uploads PDFs in batches of 4.
   - **Pro:** uploads **all selected files at once** with live per-file progress bars.

> **Tip:** Deleted a source inside Gemini Notebook? Click **Check notebook** to clear its green `✓` so you can upload it again.

### 2. Save Notes & Studio Outputs Back to Zotero (`Export to Zotero`)

1. Open your notebook and switch to the **Export to Zotero** tab.
2. Pick the **Target Zotero Collection** and add any optional tags.
3. Click **Find Saved Notes** *(Free)* or **Find Notes & Artifacts** *(Pro)*.
4. Use the icon filter pills to pick what you want, choose your preferred format (e.g., **PDF** or **PPTX** for Slides, **Vector PDF** or **PNG** for Mind Maps, **Slide PDF** or **CSV** for Flashcards & Quizzes), and click **Export Selected**.

Every **Pro** export attaches the file directly inside Zotero and automatically links it in Zotero's **Related** tab to the source papers it used.

### 3. Link Notes & Stay Always-on-Top (`Pro`)

- **Relate tab:** Pick any two imported notes or Studio artifacts (even from different notebooks) and click **Link as Related** — NZBridge also suggests pairs that cite the same papers.
- **Floating & Sticky Window:** Click the **pin** icon in the popup header to pop NZBridge into a movable window. With **Pro**, click the **Always-on-Top** icon inside the floating window so NZBridge stays pinned above Gemini Notebook, Zotero, and other apps while you work.
- **Settings → General:** Customize default tags, note header/footer HTML, auto-relate, sync history retry, and background auto-sync (`60s–30 min`).

### 4. Upgrading, Activating & Cancelling Pro

1. Open **Settings → Pro** inside the extension and pick **Monthly** *(3-day free trial)*, **Yearly**, or **Lifetime**.
2. Copy the license key from your checkout receipt or email, paste it into **License key**, and click **Activate**.
3. Need to cancel, update your card, or grab an invoice? Click **Manage or cancel subscription** in **Settings → Pro** anytime (or sign in at [creem.io/portal/login](https://www.creem.io/portal/login)).

---

## Inside NZBridge

<p align="center">
  <img src="docs/store-images/01-cover-nzbridge-pro.png" alt="NZBridge v1.0 overview" width="840">
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/store-images/03-export-studio-artifacts.png" alt="Export Studio artifacts to Zotero">
      <p align="center"><strong>Export Every Studio Output</strong><br>Audio, Video, Slides, Study Guides, Vector Mind Maps, Infographics, Flashcards &amp; Quizzes — linked straight to your Zotero sources.</p>
    </td>
    <td width="50%">
      <img src="docs/store-images/04-import-from-zotero.png" alt="Import from Zotero">
      <p align="center"><strong>Smart Library Uploads</strong><br>Filter by collection or tag, pick individual attachments (<code>▸</code>), skip duplicates (<code>✓</code>), and upload all at once with Pro.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/store-images/05-relate-across-notebooks.png" alt="Relate notes across notebooks">
      <p align="center"><strong>Cross-Notebook Knowledge Graph</strong><br>Link notes and artifacts across notebooks with citation-aware suggestions.</p>
    </td>
    <td width="50%">
      <img src="docs/store-images/06-settings-and-automation.png" alt="Settings, templates, and auto-sync">
      <p align="center"><strong>Tailored to Your Workflow</strong><br>Custom templates, sync history retry, sticky window preference, and 60s–30m auto-sync.</p>
    </td>
  </tr>
</table>

---

## Quick Troubleshooting

| Issue | Quick fix |
|-------|-----------|
| **Red dot / "Cannot connect to Zotero"** | Make sure Zotero is open. On **Chrome/Edge 142+**, go to `chrome://extensions` (or `edge://extensions`) → **NZBridge** → **Details** → **Site settings** → set **Local network access** to **Allow**, then click the status dot to recheck. |
| **Nothing found on Export / Upload fails** | Make sure your Gemini Notebook tab is open, finished loading, and its interface language is set to **English**. |
| **More than 50 sources in a collection** | Standard Gemini Notebook accounts allow up to 50 sources per notebook. Untick items you don't need or split into sub-collections. |
| **Artifact export fails on Pro** | Make sure the artifact finished generating in Studio, your Pro license is active, and your Zotero plugin is updated to the latest release (`v0.7.0+`). |
| **Still stuck after a Google update?** | Open **Settings → General**, click **Copy Diagnostics** (privacy-safe — no notes or keys), and include it when opening a GitHub issue. |

---

<details>
<summary><strong>Technical details, permissions &amp; building the Zotero plugin from source</strong></summary>

### Architecture
- **Zotero Plugin** (`zotero-plugin/`, open-source AGPL-3.0-or-later): runs a local HTTP API on `localhost:23119` so the extension can read your collections/attachments and save imported notes, attachments, and Related links.
- **Browser Extension** (proprietary, distributed only via Edge Add-ons & Chrome Web Store): handles the UI, Gemini Notebook sync/extraction, and Creem Pro licensing.

### Extension Permissions
- `activeTab`, `scripting`, `debugger` — automate uploads and Studio exports on your open Gemini Notebook tab.
- `storage` — keep settings, mappings, and license state locally in your browser.
- `alarms` — optional Pro background check (`60s–30 min`) when a mapped notebook tab is open.
- `declarativeNetRequestWithHostAccess` — scoped to extension background fetches so authenticated Google media redirects download cleanly.
- Hosts: `localhost:23119` (Zotero), `notebook.google.com` & `notebooklm.google.com`, Google's artifact viewer & media CDNs (`*.scf.usercontent.goog`, `*.googleusercontent.com`, `*.usercontent.google.com`, `lh3–lh6.google.com`, `*.googlevideo.com`, `storage.googleapis.com`), and `api.creem.io` (Pro license check).

### Building the Zotero Plugin from Source
```bash
cd zotero-plugin
npm install
npm run build
```
The compiled plugin is created at `zotero-plugin/.scaffold/build/nz-bridge.xpi`.

### IT / Managed Browser Deployments (Chrome/Edge 142+)
Allow-list the extension via [`LocalNetworkAccessAllowedForUrls`](https://chromeenterprise.google/policies/#LocalNetworkAccessAllowedForUrls) using `chrome-extension://<EXTENSION_ID>/*`.

</details>

---

## Privacy & License

- **Privacy:** 100% local — no analytics, no tracking, and no NZBridge servers. See [PRIVACY.md](PRIVACY.md).
- **Zotero Plugin** (`zotero-plugin/`): Free and open source under **AGPL-3.0-or-later**.
- **Browser Extension:** Proprietary commercial license — distributed exclusively through official Edge & Chrome stores. Prior public AGPL releases (through `v0.6.0`) remain AGPL-3.0-or-later.
