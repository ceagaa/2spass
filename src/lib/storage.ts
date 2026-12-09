import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { CachedVault, WindowsHelloConfig } from './types'

/**
 * Offline cache for the *encrypted* vault blob.
 *
 * The vault cache contains ciphertext, public salts and bookkeeping metadata.
 * Windows Hello data contains only a wrapped encryption key and credential metadata.
 * No plaintext vault key or entry is persisted.
 */

interface VaultDB extends DBSchema {
  vaults: {
    key: string
    value: CachedVault
  }
  windowsHello: {
    key: string
    value: WindowsHelloConfig
  }
}

let dbPromise: Promise<IDBPDatabase<VaultDB>> | null = null

function db() {
  if (!dbPromise) {
    dbPromise = openDB<VaultDB>('2spass-vault', 2, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('vaults')) {
          database.createObjectStore('vaults', { keyPath: 'userId' })
        }
        if (!database.objectStoreNames.contains('windowsHello')) {
          database.createObjectStore('windowsHello', { keyPath: 'userId' })
        }
      },
    })
  }
  return dbPromise
}

export async function cacheVault(cached: CachedVault): Promise<void> {
  const database = await db()
  await database.put('vaults', cached)
}

export async function getCachedVault(userId: string): Promise<CachedVault | undefined> {
  const database = await db()
  return database.get('vaults', userId)
}

export async function markPending(userId: string, pending: boolean): Promise<void> {
  const database = await db()
  const existing = await database.get('vaults', userId)
  if (existing) {
    existing.pending = pending
    await database.put('vaults', existing)
  }
}

export async function clearVaultCache(userId: string): Promise<void> {
  const database = await db()
  await database.delete('vaults', userId)
}

export async function saveWindowsHelloConfig(config: WindowsHelloConfig): Promise<void> {
  const database = await db()
  await database.put('windowsHello', config)
}

export async function getWindowsHelloConfig(
  userId: string,
): Promise<WindowsHelloConfig | undefined> {
  const database = await db()
  return database.get('windowsHello', userId)
}

export async function removeWindowsHelloConfig(userId: string): Promise<void> {
  const database = await db()
  await database.delete('windowsHello', userId)
}
