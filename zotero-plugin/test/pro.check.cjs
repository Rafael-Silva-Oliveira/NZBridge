/**
 * Standalone sanity check for the Pro plugin modules (artifactSyncer.ts,
 * relate.ts, mappingStore.ts) with a mocked Zotero environment. No Zotero
 * needed:
 *
 *   node test/pro.check.cjs
 */

const assert = require("node:assert");
const path = require("node:path");
const esbuild = require("esbuild");

async function loadModules() {
  const result = await esbuild.build({
    stdin: {
      contents: `
        export * from "./src/modules/relate.ts";
        export * from "./src/modules/artifactSyncer.ts";
        export * from "./src/modules/mappingStore.ts";
        export * from "./src/modules/noteSyncer.ts";
      `,
      resolveDir: path.join(__dirname, ".."),
      loader: "ts",
    },
    bundle: true,
    format: "esm",
    write: false,
    platform: "neutral",
  });
  const code = result.outputFiles[0].text;
  return import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
}

async function main() {
  const mod = await loadModules();

  const prefs = {
    "extensions.zotero.n2z.defaultTags": "n2z,NotebookLM",
    "extensions.zotero.n2z.mappings": "[]",
  };
  const items = new Map();
  const collections = new Map();
  const trashed = [];
  const written = new Map();
  let nextId = 1;
  let nextAttId = 900;
  let lastCreatedNote = null;

  function makeMockItem(opts = {}) {
    const item = {
      id: opts.id ?? nextId++,
      key: opts.key || `KEY${String(opts.id ?? nextId).padStart(4, "0")}`,
      libraryID: opts.libraryID ?? 1,
      itemType: opts.itemType || "document",
      fields: {
        title: opts.title || "",
        url: opts.url || "",
        date: opts.date || "",
      },
      tags: (opts.tags || []).map((tag) => ({ tag })),
      collections: [],
      relatedItems: [],
      notes: [],
      attachments: opts.attachments || [],
      parentID: false,
      saved: 0,
      isRegularItem() {
        return (
          !this.itemType.startsWith("note") &&
          !this.itemType.startsWith("attachment")
        );
      },
      getField(f) {
        return this.fields[f] ?? "";
      },
      setField(f, v) {
        this.fields[f] = v;
      },
      getTags() {
        return this.tags;
      },
      addTag(tag) {
        if (!this.tags.some((t) => t.tag === tag)) this.tags.push({ tag });
        return true;
      },
      getCollections() {
        return this.collections;
      },
      addToCollection(id) {
        if (!this.collections.includes(id)) this.collections.push(id);
      },
      addRelatedItem(other) {
        if (!this.relatedItems.includes(other.key)) {
          this.relatedItems.push(other.key);
        }
        return true;
      },
      async removeRelatedItem(other) {
        this.relatedItems = this.relatedItems.filter((k) => k !== other.key);
        return true;
      },
      getAttachments() {
        return this.attachments;
      },
      getNotes() {
        return this.notes;
      },
      getNote() {
        return this.fields.note || "";
      },
      setNote(html) {
        this.fields.note = html;
      },
      async saveTx() {
        this.saved++;
        if (this.parentID && this.itemType === "note") {
          const parent = items.get(this.parentID);
          if (parent && !parent.notes.includes(this.id)) {
            parent.notes.push(this.id);
          }
        }
        for (const cid of this.collections) {
          const col = collections.get(cid);
          if (col && this.isRegularItem() && !col.childItems.includes(this)) {
            col.childItems.push(this);
          }
        }
      },
    };
    return item;
  }

  globalThis.addon = {
    data: { config: { prefsPrefix: "extensions.zotero.n2z" } },
  };
  globalThis.IOUtils = {
    write: async (p, data) => {
      written.set(p, new Uint8Array(data));
    },
    exists: async (p) => written.has(p),
    read: async (p) => written.get(p) || new Uint8Array(),
  };
  globalThis.PathUtils = {
    tempDir: "/tmp",
    join: (...parts) => parts.join("/"),
  };
  globalThis.Zotero = {
    Libraries: { userLibraryID: 1 },
    getTempDirectory: () => ({ path: "/tmp" }),
    Prefs: {
      get: (key) => prefs[key],
      set: (key, value) => {
        prefs[key] = value;
      },
    },
    Item: function Item(type) {
      const item = makeMockItem({ itemType: type });
      items.set(item.id, item);
      if (type === "note") lastCreatedNote = item;
      return item;
    },
    Collections: {
      get: (id) => collections.get(id) || null,
    },
    Items: {
      get: (id) => items.get(id) || null,
      getAsync: async (id) => {
        if (!items.has(id)) throw new Error(`Item ${id} not found`);
        return items.get(id);
      },
      getByLibraryAndKey: (libID, key) =>
        [...items.values()].find(
          (i) => i.libraryID === libID && i.key === key,
        ) || false,
      getByLibraryAndKeyAsync: async (libID, key) =>
        [...items.values()].find(
          (i) => i.libraryID === libID && i.key === key,
        ) || false,
      getAll: async (libID) =>
        [...items.values()].filter((i) => i.libraryID === libID),
      trashTx: async (ids) => {
        const list = Array.isArray(ids) ? ids : [ids];
        trashed.push(...list);
      },
    },
    File: {
      pathToFile: (p) => p,
      putContentsAsync: async (p, data) => {
        written.set(p, new Uint8Array(data));
      },
      removeIfExists: async (p) => {
        written.delete(p);
        return true;
      },
    },
    Attachments: {
      importFromFile: async ({ file, parentItemID, title, contentType }) => {
        const att = makeMockItem({
          id: nextAttId++,
          key: `ATT${nextAttId}`,
          itemType: "attachment",
          title,
        });
        att.parentID = parentItemID;
        att.attachedFile = file;
        att.contentType = contentType;
        items.set(att.id, att);
        const parent = items.get(parentItemID);
        parent.attachments.push(att.id);
        return att;
      },
    },
  };

  function addCollection(id, name) {
    collections.set(id, {
      id,
      name,
      libraryID: 1,
      childItems: [],
      getChildItems() {
        return this.childItems;
      },
    });
  }
  function addItem(opts) {
    const item = makeMockItem(opts);
    items.set(item.id, item);
    if (opts.collectionId) {
      const col = collections.get(opts.collectionId);
      col.childItems.push(item);
      item.collections.push(opts.collectionId);
    }
    return item;
  }

  addCollection(10, "Notebook A");
  addCollection(20, "Notebook B");

  // ─── relate / unrelate ──────────────────────────────────────────────
  const noteA = addItem({
    id: 1,
    key: "NOTEAAAA",
    title: "Note A",
    tags: ["n2z-type:saved-note", "notebook:Notebook A"],
    collectionId: 10,
  });
  const noteB = addItem({
    id: 2,
    key: "NOTEBBBB",
    title: "Note B",
    tags: ["n2z-type:saved-note", "notebook:Notebook B"],
    collectionId: 20,
  });

  const related = await mod.relateItems({ itemIdA: 1, itemIdB: 2 });
  assert.deepStrictEqual(related.relatedKeysA, ["NOTEBBBB"]);
  assert.deepStrictEqual(related.relatedKeysB, ["NOTEAAAA"]);
  assert.ok(noteA.relatedItems.includes("NOTEBBBB"));
  assert.ok(noteB.relatedItems.includes("NOTEAAAA"));
  console.log("T1 ok — relateItems links both directions");

  await assert.rejects(
    mod.relateItems({ itemIdA: 1, itemIdB: 1 }),
    /Cannot relate an item to itself/,
  );
  console.log("T2 ok — self-relation rejected");

  const listedAll = await mod.listImportedNotes({ libraryId: 1 });
  assert.strictEqual(listedAll.length, 2);
  assert.strictEqual(listedAll[0].relatedItemIds.length, 1);
  const listedQuery = await mod.listImportedNotes({
    libraryId: 1,
    query: "notebook b",
  });
  assert.strictEqual(listedQuery.length, 1);
  assert.strictEqual(listedQuery[0].itemId, 2);
  assert.strictEqual(listedQuery[0].kind, "note");
  console.log(
    "T3 ok — listImportedNotes filters/queries and includes related links",
  );

  const unrel = await mod.unrelateItems({ itemIdA: 1, itemIdB: 2 });
  assert.deepStrictEqual(unrel.relatedKeysA, []);
  assert.deepStrictEqual(unrel.relatedKeysB, []);
  console.log("T4 ok — unrelateItems removes both directions");

  // ─── artifact import with source associations ──────────────────────
  const source = addItem({
    id: 50,
    key: "SRC50",
    title: "Paper Source",
    itemType: "journalArticle",
    url: "https://example.org/paper",
    collectionId: 10,
  });
  addItem({
    id: 51,
    key: "SRC51",
    title: "Paper Source 2",
    itemType: "journalArticle",
    collectionId: 10,
  });

  // Seed a mapping that records sources synced to the notebook.
  await mod.setMapping({
    collectionId: 10,
    collectionName: "Notebook A",
    notebookId: "nb-1",
    notebookUrl: "https://notebook.google.com/notebook/nb-1",
    lastSyncForward: null,
    lastSyncBackward: null,
    syncedItemHashes: { SRC50: { at: 1, name: "Paper Source" } },
    importedNoteIds: [],
  });

  const payload = {
    collectionId: 10,
    notebookId: "nb-1",
    notebookName: "Notebook A",
    notebookUrl: "https://notebook.google.com/notebook/nb-1",
    title: "Lecture Slide Deck",
    artifactType: "slide-deck",
    fileName: "lecture.pdf",
    mimeType: "application/pdf",
    base64: Buffer.from("hello pdf").toString("base64"),
    artifactId: "art-123",
    tags: ["custom-tag"],
    relatedItemIds: [50],
  };

  const res = await mod.importArtifact(payload);
  assert.strictEqual(res.updated, false);
  const parent = items.get(res.zoteroItemId);
  assert.strictEqual(parent.itemType, "document");
  assert.strictEqual(parent.fields.title, "Lecture Slide Deck");
  assert.strictEqual(
    parent.fields.url,
    "https://notebook.google.com/notebook/nb-1",
  );
  assert.ok(parent.tags.some((t) => t.tag === "n2z-artifact:slide-deck"));
  assert.ok(parent.tags.some((t) => t.tag === "n2z-artifact-id:art-123"));
  assert.ok(parent.tags.some((t) => t.tag === "notebook:Notebook A"));
  assert.ok(parent.tags.some((t) => t.tag === "custom-tag"));
  assert.strictEqual(parent.attachments.length, 1);
  assert.deepStrictEqual(res.relatedItemIds, [50]);
  assert.ok(parent.relatedItems.includes("SRC50"));
  assert.ok(source.relatedItems.includes(parent.key));
  assert.strictEqual(written.size, 0);

  // Child source-reference note created with Zotero link.
  assert.ok(lastCreatedNote, "note item created");
  const noteHtml = lastCreatedNote.fields.note;
  assert.ok(noteHtml.includes("Sources referenced"));
  assert.ok(noteHtml.includes("Paper Source"));
  assert.ok(noteHtml.includes("zotero://select/library/items/SRC50"));
  assert.ok(parent.notes.includes(lastCreatedNote.id));
  console.log(
    "T5 ok — importArtifact creates document item, attachment, tags, relations, source note",
  );

  // Mapping recorded artifact id + provenance
  const mapping = mod.getMapping(10);
  assert.ok(mapping.importedArtifactIds.includes("art-123"));
  assert.ok(mapping.artifactSourceRefs["art-123"].refs.length >= 1);
  console.log("T6 ok — mapping records imported artifact + source refs");

  // Re-import updates existing rather than duplicating.
  const res2 = await mod.importArtifact({
    ...payload,
    title: "Lecture Slide Deck v2",
  });
  assert.strictEqual(res2.updated, true);
  assert.strictEqual(res2.zoteroItemId, res.zoteroItemId);
  assert.ok(trashed.includes(res.attachmentItemId));
  assert.strictEqual(
    items.get(res.zoteroItemId).fields.title,
    "Lecture Slide Deck v2",
  );
  console.log(
    "T7 ok — re-import updates existing artifact and replaces old attachment",
  );

  // Fallback source association: no explicit relatedItemIds / sourceRefs uses
  // mapping syncedItemHashes (SRC50).
  lastCreatedNote = null;
  const res3 = await mod.importArtifact({
    ...payload,
    artifactId: "art-456",
    title: "Audio Overview",
    artifactType: "audio-overview",
    fileName: "overview.wav",
    mimeType: "audio/wav",
    relatedItemIds: [],
    sourceRefs: [],
  });
  assert.deepStrictEqual(res3.relatedItemIds, [50]);
  console.log(
    "T8 ok — fallback associates artifact with notebook's synced Zotero sources",
  );

  // T9: Pro note citations rewrite inline markers, append References, and
  // relate the note parent to cited Zotero source items.
  {
    const noteRes = await mod.importNote({
      collectionId: 10,
      notebookId: "nb-1",
      noteTitle: "Citation Note",
      noteContent:
        '<p>Cells interact <sup class="n2z-citation" data-n2z-cite="7,8">7,8</sup>.</p>',
      noteType: "saved-note",
      tags: [],
      timestamp: new Date().toISOString(),
      noteExternalId: "note-cite-1",
      citations: [
        { number: "7", sourceLabel: "Paper Source", zoteroItemKey: "SRC50" },
        { number: "8", sourceLabel: "Missing source" },
      ],
    });
    assert.ok(noteRes);
    const noteParent = items.get(noteRes.zoteroItemId);
    assert.strictEqual(noteParent.fields.title, "Citation Note");
    assert.ok(noteParent.relatedItems.includes("SRC50"));
    assert.ok(source.relatedItems.includes(noteParent.key));
    const noteId = noteParent.getNotes()[0];
    const noteItem = items.get(noteId);
    const html = noteItem.fields.note || "";
    assert.ok(html.includes("data-n2z-references"));
    assert.ok(html.includes('href="zotero://select/library/items/SRC50"'));
    assert.ok(html.includes("Paper Source"));
    assert.ok(html.includes("Missing source"));
    assert.ok(html.includes("<sup class=\"n2z-citation\">"));
    console.log("T9 ok — note citations preserved, linked, referenced, and related");
  }

  // T10: messy NotebookLM Angular DOM is normalized into clean semantic HTML.
  {
    const messy = `
      <div><div><div></div><div><ul>
        <div><p><!----><span>Intro paragraph with <b>bold</b> and MHC-I&lt;sup&gt;</span><span>low/neg</span><span>&lt;/sup&gt;.</span></p></div>
        <div><p><div><span>1. Section Heading</span></div></p></div>
        <div><p><li><b>First bullet</b></li></p></div>
        <ul><div><p><li>Nested bullet</li></p></div></ul>
      </ul></div></div>
      <div><span>Saved responses are view only</span></div></div>
    `;
    const formattedRes = await mod.importNote({
      collectionId: 10,
      notebookId: "nb-1",
      noteTitle: "Formatted Note",
      noteContent: messy,
      noteType: "saved-note",
      tags: [],
      timestamp: new Date().toISOString(),
      noteExternalId: "note-fmt-1",
    });
    assert.ok(formattedRes);
    const parent = items.get(formattedRes.zoteroItemId);
    const note = items.get(parent.getNotes()[0]);
    const html = note.fields.note || "";
    assert.ok(
      html.includes(
        "<p>Intro paragraph with <strong>bold</strong> and MHC-I<sup>low/neg</sup>.</p>",
      ),
      html,
    );
    assert.ok(html.includes("<h3>1. Section Heading</h3>"), html);
    assert.ok(/<ul>\s*<li><strong>First bullet<\/strong>/.test(html), html);
    assert.ok(html.includes("<li>Nested bullet</li>"), html);
    assert.ok(!/<p[^>]*>\s*<li/i.test(html), "no li wrapped in p");
    assert.ok(!/<!---->|Saved responses are view only/.test(html), "chrome removed");
    console.log("T10 ok — note HTML normalized (lists, wrappers, headings, chrome)");
  }

  // T11: re-importing a note updates one child note and trashes duplicates.
  {
    const first = await mod.importNote({
      collectionId: 10,
      notebookId: "nb-1",
      noteTitle: "Dedupe Note",
      noteContent: "<p>First version</p>",
      noteType: "saved-note",
      tags: [],
      timestamp: new Date().toISOString(),
      noteExternalId: "note-dedupe-1",
    });
    assert.ok(first);
    const parent = items.get(first.zoteroItemId);
    const originalNoteId = parent.getNotes()[0];
    // Simulate a duplicate child note + a duplicate parent left by old versions.
    const dupNote = new Zotero.Item("note");
    dupNote.parentID = parent.id;
    dupNote.setNote(
      `<div class="zotero-note znv1"><h1>Dedupe Note</h1><p><strong>Source:</strong> NotebookLM</p><p>old duplicate</p></div>`,
    );
    await dupNote.saveTx();
    const dupParent = new Zotero.Item("document");
    dupParent.setField("title", "Dedupe Note");
    dupParent.addTag("NotebookLM");
    dupParent.addTag("n2z-type:saved-note");
    dupParent.addToCollection(10);
    await dupParent.saveTx();
    const second = await mod.importNote({
      collectionId: 10,
      notebookId: "nb-1",
      noteTitle: "Dedupe Note",
      noteContent: "<p>Second version</p>",
      noteType: "saved-note",
      tags: [],
      timestamp: new Date().toISOString(),
      noteExternalId: "note-dedupe-1",
    });
    assert.strictEqual(second.zoteroItemId, parent.id);
    assert.ok(trashed.includes(dupNote.id), "duplicate child note trashed");
    assert.ok(trashed.includes(dupParent.id), "duplicate parent trashed");
    const kept = items.get(originalNoteId);
    assert.ok((kept.fields.note || "").includes("Second version"));
    console.log("T11 ok — note re-import updates in place and trashes duplicates");
  }

  console.log("\nAll pro plugin checks passed.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
