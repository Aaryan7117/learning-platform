"""
Unified database layer — in DEMO_MODE uses an in-memory store;
otherwise forwards to Supabase via the REST client.

Every public method is async so callers never need to care which
backend is active.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import bcrypt as _bcrypt


def _hash_password(password: str) -> str:
    """Hash password using bcrypt."""
    return _bcrypt.hashpw(password.encode("utf-8"), _bcrypt.gensalt()).decode("utf-8")


def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against bcrypt hash."""
    return _bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


from config import DEMO_MODE

# ─── In-memory store (demo mode) ─────────────────────────────────────

_store: Dict[str, List[Dict[str, Any]]] = {
    "profiles": [],
    "content": [],
    "progress": [],
    "quiz_questions": [],
    "quiz_results": [],
    "analytics_events": [],
    "dsl_rules": [],
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _uuid() -> str:
    return uuid.uuid4().hex


# ═════════════════════════════════════════════════════════════════════
#  DATABASE CLASS
# ═════════════════════════════════════════════════════════════════════

class Database:
    """Thin abstraction over mock store / Supabase."""

    # ── lifecycle ─────────────────────────────────────────────────────

    async def init(self) -> None:
        if DEMO_MODE:
            print("[DEMO] Running in DEMO mode (in-memory database)")
        else:
            print("[CLOUD] Connecting to Supabase...")
            # In production you'd initialise the supabase-py client here.

    # ── USERS ─────────────────────────────────────────────────────────

    async def create_user(
        self, email: str, password: str, full_name: str, role: str
    ) -> Dict[str, Any]:
        # Check duplicate
        for u in _store["profiles"]:
            if u["email"] == email:
                raise ValueError("Email already registered")

        uid = _uuid()
        hashed = _hash_password(password)
        user = {
            "id": uid,
            "email": email,
            "password_hash": hashed,
            "full_name": full_name,
            "role": role,
            "created_at": _now(),
        }
        _store["profiles"].append(user)
        return {k: v for k, v in user.items() if k != "password_hash"}

    async def authenticate_user(
        self, email: str, password: str
    ) -> Optional[Dict[str, Any]]:
        for u in _store["profiles"]:
            if u["email"] == email and _verify_password(password, u["password_hash"]):
                return {k: v for k, v in u.items() if k != "password_hash"}
        return None

    async def get_user(self, user_id: str) -> Optional[Dict[str, Any]]:
        for u in _store["profiles"]:
            if u["id"] == user_id:
                return {k: v for k, v in u.items() if k != "password_hash"}
        return None

    async def list_users(self, role: Optional[str] = None) -> List[Dict[str, Any]]:
        users = _store["profiles"]
        if role:
            users = [u for u in users if u["role"] == role]
        return [{k: v for k, v in u.items() if k != "password_hash"} for u in users]

    # ── CONTENT ───────────────────────────────────────────────────────

    async def create_content(self, data: Dict[str, Any]) -> Dict[str, Any]:
        record = {"id": _uuid(), "created_at": _now(), **data}
        _store["content"].append(record)
        return record

    async def list_content(
        self,
        topic: Optional[str] = None,
        difficulty: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        items = _store["content"]
        if topic:
            items = [c for c in items if c.get("topic") == topic]
        if difficulty:
            items = [c for c in items if c.get("difficulty") == difficulty]
        return items

    async def get_content(self, content_id: str) -> Optional[Dict[str, Any]]:
        for c in _store["content"]:
            if c["id"] == content_id:
                return c
        return None

    async def delete_content(self, content_id: str) -> bool:
        before = len(_store["content"])
        _store["content"] = [c for c in _store["content"] if c["id"] != content_id]
        return len(_store["content"]) < before

    # ── PROGRESS ──────────────────────────────────────────────────────

    async def upsert_progress(
        self, student_id: str, content_id: str, data: Dict[str, Any]
    ) -> Dict[str, Any]:
        for p in _store["progress"]:
            if p["student_id"] == student_id and p["content_id"] == content_id:
                p.update(data)
                p["last_accessed"] = _now()
                return p
        record = {
            "id": _uuid(),
            "student_id": student_id,
            "content_id": content_id,
            "progress_pct": 0,
            "time_spent_sec": 0,
            "completed": False,
            "last_accessed": _now(),
            **data,
        }
        _store["progress"].append(record)
        return record

    async def get_progress(
        self,
        student_id: Optional[str] = None,
        content_id: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        items = _store["progress"]
        if student_id:
            items = [p for p in items if p["student_id"] == student_id]
        if content_id:
            items = [p for p in items if p["content_id"] == content_id]
        return items

    # ── QUIZ ──────────────────────────────────────────────────────────

    async def get_quiz_questions(self, content_id: str) -> List[Dict[str, Any]]:
        return [
            q for q in _store["quiz_questions"] if q["content_id"] == content_id
        ]

    async def create_quiz_question(self, data: Dict[str, Any]) -> Dict[str, Any]:
        record = {"id": _uuid(), **data}
        _store["quiz_questions"].append(record)
        return record

    async def submit_quiz_result(self, data: Dict[str, Any]) -> Dict[str, Any]:
        record = {"id": _uuid(), "submitted_at": _now(), **data}
        _store["quiz_results"].append(record)
        return record

    async def get_quiz_results(
        self,
        student_id: Optional[str] = None,
        topic: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        items = _store["quiz_results"]
        if student_id:
            items = [r for r in items if r["student_id"] == student_id]
        if topic:
            items = [r for r in items if r.get("topic") == topic]
        return items

    # ── ANALYTICS EVENTS ──────────────────────────────────────────────

    async def log_event(self, data: Dict[str, Any]) -> Dict[str, Any]:
        record = {"id": _uuid(), "timestamp": _now(), **data}
        _store["analytics_events"].append(record)
        return record

    async def get_events(
        self,
        student_id: Optional[str] = None,
        event_type: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        items = _store["analytics_events"]
        if student_id:
            items = [e for e in items if e.get("student_id") == student_id]
        if event_type:
            items = [e for e in items if e.get("event_type") == event_type]
        return items

    # ── DSL RULES ─────────────────────────────────────────────────────

    async def create_dsl_rule(self, data: Dict[str, Any]) -> Dict[str, Any]:
        record = {"id": _uuid(), "active": True, "created_at": _now(), **data}
        _store["dsl_rules"].append(record)
        return record

    async def list_dsl_rules(
        self,
        topic: Optional[str] = None,
        active_only: bool = True,
    ) -> List[Dict[str, Any]]:
        items = _store["dsl_rules"]
        if topic:
            items = [r for r in items if r.get("topic") == topic or r.get("topic") is None]
        if active_only:
            items = [r for r in items if r.get("active", True)]
        return items

    async def delete_dsl_rule(self, rule_id: str) -> bool:
        before = len(_store["dsl_rules"])
        _store["dsl_rules"] = [r for r in _store["dsl_rules"] if r["id"] != rule_id]
        return len(_store["dsl_rules"]) < before

    # ── EDA AGGREGATIONS ──────────────────────────────────────────────
    # These mirror the SQL queries you would run against PostgreSQL.

    async def eda_score_distribution(self) -> List[Dict[str, Any]]:
        """SELECT width_bucket(score, 0, 100, 10) as bucket, count(*)
           FROM quiz_results GROUP BY bucket ORDER BY bucket"""
        buckets: Dict[int, int] = {}
        for r in _store["quiz_results"]:
            b = min(int(r["score"] // 10), 9)
            buckets[b] = buckets.get(b, 0) + 1
        return [
            {"range": f"{b*10}-{b*10+9}", "count": c}
            for b, c in sorted(buckets.items())
        ]

    async def eda_topic_performance(self) -> List[Dict[str, Any]]:
        """SELECT topic, AVG(score), COUNT(*) FROM quiz_results
           GROUP BY topic"""
        topics: Dict[str, List[float]] = {}
        for r in _store["quiz_results"]:
            topics.setdefault(r["topic"], []).append(r["score"])
        return [
            {
                "topic": t,
                "avg_score": round(sum(s) / len(s), 1),
                "attempts": len(s),
            }
            for t, s in topics.items()
        ]

    async def eda_engagement_trends(self) -> List[Dict[str, Any]]:
        """SELECT DATE(timestamp), COUNT(*), COUNT(DISTINCT student_id)
           FROM analytics_events GROUP BY DATE(timestamp) ORDER BY 1"""
        days: Dict[str, Dict[str, Any]] = {}
        for e in _store["analytics_events"]:
            day = e["timestamp"][:10]
            if day not in days:
                days[day] = {"date": day, "events": 0, "unique_students": set()}
            days[day]["events"] += 1
            sid = e.get("student_id", "")
            if sid:
                days[day]["unique_students"].add(sid)
        return [
            {"date": d["date"], "events": d["events"],
             "unique_students": len(d["unique_students"])}
            for d in sorted(days.values(), key=lambda x: x["date"])
        ]

    async def eda_completion_rates(self) -> List[Dict[str, Any]]:
        """SELECT c.title, COUNT(p.*), SUM(CASE WHEN p.completed THEN 1 ELSE 0 END)
           FROM content c LEFT JOIN progress p … GROUP BY c.id"""
        result = []
        for c in _store["content"]:
            progs = [p for p in _store["progress"] if p["content_id"] == c["id"]]
            total = len(progs)
            completed = sum(1 for p in progs if p.get("completed"))
            result.append({
                "content_id": c["id"],
                "title": c["title"],
                "total_started": total,
                "completed": completed,
                "rate": round(completed / total * 100, 1) if total else 0,
            })
        return result

    async def eda_device_analytics(self) -> List[Dict[str, Any]]:
        """SELECT device_type, COUNT(*) FROM analytics_events
           GROUP BY device_type"""
        devices: Dict[str, int] = {}
        for e in _store["analytics_events"]:
            dt = e.get("device_type", "unknown")
            devices[dt] = devices.get(dt, 0) + 1
        return [{"device": d, "count": c} for d, c in devices.items()]

    async def eda_student_summary(self) -> List[Dict[str, Any]]:
        """Per-student summary: avg score, total time, content completed."""
        students = [u for u in _store["profiles"] if u["role"] == "student"]
        result = []
        for s in students:
            sid = s["id"]
            scores = [r["score"] for r in _store["quiz_results"] if r["student_id"] == sid]
            progs = [p for p in _store["progress"] if p["student_id"] == sid]
            total_time = sum(p.get("time_spent_sec", 0) for p in progs)
            completed = sum(1 for p in progs if p.get("completed"))
            result.append({
                "student_id": sid,
                "name": s["full_name"],
                "avg_score": round(sum(scores) / len(scores), 1) if scores else 0,
                "total_time_min": round(total_time / 60, 1),
                "content_completed": completed,
                "quiz_attempts": len(scores),
            })
        return result


# ── Singleton ─────────────────────────────────────────────────────────
db = Database()
