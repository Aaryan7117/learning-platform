"""
Authentication routes — JWT-based auth with role-based access control.

Security implementation:
  - Passwords hashed with bcrypt (passlib)
  - JWTs signed with HS256 (python-jose)
  - Role encoded in token payload for RBAC
  - Token expiry configurable via JWT_EXPIRY_HOURS
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from jose import JWTError, jwt

from config import JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRY_HOURS
from db import db
from models import UserRegister, UserLogin, TokenResponse, UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  JWT HELPERS                                                         ║
# ╚══════════════════════════════════════════════════════════════════════╝

def create_access_token(user_id: str, role: str) -> str:
    """Create a signed JWT containing user id and role."""
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRY_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT. Raises on failure."""
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {e}",
        )


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  DEPENDENCY — Current User Extraction                               ║
# ╚══════════════════════════════════════════════════════════════════════╝

async def get_current_user(request: Request) -> dict:
    """Extract the current user from the Authorization header."""
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth_header.split(" ", 1)[1]
    payload = decode_access_token(token)

    user = await db.get_user(payload["sub"])
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def require_role(role: str):
    """Dependency factory — ensures the current user has the required role."""
    async def _check(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] != role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires '{role}' role",
            )
        return user
    return _check


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  ROUTES                                                              ║
# ╚══════════════════════════════════════════════════════════════════════╝

@router.post("/register", response_model=TokenResponse)
async def register(body: UserRegister):
    """Register a new user (teacher or student)."""
    try:
        user = await db.create_user(
            email=body.email,
            password=body.password,
            full_name=body.full_name,
            role=body.role,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    token = create_access_token(user["id"], user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(**user),
    )


@router.post("/login", response_model=TokenResponse)
async def login(body: UserLogin):
    """Authenticate and return a JWT."""
    user = await db.authenticate_user(body.email, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user["id"], user["role"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(**user),
    )


@router.get("/me", response_model=UserResponse)
async def me(user: dict = Depends(get_current_user)):
    """Return the current authenticated user."""
    return UserResponse(**user)
