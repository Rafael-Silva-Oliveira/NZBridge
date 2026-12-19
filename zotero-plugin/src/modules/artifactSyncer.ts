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

function artifactRowValue(row: any, col: string): any {
  if (!row) return undefined;
  return row[col] !== undefined ? row[col] : row[0];
}

function artifactParentMatches(
  item: Zotero.Item | null | undefined,
  title: string,
  idTag: string,
  typeTag: string,
): boolean {
  if (!item) return false;
  if (item.itemType === "note" || String(item.itemType).startsWith("attachment")) return false;
  const tags = item.getTags ? item.getTags() : [];
  if (tags.some((t) => t.tag === idTag)) return true;
  if (tags.some((t) => t.tag === typeTag)) {
    const itemTitle = ((item.getField("title") as string) || "").trim();
    return itemTitle === title.trim();
  }
  return false;
}

async function listExistingArtifactParents(
  collection: Zotero.Collection,
  title: string,
  idTag: string,
  typeTag: string,
): Promise<Zotero.Item[]> {
  const found = new Map<number, Zotero.Item>();
  try {
    for (const item of (collection.getChildItems(false) as Zotero.Item[]) || []) {
      if (artifactParentMatches(item, title, idTag, typeTag)) {
        found.set(item.id, item);
      }
    }
  } catch {
    // ignore
  }
  try {
    const db = (Zotero as any).DB;
    if (db && typeof db.queryAsync === "function") {
      const rows = await db.queryAsync(
        `SELECT i.itemID FROM items i
         JOIN itemData d ON d.itemID = i.itemID
         JOIN fields f ON f.fieldID = d.fieldID AND f.fieldName = 'title'
         JOIN itemDataValues v ON v.valueID = d.valueID
         JOIN itemTypes it ON it.itemTypeID = i.itemTypeID
         WHERE i.libraryID = ? AND v.value = ?
           AND it.typeName NOT IN ('note', 'attachment')
           AND i.itemID NOT IN (SELECT itemID FROM deletedItems)`,
        [collection.libraryID, title],
      );
      for (const row of rows || []) {
        const id = Number(artifactRowValue(row, "itemID"));
        if (!id || found.has(id)) continue;
        const it = (await Zotero.Items.getAsync(id)) as Zotero.Item;
        if (artifactParentMatches(it, title, idTag, typeTag)) found.set(id, it);
      }
    }
  } catch {
    // ignore
  }
  return Array.from(found.values()).sort((a, b) => a.id - b.id);
}

async function freshArtifactNoteIds(item: Zotero.Item): Promise<number[]> {
  try {
    const db = (Zotero as any).DB;
    if (db && typeof db.queryAsync === "function") {
      const rows = await db.queryAsync(
        `SELECT itemID FROM itemNotes WHERE parentItemID = ?
           AND itemID NOT IN (SELECT itemID FROM deletedItems)`,
        [item.id],
      );
      if (rows) {
        return (rows as any[])
          .map((r) => Number(artifactRowValue(r, "itemID")))
          .filter((n) => Number.isFinite(n) && n > 0);
      }
    }
  } catch {
    // ignore
  }
  return (item.getNotes() || []).map(Number).filter((n) => n > 0);
}

async function freshArtifactAttachmentIds(item: Zotero.Item): Promise<number[]> {
  try {
    return (item.getAttachments() || []).map(Number).filter((n) => n > 0);
  } catch {
    return [];
  }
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

  // Find existing imported item(s) for overwrite/dedupe. Match by artifact
  // id tag first, then by title + artifact type tag to survive id changes.
  const artifactTitle = payload.title || payload.fileName || "NotebookLM artifact";
  const matchingParents = await listExistingArtifactParents(
    collection,
    artifactTitle,
    idTag,
    typeTag,
  );
  let parent: Zotero.Item | null = matchingParents[0] || null;
  const duplicateParents = matchingParents.slice(1);
  const updated = Boolean(parent);
  if (parent) {
    try {
      const cols = parent.getCollections ? parent.getCollections() : [];
      if (!cols.includes(collection.id)) {
        parent.addToCollection(collection.id);
        await parent.saveTx();
      }
    } catch {
      // ignore
    }
  }

  if (!parent) {
    parent = new Zotero.Item("document");
    parent.libraryID = libraryID;
  }

  parent.setField("title", artifactTitle);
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
    await IOUtils.write(tempPath, bytes);
    const exists = await IOUtils.exists(tempPath);
    if (!exists) {
      throw new Error("Temp file was not written for the artifact");
    }

    // On overwrite, remove previous child attachments so we do not accumulate
    // duplicates.
    if (updated) {
      const oldAtt = await freshArtifactAttachmentIds(parent);
      if (oldAtt.length) {
        try {
          await Zotero.Items.trashTx(oldAtt);
        } catch {
          // best effort
        }
      }
    }
    // Remove duplicate artifact parent items (and their files/notes) created
    // by older versions or repeated imports.
    for (const dup of duplicateParents) {
      try {
        const dupAtt = await freshArtifactAttachmentIds(dup);
        if (dupAtt.length) await Zotero.Items.trashTx(dupAtt);
        const dupNotes = await freshArtifactNoteIds(dup);
        if (dupNotes.length) await Zotero.Items.trashTx(dupNotes);
        await Zotero.Items.trashTx([dup.id]);
      } catch {
        // best effort
      }
    }

    attachment = await Zotero.Attachments.importFromFile({
      file: tempPath,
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
  const childNoteIds = await freshArtifactNoteIds(parent);
  const duplicateSourceNoteIds: number[] = [];
  for (const noteId of childNoteIds) {
    const note = Zotero.Items.getAsync
      ? await Zotero.Items.getAsync(noteId)
      : Zotero.Items.get(noteId);
    const html =
      (note && note.getNote ? (note.getNote() as string) : "") ||
      (note?.getField ? ((note.getField("note") as string) || "") : "") ||
      "";
    if (!html.includes("data-n2z-artifact-sources")) continue;
    if (!sourceNote) sourceNote = note;
    else duplicateSourceNoteIds.push(noteId);
  }
  if (!sourceNote) {
    sourceNote = new Zotero.Item("note");
    sourceNote.libraryID = libraryID;
    sourceNote.parentID = parent.id;
  }
  sourceNote.setNote(noteHtml);
  await sourceNote.saveTx();
  if (duplicateSourceNoteIds.length) {
    try {
      await Zotero.Items.trashTx(duplicateSourceNoteIds);
    } catch {
      // best effort
    }
  }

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
