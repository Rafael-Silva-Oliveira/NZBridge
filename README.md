<p align="center">
  <img src="docs/social-preview.png" alt="NZBridge — NotebookLM Zotero Bridge" width="640">
</p>

<p align="center">
  <a href="https://github.com/Rafael-Silva-Oliveira/NZBridge/releases"><img src="https://img.shields.io/github/downloads/Rafael-Silva-Oliveira/NZBridge/total?label=downloads&logo=github" alt="GitHub all releases"></a>
  <a href="https://github.com/Rafael-Silva-Oliveira/NZBridge/releases/latest"><img src="https://img.shields.io/github/v/release/Rafael-Silva-Oliveira/NZBridge?label=latest&logo=github" alt="Latest release"></a>
  <a href="https://github.com/Rafael-Silva-Oliveira/NZBridge/releases/latest"><img src="https://img.shields.io/github/downloads/Rafael-Silva-Oliveira/NZBridge/latest/total?label=latest%20downloads&logo=github" alt="Latest release downloads"></a>
  <a href="https://www.buymeacoffee.com/rafaeloliveira"><img src="https://img.shields.io/badge/sponsor-Buy%20Me%20a%20Coffee-orange?logo=buy-me-a-coffee&logoColor=white" alt="Buy Me a Coffee"></a>
</p>

---

NZBridge enables **bidirectional sync** between [Zotero](https://www.zotero.org/) and [Gemini Notebook](https://notebooklm.google.com/). Push your research library into NotebookLM for AI-powered analysis, then pull your generated notes back into Zotero — all without leaving your browser.

The **Zotero plugin is free and open source** (AGPL-3.0-or-later). The **browser extension** is distributed through the Edge Add-ons and Chrome Web Stores with an optional **NZBridge Pro** subscription (**€1.99/month**) for advanced features such as exporting Studio artifacts to Zotero, all-at-once uploads with per-file progress, and cross-notebook note relations.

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

> See NZBridge in action — full walkthrough of forward sync, backward sync, and the Zotero plugin installation.
---



## Features

### Forward Sync (Zotero -> NotebookLM)
- **Selective sync** — After selecting a collection, choose exactly which PDFs and URLs to upload before syncing
- **Per-attachment selection** — Items with several attachments (supplementary PDFs, link attachments, alternate URLs) show a ▸ in the item list — expand to see every attachment as its own checkbox row (shown by filename, the main one pre-ticked and labeled "Main ·"). Untick the main there to upload only its other attachments. Your selection is kept across syncs and "Check notebook" re-renders
- **Removal detection** — "Check notebook" compares your upload record against the notebook's live sources and clears sources you deleted in NotebookLM, so they can be re-uploaded
- **PDF upload** — Local PDF attachments are uploaded directly to NotebookLM as sources
- **URL sources** — Items without local files are synced as web sources using their best available URL
- **Batch processing** — Multiple URLs are pasted in a single operation
- **All-at-once uploads (Pro)** — Upload all selected files together with no batch-size cap and an individual progress bar per file. The free plan uploads files in batches of 4
- **Auto-naming** — New notebooks are automatically named after the Zotero collection
- **Duplicate detection** — Already-synced items are skipped (per collection-notebook pair)
- **Notebook source limit** — Warns when a collection exceeds Gemini Notebook's 50-source account limit (Google AI Pro/Ultra accounts may allow more) and lets you untick items to pick a subset

### Backward Sync (NotebookLM -> Zotero)
- **Note extraction** — Finds saved notes in the Sources panel where current builds keep them (including notes inside collapsible groups), and in the Studio panel on older builds
- **Collapsed layouts** — Expands a collapsed Sources rail or tabbed layout before scanning, then restores your group state
- **Verified rows** — Each candidate is opened and checked before import, so PDF/URL sources are never imported as notes
- **Rich content** — Captures full note body text, not just titles
- **Smart navigation** — Clicks into each note's detail view, scrapes content, then navigates back
- **Parent items** — Creates proper Zotero document items (compatible with Notion sync using tools such as Notero)
- **Tags** — Automatically adds default tags (`n2z`, `NotebookLM`), notebook name, note type, and custom user tags
- **Overwrite support** — Re-importing updates existing notes instead of creating duplicates

### Pro Features (NZBridge Pro — €1.99/month)
- **Studio Artifacts → Zotero** — Export Audio/Video Overviews, slide decks (**PDF or PPTX**), infographics, mind maps, flashcards and other downloadable Studio outputs into Zotero as document items with the file attached
- **Reference associations** — Each exported artifact gets a “Sources referenced” note and Zotero **Related** links to the references used to generate it (clickable in both directions in Zotero)
- **All-at-once uploads** — All selected files upload together (no 4-file batch cap) with a scrollable per-file progress list and individual progress bars; automatically falls back to smaller size-aware batches if a mega-drop fails
- **Citation mapping & linked references** — Pro note imports keep NotebookLM’s inline citation numbers, turn them into clickable Zotero links, append a “References” list at the bottom of the note, and automatically relate the note to the exact Zotero sources it cites
- **Relate notes across notebooks** — Link notes and artifacts across different notebooks as Zotero Related items; suggestions are based primarily on **shared cited references**, plus shared custom tags / similar titles (same notebook alone is only a weak hint), with one-click Link/Unlink and the reason shown for each suggestion
- **Sync history & retry** — See recent sync runs and retry only the failed items
- **Customization** — Default note tags, parent item type, note header/footer HTML, and optional auto-relate for notes that share cited references
- **Scheduled checks** — Optional Pro auto-sync check every 30 minutes when a mapped notebook tab is open
- **Built-in Pro guide** — A Pro tab in the popup explains every feature and manages your license and subscription

### Robust UI
- **Collapsed layout support** — Works on both wide (3-column) and narrow/vertical (tabbed) NotebookLM layouts
- **Collection browser** — Hierarchical collection tree with item counts
- **Real-time progress** — Live progress bar with per-file status and item counter during sync
- **Progress persistence** — If you close and reopen the popup mid-sync, progress resumes automatically
- **Select/deselect notes** — Choose which notes to import
- **Mapping management** — View and manage collection-notebook mappings
- **Reset sync state** — Clear sync history to re-sync items

## Requirements

Before installing NZBridge, make sure you have:

- **Zotero 7.0 or later** — Download from [zotero.org](https://www.zotero.org/download/)
- **Google Chrome or Microsoft Edge** (version 116+) — Manifest V3 support is required
- **A Google account** with access to [NotebookLM](https://notebooklm.google.com/)

> On **Chrome/Edge 142+**, you must allow the extension to reach Zotero on `localhost`: `chrome://extensions` → NZBridge → **Details** → **Site settings** → **Local network access** → **Allow**. See [Troubleshooting](#chromeedge-142-blocks-the-zotero-connection-local-network-access) if collections won't load or syncs time out.

Note that it only works if your NotebookLM language settings is set to **english**.
## Installation

NZBridge has **two components** that work together — you need to install both:

| Component | What it does |
|-----------|-------------|
| **Zotero Plugin** | Runs inside Zotero, exposing your collections and items via a local HTTP server |
| **Browser Extension** | Runs in Chrome/Edge, providing the popup UI and automating sync with NotebookLM |

### Step 1 — Install the Zotero Plugin

1. Download the latest `nz-bridge.xpi` file from the [Releases](https://github.com/Rafael-Silva-Oliveira/NZBridge/releases) page

   ![The nz-bridge.xpi file](docs/12-xpi-file.png)

2. Open Zotero and go to **Tools > Plugins**

   ![Zotero menu — Tools > Plugins](docs/09-zotero-tools-plugins.png)

3. In the Plugins Manager, click the **gear icon** (⚙) in the top-right corner

   ![Gear icon menu](docs/11-zotero-install-from-file.png)

4. Select **Install Plugin From File...**

5. Browse to the downloaded `nz-bridge.xpi` file and click **Open**

6. NZBridge will appear in the Plugins Manager as enabled — restart Zotero if prompted

   ![NZBridge installed in Plugins Manager](docs/10-zotero-plugins-manager.png)

The plugin starts a local HTTP server automatically whenever Zotero is running. No additional configuration is needed.

> **Building from source** (optional):
> ```bash
> cd zotero-plugin
> npm install
> npm run build
> ```
> The built `.xpi` will be at `zotero-plugin/.scaffold/build/nz-bridge.xpi`

### Step 2 — Install the Browser Extension

The browser extension is distributed **only through official browser stores** — it is not available as a ZIP download or unpacked folder from this repository.

- **Edge**: Install from the [Edge Add-ons Store](https://microsoftedge.microsoft.com/addons/detail/nzbridge-%E2%80%94-notebooklm-zot/hkmphghembjnkakgpffjkgfgkgccench)
- **Chrome**: Install from the Chrome Web Store (listing link coming soon)

After installation, pin the NZBridge icon in your browser toolbar for easy access. Pro features can be purchased directly from the **Pro** tab inside the extension.

## Usage

**Note**: If you are using an external storage other than Zoteros default, I recommend using [ZotMoov](https://github.com/wileyyugioh/zotmoov) to sync your collections across devices. It is also highly recommended to have the PDFs as attachments, as websites may have bot detection and will not render the PDFs.

The popup has five tabs — **To NotebookLM**, **To Zotero**, **Relate** (Pro), **Pro** (license, guide and settings/history) and **More** (Mappings + Updates):

<p align="center">
  <img src="docs/15-nzbridge-popup.png" alt="The NZBridge popup" width="560">
</p>

### Forward Sync — Push sources from Zotero to NotebookLM

Upload PDFs and URLs from a Zotero collection as sources in a NotebookLM notebook.

1. Make sure **Zotero is running** with the NZBridge plugin installed
2. Open [NotebookLM](https://notebooklm.google.com/) in your browser and create or open a notebook
3. Click the **NZBridge extension icon** in your toolbar
4. In the **"To NotebookLM"** tab, pick a library and select a Zotero **collection** — or switch **Search by** to **Tags** and type a tag (e.g. `/unread`) to sync everything carrying it

   ![Choosing what to sync by Zotero tag](docs/14-search-by-tags.png)

5. Review the item list — PDFs and URLs are shown in separate groups. Main attachments are pre-ticked; untick any you do not want to upload. Uploaded items show a ✓ — hover it to see which source name is in the notebook

   ![NZBridge popup — collection selected, items ready to sync](docs/16-forward-sync-items.png)

   Items with multiple attachments show a ▸ — expand to see every attachment as its own checkbox row (main labeled "Main ·"). Untick the main there to upload only its other attachments. Your selection is kept across syncs, and "Check notebook" re-renders it

   ![Expanding an item to choose individual attachments](docs/13-attachment-selection.png)

6. Click **"Sync to NotebookLM"** — a live progress bar shows each file being uploaded

7. NZBridge will automatically:
   - Name the notebook after your Zotero collection (if untitled)
   - Upload local PDFs via drag-and-drop
   - Paste URLs as web sources in batch
   - Skip any items already synced

8. Your sources now appear in NotebookLM, ready for AI-powered analysis

   ![Sources uploaded in NotebookLM](docs/04-notebooklm-sources.png)

9. You can start chatting with your sources right away

   ![NotebookLM Chat with uploaded sources](docs/05-notebooklm-chat.png)

> **Tip:** NotebookLM supports a maximum of **50 sources** per notebook on standard accounts (Google AI Pro/Ultra accounts may allow more). If your collection is larger, untick items to choose a subset or split it into sub-collections.

### Backward Sync — Pull notes from NotebookLM to Zotero

Extract saved notes from NotebookLM and import them into Zotero as document items with child notes.

1. Open a NotebookLM notebook that has **saved notes**. Current builds list them in the **Sources** panel (sometimes inside collapsible groups); older builds show them in the **Studio** panel
2. Click the **NZBridge extension icon**
3. Go to the **"To Zotero"** tab
4. Select a **target Zotero collection** from the dropdown
5. Optionally add **custom tags** — type a tag and pick **Create "…"** to add a new one, or choose an existing tag
6. Click **"Find Text Notes"** — NZBridge scans the Sources panel (expanding collapsed groups) or the Studio panel for saved notes
7. Select or deselect individual notes as needed

   ![Notes found in the "To Zotero" tab, ready to import](docs/17-backward-sync-notes.png)

8. Click **"Import Selected"**
9. Each note appears in Zotero as a **Document** parent item with a child note containing the full content

   ![Imported document item in Zotero library](docs/07-zotero-library.png)

10. The child note contains the complete note text with rich formatting, metadata, and tags

    ![Full note content in Zotero](docs/08-zotero-note-detail.png)

> **Tip:** Imported notes are created as Document parent items, making them compatible with sync tools like [Notero](https://github.com/dvanoni/notero) for Notion integration.

### Pro: Export Studio Artifacts to Zotero

Export NotebookLM's generated Studio outputs into your Zotero library with the file attached and links to the references used to generate it.

1. Open a notebook in NotebookLM / Gemini Notebook and generate Studio outputs (Audio Overview, Video Overview, Slide Deck, Mind Map, Infographic, Flashcards, etc.)
2. In the NZBridge popup, go to **To Zotero**, choose a target collection, and find the **Studio Artifacts** section
3. Click **Find Studio Artifacts**, tick the outputs you want (for slide decks you can choose **PDF** or **PowerPoint .pptx**), then click **Import Selected**
4. Each output is created as a Zotero Document item with:
   - the downloaded file as a child attachment (audio/video overviews, PDF/PPTX, PNG, CSV…)
   - a **Sources referenced** child note linking to the references used
   - Zotero **Related** links to those reference items, visible in both the artifact and the references
5. Re-importing an artifact updates the existing item instead of creating a duplicate

### Pro: Relate Notes Across Notebooks

1. Open the **Relate** tab (Pro)
2. Search or scroll the imported notes/artifacts list and click two items to select them
3. Click **Link as Related** (or use a **Suggested related notes** entry) — Zotero's **Related** tab on both items now shows the link
4. Use **Unlink** next to an existing link to remove it
5. Enable **Auto-relate new notes to other notes that share cited references** in **Pro → Pro Settings** if you want new imports linked automatically (same-notebook alone does not auto-link)

### Pro: Citation Numbers → Linked References & Exact Source Relations

When Pro users import saved notes from NotebookLM:

1. Inline citation numbers (e.g. `7`, `7,8`) are preserved instead of flattened to plain text.
2. The citation chip’s source label is matched against the notebook’s Zotero-synced source records, so each number maps to a specific Zotero item when possible.
3. The note body shows linked citations (`[7]`, `[8]`), and a **References** list is appended at the bottom with each number mapped to its source (with `zotero://` links when matched).
4. The note’s parent item is automatically **Related** to the cited Zotero source items (visible in Zotero’s Related tab on both sides).
5. Relate suggestions prefer notes that share cited source references; same notebook alone never triggers a suggestion or auto-link.

Free users keep the previous behaviour: citation chips are converted to readable `(7,8)` text with no reference mapping or automatic relations.

### NZBridge Pro Subscription

NZBridge Pro is a single subscription at **€1.99/month**, billed by **Creem** (merchant of record handling VAT/receipts).

1. Open the **Pro** tab and click **Upgrade to Pro** — checkout opens in a new tab
2. After purchase, copy the license key from your receipt/confirmation page or email
3. Paste the key into **License key** and click **Activate** — Pro features unlock immediately
4. Use **Manage subscription** to open the Creem Customer Portal, or **Deactivate this device** to release this browser profile's activation

Validation runs when needed (at most once per 24 hours) with a 7-day offline grace period. Your free features continue to work without a subscription. See [PRIVACY.md](PRIVACY.md) for what license data is sent to Creem.

### Managing Mappings

The **More** tab shows all collection-notebook links that NZBridge has created. From here you can:
- View which Zotero collection is linked to which NotebookLM notebook
- Delete a mapping to unlink them
- Use the **Reset** button in the "To NotebookLM" tab to clear sync history and re-sync items

## Architecture

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Zotero Plugin** | Zotero 7+ plugin (TypeScript) | Free/open-source HTTP server exposing collections, files, artifact/note import and item-relation APIs |
| **Browser Extension** | Chrome/Edge MV3 extension (proprietary, store-distributed) | UI popup + background service worker that orchestrates sync, artifact export and relations via DOM scripting |

Both components talk over `localhost:23119` (Zotero's built-in HTTP server). **NZBridge Pro** licensing is handled in the extension via the Creem Client License API; the Zotero plugin remains free and does not enforce Pro gates.

## Permissions

### Browser Extension
- `activeTab` — Interact with the active NotebookLM tab
- `scripting` — Inject scripts for DOM automation
- `debugger` — Chrome DevTools Protocol for PDF/artifact upload and download automation
- `storage` — Persist sync state, mappings, cached extractions and license status
- `alarms` — Optional Pro scheduled auto-sync checks (every 30 minutes when a mapped notebook tab is open)
- Host permissions: `http://localhost:23119/*` (local Zotero plugin), `https://notebook.google.com/*` and `https://notebooklm.google.com/*` (notebook pages), `https://*.scf.usercontent.goog/*` (Studio artifact viewer iframe), and `https://api.creem.io/*` and `https://test-api.creem.io/*` (Pro license activation/validation)

See [PRIVACY.md](PRIVACY.md) for details on data handling and the Creem license API.

### Zotero Plugin
- Runs an HTTP server on `localhost:23119` (Zotero's built-in connector port)
- Read access to collections, items, and file attachments
- Write access to create/update note items

## Development

### Zotero Plugin
```bash
cd zotero-plugin
npm install
npm run start    # Dev mode with hot reload
npm run build    # Production build
```

### Browser Extension
The browser extension is proprietary and maintained in a separate private repository; it is distributed only through the Microsoft Edge Add-ons Store and the Chrome Web Store. Build/test instructions for the extension (`npm test`, `npm run build:demo`, `npm run build:store`) are kept with that private source tree.

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Red dot (disconnected) in popup | Make sure Zotero is running with NZBridge installed. On Chrome/Edge 142+, also see **"Local Network Access"** below |
| "Cannot connect to Zotero" error | Check that no firewall is blocking `localhost:23119`. On Chrome/Edge 142+, see **"Local Network Access"** below |
| Collections won't load / sync times out | Almost always the **"Local Network Access"** block below (Chrome/Edge 142+) |
| PDFs not uploading | Ensure the NotebookLM tab is active and the notebook is open |
| No notes found during import | Make sure the notebook has saved notes (not just chat responses). In current NotebookLM they are listed in the Sources panel; in older builds in the Studio panel |
| No artifacts found in Studio | Generate an artifact in the Studio panel first (Audio/Video Overview, Slide Deck, Mind Map, etc.) and make sure it has finished generating. Reports/notes exported only to Google Docs may not offer a direct file download |
| Artifact import fails | Confirm the artifact finished generating, your Pro license is active, and the Zotero plugin is updated to v0.7.0 or later |
| Sources exceed 50 limit | Gemini Notebook accounts are limited to 50 sources per notebook (Google AI Pro/Ultra may allow more). Untick items to choose a subset or split into sub-collections |

### Chrome/Edge 142+ blocks the Zotero connection (Local Network Access)

Starting with **Chrome/Edge 142** (released late 2025), a security feature called **Local Network Access (LNA)** blocks extensions from reaching `localhost` (where the Zotero plugin runs) until you grant permission. NZBridge can't request this permission automatically, so you may see the red disconnected dot, empty collection lists, or syncs that fail/time out — even though Zotero is running. **This affects all operating systems, not just macOS.**

**Fix (per user):**

1. Open `chrome://extensions` (Edge: `edge://extensions`)
2. Find **NZBridge** and click **Details**
3. Scroll to **Site settings** and set **Local network access** to **Allow**
4. Reopen the NZBridge popup — the dot should turn green

**For IT / managed deployments:**

Administrators can allow-list the extension without prompting each user via the Chrome/Edge enterprise policy [`LocalNetworkAccessAllowedForUrls`](https://chromeenterprise.google/policies/#LocalNetworkAccessAllowedForUrls), adding the extension origin:

```text
chrome-extension://<EXTENSION_ID>/*
```

(Find `<EXTENSION_ID>` on the `chrome://extensions` Details page.) As a temporary stopgap, the `LocalNetworkAccessRestrictionsTemporaryOptOut` policy disables LNA entirely, but it is deprecated and scheduled for removal after Chrome 152 — prefer the allow-list.

## License

NZBridge uses a split license:

- **Zotero plugin** (`zotero-plugin/`): **AGPL-3.0-or-later** — free and open source (see `zotero-plugin/LICENSE`).
- **Browser extension**: **proprietary commercial license — all rights reserved** (maintained in the private extension repository and shown in the store listing; distributed only through official Edge/Chrome stores). Prior public AGPL releases of the extension (through v0.6.0) remain AGPL-3.0-or-later.
- **NZBridge** name and logo are trademarks of Rafael Oliveira; not licensed for use by forks except as required for attribution.
- **Privacy**: [PRIVACY.md](PRIVACY.md).

---

