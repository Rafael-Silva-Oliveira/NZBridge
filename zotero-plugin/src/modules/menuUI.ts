/**
 * Right-click context menus on Zotero collections for n2z sync actions.
 */

import type { createZToolkit } from "../utils/ztoolkit";

/**
 * Registers context menu items on collections for a specific Zotero main window.
 * Passing the window's `#zotero-collectionmenu` element ensures each window in
 * Zotero 11 (which supports multiple main windows) gets its own menu entries.
 */
export function registerMenus(
  win?: Window,
  toolkit: ReturnType<typeof createZToolkit> = ztoolkit,
): void {
  const menuIcon = `chrome://${addon.data.config.addonRef}/content/icons/favicon@0.5x.png`;
  const doc = win?.document;
  if (doc?.getElementById("n2z-sync-to-notebooklm")) {
    return;
  }

  const targetMenu: any =
    (doc?.querySelector("#zotero-collectionmenu") as XUL.MenuPopup | null) ||
    "collection";

  // "Sync to Gemini Notebook" on collection right-click
  toolkit.Menu.register(targetMenu, {
    tag: "menuitem",
    id: "n2z-sync-to-notebooklm",
    label: "Sync to Gemini Notebook",
    commandListener: (_ev) => {
      onSyncToNotebookLM(win);
    },
    icon: menuIcon,
  });

  // "Import Notes from Gemini Notebook" on collection right-click
  toolkit.Menu.register(targetMenu, {
    tag: "menuitem",
    id: "n2z-import-from-notebooklm",
    label: "Import Notes from Gemini Notebook",
    commandListener: (_ev) => {
      onImportFromNotebookLM(win);
    },
    icon: menuIcon,
  });
}

/**
 * Returns the currently selected collection, or null if none is selected.
 *
 * - Zotero 11 supports multiple main windows and multiple library tabs; prefer
 *   the invoking window's `ZoteroPane` and guard against null when no library
 *   pane is active.
 * - Zotero 10+ added multi-selection and removed the singular getter
 *   `getSelectedCollection()`, replacing it with `getSelectedCollections()`.
 *   We prefer the plural API where present and fall back to the singular one
 *   on Zotero 7–9 so a single build works across Zotero 7–11.
 */
function getSelectedCollection(win?: Window): Zotero.Collection | null {
  const zoteroPane = ((win as any)?.ZoteroPane ||
    Zotero.getActiveZoteroPane()) as any;
  if (!zoteroPane) return null;

  if (typeof zoteroPane.getSelectedCollections === "function") {
    const collections = zoteroPane.getSelectedCollections();
    return collections?.length ? collections[0] : null;
  }

  if (typeof zoteroPane.getSelectedCollection === "function") {
    return zoteroPane.getSelectedCollection() || null;
  }

  return null;
}

/**
 * Handler: user requests forward sync on a collection.
 * Shows a notification since actual sync is driven by the browser extension.
 */
function onSyncToNotebookLM(win?: Window): void {
  const collection = getSelectedCollection(win);

  if (!collection) {
    showNotification("Please select a collection first.", "default");
    return;
  }

  showNotification(
    `Ready to sync "${collection.name}" to Gemini Notebook. Open the NZBridge browser extension to start.`,
    "default",
  );
}

/**
 * Handler: user requests backward sync (import notes from Gemini Notebook).
 * Shows a notification since actual import is driven by the browser extension.
 */
function onImportFromNotebookLM(win?: Window): void {
  const collection = getSelectedCollection(win);

  if (!collection) {
    showNotification("Please select a collection first.", "default");
    return;
  }

  showNotification(
    `Ready to import notes into "${collection.name}". Open the NZBridge browser extension to start.`,
    "default",
  );
}

function showNotification(
  text: string,
  type: "default" | "success" | "error",
): void {
  new ztoolkit.ProgressWindow(addon.data.config.addonName, {
    closeOnClick: true,
    closeTime: 5000,
  })
    .createLine({ text, type })
    .show();
}
