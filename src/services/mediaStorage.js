const DATABASE_NAME = 'course-builder-media'
const STORE_NAME = 'uploads'
const DATABASE_VERSION = 1

function openDatabase() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('Browser storage is not available'))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Unable to open browser media storage'))
  })
}

function createMediaId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function saveCourseMedia(file) {
  const db = await openDatabase()
  const id = createMediaId()

  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put({
        id,
        blob: file,
        name: file.name,
        type: file.type,
        size: file.size,
      })
      transaction.oncomplete = resolve
      transaction.onerror = () => reject(transaction.error || new Error('Unable to save media in browser storage'))
      transaction.onabort = () => reject(transaction.error || new Error('Media storage transaction was aborted'))
    })
    return id
  } finally {
    db.close()
  }
}

export async function getCourseMedia(id) {
  const db = await openDatabase()

  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id)
      request.onsuccess = () => resolve(request.result?.blob || null)
      request.onerror = () => reject(request.error || new Error('Unable to read media from browser storage'))
    })
  } finally {
    db.close()
  }
}
