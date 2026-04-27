"""
EDA (Exploratory Data Analysis) routes — returns aggregated analytics
computed over Supabase / in-memory data.

Each endpoint corresponds to a meaningful SQL-equivalent query and returns
data shaped for direct Chart.js consumption on the frontend.

SQL equivalents are documented in docstrings for academic reference.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from auth import get_current_user, require_role
from db import db

router = APIRouter(prefix="/api/eda", tags=["eda"])


@router.get("/score-distribution")
async def score_distribution(_user: dict = Depends(get_current_user)):
    """
    SQL equivalent:
        SELECT width_bucket(score, 0, 100, 10) AS bucket,
               COUNT(*) AS count
        FROM quiz_results
        GROUP BY bucket
        ORDER BY bucket;

    Returns histogram data of score distribution across all quizzes.
    Insight: Identifies whether scores cluster (normal distribution)
             or are bimodal (gap between struggling and excelling students).
    """
    data = await db.eda_score_distribution()
    return {
        "chart_type": "bar",
        "title": "Score Distribution",
        "description": "Distribution of quiz scores across 10-point buckets. "
                       "A left-skew suggests content may be too difficult; "
                       "right-skew indicates students are mastering material well.",
        "data": data,
    }


@router.get("/topic-performance")
async def topic_performance(_user: dict = Depends(get_current_user)):
    """
    SQL equivalent:
        SELECT topic,
               ROUND(AVG(score), 1) AS avg_score,
               COUNT(*) AS attempts
        FROM quiz_results
        GROUP BY topic
        ORDER BY avg_score;

    Returns average score and attempt count per topic.
    Insight: Highlights which topics students struggle with most,
             enabling targeted intervention.
    """
    data = await db.eda_topic_performance()
    return {
        "chart_type": "radar",
        "title": "Topic-wise Performance",
        "description": "Average scores per topic. Topics with low averages "
                       "need additional resources or revised teaching approach.",
        "data": data,
    }


@router.get("/engagement-trends")
async def engagement_trends(_user: dict = Depends(get_current_user)):
    """
    SQL equivalent:
        SELECT DATE(timestamp) AS day,
               COUNT(*) AS total_events,
               COUNT(DISTINCT student_id) AS unique_students
        FROM analytics_events
        GROUP BY day
        ORDER BY day;

    Returns daily engagement metrics.
    Insight: Tracks platform adoption over time. Dips may correlate
             with weekends, holidays, or content difficulty spikes.
    """
    data = await db.eda_engagement_trends()
    return {
        "chart_type": "line",
        "title": "Engagement Trends",
        "description": "Daily platform activity. Rising unique students "
                       "indicates growing adoption; declining events may "
                       "signal content fatigue.",
        "data": data,
    }


@router.get("/completion-rates")
async def completion_rates(_user: dict = Depends(get_current_user)):
    """
    SQL equivalent:
        SELECT c.title,
               COUNT(p.id) AS total_started,
               SUM(CASE WHEN p.completed THEN 1 ELSE 0 END) AS completed,
               ROUND(SUM(CASE WHEN p.completed THEN 1 ELSE 0 END)::DECIMAL
                     / NULLIF(COUNT(p.id), 0) * 100, 1) AS rate
        FROM content c
        LEFT JOIN progress p ON p.content_id = c.id
        GROUP BY c.id, c.title;

    Returns per-content completion percentages.
    Insight: Low completion on specific content suggests it may need to
             be shortened, restructured, or supplemented with easier material.
    """
    data = await db.eda_completion_rates()
    return {
        "chart_type": "horizontal_bar",
        "title": "Content Completion Rates",
        "description": "Percentage of students who completed each content item. "
                       "Items below 50% warrant review.",
        "data": data,
    }


@router.get("/device-analytics")
async def device_analytics(_user: dict = Depends(get_current_user)):
    """
    SQL equivalent:
        SELECT device_type, COUNT(*) AS count
        FROM analytics_events
        WHERE device_type IS NOT NULL
        GROUP BY device_type;

    IoT simulation: tracks which devices students use to access content.
    Insight: If mobile dominates, content should be optimized for
             smaller screens and bandwidth-constrained environments.
    """
    data = await db.eda_device_analytics()
    return {
        "chart_type": "doughnut",
        "title": "Device Usage (IoT Simulation)",
        "description": "Breakdown of access by device type. Informs "
                       "responsive design priorities and content format choices.",
        "data": data,
    }


@router.get("/student-summary")
async def student_summary(_user: dict = Depends(require_role("teacher"))):
    """
    SQL equivalent:
        SELECT u.full_name,
               ROUND(AVG(qr.score), 1) AS avg_score,
               ROUND(SUM(p.time_spent_sec) / 60.0, 1) AS total_time_min,
               SUM(CASE WHEN p.completed THEN 1 ELSE 0 END) AS completed,
               COUNT(qr.id) AS quiz_attempts
        FROM profiles u
        LEFT JOIN quiz_results qr ON qr.student_id = u.id
        LEFT JOIN progress p ON p.student_id = u.id
        WHERE u.role = 'student'
        GROUP BY u.id, u.full_name;

    Returns per-student learning summary.
    Insight: Enables teacher to identify at-risk students (low scores,
             low time investment) and high performers.
    """
    data = await db.eda_student_summary()
    return {
        "chart_type": "table",
        "title": "Student Learning Summary",
        "description": "Per-student aggregated metrics. Students with low "
                       "avg scores and high time spent may need different "
                       "learning approaches.",
        "data": data,
    }
