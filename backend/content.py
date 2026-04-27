"""
Content management routes — teachers upload content links, students browse.
Demonstrates cloud computing integration via Supabase storage of metadata.
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user, require_role
from db import db
from models import ContentCreate, ContentResponse

router = APIRouter(prefix="/api/content", tags=["content"])


@router.post("/", response_model=ContentResponse)
async def create_content(body: ContentCreate, user: dict = Depends(require_role("teacher"))):
    """Teacher uploads content metadata (YouTube / GDrive / link)."""
    record = await db.create_content({
        "teacher_id": user["id"],
        "title": body.title,
        "description": body.description,
        "content_url": body.content_url,
        "content_type": body.content_type,
        "topic": body.topic,
        "difficulty": body.difficulty,
    })
    return ContentResponse(**record)


@router.get("/", response_model=list[ContentResponse])
async def list_content(
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    _user: dict = Depends(get_current_user),
):
    """List all content, optionally filtered by topic/difficulty."""
    items = await db.list_content(topic=topic, difficulty=difficulty)
    return [ContentResponse(**c) for c in items]


@router.get("/{content_id}", response_model=ContentResponse)
async def get_content(content_id: str, _user: dict = Depends(get_current_user)):
    """Get single content item."""
    item = await db.get_content(content_id)
    if not item:
        raise HTTPException(status_code=404, detail="Content not found")
    return ContentResponse(**item)


@router.delete("/{content_id}")
async def delete_content(content_id: str, user: dict = Depends(require_role("teacher"))):
    """Teacher deletes content."""
    ok = await db.delete_content(content_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"detail": "Deleted"}
