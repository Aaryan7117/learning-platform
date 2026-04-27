"""
Pydantic schemas for request / response validation across every API domain.
"""

from __future__ import annotations
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  AUTH                                                                ║
# ╚══════════════════════════════════════════════════════════════════════╝

class UserRegister(BaseModel):
    email: str
    password: str = Field(min_length=6)
    full_name: str
    role: str = Field(pattern=r"^(teacher|student)$")


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  CONTENT                                                             ║
# ╚══════════════════════════════════════════════════════════════════════╝

class ContentCreate(BaseModel):
    title: str
    description: Optional[str] = None
    content_url: str
    content_type: str = Field(pattern=r"^(youtube|gdrive|link|document)$")
    topic: str
    difficulty: str = Field(pattern=r"^(beginner|intermediate|advanced)$")


class ContentResponse(BaseModel):
    id: str
    teacher_id: str
    title: str
    description: Optional[str] = None
    content_url: str
    content_type: str
    topic: str
    difficulty: str
    created_at: str


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  PROGRESS                                                            ║
# ╚══════════════════════════════════════════════════════════════════════╝

class ProgressUpdate(BaseModel):
    content_id: str
    progress_pct: float = Field(ge=0, le=100)
    time_spent_sec: int = Field(ge=0)
    completed: bool = False


class ProgressResponse(BaseModel):
    id: str
    student_id: str
    content_id: str
    progress_pct: float
    time_spent_sec: int
    completed: bool
    last_accessed: str


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  QUIZ                                                                ║
# ╚══════════════════════════════════════════════════════════════════════╝

class QuizAnswer(BaseModel):
    question_id: str
    answer: str


class QuizSubmit(BaseModel):
    content_id: str
    answers: List[QuizAnswer]


class QuizQuestionResponse(BaseModel):
    id: str
    content_id: str
    question: str
    options: List[str]
    topic: str


class QuizResultResponse(BaseModel):
    id: str
    student_id: str
    content_id: str
    score: float
    topic: str
    submitted_at: str
    recommendation: Optional[Dict[str, Any]] = None


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  DSL RULES                                                           ║
# ╚══════════════════════════════════════════════════════════════════════╝

class DSLRuleCreate(BaseModel):
    rule_text: str
    topic: Optional[str] = None


class DSLRuleResponse(BaseModel):
    id: str
    teacher_id: str
    rule_text: str
    topic: Optional[str] = None
    active: bool
    created_at: str


class DSLEvalRequest(BaseModel):
    """Context sent to the DSL engine for evaluation."""
    score: float = 0
    topic: str = ""
    completion: float = 0
    time_spent: int = 0


class DSLEvalResponse(BaseModel):
    matched_rules: List[str]
    actions: List[Dict[str, Any]]


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  ANALYTICS / EDA                                                      ║
# ╚══════════════════════════════════════════════════════════════════════╝

class AnalyticsEvent(BaseModel):
    event_type: str
    event_data: Dict[str, Any] = {}
    device_type: Optional[str] = None


# ╔══════════════════════════════════════════════════════════════════════╗
# ║  WEBSOCKET                                                           ║
# ╚══════════════════════════════════════════════════════════════════════╝

class WSMessage(BaseModel):
    event: str
    data: Dict[str, Any] = {}
