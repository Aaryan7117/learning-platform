"""
main.py — FastAPI application entry point.

Registers all routers, WebSocket endpoints, CORS middleware,
and seeds demo data on startup.
"""

from __future__ import annotations

import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware

from config import DEMO_MODE, HOST, PORT
from db import db
from websocket_manager import manager

# ── Routers ───────────────────────────────────────────────────────────
from auth import router as auth_router
from content import router as content_router
from progress import router as progress_router
from quiz import router as quiz_router
from eda import router as eda_router
from cache import router as cache_router
from dsl_routes import router as dsl_router


# ── Lifespan ──────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.init()
    if DEMO_MODE:
        from demo_data import seed
        await seed()
    yield


# ── App creation ──────────────────────────────────────────────────────

app = FastAPI(
    title="Adaptive Learning Platform",
    description="Real-time adaptive learning with DSL-driven workflows, "
                "EDA analytics, and secure cloud-backed content delivery.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Register REST routers ────────────────────────────────────────────

app.include_router(auth_router)
app.include_router(content_router)
app.include_router(progress_router)
app.include_router(quiz_router)
app.include_router(eda_router)
app.include_router(cache_router)
app.include_router(dsl_router)


# ── Health check ──────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {
        "service": "Adaptive Learning Platform API",
        "version": "1.0.0",
        "mode": "demo" if DEMO_MODE else "production",
        "docs": "/docs",
    }


@app.get("/api/health")
async def health():
    return {
        "status": "healthy",
        "demo_mode": DEMO_MODE,
        "active_students": manager.online_student_count,
        "active_teachers": manager.online_teacher_count,
    }


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  WEBSOCKET ENDPOINTS                                                ║
# ╚══════════════════════════════════════════════════════════════════════╝

@app.websocket("/ws/student/{student_id}")
async def ws_student(websocket: WebSocket, student_id: str):
    """
    Student WebSocket connection.

    Inbound events from student (JSON):
        {"event": "video_progress", "data": {"content_id": "...", "progress": 45}}
        {"event": "quiz_started",   "data": {"content_id": "..."}}
        {"event": "heartbeat",      "data": {}}

    Outbound events to student:
        {"event": "content_adapted", "data": {"recommendation": ...}}
        {"event": "notification",    "data": {"message": "..."}}
    """
    await manager.connect_student(student_id, websocket)
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
                event = msg.get("event", "unknown")
                data = msg.get("data", {})

                # Log analytics event
                await db.log_event({
                    "student_id": student_id,
                    "event_type": event,
                    "event_data": data,
                    "device_type": data.get("device_type", "unknown"),
                })

                # Relay to teachers
                await manager.relay_student_event(student_id, event, data)

            except json.JSONDecodeError:
                await websocket.send_json({"event": "error", "data": {"message": "Invalid JSON"}})

    except WebSocketDisconnect:
        manager.disconnect_student(student_id)
        await manager.broadcast_to_teachers({
            "event": "student_offline",
            "data": {"student_id": student_id, "active_count": manager.online_student_count},
        })


@app.websocket("/ws/teacher/{teacher_id}")
async def ws_teacher(websocket: WebSocket, teacher_id: str):
    """
    Teacher WebSocket connection.

    Receives real-time updates about student activity:
        {"event": "student_online",        "data": {...}}
        {"event": "student_video_progress","data": {...}}
        {"event": "student_quiz_submitted","data": {...}}
        {"event": "student_offline",       "data": {...}}
    """
    await manager.connect_teacher(teacher_id, websocket)
    try:
        while True:
            # Teachers mostly receive; but can send commands to students
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
                event = msg.get("event", "")
                data = msg.get("data", {})

                if event == "send_to_student":
                    target_id = data.get("student_id")
                    if target_id:
                        await manager.send_to_student(target_id, {
                            "event": "teacher_message",
                            "data": data.get("message", {}),
                        })
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        manager.disconnect_teacher(teacher_id)


# ── Users listing (for teacher dashboard) ─────────────────────────────

@app.get("/api/users")
async def list_users(role: str = None):
    users = await db.list_users(role=role)
    return users


# ── Run ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=HOST, port=int(PORT), reload=True)
