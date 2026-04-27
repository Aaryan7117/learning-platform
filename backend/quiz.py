"""
Quiz routes — question retrieval, submission, scoring, and DSL-driven
adaptive content recommendations.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user
from db import db
from dsl_engine import compile_rules, Interpreter
from models import QuizSubmit, QuizQuestionResponse, QuizResultResponse

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


@router.get("/{content_id}", response_model=list[QuizQuestionResponse])
async def get_questions(content_id: str, _user: dict = Depends(get_current_user)):
    """Get quiz questions for a content item (answers excluded)."""
    questions = await db.get_quiz_questions(content_id)
    return [QuizQuestionResponse(**{k: v for k, v in q.items() if k != "correct_answer"}) for q in questions]


@router.post("/submit", response_model=QuizResultResponse)
async def submit_quiz(body: QuizSubmit, user: dict = Depends(get_current_user)):
    """
    Submit quiz answers → score → run DSL engine → return recommendation.
    This is where Compiler Design meets the learning workflow.
    """
    questions = await db.get_quiz_questions(body.content_id)
    if not questions:
        raise HTTPException(status_code=404, detail="No quiz found for this content")

    # ── Score calculation ─────────────────────────────────────────────
    q_map = {q["id"]: q for q in questions}
    correct = 0
    total = len(questions)
    for ans in body.answers:
        q = q_map.get(ans.question_id)
        if q and q["correct_answer"].strip().lower() == ans.answer.strip().lower():
            correct += 1
    score = round((correct / total) * 100, 1) if total else 0

    # Determine topic from questions
    topic = questions[0].get("topic", "general") if questions else "general"

    # ── Persist result ────────────────────────────────────────────────
    result = await db.submit_quiz_result({
        "student_id": user["id"],
        "content_id": body.content_id,
        "score": score,
        "answers": [a.model_dump() for a in body.answers],
        "topic": topic,
    })

    # ── DSL Engine — adaptive recommendation ──────────────────────────
    # Fetch all active rules for this topic
    rules = await db.list_dsl_rules(topic=topic)
    recommendation = None

    if rules:
        # Collect student progress context
        progress = await db.get_progress(student_id=user["id"])
        total_time = sum(p.get("time_spent_sec", 0) for p in progress)
        completed_count = sum(1 for p in progress if p.get("completed"))
        total_content = len(await db.list_content())
        completion_pct = round(completed_count / total_content * 100, 1) if total_content else 0

        # Build context for DSL evaluation
        context = {
            "score": score,
            "topic": topic,
            "completion": completion_pct,
            "time_spent": total_time,
        }

        # Combine all rule texts into one program
        combined_rules = "\n".join(r["rule_text"] for r in rules)
        try:
            program = compile_rules(combined_rules)
            actions = Interpreter().evaluate(program, context)
            if actions:
                recommendation = {
                    "actions": actions,
                    "context": context,
                    "message": f"Based on your score of {score}% in '{topic}', "
                               f"we recommend: {actions[0]['action']}",
                }
        except Exception as e:
            recommendation = {"error": str(e), "context": context}

    # ── Log analytics event ───────────────────────────────────────────
    await db.log_event({
        "student_id": user["id"],
        "event_type": "quiz_submitted",
        "event_data": {"content_id": body.content_id, "score": score, "topic": topic},
    })

    return QuizResultResponse(
        id=result["id"],
        student_id=user["id"],
        content_id=body.content_id,
        score=score,
        topic=topic,
        submitted_at=result["submitted_at"],
        recommendation=recommendation,
    )


@router.get("/results/me", response_model=list[QuizResultResponse])
async def my_results(user: dict = Depends(get_current_user)):
    """Get all quiz results for the current student."""
    items = await db.get_quiz_results(student_id=user["id"])
    return [QuizResultResponse(**r) for r in items]
