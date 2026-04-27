"""
DSL management routes — CRUD for adaptive learning rules
and a test/evaluate endpoint.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from auth import get_current_user, require_role
from db import db
from dsl_engine import compile_rules, Interpreter, tokenize_rules, LexerError, ParseError
from models import DSLRuleCreate, DSLRuleResponse, DSLEvalRequest, DSLEvalResponse

router = APIRouter(prefix="/api/dsl", tags=["dsl"])


@router.post("/rules", response_model=DSLRuleResponse)
async def create_rule(body: DSLRuleCreate, user: dict = Depends(require_role("teacher"))):
    """Create a new DSL rule (teacher only). Validates syntax first."""
    # Validate syntax before saving
    try:
        compile_rules(body.rule_text)
    except (LexerError, ParseError) as e:
        raise HTTPException(status_code=400, detail=f"DSL syntax error: {e}")

    record = await db.create_dsl_rule({
        "teacher_id": user["id"],
        "rule_text": body.rule_text,
        "topic": body.topic,
    })
    return DSLRuleResponse(**record)


@router.get("/rules", response_model=list[DSLRuleResponse])
async def list_rules(topic: str = None, _user: dict = Depends(get_current_user)):
    """List all active DSL rules, optionally filtered by topic."""
    items = await db.list_dsl_rules(topic=topic)
    return [DSLRuleResponse(**r) for r in items]


@router.delete("/rules/{rule_id}")
async def delete_rule(rule_id: str, _user: dict = Depends(require_role("teacher"))):
    """Delete a DSL rule."""
    ok = await db.delete_dsl_rule(rule_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Rule not found")
    return {"detail": "Deleted"}


@router.post("/evaluate", response_model=DSLEvalResponse)
async def evaluate_dsl(body: DSLEvalRequest, _user: dict = Depends(get_current_user)):
    """
    Evaluate all active DSL rules against the provided context.
    Demonstrates the full compiler pipeline:
      source → Lexer → Tokens → Parser → AST → Interpreter → Actions
    """
    rules = await db.list_dsl_rules(topic=body.topic or None)
    if not rules:
        return DSLEvalResponse(matched_rules=[], actions=[])

    combined = "\n".join(r["rule_text"] for r in rules)
    context = {
        "score": body.score,
        "topic": body.topic,
        "completion": body.completion,
        "time_spent": body.time_spent,
    }

    try:
        program = compile_rules(combined)
        actions = Interpreter().evaluate(program, context)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"DSL evaluation error: {e}")

    return DSLEvalResponse(
        matched_rules=[a["matched_rule"] for a in actions],
        actions=actions,
    )


@router.post("/tokenize")
async def tokenize(body: DSLRuleCreate):
    """
    Return the token stream for a DSL rule (useful for syntax
    highlighting and educational demonstration of lexical analysis).
    """
    try:
        tokens = tokenize_rules(body.rule_text)
        return {"tokens": tokens}
    except LexerError as e:
        raise HTTPException(status_code=400, detail=str(e))
