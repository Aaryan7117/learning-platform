"""
Demo data seeder — populates the in-memory database with realistic
sample data for hackathon demonstrations.

Run directly:  python demo_data.py
Or called from main.py on startup when DEMO_MODE is True.
"""

from __future__ import annotations

import asyncio
import random
from datetime import datetime, timedelta, timezone

from db import db


async def seed() -> None:
    """Seed all demo data."""
    print("[SEED] Seeding demo data...")

    # ── Teachers ──────────────────────────────────────────────────────
    t1 = await db.create_user("teacher@demo.com", "teacher123", "Dr. Sarah Chen", "teacher")
    t2 = await db.create_user("prof@demo.com", "teacher123", "Prof. James Miller", "teacher")

    # ── Students ──────────────────────────────────────────────────────
    students = []
    student_data = [
        ("alice@demo.com",  "Alice Johnson"),
        ("bob@demo.com",    "Bob Smith"),
        ("carol@demo.com",  "Carol Williams"),
        ("david@demo.com",  "David Brown"),
        ("eva@demo.com",    "Eva Martinez"),
    ]
    for email, name in student_data:
        s = await db.create_user(email, "student123", name, "student")
        students.append(s)

    # ── Content ───────────────────────────────────────────────────────
    content_items = [
        {
            "teacher_id": t1["id"],
            "title": "Introduction to Arrays",
            "description": "Learn the fundamentals of array data structures — indexing, traversal, and basic operations.",
            "content_url": "https://www.youtube.com/watch?v=QJNwK2uJyGs",
            "content_type": "youtube",
            "topic": "arrays",
            "difficulty": "beginner",
        },
        {
            "teacher_id": t1["id"],
            "title": "Array Operations & Manipulation",
            "description": "Insert, delete, search, and sort operations on arrays with complexity analysis.",
            "content_url": "https://www.youtube.com/watch?v=1U3S1mCmtG4",
            "content_type": "youtube",
            "topic": "arrays",
            "difficulty": "intermediate",
        },
        {
            "teacher_id": t1["id"],
            "title": "Advanced Array Techniques",
            "description": "Sliding window, two pointers, and prefix sums for competitive programming.",
            "content_url": "https://www.youtube.com/watch?v=MK-NZ4hN7rs",
            "content_type": "youtube",
            "topic": "arrays",
            "difficulty": "advanced",
        },
        {
            "teacher_id": t1["id"],
            "title": "Sorting Algorithms Explained",
            "description": "Visual walkthrough of Bubble, Selection, Insertion, Merge, and Quick sort.",
            "content_url": "https://www.youtube.com/watch?v=kPRA0W1kECg",
            "content_type": "youtube",
            "topic": "sorting",
            "difficulty": "beginner",
        },
        {
            "teacher_id": t1["id"],
            "title": "QuickSort Deep Dive",
            "description": "In-depth analysis of QuickSort: partitioning, pivot selection, and worst-case avoidance.",
            "content_url": "https://www.youtube.com/watch?v=Hoixgm4-P4M",
            "content_type": "youtube",
            "topic": "sorting",
            "difficulty": "intermediate",
        },
        {
            "teacher_id": t2["id"],
            "title": "Recursion Fundamentals",
            "description": "Understanding recursive thinking, base cases, and stack frames.",
            "content_url": "https://www.youtube.com/watch?v=IJDJ0kBx2LM",
            "content_type": "youtube",
            "topic": "recursion",
            "difficulty": "beginner",
        },
        {
            "teacher_id": t2["id"],
            "title": "Dynamic Programming Introduction",
            "description": "Memoization vs tabulation, overlapping subproblems, and optimal substructure.",
            "content_url": "https://www.youtube.com/watch?v=oBt53YbR9Kk",
            "content_type": "youtube",
            "topic": "dynamic_programming",
            "difficulty": "intermediate",
        },
        {
            "teacher_id": t2["id"],
            "title": "Graph Theory Basics",
            "description": "Vertices, edges, adjacency representations, BFS, and DFS.",
            "content_url": "https://www.youtube.com/watch?v=tWVWeAqZ0WU",
            "content_type": "youtube",
            "topic": "graphs",
            "difficulty": "beginner",
        },
        {
            "teacher_id": t2["id"],
            "title": "Linked Lists Masterclass",
            "description": "Singly, doubly, and circular linked lists with implementation.",
            "content_url": "https://www.youtube.com/watch?v=Hj_rA0dhr2I",
            "content_type": "youtube",
            "topic": "linked_lists",
            "difficulty": "beginner",
        },
        {
            "teacher_id": t2["id"],
            "title": "Binary Trees & Traversals",
            "description": "Inorder, preorder, postorder traversals and binary search trees.",
            "content_url": "https://www.youtube.com/watch?v=fAAZixBzIAI",
            "content_type": "youtube",
            "topic": "trees",
            "difficulty": "intermediate",
        },
        {
            "teacher_id": t1["id"],
            "title": "Data Structures Study Guide",
            "description": "Comprehensive Google Drive document covering all fundamental data structures.",
            "content_url": "https://drive.google.com/file/d/1example/view",
            "content_type": "gdrive",
            "topic": "arrays",
            "difficulty": "beginner",
        },
    ]

    created_content = []
    for c in content_items:
        record = await db.create_content(c)
        created_content.append(record)

    # ── Quiz Questions ────────────────────────────────────────────────
    quiz_data = [
        # Arrays quiz (content[0])
        {
            "content_id": created_content[0]["id"],
            "question": "What is the time complexity of accessing an element in an array by index?",
            "options": ["O(1)", "O(n)", "O(log n)", "O(n²)"],
            "correct_answer": "O(1)",
            "topic": "arrays",
        },
        {
            "content_id": created_content[0]["id"],
            "question": "What happens when you try to access an index beyond the array's length?",
            "options": ["Returns null", "Index out of bounds error", "Returns 0", "Wraps around"],
            "correct_answer": "Index out of bounds error",
            "topic": "arrays",
        },
        {
            "content_id": created_content[0]["id"],
            "question": "Which of these is NOT a characteristic of arrays?",
            "options": ["Fixed size", "Contiguous memory", "Random access", "Dynamic resizing"],
            "correct_answer": "Dynamic resizing",
            "topic": "arrays",
        },
        {
            "content_id": created_content[0]["id"],
            "question": "What is the space complexity of an array of size n?",
            "options": ["O(1)", "O(n)", "O(log n)", "O(n²)"],
            "correct_answer": "O(n)",
            "topic": "arrays",
        },
        # Sorting quiz (content[3])
        {
            "content_id": created_content[3]["id"],
            "question": "What is the average time complexity of QuickSort?",
            "options": ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
            "correct_answer": "O(n log n)",
            "topic": "sorting",
        },
        {
            "content_id": created_content[3]["id"],
            "question": "Which sorting algorithm is stable?",
            "options": ["QuickSort", "HeapSort", "MergeSort", "Selection Sort"],
            "correct_answer": "MergeSort",
            "topic": "sorting",
        },
        {
            "content_id": created_content[3]["id"],
            "question": "What is the worst-case time complexity of Bubble Sort?",
            "options": ["O(n)", "O(n log n)", "O(n²)", "O(1)"],
            "correct_answer": "O(n²)",
            "topic": "sorting",
        },
        # Recursion quiz (content[5])
        {
            "content_id": created_content[5]["id"],
            "question": "What must every recursive function have?",
            "options": ["A loop", "A base case", "A global variable", "Multiple parameters"],
            "correct_answer": "A base case",
            "topic": "recursion",
        },
        {
            "content_id": created_content[5]["id"],
            "question": "What data structure does recursion implicitly use?",
            "options": ["Queue", "Stack", "Heap", "Hash Table"],
            "correct_answer": "Stack",
            "topic": "recursion",
        },
        # Graphs quiz (content[7])
        {
            "content_id": created_content[7]["id"],
            "question": "Which traversal uses a queue?",
            "options": ["DFS", "BFS", "Inorder", "Preorder"],
            "correct_answer": "BFS",
            "topic": "graphs",
        },
        {
            "content_id": created_content[7]["id"],
            "question": "What is the time complexity of BFS?",
            "options": ["O(V)", "O(E)", "O(V + E)", "O(V × E)"],
            "correct_answer": "O(V + E)",
            "topic": "graphs",
        },
    ]

    for q in quiz_data:
        await db.create_quiz_question(q)

    # ── Sample Progress ───────────────────────────────────────────────
    devices = ["desktop", "mobile", "tablet", "desktop", "mobile"]
    for i, student in enumerate(students):
        # Each student has varying progress on different content
        for j, content in enumerate(created_content[:8]):
            progress_pct = random.randint(20, 100)
            time_spent = random.randint(120, 1800)
            completed = progress_pct >= 90
            await db.upsert_progress(student["id"], content["id"], {
                "progress_pct": progress_pct,
                "time_spent_sec": time_spent,
                "completed": completed,
            })

    # ── Sample Quiz Results ───────────────────────────────────────────
    topics = ["arrays", "sorting", "recursion", "graphs"]
    for student in students:
        for topic in topics:
            score = random.gauss(65, 15)  # Normal distribution around 65%
            score = max(10, min(100, round(score, 1)))
            await db.submit_quiz_result({
                "student_id": student["id"],
                "content_id": created_content[0]["id"],
                "score": score,
                "answers": [],
                "topic": topic,
            })
        # Extra attempt for arrays to show improvement trend
        score2 = random.gauss(75, 10)
        score2 = max(20, min(100, round(score2, 1)))
        await db.submit_quiz_result({
            "student_id": student["id"],
            "content_id": created_content[0]["id"],
            "score": score2,
            "answers": [],
            "topic": "arrays",
        })

    # ── Sample Analytics Events ───────────────────────────────────────
    event_types = ["video_progress", "quiz_submitted", "content_opened", "login"]
    base_time = datetime.now(timezone.utc) - timedelta(days=7)

    for day_offset in range(8):
        for student in students:
            num_events = random.randint(2, 8)
            for _ in range(num_events):
                ts = base_time + timedelta(
                    days=day_offset,
                    hours=random.randint(8, 22),
                    minutes=random.randint(0, 59),
                )
                await db.log_event({
                    "student_id": student["id"],
                    "event_type": random.choice(event_types),
                    "event_data": {"content_id": random.choice(created_content)["id"]},
                    "device_type": devices[students.index(student)],
                    "timestamp": ts.isoformat(),
                })

    # ── DSL Rules ─────────────────────────────────────────────────────
    dsl_rules = [
        {
            "teacher_id": t1["id"],
            "rule_text": 'IF score < 50 THEN recommend("basics")',
            "topic": None,  # applies to all topics
        },
        {
            "teacher_id": t1["id"],
            "rule_text": 'IF topic == "arrays" AND score > 80 THEN recommend("advanced_arrays")',
            "topic": "arrays",
        },
        {
            "teacher_id": t1["id"],
            "rule_text": 'IF completion > 90 AND score > 70 THEN show_next_topic',
            "topic": None,
        },
        {
            "teacher_id": t1["id"],
            "rule_text": 'IF time_spent < 300 THEN recommend("review_material")',
            "topic": None,
        },
        {
            "teacher_id": t1["id"],
            "rule_text": 'IF score >= 50 AND score < 80 THEN recommend("intermediate")',
            "topic": None,
        },
        {
            "teacher_id": t2["id"],
            "rule_text": 'IF topic == "sorting" AND score < 60 THEN recommend("sorting_basics")',
            "topic": "sorting",
        },
    ]

    for rule in dsl_rules:
        await db.create_dsl_rule(rule)

    print("[OK] Demo data seeded successfully!")
    print(f"    - {len(student_data)} students, 2 teachers")
    print(f"    - {len(content_items)} content items")
    print(f"    - {len(quiz_data)} quiz questions")
    print(f"    - {len(dsl_rules)} DSL rules")
    print(f"    Login: teacher@demo.com / teacher123")
    print(f"    Login: alice@demo.com / student123")


if __name__ == "__main__":
    asyncio.run(db.init())
    asyncio.run(seed())
