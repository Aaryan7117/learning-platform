/**
 * Edge Cache Simulator — LocalStorage-based caching for content metadata.
 * Demonstrates CDN edge caching concepts on the client side.
 */

const CACHE_PREFIX = 'alp_cache_'
const DEFAULT_TTL = 120_000 // 2 minutes in ms

export const edgeCache = {
  get(key) {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key)
      if (!raw) return null
      const entry = JSON.parse(raw)
      if (Date.now() > entry.expiresAt) {
        localStorage.removeItem(CACHE_PREFIX + key)
        return null
      }
      return { data: entry.data, source: 'local_cache', age: Date.now() - entry.cachedAt }
    } catch {
      return null
    }
  },

  set(key, data, ttl = DEFAULT_TTL) {
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({
        data,
        cachedAt: Date.now(),
        expiresAt: Date.now() + ttl,
      }))
    } catch { /* quota exceeded — ignore */ }
  },

  remove(key) {
    localStorage.removeItem(CACHE_PREFIX + key)
  },

  clear() {
    Object.keys(localStorage)
      .filter(k => k.startsWith(CACHE_PREFIX))
      .forEach(k => localStorage.removeItem(k))
  },

  stats() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIX))
    return { cachedItems: keys.length }
  },
}
