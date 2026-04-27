"""
Progress tracking routes — records and retrieves student content progress.
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends

from auth import get_current_user
from db import db
from models import ProgressUpdate, ProgressResponse

router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.post("/", response_model=ProgressResponse)
async def update_progress(body: ProgressUpdate, user: dict = Depends(get_current_user)):
    """Upsert student progress for a content item."""
    record = await db.upsert_progress(
        student_id=user["id"],
        content_id=body.content_id,
        data={
            "progress_pct": body.progress_pct,
            "time_spent_sec": body.time_spent_sec,
            "completed": body.completed,
        },
    )
    return ProgressResponse(**record)


@router.get("/", response_model=list[ProgressResponse])
async def get_my_progress(user: dict = Depends(get_current_user)):
    """Get all progress for the current student."""
    items = await db.get_progress(student_id=user["id"])
    return [ProgressResponse(**p) for p in items]


@router.get("/{student_id}", response_model=list[ProgressResponse])
async def get_student_progress(student_id: str, _user: dict = Depends(get_current_user)):
    """Get all progress for a specific student (teacher view)."""
    items = await db.get_progress(student_id=student_id)
    return [ProgressResponse(**p) for p in items]
