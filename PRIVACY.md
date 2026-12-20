# NZBridge Privacy Policy

Effective: 2026-12-20

NZBridge consists of a free Zotero plugin and a browser extension. This policy
describes what data each component handles.

## Summary

- **No analytics, tracking, or advertising.**
- **No NZBridge-operated servers.** We do not collect or store your research
  data, Zotero library, notebook contents, or notes.
- The extension talks only to **Zotero on your computer** (`localhost:23119`)
  and to **NotebookLM / Gemini Notebook** pages in your browser to perform
  syncs you request.
- **NZBridge Pro** license activation and periodic validation send your license
  key and a device/instance label to **Creem** as described below.

## Data handled locally

### Zotero plugin

The Zotero plugin runs a local HTTP server on `localhost:23119`. It exposes
collections, items, tags, attachment metadata and file contents to the
extension on your own machine, and imports notes/artifacts into Zotero when you
ask. All data stays on your device and in your Zotero library (including
Zotero Sync if you have enabled it).

### Browser extension

The extension stores settings and sync state (collection-notebook mappings,
upload markers, cached extracted notes/artifacts, Pro settings, license status)
in your browser's local extension storage (`chrome.storage.local`). It reads
and interacts with NotebookLM / Gemini Notebook pages in your browser only when
you trigger an action (sync, extract notes, export artifacts, relate notes,
etc.). It sends files/notes/artifact metadata to the Zotero plugin on
`localhost` and does not transmit them to any NZBridge server.

## Creem (Pro licensing)

If you purchase or activate NZBridge Pro, the extension communicates with the
Creem Client License API (`https://api.creem.io` — or `https://test-api.creem.io`
in test builds):

- On activation: your license key and a device/instance name (for example
  "NZBridge Pro (Windows)") are sent to activate the license and receive an
  instance ID.
- Periodically (at most once per 24 hours) and when you deactivate: your
  license key and instance ID are sent to validate/deactivate the license.
- The response is a license record containing the license status, product/store
  IDs, and activation metadata. Creem's client license API does not return
  customer name/email or payment details.

Purchases, billing, invoices, receipts, and tax are handled by Creem as
merchant of record under the [Creem privacy policy](https://www.creem.io/privacy).
We do not receive or store your payment card details. You can manage your
subscription, payment method, invoices, and license keys in the Creem Customer
Portal (`https://creem.io/portal/login`).

## Permissions

The browser extension requests:

- `activeTab`, `scripting`, `debugger` — to automate sync and artifact export on
  NotebookLM / Gemini Notebook tabs you use.
- `storage` — to save settings, sync mappings, and cached extraction results
  locally.
- `alarms` — to check mapped notebooks for new sources on a configurable schedule (60 seconds to 30 minutes) when you enable Pro auto-sync.
- `declarativeNetRequestWithHostAccess` — scoped strictly to extension background fetches (via `initiatorDomains`) so authenticated downloads of your own NotebookLM media assets across Google CDN redirects succeed without CORS errors.
- `http://localhost:23119/*` — to talk to the local Zotero plugin.
- `https://notebook.google.com/*`, `https://notebooklm.google.com/*` — to work
  with your notebooks.
- `https://*.scf.usercontent.goog/*` — the NotebookLM Studio artifact viewer
  iframe (e.g. Mind Map / Flashcards / Quiz / Audio app), used only to extract
  artifacts you choose to export.
- `https://*.googleusercontent.com/*`, `https://*.usercontent.google.com/*`,
  `https://lh3.google.com/*`–`https://lh6.google.com/*`,
  `https://*.googlevideo.com/*`, `https://storage.googleapis.com/*` — Google's
  asset and media CDN hosts serving your own NotebookLM audio/video overviews,
  slide decks, infographics, and flashcard figures during export.
- `https://api.creem.io/*` — to activate and validate Pro licenses.

## Data sharing

We do not sell, rent, or share your data with third parties. Data is shared
only with the services you choose to use: Zotero (locally), Google NotebookLM
(your notebooks), and Creem (Pro billing/licensing). Your browser and Zotero may
sync data according to your own settings.

## Children's privacy

NZBridge is not directed at children under 13 and we do not knowingly collect
personal information from children.

## Changes

We may update this policy as the product evolves; the effective date will be
revised and material changes will be noted in the extension's Pro/Updates
information.

## Contact

For privacy questions, contact the author through the project repository
(https://github.com/Rafael-Silva-Oliveira/NZBridge) or the support link on the
extension's store listing.
