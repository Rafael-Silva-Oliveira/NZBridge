/**
 * Persistent storage for collection-to-notebook mappings.
 * Stored as JSON in Zotero preferences.
 */

export interface CollectionMapping {
  collectionId: number;
  collectionName: string;
  libraryId?: number;
  libraryName?: string;
  notebookId: string;
  notebookUrl: string;
  lastSyncForward: string | null;
  lastSyncBackward: string | null;
  // Per-item upload record, keyed by Zotero itemKey. Historically a bare
  // timestamp string; newer syncs store an object with the captured NotebookLM
  // source identity ({ at, name, label, url, faviconDomain }) for removal
  // detection. Stored as JSON, so the union round-trips faithfully.
  syncedItemHashes: Record<string, string | Record<string, unknown>>;
  importedNoteIds: string[];
  // Pro: artifacts exported from NotebookLM Studio (audio, video, slides, …).
  // Optional because mappings created by older plugin versions lack them.
  importedArtifactIds?: string[];
  // Pro: provenance for imported artifacts (artifactId -> source references).
  artifactSourceRefs?: Record<
    string,
    {
      notebookId?: string;
      notebookName?: string;
      refs: Array<{
        name: string;
        url?: string;
        zoteroItemId?: number;
        zoteroItemKey?: string;
      }>;
    }
  >;
}

const PREF_KEY = "mappings";

function readMappings(): CollectionMapping[] {
  try {
    const json = Zotero.Prefs.get(
      `${addon.data.config.prefsPrefix}.${PREF_KEY}`,
      true,
    ) as string;
    return JSON.parse(json || "[]");
  } catch {
    return [];
  }
}

function writeMappings(mappings: CollectionMapping[]): void {
  Zotero.Prefs.set(
    `${addon.data.config.prefsPrefix}.${PREF_KEY}`,
    JSON.stringify(mappings),
    true,
  );
}

function normalizeMapping(m: CollectionMapping): CollectionMapping {
  if (!Array.isArray(m.importedNoteIds)) m.importedNoteIds = [];
  if (!Array.isArray(m.importedArtifactIds)) m.importedArtifactIds = [];
  if (!m.artifactSourceRefs || typeof m.artifactSourceRefs !== "object") {
    m.artifactSourceRefs = {};
  }
  if (!m.syncedItemHashes || typeof m.syncedItemHashes !== "object") {
    m.syncedItemHashes = {};
  }
  return m;
}

export function getMappings(): CollectionMapping[] {
  return readMappings().map(normalizeMapping);
}

export function getMapping(
  collectionId: number,
): CollectionMapping | null {
  const m = readMappings().find((m) => m.collectionId === collectionId);
  return m ? normalizeMapping(m) : null;
}

export function setMapping(mapping: CollectionMapping): void {
  const mappings = readMappings();
  const idx = mappings.findIndex(
    (m) => m.collectionId === mapping.collectionId,
  );
  if (idx >= 0) {
    mappings[idx] = mapping;
  } else {
    mappings.push(mapping);
  }
  writeMappings(mappings);
}

export function removeMapping(collectionId: number): void {
  const mappings = readMappings().filter(
    (m) => m.collectionId !== collectionId,
  );
  writeMappings(mappings);
}

export function updateSyncTimestamp(
  collectionId: number,
  direction: "forward" | "backward",
): void {
  const mappings = readMappings();
  const mapping = mappings.find((m) => m.collectionId === collectionId);
  if (mapping) {
    const now = new Date().toISOString();
    if (direction === "forward") {
      mapping.lastSyncForward = now;
    } else {
      mapping.lastSyncBackward = now;
    }
    writeMappings(mappings);
  }
}

export function addSyncedItemHash(
  collectionId: number,
  itemKey: string,
  hash: string | Record<string, unknown>,
): void {
  const mappings = readMappings();
  const mapping = mappings.find((m) => m.collectionId === collectionId);
  if (mapping) {
    mapping.syncedItemHashes[itemKey] = hash;
    writeMappings(mappings);
  }
}

export function addImportedNoteId(
  collectionId: number,
  noteId: string,
): void {
  const mappings = readMappings();
  const mapping = mappings.find((m) => m.collectionId === collectionId);
  if (mapping && !mapping.importedNoteIds.includes(noteId)) {
    mapping.importedNoteIds.push(noteId);
    writeMappings(mappings);
  }
}

export function addImportedArtifactId(
  collectionId: number,
  artifactId: string,
): void {
  const mappings = readMappings();
  const mapping = mappings.find((m) => m.collectionId === collectionId);
  if (!mapping) return;
  if (!Array.isArray(mapping.importedArtifactIds)) {
    mapping.importedArtifactIds = [];
  }
  if (!mapping.importedArtifactIds.includes(artifactId)) {
    mapping.importedArtifactIds.push(artifactId);
    writeMappings(mappings);
  }
}

export function setArtifactSourceRefs(
  collectionId: number,
  artifactId: string,
  data: NonNullable<CollectionMapping["artifactSourceRefs"]>[string],
): void {
  const mappings = readMappings();
  const mapping = mappings.find((m) => m.collectionId === collectionId);
  if (!mapping) return;
  if (!mapping.artifactSourceRefs || typeof mapping.artifactSourceRefs !== "object") {
    mapping.artifactSourceRefs = {};
  }
  mapping.artifactSourceRefs[artifactId] = data;
  writeMappings(mappings);
}
