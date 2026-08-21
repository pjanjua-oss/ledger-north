import type { Entry, LearnedRule, Receipt, Settings } from '../domain/types'
import type { WishItem } from '../domain/wishlist'
import type { Person } from '../domain/health'
import {
  DEFAULT_FEEDBACK_EMAIL,
  DEFAULT_FEEDBACK_NAME,
  DEFAULT_FEEDBACK_SMS,
  DEFAULT_FEEDBACK_WHATSAPP,
} from '../domain/feedback'

/**
 * Everything lives in IndexedDB on this device. No server, no account, no
 * network - which is also why the export screens matter: they are the only way
 * data leaves the phone.
 */

const DB_NAME = 'petr'
const DB_VERSION = 3

const STORE_ENTRIES = 'entries'
const STORE_RECEIPTS = 'receipts'
const STORE_LEARNED = 'learned'
const STORE_META = 'meta'
const STORE_WISHES = 'wishes'
const STORE_PEOPLE = 'people'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        const store = db.createObjectStore(STORE_ENTRIES, { keyPath: 'id' })
        store.createIndex('date', 'date')
        store.createIndex('categoryId', 'categoryId')
      }
      if (!db.objectStoreNames.contains(STORE_RECEIPTS)) {
        db.createObjectStore(STORE_RECEIPTS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORE_LEARNED)) {
        db.createObjectStore(STORE_LEARNED, { keyPath: 'key' })
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META)
      }
      // Added in v2. Guarded like the rest so an existing database upgrades in
      // place rather than needing a wipe.
      if (!db.objectStoreNames.contains(STORE_WISHES)) {
        db.createObjectStore(STORE_WISHES, { keyPath: 'id' })
      }
      // Added in v3. Household health details - kept on the device like
      // everything else, and never sent anywhere.
      if (!db.objectStoreNames.contains(STORE_PEOPLE)) {
        db.createObjectStore(STORE_PEOPLE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Database upgrade blocked by another open tab'))
  })
  return dbPromise
}

function run<T>(
  store: string,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode)
        const request = work(tx.objectStore(store))
        request.onsuccess = () => resolve(request.result as T)
        request.onerror = () => reject(request.error)
        tx.onabort = () => reject(tx.error)
      }),
  )
}

export const entriesRepo = {
  all: () => run<Entry[]>(STORE_ENTRIES, 'readonly', (s) => s.getAll()),
  put: (entry: Entry) => run<IDBValidKey>(STORE_ENTRIES, 'readwrite', (s) => s.put(entry)),
  remove: (id: string) => run<undefined>(STORE_ENTRIES, 'readwrite', (s) => s.delete(id)),
  clear: () => run<undefined>(STORE_ENTRIES, 'readwrite', (s) => s.clear()),
}

export const receiptsRepo = {
  get: (id: string) => run<Receipt | undefined>(STORE_RECEIPTS, 'readonly', (s) => s.get(id)),
  put: (receipt: Receipt) => run<IDBValidKey>(STORE_RECEIPTS, 'readwrite', (s) => s.put(receipt)),
  remove: (id: string) => run<undefined>(STORE_RECEIPTS, 'readwrite', (s) => s.delete(id)),
  all: () => run<Receipt[]>(STORE_RECEIPTS, 'readonly', (s) => s.getAll()),
  clear: () => run<undefined>(STORE_RECEIPTS, 'readwrite', (s) => s.clear()),
}

export const learnedRepo = {
  all: () => run<LearnedRule[]>(STORE_LEARNED, 'readonly', (s) => s.getAll()),
  put: (rule: LearnedRule) => run<IDBValidKey>(STORE_LEARNED, 'readwrite', (s) => s.put(rule)),
  remove: (key: string) => run<undefined>(STORE_LEARNED, 'readwrite', (s) => s.delete(key)),
  clear: () => run<undefined>(STORE_LEARNED, 'readwrite', (s) => s.clear()),
}

export const wishesRepo = {
  all: () => run<WishItem[]>(STORE_WISHES, 'readonly', (s) => s.getAll()),
  put: (item: WishItem) => run<IDBValidKey>(STORE_WISHES, 'readwrite', (s) => s.put(item)),
  remove: (id: string) => run<undefined>(STORE_WISHES, 'readwrite', (s) => s.delete(id)),
  clear: () => run<undefined>(STORE_WISHES, 'readwrite', (s) => s.clear()),
}

export const peopleRepo = {
  all: () => run<Person[]>(STORE_PEOPLE, 'readonly', (s) => s.getAll()),
  put: (person: Person) => run<IDBValidKey>(STORE_PEOPLE, 'readwrite', (s) => s.put(person)),
  remove: (id: string) => run<undefined>(STORE_PEOPLE, 'readwrite', (s) => s.delete(id)),
  clear: () => run<undefined>(STORE_PEOPLE, 'readwrite', (s) => s.clear()),
}

export const DEFAULT_SETTINGS: Settings = {
  province: 'ON',
  gstRegistrant: true,
  taxEnteredAs: 'included',
  // CRA automobile allowance rates, 2025: 72c/km on the first 5,000 km, 66c
  // after. Editable in Settings so a new year is a one-field fix.
  mileageRatePerKm: 72,
  mileageRateTier2: 66,
  mileageTierThresholdKm: 5000,
  perDiemRate: 6900,
  preparerName: '',
  businessName: '',
  autoCategorize: true,
  favoriteCategories: ['meals', 'fuel', 'office', 'groceries', 'phone'],
  feedbackEmail: DEFAULT_FEEDBACK_EMAIL,
  feedbackWhatsapp: DEFAULT_FEEDBACK_WHATSAPP,
  feedbackSms: DEFAULT_FEEDBACK_SMS,
  feedbackName: DEFAULT_FEEDBACK_NAME,
}

export const settingsRepo = {
  async get(): Promise<Settings> {
    const stored = await run<Partial<Settings> | undefined>(STORE_META, 'readonly', (s) =>
      s.get('settings'),
    )
    return { ...DEFAULT_SETTINGS, ...(stored ?? {}) }
  },
  put: (settings: Settings) =>
    run<IDBValidKey>(STORE_META, 'readwrite', (s) => s.put(settings, 'settings')),
}
