const DB_NAME = "aether-db-v3";
const DB_VERSION = 1;
const STORE_WORKSPACES = "workspaces";
const STORE_CONVERSATIONS = "conversations";

export interface StoredWorkspace {
  id: string;
  folderName: string;
  files: Record<string, string>;
  updatedAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_WORKSPACES)) {
        db.createObjectStore(STORE_WORKSPACES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_CONVERSATIONS)) {
        db.createObjectStore(STORE_CONVERSATIONS, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

export async function saveWorkspaceToIdb(
  folderName: string,
  files: Record<string, string>
): Promise<boolean> {
  const payload: StoredWorkspace = {
    id: "active-workspace",
    folderName,
    files,
    updatedAt: new Date().toISOString(),
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_WORKSPACES, "readwrite");
      tx.objectStore(STORE_WORKSPACES).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    // Graceful fallback to localStorage for environments blocking IndexedDB
    try {
      window.localStorage.setItem(
        "aether:workspace:v1",
        JSON.stringify({ folderName, files })
      );
      return true;
    } catch {
      return false;
    }
  }
}

export async function loadWorkspaceFromIdb(): Promise<{
  folderName: string;
  files: Record<string, string>;
} | null> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredWorkspace | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_WORKSPACES, "readonly");
      const req = tx.objectStore(STORE_WORKSPACES).get("active-workspace");
      req.onsuccess = () => resolve(req.result as StoredWorkspace | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record && record.folderName && record.files) {
      return { folderName: record.folderName, files: record.files };
    }
  } catch {
    // Fallback below
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("aether:workspace:v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.folderName === "string" && parsed.files) {
      return { folderName: parsed.folderName, files: parsed.files };
    }
  } catch {
    return null;
  }
  return null;
}
