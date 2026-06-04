import Dexie, { type EntityTable } from "dexie";

// ─── Tipos de operaciones pendientes ──────────────────────

export interface PendingOperation {
  id?: number;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  data?: unknown;
  headers?: Record<string, string>;
  createdAt: string;
  retries: number;
  maxRetries: number;
}

export interface CachedData {
  key: string;
  data: unknown;
  updatedAt: string;
  ttl: number; // seconds
}

// ─── Base de datos offline ────────────────────────────────

class VendoManagerDB extends Dexie {
  pendingOps!: EntityTable<PendingOperation, "id">;
  cache!: EntityTable<CachedData, "key">;

  constructor() {
    super("VendoManagerDB");
    this.version(1).stores({
      pendingOps: "++id, method, url, createdAt",
      cache: "&key, updatedAt",
    });
  }
}

export const db = new VendoManagerDB();

// ─── Sync Queue ───────────────────────────────────────────

export async function queueOperation(op: Omit<PendingOperation, "id" | "createdAt" | "retries">) {
  const id = await db.pendingOps.add({
    ...op,
    createdAt: new Date().toISOString(),
    retries: 0,
  });
  // Trigger service worker sync if available
  if ("serviceWorker" in navigator && "sync" in navigator) {
    try {
      await (navigator as any).serviceWorker.ready;
      await (navigator as any).sync.register("sync-pending-ops");
    } catch {
      // Background Sync not supported, will try on next online event
    }
  }
  return id;
}

export async function getPendingOps() {
  return db.pendingOps.orderBy("createdAt").toArray();
}

export async function getPendingCount() {
  return db.pendingOps.count();
}

export async function removeProcessedOp(id: number) {
  await db.pendingOps.delete(id);
}

export async function clearProcessedOps(ids: number[]) {
  await db.pendingOps.bulkDelete(ids);
}

export async function retryOperation(op: PendingOperation): Promise<boolean> {
  if (op.retries >= (op.maxRetries || 5)) {
    await db.pendingOps.delete(op.id!);
    return false;
  }

  try {
    const response = await fetch(op.url, {
      method: op.method,
      headers: {
        "Content-Type": "application/json",
        ...op.headers,
      },
      body: op.data ? JSON.stringify(op.data) : undefined,
    });

    if ((response.status >= 200 && response.status < 300) || response.status === 409) {
      await db.pendingOps.delete(op.id!);
      return true;
    }
    // Increment retry count
    await db.pendingOps.update(op.id!, {
      retries: op.retries + 1,
    });
    return false;
  } catch {
    await db.pendingOps.update(op.id!, {
      retries: op.retries + 1,
    });
    return false;
  }
}

export async function syncAllPendingOps(): Promise<{
  synced: number;
  failed: number;
}> {
  const ops = await getPendingOps();
  let synced = 0;
  let failed = 0;

  for (const op of ops) {
    const success = await retryOperation(op);
    if (success) {
      synced++;
    } else {
      failed++;
    }
  }

  return { synced, failed };
}

// ─── Cache helpers ────────────────────────────────────────

export async function cacheData(key: string, data: unknown, ttlSeconds = 300) {
  await db.cache.put({
    key,
    data,
    updatedAt: new Date().toISOString(),
    ttl: ttlSeconds,
  });
}

export async function getCachedData<T>(key: string): Promise<T | null> {
  const entry = await db.cache.get(key);
  if (!entry) return null;

  const age = (Date.now() - new Date(entry.updatedAt).getTime()) / 1000;
  if (age > entry.ttl) {
    await db.cache.delete(key);
    return null;
  }
  return entry.data as T;
}

export async function invalidateCache(pattern?: string) {
  if (pattern) {
    const keys = await db.cache
      .filter((entry) => entry.key.startsWith(pattern))
      .primaryKeys();
    await db.cache.bulkDelete(keys);
  } else {
    await db.cache.clear();
  }
}

// ─── Limpieza de operaciones antiguas (> 7 días) ─────────

export async function cleanOldOperations() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const old = await db.pendingOps
    .filter((op) => op.createdAt < sevenDaysAgo)
    .toArray();
  await db.pendingOps.bulkDelete(old.map((o) => o.id!));
}
