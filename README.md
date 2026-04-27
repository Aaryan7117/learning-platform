# Adaptive Learning Platform

## 🎓 System Architecture

```
┌─────────────────── FRONTEND (React + Vite) ──────────────────┐
│  Three.js Landing  │  Auth Pages  │  Dashboards  │  Charts   │
│  WebSocket Client  │  Edge Cache  │  Content Viewer           │
└───────────────────────────┬───────────────────────────────────┘
                            │ REST API + WebSocket
┌───────────────────────────▼───────────────────────────────────┐
│                  BACKEND  (FastAPI + Python)                   │
│  Auth (JWT+bcrypt) │ DSL Engine (Lexer→Parser→Interpreter)    │
│  EDA Analytics     │ WebSocket Manager │ Cache Simulator       │
│  Content CRUD      │ Progress Tracker  │ Quiz Engine           │
└───────────────────────────┬───────────────────────────────────┘
                            │ SQL / REST
┌───────────────────────────▼───────────────────────────────────┐
│              SUPABASE  (PostgreSQL + Auth + Storage)           │
│  profiles │ content │ progress │ quiz_results │ analytics     │
└───────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
python main.py
```
Backend starts at http://localhost:8000 (API docs at /docs)

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend starts at http://localhost:5173

### Demo Credentials
| Role | Email | Password |
|------|-------|----------|
| Teacher | teacher@demo.com | teacher123 |
| Student | alice@demo.com | student123 |
| Student | bob@demo.com | student123 |

## 📐 Subject Integration

| Subject | Component | Implementation |
|---------|-----------|---------------|
| Software Project Management | WBS + EVA | `docs/spm.md` |
| Cloud Computing | Supabase backend | Auth, DB, Storage integration |
| Cryptography & Network Security | JWT + bcrypt | `backend/auth.py` |
| Compiler Design | DSL Engine | `backend/dsl_engine.py` (Lexer→Parser→Interpreter) |
| Exploratory Data Analysis | Analytics dashboard | `backend/eda.py` + Chart.js frontend |
| IoT (Bonus) | Device tracking | User-Agent detection + device analytics |

## 📁 Project Structure
```
├── backend/
│   ├── main.py              # FastAPI app entry
│   ├── auth.py              # JWT auth + RBAC
│   ├── dsl_engine.py        # Full compiler pipeline
│   ├── eda.py               # EDA queries
│   ├── websocket_manager.py # Real-time connections
│   ├── db.py                # Database (mock/Supabase)
│   ├── content.py           # Content CRUD
│   ├── progress.py          # Progress tracking
│   ├── quiz.py              # Quiz + DSL integration
│   ├── cache.py             # Edge cache simulator
│   └── demo_data.py         # Sample data seeder
├── frontend/
│   └── src/
│       ├── components/      # Reusable UI components
│       ├── pages/           # Route pages
│       ├── context/         # Auth context
│       ├── services/        # API + cache
│       └── hooks/           # WebSocket hook
└── docs/                    # Academic documentation
```
