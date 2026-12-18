/**
 * Pro: Zotero relations + listing of NotebookLM-imported items.
 *
 * NotebookLM-imported notes and artifacts live across collections in a
 * library, so "relate notes across notebooks" operates on Zotero's native
 * Related items (bidirectional links shown in the Related tab).
 */

export interface ImportedNoteInfo {
  itemId: number;
  itemKey: string;
  title: string;
  itemType: string;
  date: string;
  kind: "note" | "artifact";
  tags: string[];
  notebook: string | null;
  collectionIds: number[];
  collectionNames: string[];
  relatedKeys: string[];
  relatedItemIds: number[];
}

export interface ListImportedNotesPayload {
  libraryId?: number;
  query?: string;
}

export interface RelateItemsPayload {
  itemIdA: number;
  itemIdB: number;
}

async function getItemOrThrow(itemId: number): Promise<Zotero.Item> {
  if (!itemId) throw new Error("itemId is required");
  const item = await Zotero.Items.getAsync(itemId);
  if (!item) throw new Error(`Item ${itemId} not found`);
  return item;
}

/**
 * Lists top-level Zotero items imported from NotebookLM (notes + Studio
 * artifacts) across all collections in a library, with tags and existing
 * related-item links.
 */
export async function listImportedNotes(
  payload: ListImportedNotesPayload = {},
): Promise<ImportedNoteInfo[]> {
  const libraryID = payload.libraryId ?? Zotero.Libraries.userLibraryID;
  const query = (payload.query || "").trim().toLowerCase();

  let items: Zotero.Item[];
  try {
    items = await Zotero.Items.getAll(libraryID, true, false);
  } catch (e: any) {
    throw new Error(`Could not list items: ${e.message}`);
  }

  const result: ImportedNoteInfo[] = [];
  for (const item of items) {
    if (!item || item.itemType === "note") {
      continue;
    }
    if (!item.isRegularItem || !item.isRegularItem()) continue;
    const tagObjects = item.getTags ? item.getTags() : [];
    const tags = tagObjects.map((t) => t.tag).filter(Boolean);
    const typeTag = tags.find((t) => t.startsWith("n2z-type:"));
    const artifactTag = tags.find((t) => t.startsWith("n2z-artifact:"));
    if (!typeTag && !artifactTag) continue;

    const title = (item.getField("title") as string) || "";
    const notebookTag = tags.find((t) => t.startsWith("notebook:"));
    const notebook = notebookTag ? notebookTag.slice("notebook:".length) : null;
    const kind: "note" | "artifact" = artifactTag ? "artifact" : "note";

    if (query) {
      const haystack = [title, notebook || "", ...tags]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) continue;
    }

    const relatedKeys = Array.isArray(item.relatedItems)
      ? [...item.relatedItems]
      : [];
    const relatedItemIds: number[] = [];
    for (const key of relatedKeys) {
      try {
        const rel = Zotero.Items.getByLibraryAndKey(libraryID, key);
        if (rel && rel.id) relatedItemIds.push(rel.id);
      } catch {
        // ignore missing related items
      }
    }

    const collectionIds: number[] = item.getCollections
      ? item.getCollections()
      : [];
    const collectionNames: string[] = [];
    for (const cid of collectionIds) {
      try {
        const col = Zotero.Collections.get(cid);
        if (col?.name) collectionNames.push(col.name);
      } catch {
        // ignore
      }
    }

    result.push({
      itemId: item.id,
      itemKey: item.key,
      title,
      itemType: item.itemType || "document",
      date: (item.getField("date") as string) || "",
      kind,
      tags,
      notebook,
      collectionIds,
      collectionNames,
      relatedKeys,
      relatedItemIds,
    });
  }

  result.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  return result;
}

/**
 * Links two Zotero items as Related (bidirectional) in the same library.
 */
export async function relateItems(payload: RelateItemsPayload): Promise<{
  itemIdA: number;
  itemIdB: number;
  relatedKeysA: string[];
  relatedKeysB: string[];
}> {
  const a = await getItemOrThrow(payload.itemIdA);
  const b = await getItemOrThrow(payload.itemIdB);
  if (a.id === b.id) throw new Error("Cannot relate an item to itself");
  if (a.libraryID !== b.libraryID) {
    throw new Error("Related items must be in the same Zotero library");
  }

  a.addRelatedItem(b);
  b.addRelatedItem(a);
  await a.saveTx();
  await b.saveTx();

  return {
    itemIdA: a.id,
    itemIdB: b.id,
    relatedKeysA: [...(a.relatedItems || [])],
    relatedKeysB: [...(b.relatedItems || [])],
  };
}

/**
 * Removes the Related link between two Zotero items (both directions).
 */
export async function unrelateItems(payload: RelateItemsPayload): Promise<{
  itemIdA: number;
  itemIdB: number;
  relatedKeysA: string[];
  relatedKeysB: string[];
}> {
  const a = await getItemOrThrow(payload.itemIdA);
  const b = await getItemOrThrow(payload.itemIdB);

  try {
    await a.removeRelatedItem(b);
  } catch {
    // relation may only exist on one side
  }
  try {
    await b.removeRelatedItem(a);
  } catch {
    // best effort
  }
  await a.saveTx();
  await b.saveTx();

  return {
    itemIdA: a.id,
    itemIdB: b.id,
    relatedKeysA: [...(a.relatedItems || [])],
    relatedKeysB: [...(b.relatedItems || [])],
  };
}

/**
 * Auto-relates a newly imported note to other notes from the same notebook
 * (Pro toggle). Best-effort: relation failures never fail the note import.
 */
export async function autoRelateToSameNotebook(
  parent: Zotero.Item,
  collectionId: number,
  notebookName: string | null,
): Promise<void> {
  if (!parent?.id || !notebookName) return;
  try {
    const collection = Zotero.Collections.get(collectionId);
    if (!collection) return;
    const candidates = collection.getChildItems(false) as Zotero.Item[];
    const tag = `notebook:${notebookName}`;
    for (const item of candidates) {
      if (!item || item.id === parent.id || item.itemType === "note") continue;
      const tags = item.getTags ? item.getTags() : [];
      if (!tags.some((t) => t.tag === tag)) continue;
      const tagNames = tags.map((t) => t.tag);
      if (
        !tagNames.some(
          (t) => t.startsWith("n2z-type:") || t.startsWith("n2z-artifact:"),
        )
      ) {
        continue;
      }
      parent.addRelatedItem(item);
      item.addRelatedItem(parent);
      await item.saveTx();
    }
    await parent.saveTx();
  } catch {
    // non-fatal
  }
}

/**
 * Auto-relates a newly imported note to other NotebookLM-imported items that
 * share at least one cited source reference (a Related link to a non-imported
 * Zotero source item). This is conservative/accurate: it never links notes
 * merely because they come from the same notebook.
 */
export async function autoRelateBySharedReferences(
  parent: Zotero.Item,
  collectionId: number,
): Promise<void> {
  if (!parent?.id) return;
  try {
    const collection = Zotero.Collections.get(collectionId);
    if (!collection) return;
    const parentRefs = new Set(parent.relatedItems || []);
    if (parentRefs.size === 0) return;
    const candidates = collection.getChildItems(false) as Zotero.Item[];
    const imported = [];
    for (const item of candidates) {
      if (!item || item.id === parent.id || item.itemType === "note") continue;
      const tags = item.getTags ? item.getTags() : [];
      const isImported = tags.some(
        (t) =>
          t.tag.startsWith("n2z-type:") || t.tag.startsWith("n2z-artifact:"),
      );
      if (isImported) imported.push(item);
    }
    const importedKeys = new Set(imported.map((i) => i.key));
    // Shared cited-source keys (exclude links between imported notes/artifacts
    // themselves — only shared external source references count).
    const parentSourceRefs = [...parentRefs].filter(
      (k) => !importedKeys.has(k) && k !== parent.key,
    );
    if (parentSourceRefs.length === 0) return;
    for (const item of imported) {
      if (item.id === parent.id) continue;
      const refs = Array.isArray(item.relatedItems) ? item.relatedItems : [];
      const shared = refs.some(
        (k) =>
          parentSourceRefs.includes(k) &&
          k !== item.key &&
          k !== parent.key,
      );
      if (!shared) continue;
      parent.addRelatedItem(item);
      item.addRelatedItem(parent);
      await item.saveTx();
    }
    await parent.saveTx();
  } catch {
    // non-fatal
  }
}
