/**
 * Pro: imports NotebookLM Studio artifacts (Audio/Video Overviews, slide
 * decks, infographics, mind maps, flashcards, …) into Zotero as a document
 * item with the file attached, a "Sources referenced" note, and Related-item
 * links to the Zotero references used to generate it.
 */

import {
  addImportedArtifactId,
  getMapping,
  setArtifactSourceRefs,
} from "./mappingStore";

export interface ArtifactSourceRef {
  name: string;
  url?: string;
  zoteroItemId?: number;
  zoteroItemKey?: string;
}

export interface ImportArtifactPayload {
  collectionId: number;
  notebookId?: string;
  notebookName?: string;
  notebookUrl?: string;
  title: string;
  artifactType: string;
  fileName: string;
  mimeType: string;
  base64: string;
  sourceUrl?: string;
  artifactId: string;
  tags?: string[];
  relatedItemIds?: number[];
  sourceRefs?: ArtifactSourceRef[];
}

export interface ImportArtifactResult {
  zoteroItemId: number;
  zoteroItemKey: string;
  attachmentItemId: number;
  relatedItemIds: number[];
  updated: boolean;
}

function normalizeArtifactType(type: string): string {
  return (type || "artifact")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getDefaultTags(): string[] {
  try {
    const tags = Zotero.Prefs.get(
      `${addon.data.config.prefsPrefix}.defaultTags`,
      true,
    ) as string;
    return (tags || "n2z,NotebookLM").split(",");
  } catch {
    return ["n2z", "NotebookLM"];
  }
}

function escapeHtml(text: string): string {
  return (text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function base64ToBytes(base64: string): Uint8Array {
  const clean = (base64 || "").replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function safeFileName(name: string, fallbackExt: string): string {
  const base = (name || "").replace(/[\\/:*?"<>|]/g, "_").trim();
  if (base) return base.slice(0, 120);
  return `notebooklm-artifact${fallbackExt}`;
}

function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/mp4": ".m4a",
    "audio/ogg": ".ogg",
    "audio/webm": ".webm",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "application/pdf": ".pdf",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      ".pptx",
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "text/csv": ".csv",
    "text/html": ".html",
  };
  return map[(mime || "").toLowerCase()] || ".bin";
}

function buildSourcesNoteHtml(
  artifactTitle: string,
  refs: ArtifactSourceRef[],
): string {
  const header = `<h2>Sources referenced</h2>`;
  const intro = `<p>“${escapeHtml(artifactTitle)}” was generated in NotebookLM from the following source(s):</p>`;
  if (!refs.length) {
    return `${header}${intro}<p><em>No source references were recorded for this artifact.</em></p>`;
  }
  const items = refs
    .map((r) => {
      const label = escapeHtml(r.name || r.url || "Untitled source");
      if (r.zoteroItemKey) {
        return `<li><a href="zotero://select/library/items/${escapeHtml(r.zoteroItemKey)}">${label}</a></li>`;
      }
      if (r.url) {
        return `<li><a href="${escapeHtml(r.url)}">${label}</a></li>`;
      }
      return `<li>${label}</li>`;
    })
    .join("");
  return `${header}${intro}<ul>${items}</ul>`;
}

/**
 * Resolves related items from explicit IDs, scraped source refs, and — as a
 * fallback — every Zotero item recorded as synced to this notebook.
 */
async function resolveRelatedItems(
  payload: ImportArtifactPayload,
  libraryID: number,
  collectionId: number,
): Promise<{ items: Zotero.Item[]; refs: ArtifactSourceRef[] }> {
  const seen = new Set<number>();
  const items: Zotero.Item[] = [];
  const refs: ArtifactSourceRef[] = [];

  const addItem = (item: Zotero.Item | false | null, fallbackName?: string, url?: string) => {
    if (!item || !item.id || item.libraryID !== libraryID || item.id === 0) {
      if (fallbackName || url) refs.push({ name: fallbackName || url || "", url });
      return;
    }
    if (seen.has(item.id)) return;
    seen.add(item.id);
    items.push(item);
    refs.push({
      name: (item.getField("title") as string) || fallbackName || "Untitled",
      url: (item.getField("url") as string) || url,
      zoteroItemId: item.id,
      zoteroItemKey: item.key,
    });
  };

  // 1. Explicit IDs chosen by the extension.
  for (const id of payload.relatedItemIds || []) {
    const item = await Zotero.Items.getAsync(id);
    addItem(item);
  }

  // 2. Source references scraped from NotebookLM (match by Zotero ID/key or
  //    by title against the notebook's synced items below).
  const scraped = payload.sourceRefs || [];
  for (const ref of scraped) {
    if (ref.zoteroItemId) {
      const item = await Zotero.Items.getAsync(ref.zoteroItemId);
      addItem(item, ref.name, ref.url);
      continue;
    }
    refs.push({ name: ref.name, url: ref.url });
  }

  // 3. Fallback: all Zotero items synced to this notebook.
  if (items.length === 0) {
    const mapping = getMapping(collectionId);
    const keys = Object.keys(mapping?.syncedItemHashes || {});
    for (const key of keys) {
      try {
        const item = await Zotero.Items.getByLibraryAndKeyAsync(libraryID, key);
        addItem(item || null);
      } catch {
        // ignore unresolvable keys
      }
    }
  }

  return { items, refs };
}

/**
 * Imports (or updates) a NotebookLM Studio artifact in a Zotero collection.
 */
export async function importArtifact(
  payload: ImportArtifactPayload,
): Promise<ImportArtifactResult> {
  const collection = Zotero.Collections.get(payload.collectionId);
  if (!collection) {
    throw new Error(`Collection ${payload.collectionId} not found`);
  }
  if (!payload.base64) {
    throw new Error("base64 file data is required");
  }

  const libraryID = collection.libraryID as number;
  const artifactId = payload.artifactId || `artifact-${Date.now()}`;
  const typeTag = `n2z-artifact:${normalizeArtifactType(payload.artifactType)}`;
  const idTag = `n2z-artifact-id:${artifactId}`;
  const mapping = getMapping(payload.collectionId);

  // Find existing imported item for overwrite/dedupe.
  let parent: Zotero.Item | null = null;
  const childItems = collection.getChildItems(false) as Zotero.Item[];
  for (const item of childItems) {
    if (item.itemType === "note") continue;
    if (item.getTags().some((t) => t.tag === idTag)) {
      parent = item;
      break;
    }
  }
  const updated = Boolean(parent);

  if (!parent) {
    parent = new Zotero.Item("document");
    parent.libraryID = libraryID;
  }

  parent.setField("title", payload.title || payload.fileName || "NotebookLM artifact");
  parent.setField(
    "abstractNote",
    `Imported from NotebookLM (${payload.artifactType || "artifact"})`,
  );
  const url = payload.notebookUrl || payload.sourceUrl;
  if (url) parent.setField("url", url);
  parent.setField("date", new Date().toISOString().split("T")[0]);

  for (const tag of getDefaultTags()) {
    if (tag.trim()) parent.addTag(tag.trim());
  }
  const notebookName = payload.notebookName || mapping?.collectionName;
  if (notebookName) parent.addTag(`notebook:${notebookName}`);
  parent.addTag(typeTag);
  parent.addTag(idTag);
  for (const tag of payload.tags || []) {
    if (tag && tag.trim()) parent.addTag(tag.trim());
  }

  parent.addToCollection(collection.id);
  await parent.saveTx();

  // Write bytes to a temp file, then import as a child attachment.
  const safeName = safeFileName(
    payload.fileName,
    extFromMime(payload.mimeType),
  );
  let tempPath = "";
  let attachment: Zotero.Item;
  try {
    const tempDir =
      (Zotero.getTempDirectory && Zotero.getTempDirectory().path) || "";
    if (!tempDir) throw new Error("Could not resolve Zotero temp directory");
    const sep = tempDir.includes("\\") ? "\\" : "/";
    tempPath = `${tempDir}${sep}nzbridge-${Date.now()}-${safeName}`;
    const bytes = base64ToBytes(payload.base64);
    await Zotero.File.putContentsAsync(
      tempPath,
      bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer,
    );

    // On overwrite, remove previous child attachments so we do not accumulate
    // duplicates.
    if (updated) {
      const oldAtt = parent.getAttachments();
      if (oldAtt.length) {
        try {
          await Zotero.Items.trashTx(oldAtt);
        } catch {
          // best effort
        }
      }
    }

    attachment = await Zotero.Attachments.importFromFile({
      file: Zotero.File.pathToFile
        ? Zotero.File.pathToFile(tempPath)
        : tempPath,
      parentItemID: parent.id,
      title: payload.title || safeName,
      contentType: payload.mimeType || undefined,
    });
    if (!attachment || !attachment.id) {
      throw new Error(
        "Zotero did not create an attachment for this artifact file",
      );
    }
  } catch (e: any) {
    // Do not leave an orphan document item with no file behind.
    if (!updated) {
      try {
        await Zotero.Items.trashTx([parent.id]);
      } catch {
        // best effort
      }
    }
    throw new Error(`Could not save artifact file: ${e.message || e}`);
  } finally {
    if (tempPath) {
      try {
        await Zotero.File.removeIfExists(tempPath);
      } catch {
        // best effort cleanup
      }
    }
  }

  // Source references + Related items.
  const { items: relatedItems, refs } = await resolveRelatedItems(
    payload,
    libraryID,
    payload.collectionId,
  );
  for (const related of relatedItems) {
    if (related.id === parent.id) continue;
    try {
      parent.addRelatedItem(related);
      related.addRelatedItem(parent);
      await related.saveTx();
    } catch {
      // ignore invalid relation targets
    }
  }
  await parent.saveTx();

  // Create/update the "Sources referenced" child note.
  const noteHtml = `<div data-n2z-artifact-sources="1">${buildSourcesNoteHtml(
    payload.title || payload.fileName || "NotebookLM artifact",
    refs,
  )}</div>`;
  let sourceNote: Zotero.Item | null = null;
  for (const noteId of parent.getNotes()) {
    const note = Zotero.Items.get(noteId);
    if (note?.getNote && note.getNote().includes("data-n2z-artifact-sources")) {
      sourceNote = note;
      break;
    }
  }
  if (!sourceNote) {
    sourceNote = new Zotero.Item("note");
    sourceNote.libraryID = libraryID;
    sourceNote.parentID = parent.id;
  }
  sourceNote.setNote(noteHtml);
  await sourceNote.saveTx();

  addImportedArtifactId(payload.collectionId, artifactId);
  setArtifactSourceRefs(payload.collectionId, artifactId, {
    notebookId: payload.notebookId,
    notebookName,
    refs,
  });

  return {
    zoteroItemId: parent.id,
    zoteroItemKey: parent.key,
    attachmentItemId: attachment.id,
    relatedItemIds: relatedItems
      .filter((r) => r.id !== parent!.id)
      .map((r) => r.id),
    updated,
  };
}
