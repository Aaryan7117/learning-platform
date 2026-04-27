# Software Project Management — WBS & EVA

## 1. Work Breakdown Structure (WBS)

```
Adaptive Learning Platform (1.0)
├── 1.1 Project Management & Planning
│   ├── 1.1.1 Requirement Analysis
│   ├── 1.1.2 System Architecture Design
│   ├── 1.1.3 Database Schema Design
│   └── 1.1.4 API Specification
│
├── 1.2 Backend Development
│   ├── 1.2.1 Authentication System (JWT + bcrypt)
│   ├── 1.2.2 Content Management API
│   ├── 1.2.3 Progress Tracking API
│   ├── 1.2.4 Quiz Engine
│   ├── 1.2.5 DSL Engine (Compiler Design)
│   │   ├── 1.2.5.1 Lexer (Tokenizer)
│   │   ├── 1.2.5.2 Parser (AST Generation)
│   │   └── 1.2.5.3 Interpreter (Evaluation)
│   ├── 1.2.6 WebSocket Server
│   ├── 1.2.7 EDA Analytics Engine
│   └── 1.2.8 Edge Cache Simulator
│
├── 1.3 Frontend Development
│   ├── 1.3.1 Design System (CSS)
│   ├── 1.3.2 Three.js Landing Page
│   ├── 1.3.3 Authentication Pages
│   ├── 1.3.4 Student Dashboard
│   ├── 1.3.5 Teacher Dashboard
│   ├── 1.3.6 Content Viewer
│   ├── 1.3.7 Analytics Dashboard (Chart.js)
│   └── 1.3.8 WebSocket Integration
│
├── 1.4 Cloud & Database
│   ├── 1.4.1 Supabase Schema Setup
│   ├── 1.4.2 Data Seeding
│   └── 1.4.3 Storage Integration
│
├── 1.5 Testing & QA
│   ├── 1.5.1 API Testing
│   ├── 1.5.2 DSL Engine Unit Tests
│   ├── 1.5.3 WebSocket Testing
│   └── 1.5.4 End-to-End Demo Flow
│
└── 1.6 Documentation & Deployment
    ├── 1.6.1 Technical Documentation
    ├── 1.6.2 Academic Reports (per subject)
    └── 1.6.3 Demo Preparation
```

---

## 2. Earned Value Analysis (EVA)

### Project Parameters
- **Total Budget (BAC)**: ₹500,000 (or 500 person-hours)
- **Planned Duration**: 10 weeks
- **Data Date**: Week 6 (60% through schedule)

### Module Budget Allocation

| WBS ID | Module | Budget (PV at completion) | Weight |
|--------|--------|---------------------------|--------|
| 1.1 | Planning & Design | ₹50,000 | 10% |
| 1.2 | Backend Development | ₹150,000 | 30% |
| 1.3 | Frontend Development | ₹150,000 | 30% |
| 1.4 | Cloud & Database | ₹50,000 | 10% |
| 1.5 | Testing & QA | ₹50,000 | 10% |
| 1.6 | Documentation | ₹50,000 | 10% |
| **Total** | | **₹500,000** | **100%** |

### Earned Value Metrics at Week 6

| Metric | Value | Interpretation |
|--------|-------|---------------|
| **Planned Value (PV)** | ₹300,000 | 60% of budget should be earned by now |
| **Earned Value (EV)** | ₹325,000 | 65% of work actually completed |
| **Actual Cost (AC)** | ₹290,000 | Actual spend so far |

### Performance Indices

| Index | Formula | Value | Meaning |
|-------|---------|-------|---------|
| **Cost Variance (CV)** | EV - AC | +₹35,000 | ✅ Under budget |
| **Schedule Variance (SV)** | EV - PV | +₹25,000 | ✅ Ahead of schedule |
| **Cost Performance Index (CPI)** | EV / AC | **1.12** | Every ₹1 spent earned ₹1.12 of work |
| **Schedule Performance Index (SPI)** | EV / PV | **1.08** | 8% ahead of schedule |
| **Estimate at Completion (EAC)** | BAC / CPI | ₹446,429 | Projected total cost |
| **Estimate to Complete (ETC)** | EAC - AC | ₹156,429 | Remaining budget needed |
| **Variance at Completion (VAC)** | BAC - EAC | +₹53,571 | Expected savings |

### Week-by-Week Planned vs Earned

| Week | Planned Value (PV) | Earned Value (EV) | Actual Cost (AC) | SPI | CPI |
|------|-----|----|----|----|-----|
| 1 | ₹50,000 | ₹50,000 | ₹55,000 | 1.00 | 0.91 |
| 2 | ₹100,000 | ₹95,000 | ₹100,000 | 0.95 | 0.95 |
| 3 | ₹150,000 | ₹160,000 | ₹145,000 | 1.07 | 1.10 |
| 4 | ₹200,000 | ₹215,000 | ₹195,000 | 1.08 | 1.10 |
| 5 | ₹250,000 | ₹270,000 | ₹245,000 | 1.08 | 1.10 |
| 6 | ₹300,000 | ₹325,000 | ₹290,000 | 1.08 | 1.12 |

### Analysis

1. **CPI > 1.0**: The project is **under budget** — efficient resource utilization, particularly in the backend module where code reuse reduced development time.

2. **SPI > 1.0**: The project is **ahead of schedule** — early completion of the DSL engine (previously considered highest risk) accelerated dependent modules.

3. **Trend**: Both CPI and SPI are improving over time, indicating the team gained velocity after the initial learning curve in weeks 1-2.

4. **Risk Factors Mitigated**:
   - DSL engine complexity was de-risked by implementing a well-known recursive descent parser pattern
   - WebSocket integration was simplified by using FastAPI's native support
   - Demo mode (mock database) eliminated Supabase configuration as a blocker

5. **Forecast**: The project is expected to complete **₹53,571 under budget** and **~0.5 weeks ahead** of the planned schedule.
