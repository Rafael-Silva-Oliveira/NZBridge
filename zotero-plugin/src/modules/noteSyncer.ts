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

function isOurImportedNoteHtml(html: string): boolean {
  return /Source:\s*(<\/strong>\s*)?NotebookLM/i.test(html || "");
}

function importedNoteParentMatches(
  item: Zotero.Item | null | undefined,
  title: string,
): boolean {
  if (!item) return false;
  if (item.itemType === "note" || String(item.itemType).startsWith("attachment")) return false;
  const itemTitle = ((item.getField("title") as string) || "").trim();
  if (itemTitle !== title.trim()) return false;
  const tags = item.getTags ? item.getTags() : [];
  // Never touch artifact items — they are managed by artifactSyncer.
  if (tags.some((t) => t.tag.startsWith("n2z-artifact"))) return false;
  return tags.some(
    (t) =>
      t.tag === "NotebookLM" ||
      t.tag === "n2z" ||
      t.tag === "NZBridge" ||
      t.tag.startsWith("n2z-type:"),
  );
}

function rowValue(row: any, col: string): any {
  if (!row) return undefined;
  return row[col] !== undefined ? row[col] : row[0];
}

async function listExistingNoteParents(
  collection: Zotero.Collection,
  payload: ImportNotePayload,
): Promise<Zotero.Item[]> {
  const found = new Map<number, Zotero.Item>();
  try {
    const childItems = (collection.getChildItems(false) as Zotero.Item[]) || [];
    for (const item of childItems) {
      if (importedNoteParentMatches(item, payload.noteTitle)) {
        found.set(item.id, item);
      }
    }
  } catch {
    // ignore
  }
  // Library-wide DB lookup: catches items whose collection membership was
  // lost/recreated or whose tags changed casing.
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
        [collection.libraryID, payload.noteTitle],
      );
      for (const row of rows || []) {
        const id = Number(rowValue(row, "itemID"));
        if (!id || found.has(id)) continue;
        const it = Zotero.Items.getAsync
          ? await Zotero.Items.getAsync(id)
          : Zotero.Items.get(id);
        if (importedNoteParentMatches(it as Zotero.Item, payload.noteTitle)) {
          found.set(id, it as Zotero.Item);
        }
      }
    }
  } catch {
    // ignore
  }
  return Array.from(found.values()).sort((a, b) => a.id - b.id);
}

async function freshChildNoteIds(item: Zotero.Item): Promise<number[]> {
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
          .map((r) => Number(rowValue(r, "itemID")))
          .filter((n) => Number.isFinite(n) && n > 0);
      }
    }
  } catch {
    // fall back to cached note IDs
  }
  try {
    return (item.getNotes() || []).map(Number).filter((n) => n > 0);
  } catch {
    return [];
  }
}

async function getNoteHtml(noteId: number): Promise<string> {
  try {
    const item = Zotero.Items.getAsync
      ? await Zotero.Items.getAsync(noteId)
      : Zotero.Items.get(noteId);
    if (!item) return "";
    return (
      (item.getNote ? (item.getNote() as string) : "") ||
      (item.getField ? ((item.getField("note") as string) || "") : "") ||
      ""
    );
  } catch {
    return "";
  }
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
  const matchingParents = await listExistingNoteParents(collection, payload);
  const existingParent = matchingParents[0] || null;
  if (existingParent) {
    const item = existingParent;
    try {
      const cols = item.getCollections ? item.getCollections() : [];
      if (!cols.includes(collection.id)) {
        item.addToCollection(collection.id);
        await item.saveTx();
      }
    } catch {
      // ignore
    }
    const noteIds = await freshChildNoteIds(item);
    let updated = false;
    let keptNoteId: number | null = null;
    for (const nid of noteIds) {
      const html = await getNoteHtml(nid);
      const isOurNote = isOurImportedNoteHtml(html);
      if (!updated && isOurNote) {
        const childNote = await Zotero.Items.getAsync(nid);
        if (childNote) {
          childNote.setNote(formattedHtml);
          await childNote.saveTx();
          updated = true;
          keptNoteId = nid;
          break;
        }
      }
    }
    if (!updated) {
      if (noteIds.length > 0) {
        const childNote = await Zotero.Items.getAsync(noteIds[0]);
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
        keptNoteId = childNote.id;
      }
    }
    // Clean up duplicate child notes created by older versions (only notes
    // carrying our own import signature are touched).
    const extraIds: number[] = [];
    for (const nid of noteIds) {
      if (nid === keptNoteId) continue;
      const html = await getNoteHtml(nid);
      if (isOurImportedNoteHtml(html)) extraIds.push(nid);
    }
    if (extraIds.length > 0) {
      try {
        await Zotero.Items.trashTx(extraIds);
      } catch {
        // best effort
      }
    }
    // Clean up duplicate parent documents for the same imported note (e.g.
    // created by older plugin versions or merged duplicates).
    for (const extraParent of matchingParents.slice(1)) {
      try {
        const extraNotes = await freshChildNoteIds(extraParent);
        const trashNotes: number[] = [];
        for (const enid of extraNotes) {
          if (isOurImportedNoteHtml(await getNoteHtml(enid))) trashNotes.push(enid);
        }
        if (trashNotes.length) await Zotero.Items.trashTx(trashNotes);
        await Zotero.Items.trashTx([extraParent.id]);
      } catch {
        // best effort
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
 * Normalizes NotebookLM note HTML into clean, semantic Zotero note markup.
 *
 * NotebookLM's Angular viewer emits deeply nested div/span soup, comments,
 * paragraphs wrapped around <li> elements, non-li children inside lists, and
 * UI leftovers ("Saved responses are view only"). Zotero renders that as
 * broken nested/empty bullets. This parser/transformer is generic across
 * notes: it flattens wrappers, builds valid lists, removes empty nodes and
 * chrome, merges adjacent citations, and promotes heading-like paragraphs.
 */
interface SimpleHtmlNode {
  type: "text" | "el";
  tag?: string;
  attrs?: Record<string, string>;
  text?: string;
  children?: SimpleHtmlNode[];
}

const HTML_VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
  "meta", "param", "source", "track", "wbr",
]);
const HTML_BLOCK_TAGS = new Set([
  "p", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6", "table",
  "thead", "tbody", "tr", "td", "th", "blockquote", "pre", "hr",
]);
const HTML_UNWRAP_TAGS = new Set([
  "span", "font", "section", "article", "main", "header", "footer",
  "small", "time", "label", "figure", "figcaption",
]);

function parseSimpleAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw || ""))) {
    const name = m[1].toLowerCase();
    attrs[name] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return attrs;
}

function parseHtmlFragment(html: string): SimpleHtmlNode[] {
  // Convert literal escaped formatting tags (sometimes typed into AI notes as
  // text, e.g. "MHC-I&lt;sup&gt;low/neg&lt;/sup&gt;") into real markup.
  let prepared = String(html || "").replace(/<!--[\s\S]*?-->/g, "");
  // Literal escaped paired tags are often split across <span>s in the DOM.
  prepared = prepared.replace(
    /&lt;(sup|sub|strong|b|em|i|u)\b[^&]*?&gt;([\s\S]*?)&lt;\/\1&gt;/gi,
    (_m, tag: string, inner: string) => {
      const plain = inner
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<[^>]+>/g, "");
      const t = tag.toLowerCase();
      return `<${t}>${plain}</${t}>`;
    },
  );
  prepared = prepared.replace(
    /&lt;(\/?)(sup|sub|strong|b|em|i|u|br)\b[^&]*?&gt;/gi,
    (_m, slash: string, tag: string) => `<${slash}${tag.toLowerCase()}>`,
  );
  const root: SimpleHtmlNode = { type: "el", tag: "#root", attrs: {}, children: [] };
  const stack: SimpleHtmlNode[] = [root];
  const tagRe =
    /<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  const pushText = (txt: string) => {
    if (!txt) return;
    stack[stack.length - 1].children!.push({
      type: "text",
      text: txt.replace(/\u00a0/g, " ").replace(/[ \t\r\n]+/g, " "),
    });
  };
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(prepared))) {
    if (m.index > last) pushText(prepared.slice(last, m.index));
    last = tagRe.lastIndex;
    if (m[1]) {
      const closeTag = m[1].toLowerCase();
      for (let j = stack.length - 1; j >= 1; j--) {
        if (stack[j].tag === closeTag) {
          stack.length = j;
          break;
        }
      }
      continue;
    }
    const tag = (m[2] || "").toLowerCase();
    if (!tag) continue;
    const el: SimpleHtmlNode = {
      type: "el",
      tag,
      attrs: parseSimpleAttrs(m[3] || ""),
      children: [],
    };
    stack[stack.length - 1].children!.push(el);
    const selfClosing = m[4] === "/" || HTML_VOID_TAGS.has(tag);
    if (!selfClosing) stack.push(el);
  }
  if (last < prepared.length) pushText(prepared.slice(last));
  return root.children || [];
}

const NOTE_CHROME_TEXT_RE =
  /^(saved\s+(responses?|notes?)\s+are\s+(view|read)\s*only\.?|convert to editable note|edit your note|close (source|note) view(er)?|copy summary|good summary|bad summary|save to note)$/i;

function htmlNodeText(nodes: SimpleHtmlNode[] | undefined): string {
  if (!nodes) return "";
  let out = "";
  for (const n of nodes) {
    if (n.type === "text") out += n.text || "";
    else if (n.tag === "br") out += " ";
    else out += htmlNodeText(n.children);
  }
  return out;
}

function htmlNodesMeaningful(nodes: SimpleHtmlNode[] | undefined): boolean {
  if (!nodes) return false;
  for (const n of nodes) {
    if (n.type === "text") {
      if ((n.text || "").trim()) return true;
    } else if (n.tag === "img" || n.tag === "hr") return true;
    else if (htmlNodesMeaningful(n.children)) return true;
  }
  return false;
}

function makeEl(tag: string, children: SimpleHtmlNode[] = [], attrs: Record<string, string> = {}): SimpleHtmlNode {
  return { type: "el", tag, attrs, children };
}

function pruneEmptyNodes(nodes: SimpleHtmlNode[]): SimpleHtmlNode[] {
  const out: SimpleHtmlNode[] = [];
  for (const n of nodes) {
    if (n.type === "text") {
      if (!n.text) continue;
      out.push(n);
      continue;
    }
    if (n.tag === "br" || n.tag === "hr" || n.tag === "img") {
      out.push(n);
      continue;
    }
    n.children = pruneEmptyNodes(n.children || []);
    if (!htmlNodesMeaningful(n.children)) continue;
    out.push(n);
  }
  // Trim outer whitespace text nodes.
  while (out.length && out[0].type === "text" && !(out[0].text || "").trim()) out.shift();
  while (out.length && out[out.length - 1].type === "text" && !(out[out.length - 1].text || "").trim()) out.pop();
  return out;
}

function cleanNoteNodes(nodes: SimpleHtmlNode[]): SimpleHtmlNode[] {
  const out: SimpleHtmlNode[] = [];
  for (const node of nodes) {
    if (node.type === "text") {
      const txt = node.text || "";
      if (!txt.trim()) {
        if (txt) out.push({ type: "text", text: " " });
        continue;
      }
      if (NOTE_CHROME_TEXT_RE.test(txt.replace(/\s+/g, " ").trim())) continue;
      out.push({ type: "text", text: txt });
      continue;
    }
    const tag = node.tag || "";
    const children = cleanNoteNodes(node.children || []);
    if (HTML_UNWRAP_TAGS.has(tag)) {
      out.push(...children);
      continue;
    }
    if (tag === "div" || tag === "p") {
      const hasBlock = children.some(
        (c) => c.type === "el" && HTML_BLOCK_TAGS.has(c.tag || ""),
      );
      if (tag === "div") {
        if (hasBlock) out.push(...children);
        else if (htmlNodesMeaningful(children)) out.push(makeEl("p", children));
        continue;
      }
      // <p>
      if (hasBlock) out.push(...children);
      else if (htmlNodesMeaningful(children)) out.push(makeEl("p", children));
      continue;
    }
    if (tag === "ul" || tag === "ol") {
      out.push(...cleanListNodes(children, tag));
      continue;
    }
    if (tag === "li") {
      const liChildren = dissolveLiChildren(children);
      if (htmlNodesMeaningful(liChildren)) out.push(makeEl("li", liChildren));
      continue;
    }
    if (/^h[1-6]$/.test(tag)) {
      if (!htmlNodesMeaningful(children)) continue;
      const mapped = tag === "h1" ? "h2" : tag === "h5" || tag === "h6" ? "h4" : tag;
      out.push(makeEl(mapped, children));
      continue;
    }
    if (tag === "a") {
      const href = node.attrs?.href || "";
      if (!href || /^javascript:/i.test(href)) {
        out.push(...children);
        continue;
      }
      const attrs: Record<string, string> = { href };
      if (node.attrs?.title) attrs.title = node.attrs.title;
      out.push(makeEl("a", children, attrs));
      continue;
    }
    if (tag === "strong" || tag === "b") {
      if (htmlNodesMeaningful(children)) out.push(makeEl("strong", children));
      continue;
    }
    if (tag === "em" || tag === "i") {
      if (htmlNodesMeaningful(children)) out.push(makeEl("em", children));
      continue;
    }
    if (tag === "sup" || tag === "sub" || tag === "u" || tag === "s") {
      const attrs: Record<string, string> = {};
      if (tag === "sup" && node.attrs?.class) attrs.class = node.attrs.class;
      if (tag === "sup" && node.attrs?.["data-n2z-cite"])
        attrs["data-n2z-cite"] = node.attrs["data-n2z-cite"];
      if (htmlNodesMeaningful(children)) out.push(makeEl(tag, children, attrs));
      continue;
    }
    if (tag === "br" || tag === "hr") {
      out.push(makeEl(tag));
      continue;
    }
    if (tag === "img") {
      const src = node.attrs?.src || "";
      if (/^(https?:|data:image\/)/i.test(src)) {
        const attrs: Record<string, string> = { src };
        if (node.attrs?.alt) attrs.alt = node.attrs.alt;
        out.push(makeEl("img", [], attrs));
      }
      continue;
    }
    if (
      tag === "table" || tag === "thead" || tag === "tbody" || tag === "tr" ||
      tag === "td" || tag === "th" || tag === "blockquote" || tag === "pre" ||
      tag === "code"
    ) {
      if (htmlNodesMeaningful(children) || tag === "td" || tag === "th") {
        out.push(makeEl(tag, children));
      }
      continue;
    }
    // Unknown wrappers: keep their cleaned content.
    out.push(...children);
  }
  return out;
}

function dissolveLiChildren(children: SimpleHtmlNode[]): SimpleHtmlNode[] {
  const out: SimpleHtmlNode[] = [];
  let blockCount = 0;
  for (const c of children) {
    if (c.type === "text") {
      out.push(c);
      continue;
    }
    if (c.tag === "ul" || c.tag === "ol") {
      out.push(c);
      continue;
    }
    if (c.tag === "p" || c.tag === "div" || /^h[1-6]$/.test(c.tag || "")) {
      blockCount++;
      if (out.length && htmlNodesMeaningful(out)) out.push(makeEl("br"));
      out.push(...(c.children || []));
      continue;
    }
    out.push(c);
  }
  return out;
}

function cleanListNodes(children: SimpleHtmlNode[], listTag: string): SimpleHtmlNode[] {
  const out: SimpleHtmlNode[] = [];
  let current: SimpleHtmlNode | null = null;
  const flush = () => {
    if (current && (current.children || []).length) out.push(current);
    current = null;
  };
  for (const c of children) {
    if (c.type === "el" && c.tag === "li") {
      if (!current) current = makeEl(listTag, []);
      current.children!.push(c);
      continue;
    }
    if (c.type === "el" && (c.tag === "ul" || c.tag === "ol")) {
      // Direct nested list: attach to previous list item if possible.
      if (current && current.children!.length) {
        current.children![current.children!.length - 1].children!.push(c);
      } else {
        flush();
        out.push(c);
      }
      continue;
    }
    if (c.type === "text" && !(c.text || "").trim()) continue;
    flush();
    out.push(c);
  }
  flush();
  return out;
}

function mergeAdjacentCitationSups(nodes: SimpleHtmlNode[]): SimpleHtmlNode[] {
  const out: SimpleHtmlNode[] = [];
  for (const node of nodes) {
    if (node.type === "el" && node.children) {
      node.children = mergeAdjacentCitationSups(node.children);
    }
    if (
      node.type === "el" &&
      node.tag === "sup" &&
      /n2z-citation/.test(node.attrs?.class || "") &&
      out.length
    ) {
      const prev = out[out.length - 1];
      if (
        prev.type === "el" &&
        prev.tag === "sup" &&
        /n2z-citation/.test(prev.attrs?.class || "")
      ) {
        const prevNum = htmlNodeText(prev.children).replace(/[\[\]\s]/g, "");
        const curNum = htmlNodeText(node.children).replace(/[\[\]\s]/g, "");
        if (prevNum === curNum) continue;
        // Combine [5] + [7] into [5,7] preserving link markup.
        const prevKids = prev.children || [];
        const trimTrailingBracket = (kids: SimpleHtmlNode[]) => {
          for (let i = kids.length - 1; i >= 0; i--) {
            if (kids[i].type === "text") {
              kids[i].text = (kids[i].text || "").replace(/\]\s*$/, "");
              if (kids[i].text) break;
            } else if (kids[i].children) {
              trimTrailingBracket(kids[i].children!);
              if (htmlNodeText(kids[i].children).trim()) break;
            }
          }
        };
        const trimLeadingBracket = (kids: SimpleHtmlNode[]) => {
          for (const k of kids) {
            if (k.type === "text") {
              k.text = (k.text || "").replace(/^\s*\[/, "");
              if (k.text) break;
            } else if (k.children) {
              trimLeadingBracket(k.children);
              if (htmlNodeText(k.children).trim()) break;
            }
          }
        };
        trimTrailingBracket(prevKids);
        const curKids = node.children || [];
        trimLeadingBracket(curKids);
        prev.children!.push({ type: "text", text: "," });
        prev.children!.push(...curKids);
        continue;
      }
    }
    out.push(node);
  }
  return out;
}

function serializeSimpleHtml(nodes: SimpleHtmlNode[]): string {
  let out = "";
  for (const n of nodes) {
    if (n.type === "text") {
      out += n.text || "";
    } else {
      const tag = n.tag || "span";
      const attrs = Object.entries(n.attrs || {})
        .map(([k, v]) => ` ${k}="${v.replace(/"/g, "&quot;")}"`)
        .join("");
      if (tag === "br") out += "<br/>";
      else if (tag === "hr") out += "<hr/>";
      else if (tag === "img") out += `<img${attrs}/>`;
      else out += `<${tag}${attrs}>${serializeSimpleHtml(n.children || [])}</${tag}>`;
    }
  }
  return out;
}

function promoteNoteHeadings(nodes: SimpleHtmlNode[]): SimpleHtmlNode[] {
  return nodes.map((node) => {
    if (node.type !== "el" || node.tag !== "p") return node;
    const kids = pruneEmptyNodes(node.children || []);
    let text = htmlNodeText(kids).replace(/\s+/g, " ").trim();
    if (!text) return node;
    const headingBody = text.replace(/^\d{1,2}\.\s+/, "");
    const numberedHeading =
      /^\d{1,2}\.\s+\S/.test(text) &&
      text.length <= 130 &&
      !/[.!?]\s+\S/.test(headingBody) &&
      !/[.!?]$/.test(headingBody);
    const meaningful = kids.filter(
      (k) => k.type === "el" || (k.text || "").trim(),
    );
    const allBold =
      meaningful.length > 0 &&
      meaningful.every(
        (k) =>
          k.type === "el" &&
          (k.tag === "strong" || k.tag === "b") &&
          htmlNodeText(k.children).trim() === text,
      );
    const boldHeading =
      allBold &&
      text.length >= 3 &&
      text.length <= 85 &&
      !/[.!?:;]$/.test(text) &&
      !/\.\s/.test(text);
    if (!numberedHeading && !boldHeading) return node;
    let headingKids = kids;
    if (allBold && meaningful.length === 1) {
      // Unwrap a single <strong> wrapping the whole heading (h3 is already bold).
      headingKids = meaningful[0].children || kids;
    }
    return makeEl("h3", headingKids);
  });
}

function ensureBlockStructure(nodes: SimpleHtmlNode[]): SimpleHtmlNode[] {
  const blocks: SimpleHtmlNode[] = [];
  let inlineBuf: SimpleHtmlNode[] = [];
  const flush = () => {
    const cleaned = pruneEmptyNodes(inlineBuf);
    if (htmlNodesMeaningful(cleaned)) {
      const txt = htmlNodeText(cleaned).trim();
      if (txt && !NOTE_CHROME_TEXT_RE.test(txt)) blocks.push(makeEl("p", cleaned));
    }
    inlineBuf = [];
  };
  for (const node of nodes) {
    if (node.type === "el" && HTML_BLOCK_TAGS.has(node.tag || "")) {
      flush();
      blocks.push(node);
    } else {
      inlineBuf.push(node);
    }
  }
  flush();
  // Drop empty/duplicate trailing rules and stray separators.
  const cleaned: SimpleHtmlNode[] = [];
  for (const b of blocks) {
    if (b.type === "el" && b.tag === "hr") {
      if (!cleaned.length) continue;
      const prev = cleaned[cleaned.length - 1];
      if (prev.type === "el" && prev.tag === "hr") continue;
    }
    cleaned.push(b);
  }
  while (
    cleaned.length &&
    cleaned[cleaned.length - 1].type === "el" &&
    cleaned[cleaned.length - 1].tag === "hr"
  ) {
    cleaned.pop();
  }
  return cleaned;
}

export function normalizeNoteHtml(html: string): string {
  const parsed = parseHtmlFragment(html);
  let cleaned = cleanNoteNodes(parsed);
  cleaned = pruneEmptyNodes(cleaned);
  cleaned = mergeAdjacentCitationSups(cleaned);
  let blocks = ensureBlockStructure(cleaned);
  blocks = promoteNoteHeadings(blocks);
  // Trim whitespace inside final paragraphs/headings/list items where safe.
  blocks = pruneEmptyNodes(blocks);
  return blocks.map((b) => serializeSimpleHtml([b]).trim()).join("\n");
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
  // linked `[7,8]` superscripts, then normalize the messy NotebookLM DOM
  // output into clean semantic note HTML before appending References.
  if (payload.citations && payload.citations.length > 0) {
    body = rewriteCitationMarkers(body, payload.citations);
  }
  body = normalizeNoteHtml(body);
  if (payload.citations && payload.citations.length > 0) {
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
