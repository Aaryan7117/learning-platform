"""
WebSocket connection manager — handles bidirectional real-time
communication between students and teachers.

Architecture:
  student connects → /ws/student/{student_id}
  teacher connects → /ws/teacher/{teacher_id}

  Student events (video_progress, quiz_submitted, etc.) are:
    1. Stored in analytics_events via db
    2. Broadcast to ALL connected teachers

  Server-originated events (content_adapted, notification) are pushed
  to the target student's WebSocket.
"""

from __future__ import annotations

import json
from typing import Dict, Set
from fastapi import WebSocket


class ConnectionManager:
    """Manages active WebSocket connections for students and teachers."""

    def __init__(self) -> None:
        # student_id  →  WebSocket
        self.student_connections: Dict[str, WebSocket] = {}
        # teacher_id  →  WebSocket
        self.teacher_connections: Dict[str, WebSocket] = {}
        # Track which students are currently "active" with metadata
        self.active_students: Dict[str, dict] = {}

    # ── connect / disconnect ──────────────────────────────────────────

    async def connect_student(self, student_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self.student_connections[student_id] = ws
        self.active_students[student_id] = {"status": "online"}
        # Notify all teachers
        await self.broadcast_to_teachers({
            "event": "student_online",
            "data": {"student_id": student_id, "active_count": len(self.student_connections)},
        })

    async def connect_teacher(self, teacher_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self.teacher_connections[teacher_id] = ws
        # Send current snapshot of active students
        await ws.send_json({
            "event": "active_students_snapshot",
            "data": {
                "students": self.active_students,
                "count": len(self.student_connections),
            },
        })

    def disconnect_student(self, student_id: str) -> None:
        self.student_connections.pop(student_id, None)
        self.active_students.pop(student_id, None)

    def disconnect_teacher(self, teacher_id: str) -> None:
        self.teacher_connections.pop(teacher_id, None)

    # ── broadcasting ──────────────────────────────────────────────────

    async def broadcast_to_teachers(self, message: dict) -> None:
        """Send a message to every connected teacher."""
        dead: list[str] = []
        for tid, ws in self.teacher_connections.items():
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(tid)
        for tid in dead:
            self.disconnect_teacher(tid)

    async def send_to_student(self, student_id: str, message: dict) -> None:
        """Send a targeted message to a specific student."""
        ws = self.student_connections.get(student_id)
        if ws:
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect_student(student_id)

    # ── student activity relay ────────────────────────────────────────

    async def relay_student_event(
        self, student_id: str, event: str, data: dict
    ) -> None:
        """
        Process an inbound student event:
        1. Update active-students metadata
        2. Forward to all teachers
        """
        self.active_students[student_id] = {
            "status": "active",
            "last_event": event,
            **data,
        }
        await self.broadcast_to_teachers({
            "event": f"student_{event}",
            "data": {"student_id": student_id, **data},
        })

    # ── stats ─────────────────────────────────────────────────────────

    @property
    def online_student_count(self) -> int:
        return len(self.student_connections)

    @property
    def online_teacher_count(self) -> int:
        return len(self.teacher_connections)

    def get_active_students_info(self) -> dict:
        return {
            "count": self.online_student_count,
            "students": self.active_students,
        }


# ── Singleton ─────────────────────────────────────────────────────────
manager = ConnectionManager()
