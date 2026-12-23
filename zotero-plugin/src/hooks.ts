import { initLocale } from "./utils/locale";
import { createZToolkit } from "./utils/ztoolkit";
import { registerPrefsScripts } from "./modules/preferenceScript";
import { registerServer, unregisterServer } from "./modules/server";
import { registerMenus } from "./modules/menuUI";

// Per-window toolkit instances so Zotero 11's multiple main windows each
// register and clean up their own menus independently without clobbering
// other open windows.
const windowToolkits = new Map<Window, ReturnType<typeof createZToolkit>>();

async function onStartup() {
  await Promise.all([
    Zotero.initializationPromise,
    Zotero.unlockPromise,
    Zotero.uiReadyPromise,
  ]);

  initLocale();

  // Register preference pane
  Zotero.PreferencePanes.register({
    pluginID: addon.data.config.addonID,
    src: rootURI + "content/preferences.xhtml",
    label: addon.data.config.addonName,
    image: `chrome://${addon.data.config.addonRef}/content/icons/favicon.png`,
  });

  // Register HTTP server endpoints
  registerServer();

  await Promise.all(
    Zotero.getMainWindows().map((win) => onMainWindowLoad(win)),
  );

  addon.data.initialized = true;
}

async function onMainWindowLoad(win: _ZoteroTypes.MainWindow): Promise<void> {
  if (windowToolkits.has(win)) {
    return;
  }

  const winToolkit = createZToolkit();
  windowToolkits.set(win, winToolkit);

  win.MozXULElement.insertFTLIfNeeded(
    `${addon.data.config.addonRef}-mainWindow.ftl`,
  );

  // Register right-click context menus scoped to this specific main window
  registerMenus(win, winToolkit);
}

async function onMainWindowUnload(win: Window): Promise<void> {
  const winToolkit = windowToolkits.get(win);
  if (winToolkit) {
    winToolkit.unregisterAll();
    windowToolkits.delete(win);
  }
}

function onShutdown(): void {
  for (const winToolkit of windowToolkits.values()) {
    winToolkit.unregisterAll();
  }
  windowToolkits.clear();
  ztoolkit.unregisterAll();
  unregisterServer();
  addon.data.alive = false;
  // @ts-expect-error - Plugin instance is not typed
  delete Zotero[addon.data.config.addonInstance];
}

async function onPrefsEvent(type: string, data: { [key: string]: any }) {
  switch (type) {
    case "load":
      registerPrefsScripts(data.window);
      break;
    default:
      return;
  }
}

export default {
  onStartup,
  onShutdown,
  onMainWindowLoad,
  onMainWindowUnload,
  onPrefsEvent,
};
