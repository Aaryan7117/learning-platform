"""
Edge Cache Simulator — demonstrates caching concepts for performance.

Simulates a server-side cache (like a CDN edge node) using an in-memory
dict with TTL. Provides endpoints to compare cached vs uncached responses
and measure latency improvement.
"""

from __future__ import annotations

import time
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends

from auth import get_current_user
from db import db

router = APIRouter(prefix="/api/cache", tags=["cache"])


# ── In-memory cache with TTL ─────────────────────────────────────────

class EdgeCache:
    """
    Simulates edge caching behaviour.

    Real-world analogy: CDN edge node that caches frequently accessed
    content metadata to reduce database round-trips and latency.
    """

    def __init__(self, default_ttl: int = 60) -> None:
        self._store: Dict[str, Dict[str, Any]] = {}
        self._default_ttl = default_ttl
        self.hits = 0
        self.misses = 0

    def get(self, key: str) -> Optional[Any]:
        entry = self._store.get(key)
        if entry and entry["expires_at"] > time.time():
            self.hits += 1
            return entry["value"]
        if entry:
            del self._store[key]  # expired
        self.misses += 1
        return None

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        self._store[key] = {
            "value": value,
            "expires_at": time.time() + (ttl or self._default_ttl),
            "cached_at": time.time(),
        }

    def invalidate(self, key: str) -> None:
        self._store.pop(key, None)

    def clear(self) -> None:
        self._store.clear()
        self.hits = 0
        self.misses = 0

    @property
    def stats(self) -> dict:
        total = self.hits + self.misses
        return {
            "hits": self.hits,
            "misses": self.misses,
            "hit_rate": round(self.hits / total * 100, 1) if total else 0,
            "cached_keys": len(self._store),
        }


cache = EdgeCache(default_ttl=120)


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  ROUTES                                                              ║
# ╚══════════════════════════════════════════════════════════════════════╝

@router.get("/content/{content_id}")
async def get_cached_content(content_id: str, _user: dict = Depends(get_current_user)):
    """
    Fetch content with edge caching.

    First request: cache MISS → fetch from DB → cache → return
    Subsequent requests: cache HIT → return instantly

    Response includes timing info to demonstrate latency improvement.
    """
    start = time.time()

    # Try cache first
    cached = cache.get(f"content:{content_id}")
    if cached:
        elapsed = (time.time() - start) * 1000
        return {
            "source": "cache",
            "latency_ms": round(elapsed, 2),
            "content": cached,
            "explanation": "Cache HIT — content served from edge cache, "
                           "no database query needed. Simulates CDN behaviour.",
        }

    # Cache miss → fetch from DB (simulate network latency)
    import asyncio
    await asyncio.sleep(0.05)  # simulate 50ms DB latency
    content = await db.get_content(content_id)

    if content:
        cache.set(f"content:{content_id}", content)

    elapsed = (time.time() - start) * 1000
    return {
        "source": "database",
        "latency_ms": round(elapsed, 2),
        "content": content,
        "explanation": "Cache MISS — content fetched from database and cached "
                       "for subsequent requests. Next fetch will be ~50× faster.",
    }


@router.get("/stats")
async def cache_stats(_user: dict = Depends(get_current_user)):
    """Return cache performance statistics."""
    return {
        **cache.stats,
        "explanation": {
            "hit_rate": "Percentage of requests served from cache vs database.",
            "concept": "Edge caching reduces latency by storing frequently "
                       "accessed data closer to the user. In production, this "
                       "would be a CDN like Cloudflare or AWS CloudFront.",
        },
    }


@router.post("/clear")
async def clear_cache(_user: dict = Depends(get_current_user)):
    """Clear the entire cache (for demonstration)."""
    cache.clear()
    return {"detail": "Cache cleared", "stats": cache.stats}
