"""
Configuration — loads from .env, falls back to demo mode when Supabase
credentials are absent.
"""

import os
from dotenv import load_dotenv

load_dotenv()

# ── Supabase ──────────────────────────────────────────────────────────
SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")

# ── JWT ───────────────────────────────────────────────────────────────
JWT_SECRET: str = os.getenv("JWT_SECRET", "hackathon-adaptive-learning-2024-secret")
JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRY_HOURS: int = int(os.getenv("JWT_EXPIRY_HOURS", "24"))

# ── Runtime mode ──────────────────────────────────────────────────────
DEMO_MODE: bool = not bool(SUPABASE_URL)

# ── Server ────────────────────────────────────────────────────────────
HOST: str = os.getenv("HOST", "0.0.0.0")
PORT: int = int(os.getenv("PORT", "8000"))
