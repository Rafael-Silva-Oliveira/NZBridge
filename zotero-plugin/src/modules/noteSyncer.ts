/**
 * Backward sync: receives notes from NotebookLM (via browser extension)
 * and creates corresponding Zotero note items with tags.
 */

import { addImportedNoteId, getMapping } from "./mappingStore";
import { autoRelateBySharedReferences } from "./relate";

export interface ImportNotePayload {
  collectionId: number;
  notebookId: string;
  noteTitle: string;
  noteContent: string;
  noteType: string;
  sourceUrl?: string;
  tags?: string[];
  timestamp: string;
  noteExternalId: string;
  // Pro customization (optional; defaults preserve the free behavior)
  parentItemType?: string;
  headerHtml?: string;
  footerHtml?: string;
  autoRelate?: boolean;
  // Pro: NotebookLM inline citation map (number -> source/Zotero reference).
  citations?: ImportNoteCitation[];
  preserveCitations?: boolean;
}

export interface ImportNoteCitation {
  number: string;
  sourceLabel?: string;
  zoteroItemKey?: string;
  zoteroItemId?: number;
  zoteroItemTitle?: string;
}

const ALLOWED_PARENT_ITEM_TYPES = new Set([
  "document",
  "journalArticle",
  "report",
  "webpage",
  "conferencePaper",
  "thesis",
  "bookSection",
  "preprint",
]);

export interface ImportNoteResult {
  zoteroItemId: number;
  zoteroItemKey: string;
}

function findExistingImportedNoteParent(
  collection: Zotero.Collection,
  payload: ImportNotePayload,
): Zotero.Item | null {
  const childItems = collection.getChildItems(false) as Zotero.Item[];
  for (const item of childItems) {
    if (!item || item.itemType === "note") continue;
    const title = (item.getField("title") as string) || "";
    if (title !== payload.noteTitle) continue;
    const tags = item.getTags ? item.getTags() : [];
    // Never touch artifact items — they are managed by artifactSyncer.
    if (tags.some((t) => t.tag.startsWith("n2z-artifact"))) continue;
    const isImported = tags.some(
      (t) =>
        t.tag === "NotebookLM" ||
        t.tag === "n2z" ||
        t.tag.startsWith("n2z-type:"),
    );
    if (isImported) return item;
  }
  return null;
}

/**
 * Imports a single note from NotebookLM into a Zotero collection.
 * Returns the created Zotero item info or null if it was a duplicate.
 */
export async function importNote(
  payload: ImportNotePayload,
): Promise<ImportNoteResult | null> {
  const collection = Zotero.Collections.get(payload.collectionId);
  if (!collection) {
    throw new Error(`Collection ${payload.collectionId} not found`);
  }

  const mapping = getMapping(payload.collectionId);

  // Pro: resolve cited Zotero items (so inline citations/reference list can
  // link to them and the note parent can be Related to them).
  const citationItems = await resolveCitationItems(
    payload.citations || [],
    collection.libraryID as number,
  );

  // Format note content
  const formattedHtml = formatNoteContent(payload);

  // Robust dedupe: always look for an existing imported note parent by title
  // (not only when the mapping cache has the note ID), so re-imports update
  // instead of creating duplicates even when no mapping exists yet.
  const existingParent =
    findExistingImportedNoteParent(collection, payload) ||
    (mapping?.importedNoteIds.includes(payload.noteExternalId)
      ? findExistingImportedNoteParent(collection, payload)
      : null);
  if (existingParent) {
    const item = existingParent;
    const noteIds = item.getNotes();
    let updated = false;
    let keptNoteId: number | null = null;
    for (const nid of noteIds) {
      const childNote = Zotero.Items.get(nid);
      if (!childNote) continue;
      const html =
        (childNote.getNote ? childNote.getNote() : "") ||
        (childNote.getField("note") as string) ||
        "";
      const isOurNote =
        /Source:<\/strong>\s*NotebookLM|Source:\s*NotebookLM/i.test(html) &&
        html.includes(`<h1>${escapeHtml(payload.noteTitle)}</h1>`);
      if (!updated && isOurNote) {
        childNote.setNote(formattedHtml);
        await childNote.saveTx();
        updated = true;
        keptNoteId = nid;
      }
    }
    if (!updated) {
      if (noteIds.length > 0) {
        const childNote = Zotero.Items.get(noteIds[0]);
        if (childNote) {
          childNote.setNote(formattedHtml);
          await childNote.saveTx();
          updated = true;
          keptNoteId = childNote.id;
        }
      } else {
        const childNote = new Zotero.Item("note");
        childNote.libraryID = collection.libraryID;
        childNote.parentID = item.id;
        childNote.setNote(formattedHtml);
        await childNote.saveTx();
      }
    }
    // Clean up duplicate child notes created by older versions (only notes
    // carrying our own import signature + matching title are touched).
    if (keptNoteId != null) {
      const extraIds: number[] = [];
      for (const nid of item.getNotes()) {
        if (nid === keptNoteId) continue;
        const n = Zotero.Items.get(nid);
        const html =
          (n && n.getNote ? n.getNote() : "") ||
          (n?.getField ? (n.getField("note") as string) : "") ||
          "";
        if (
          /Source:<\/strong>\s*NotebookLM|Source:\s*NotebookLM/i.test(html) &&
          html.includes(`<h1>${escapeHtml(payload.noteTitle)}</h1>`)
        ) {
          extraIds.push(nid);
        }
      }
      if (extraIds.length > 0) {
        try {
          await Zotero.Items.trashTx(extraIds);
        } catch {
          // best effort
        }
      }
    }
    await applyCitationRelations(item, citationItems);
    if (mapping) {
      addImportedNoteId(payload.collectionId, payload.noteExternalId);
    }
    if (payload.autoRelate) {
      await autoRelateBySharedReferences(item, payload.collectionId);
    }
    return {
      zoteroItemId: item.id,
      zoteroItemKey: item.key,
    };
  }

  // Create a parent item so the note has proper metadata (standalone notes
  // can't sync with tools like Notion that require a parent). Pro can pick
  // another parent item type; defaults to "document".
  const requestedType = payload.parentItemType || "document";
  const parentItemType = ALLOWED_PARENT_ITEM_TYPES.has(requestedType)
    ? requestedType
    : "document";
  const parent = new Zotero.Item(parentItemType as any);
  parent.libraryID = collection.libraryID;
  parent.setField("title", payload.noteTitle);
  parent.setField("abstractNote", `Imported from NotebookLM (${payload.noteType})`);
  if (payload.sourceUrl) {
    parent.setField("url", payload.sourceUrl);
  }
  parent.setField("date", new Date().toISOString().split("T")[0]);

  // Add default tags
  const defaultTags = getDefaultTags();
  for (const tag of defaultTags) {
    if (tag.trim()) {
      parent.addTag(tag.trim());
    }
  }

  // Add notebook name tag
  if (mapping?.collectionName) {
    parent.addTag(`notebook:${mapping.collectionName}`);
  }

  // Add note type tag
  parent.addTag(`n2z-type:${payload.noteType}`);

  // Add user-supplied custom tags
  if (payload.tags) {
    for (const tag of payload.tags) {
      if (tag.trim()) {
        parent.addTag(tag.trim());
      }
    }
  }

  // Add to collection BEFORE saving
  parent.addToCollection(collection.id);
  await parent.saveTx();

  // Create child note attached to the parent item
  const note = new Zotero.Item("note");
  note.libraryID = collection.libraryID;
  note.parentID = parent.id;
  note.setNote(formattedHtml);
  await note.saveTx();

  // Track imported note ID for deduplication
  if (mapping) {
    addImportedNoteId(payload.collectionId, payload.noteExternalId);
  }

  // Pro: relate the note to its cited Zotero references, then optionally
  // auto-relate to other notes that share those same references.
  await applyCitationRelations(parent, citationItems);
  if (payload.autoRelate) {
    await autoRelateBySharedReferences(parent, payload.collectionId);
  }

  return {
    zoteroItemId: parent.id,
    zoteroItemKey: parent.key,
  };
}

/**
 * Imports multiple notes in a single transaction.
 */
export async function importNotes(
  payloads: ImportNotePayload[],
): Promise<(ImportNoteResult | null)[]> {
  const results: (ImportNoteResult | null)[] = [];
  for (const payload of payloads) {
    const result = await importNote(payload);
    results.push(result);
  }
  return results;
}

/**
 * Formats NotebookLM note content as clean Zotero note HTML.
 */
function formatNoteContent(payload: ImportNotePayload): string {
  const header = `<h1>${escapeHtml(payload.noteTitle)}</h1>`;
  const customHeader = payload.headerHtml ? `${payload.headerHtml}` : "";
  const customFooter = payload.footerHtml ? `${payload.footerHtml}` : "";

  const meta: string[] = [];
  meta.push(`<strong>Source:</strong> NotebookLM`);
  meta.push(`<strong>Type:</strong> ${escapeHtml(payload.noteType)}`);
  meta.push(`<strong>Imported:</strong> ${new Date().toISOString()}`);
  if (payload.sourceUrl) {
    meta.push(
      `<strong>URL:</strong> <a href="${escapeHtml(payload.sourceUrl)}">${escapeHtml(payload.sourceUrl)}</a>`,
    );
  }
  if (payload.timestamp) {
    meta.push(
      `<strong>Created in NotebookLM:</strong> ${escapeHtml(payload.timestamp)}`,
    );
  }

  const metaBlock = `<p style="color: #666; font-size: 0.9em;">${meta.join("<br/>")}</p>`;
  const separator = "<hr/>";

  // The content from NotebookLM extraction is a card summary.
  // Full note content requires opening each note individually.
  const content = payload.noteContent || "";
  const looksLikeHtml =
    content.startsWith("<") ||
    /<(p|div|br|strong|b|em|i|u|span|sup|sub|ul|ol|li|h[1-6]|a|table|tr|td|th)\b[^>]*>/i.test(
      content,
    );
  let body = content
    ? looksLikeHtml
      ? content
      : `<p>${escapeHtml(content)}</p>`
    : `<p><em>Note imported from NotebookLM. Open the notebook to view full content.</em></p>`;

  // Pro citations: rewrite inline `<sup data-n2z-cite="7,8">` markers into
  // linked `[7,8]` superscripts and append a References list at the bottom.
  if (payload.citations && payload.citations.length > 0) {
    body = rewriteCitationMarkers(body, payload.citations);
    body += buildReferencesHtml(payload.citations);
  }

  return `${customHeader}${header}${metaBlock}${separator}${body}${customFooter}`;
}

async function resolveCitationItems(
  citations: ImportNoteCitation[],
  libraryID: number,
): Promise<Map<string, Zotero.Item>> {
  const map = new Map<string, Zotero.Item>();
  for (const cite of citations || []) {
    const number = String(cite.number || "").trim();
    if (!/^\d{1,4}$/.test(number)) continue;
    let item: Zotero.Item | null = null;
    try {
      if (cite.zoteroItemId) {
        item = await Zotero.Items.getAsync(cite.zoteroItemId);
      }
      if (!item && cite.zoteroItemKey) {
        item = (await Zotero.Items.getByLibraryAndKeyAsync(
          libraryID,
          cite.zoteroItemKey,
        )) as Zotero.Item | null;
      }
    } catch {
      item = null;
    }
    if (!item || item.id === 0 || item.libraryID !== libraryID) continue;
    cite.zoteroItemId = item.id;
    cite.zoteroItemKey = item.key;
    const title = (item.getField("title") as string) || "";
    if (title) cite.zoteroItemTitle = title;
    map.set(number, item);
  }
  return map;
}

async function applyCitationRelations(
  parent: Zotero.Item,
  citationItems: Map<string, Zotero.Item>,
): Promise<void> {
  if (!citationItems || citationItems.size === 0) return;
  let changed = false;
  for (const item of citationItems.values()) {
    if (!item || item.id === parent.id) continue;
    if (item.libraryID !== parent.libraryID) continue;
    try {
      parent.addRelatedItem(item);
      item.addRelatedItem(parent);
      await item.saveTx();
      changed = true;
    } catch {
      // best effort per relation
    }
  }
  if (changed) {
    try {
      await parent.saveTx();
    } catch {
      // ignore
    }
  }
}

function rewriteCitationMarkers(
  html: string,
  citations: ImportNoteCitation[],
): string {
  const byNumber = new Map<string, ImportNoteCitation>();
  for (const c of citations || []) {
    byNumber.set(String(c.number), c);
  }
  return html.replace(
    /<sup\b[^>]*data-n2z-cite=["']([^"']+)["'][^>]*>[\s\S]*?<\/sup>/gi,
    (_match, numsAttr: string) => {
      const nums = String(numsAttr)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const rendered = nums
        .map((num) => {
          const cite = byNumber.get(num);
          if (cite?.zoteroItemKey) {
            return `<a href="zotero://select/library/items/${escapeHtml(cite.zoteroItemKey)}" title="${escapeHtml(cite.zoteroItemTitle || cite.sourceLabel || "Source " + num)}">${escapeHtml(num)}</a>`;
          }
          if (cite?.sourceLabel) {
            return `<span title="${escapeHtml(cite.sourceLabel)}">${escapeHtml(num)}</span>`;
          }
          return escapeHtml(num);
        })
        .join(",");
      return `<sup class="n2z-citation">[${rendered}]</sup>`;
    },
  );
}

function buildReferencesHtml(citations: ImportNoteCitation[]): string {
  const sorted = [...(citations || [])]
    .filter((c) => /^\d{1,4}$/.test(String(c.number || "")))
    .sort((a, b) => Number(a.number) - Number(b.number));
  if (sorted.length === 0) return "";

  // Group citation numbers that point to the same source: one reference entry
  // with e.g. [1,2,3] instead of duplicating the source line.
  const groups: Array<{
    key: string;
    numbers: string[];
    label: string;
    zoteroItemKey?: string;
  }> = [];
  const norm = (s: string) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  for (const cite of sorted) {
    const num = String(cite.number);
    const label = cite.zoteroItemTitle || cite.sourceLabel || `Source ${num}`;
    const key = cite.zoteroItemKey
      ? `key:${cite.zoteroItemKey}`
      : `label:${norm(label) || `source-${num}`}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = {
        key,
        numbers: [],
        label,
        zoteroItemKey: cite.zoteroItemKey,
      };
      groups.push(group);
    } else if (
      !group.zoteroItemKey &&
      cite.zoteroItemKey
    ) {
      group.zoteroItemKey = cite.zoteroItemKey;
    }
    if (!group.numbers.includes(num)) group.numbers.push(num);
  }

  const rows = groups
    .sort((a, b) => Number(a.numbers[0]) - Number(b.numbers[0]))
    .map((g) => {
      const nums = g.numbers
        .sort((a, b) => Number(a) - Number(b))
        .map((n) => `[${escapeHtml(n)}]`)
        .join(", ");
      const label = escapeHtml(g.label);
      const text = g.zoteroItemKey
        ? `<a href="zotero://select/library/items/${escapeHtml(g.zoteroItemKey)}">${label}</a>`
        : label;
      return `<li>${nums} ${text}</li>`;
    })
    .join("");
  return `<div class="n2z-references" data-n2z-references="1" style="margin-top: 1.5em; border-top: 1px solid #ddd; padding-top: 0.5em;"><h3>References</h3><ul>${rows}</ul></div>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
