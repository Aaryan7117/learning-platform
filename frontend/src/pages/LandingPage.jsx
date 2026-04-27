import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ThreeScene from '../components/ThreeScene'

const features = [
  { icon: '🔐', title: 'Secure Authentication', desc: 'JWT-based auth with bcrypt hashing and role-based access control for teachers and students.' },
  { icon: '☁️', title: 'Cloud-Backed Content', desc: 'Supabase-powered content delivery with YouTube, Google Drive, and cloud link management.' },
  { icon: '📡', title: 'Real-Time Monitoring', desc: 'WebSocket-driven live tracking of student activity, video progress, and quiz attempts.' },
  { icon: '🧠', title: 'DSL-Driven Adaptation', desc: 'Custom domain-specific language with full compiler pipeline — Lexer, Parser, and Interpreter.' },
  { icon: '📊', title: 'EDA Analytics', desc: 'Exploratory data analysis with score distributions, topic performance, and engagement trends.' },
  { icon: '⚡', title: 'Edge Caching', desc: 'Client and server-side caching simulation demonstrating CDN performance concepts.' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <div>
      {/* Hero Section with Three.js Background */}
      <section className="landing-hero">
        <ThreeScene />

        {/* Radial gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 2,
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(6,8,15,0.7) 70%, rgba(6,8,15,0.95) 100%)',
        }} />

        <div className="landing-hero-content animate-fade-in-up">
          <div style={{ marginBottom: 'var(--space-6)' }}>
            <span className="badge badge-purple" style={{ fontSize: 'var(--font-size-sm)', padding: '6px 16px' }}>
              🎓 Hackathon 2024
            </span>
          </div>

          <h1 className="hero-title">
            Adaptive<br />
            <span className="gradient-text">Learning Platform</span>
          </h1>

          <p className="hero-subtitle">
            Real-time student monitoring, DSL-driven teaching workflows,
            EDA-based insights, and secure cloud-backed content delivery —
            all in one intelligent platform.
          </p>

          <div className="hero-actions">
            {user ? (
              <button
                className="btn btn-primary btn-lg"
                onClick={() => navigate(user.role === 'teacher' ? '/teacher' : '/student')}
              >
                Go to Dashboard →
              </button>
            ) : (
              <>
                <button className="btn btn-primary btn-lg" onClick={() => navigate('/register')}>
                  Get Started →
                </button>
                <button className="btn btn-secondary btn-lg" onClick={() => navigate('/login')}>
                  Sign In
                </button>
              </>
            )}
          </div>

          <div style={{ marginTop: 'var(--space-8)', display: 'flex', gap: 'var(--space-6)', justifyContent: 'center', flexWrap: 'wrap' }}>
            {['FastAPI', 'React', 'Three.js', 'WebSockets', 'Chart.js'].map(tech => (
              <span key={tech} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', padding: '4px 12px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-full)' }}>
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="feature-section">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-12)' }}>
            <h2 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 800, marginBottom: 'var(--space-3)' }}>
              6 CS Subjects, <span className="gradient-text" style={{ background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>One Platform</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto' }}>
              Integrating Software Project Management, Cloud Computing, Cryptography,
              Compiler Design, EDA, and IoT into a cohesive learning ecosystem.
            </p>
          </div>

          <div className="grid-3">
            {features.map((f, i) => (
              <div key={i} className={`feature-card animate-fade-in-up stagger-${i + 1}`}>
                <div className="feature-icon">{f.icon}</div>
                <div className="feature-title">{f.title}</div>
                <div className="feature-desc">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture Section */}
      <section style={{ padding: 'var(--space-16) var(--space-6)', background: 'var(--bg-primary)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
            <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-3)' }}>
              System Architecture
            </h2>
          </div>
          <div className="glass-card-static" style={{ maxWidth: 800, margin: '0 auto', fontFamily: 'monospace', fontSize: 'var(--font-size-sm)', lineHeight: 2, color: 'var(--text-secondary)' }}>
            <pre style={{ overflow: 'auto' }}>{`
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
└───────────────────────────────────────────────────────────────┘`}
            </pre>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: 'var(--space-8)', textAlign: 'center', borderTop: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>
        <div>Adaptive Learning Platform — Classroom Hackathon 2024</div>
        <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-xs)' }}>
          Built with React • FastAPI • Three.js • WebSockets • Chart.js
        </div>
      </footer>
    </div>
  )
}
