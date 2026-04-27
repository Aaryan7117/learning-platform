# EDA Queries & Insights

## Overview
All EDA computations are performed on the `quiz_results`, `progress`, `analytics_events`, and `profiles` tables. In demo mode, these run against an in-memory store using Python equivalents of SQL queries. In production, they execute directly on Supabase PostgreSQL.

---

## 1. Score Distribution

### SQL Query
```sql
SELECT width_bucket(score, 0, 100, 10) AS bucket,
       COUNT(*) AS count
FROM quiz_results
GROUP BY bucket
ORDER BY bucket;
```

### Visualization
Bar chart showing number of students in each 10-point score range (0-9, 10-19, ..., 90-99).

### Insight
- A **normal distribution** centered around 60-70% indicates well-calibrated content difficulty.
- **Left-skewed** distribution (many low scores) suggests content is too difficult or assessments are unclear.
- **Right-skewed** distribution (many high scores) indicates students are mastering material — advance to harder topics.
- **Bimodal** distribution reveals two distinct student groups — may need differentiated instruction.

---

## 2. Topic-wise Performance

### SQL Query
```sql
SELECT topic,
       ROUND(AVG(score), 1) AS avg_score,
       COUNT(*) AS attempts
FROM quiz_results
GROUP BY topic
ORDER BY avg_score;
```

### Visualization
Radar chart showing average scores across all topics.

### Insight
- Topics with **avg_score < 50%** are pain points requiring additional resources or alternative teaching approaches.
- Topics with high scores but low attempts may not be well-covered in content offerings.
- Cross-topic comparison enables **curriculum gap analysis**.

---

## 3. Engagement Trends

### SQL Query
```sql
SELECT DATE(timestamp) AS day,
       COUNT(*) AS total_events,
       COUNT(DISTINCT student_id) AS unique_students
FROM analytics_events
GROUP BY day
ORDER BY day;
```

### Visualization
Dual-line chart: total events vs unique students over time.

### Insight
- Rising unique students with stable events/student indicates **healthy growth**.
- Declining events but stable users may signal **content fatigue** — new content needed.
- Sharp drops often correlate with **weekends, holidays, or exam periods**.
- Event-to-student ratio tracks **per-student engagement depth**.

---

## 4. Content Completion Rates

### SQL Query
```sql
SELECT c.title,
       COUNT(p.id) AS total_started,
       SUM(CASE WHEN p.completed THEN 1 ELSE 0 END) AS completed,
       ROUND(SUM(CASE WHEN p.completed THEN 1 ELSE 0 END)::DECIMAL
             / NULLIF(COUNT(p.id), 0) * 100, 1) AS rate
FROM content c
LEFT JOIN progress p ON p.content_id = c.id
GROUP BY c.id, c.title;
```

### Visualization
Horizontal bar chart, color-coded: green (≥70%), yellow (40-69%), red (<40%).

### Insight
- Content with **<50% completion** should be reviewed — may be too long, difficult, or unengaging.
- High start count but low completion indicates **drop-off** — consider breaking into smaller modules.
- Correlate with difficulty level to determine if classification is accurate.

---

## 5. Device Analytics (IoT Simulation)

### SQL Query
```sql
SELECT device_type, COUNT(*) AS count
FROM analytics_events
WHERE device_type IS NOT NULL
GROUP BY device_type;
```

### Visualization
Doughnut/pie chart showing desktop vs mobile vs tablet usage.

### Insight
- If **mobile > 60%**, prioritize mobile-responsive content and shorter video formats.
- Tablet users may prefer interactive/visual content.
- Device distribution informs **infrastructure decisions** (CDN optimization, adaptive streaming quality).

---

## 6. Student Learning Summary

### SQL Query
```sql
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
```

### Insight
- **Low score + High time**: Student is struggling — may need different learning style or 1-on-1 help.
- **High score + Low time**: Student is efficient — ready for advanced material.
- **Low score + Low time**: Student may not be engaging — send reminders or check motivation.
- **High score + High time**: Diligent student — good candidate for peer tutoring.
