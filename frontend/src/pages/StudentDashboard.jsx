import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useWebSocket } from '../hooks/useWebSocket'
import Navbar from '../components/Navbar'
import ContentCard from '../components/ContentCard'
import api from '../services/api'

const navItems = [
  { path: '/student', label: 'Dashboard', icon: '🏠' },
]

export default function StudentDashboard() {
  const { user } = useAuth()
  const [content, setContent] = useState([])
  const [progress, setProgress] = useState([])
  const [quizResults, setQuizResults] = useState([])
  const [recommendation, setRecommendation] = useState(null)
  const [loading, setLoading] = useState(true)

  // ── WebSocket for real-time updates ──────────────────────────────
  const wsUrl = user ? `ws://localhost:8000/ws/student/${user.id}` : null
  const { isConnected, sendMessage } = useWebSocket(wsUrl, {
    onMessage: (msg) => {
      if (msg.event === 'content_adapted') {
        setRecommendation(msg.data)
      }
    },
  })

  // Send device info on connect
  useEffect(() => {
    if (isConnected) {
      const deviceType = /Mobi|Android/i.test(navigator.userAgent) ? 'mobile'
        : /Tablet|iPad/i.test(navigator.userAgent) ? 'tablet' : 'desktop'
      sendMessage({ event: 'login', data: { device_type: deviceType, name: user?.full_name } })
    }
  }, [isConnected, sendMessage, user])

  // ── Fetch data ───────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [contentRes, progressRes, quizRes] = await Promise.all([
        api.get('/api/content'),
        api.get('/api/progress'),
        api.get('/api/quiz/results/me'),
      ])
      setContent(contentRes.data)
      setProgress(progressRes.data)
      setQuizResults(quizRes.data)
    } catch (err) {
      console.error('Failed to fetch data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Computed metrics ─────────────────────────────────────────────
  const totalContent = content.length
  const completedCount = progress.filter(p => p.completed).length
  const avgScore = quizResults.length
    ? (quizResults.reduce((s, r) => s + r.score, 0) / quizResults.length).toFixed(1)
    : 0
  const totalTimeMin = (progress.reduce((s, p) => s + p.time_spent_sec, 0) / 60).toFixed(0)

  const getProgressForContent = (contentId) => progress.find(p => p.content_id === contentId)

  if (loading) {
    return (
      <div className="layout-dashboard">
        <Navbar items={navItems} />
        <div className="layout-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="skeleton" style={{ width: 200, height: 24 }} />
        </div>
      </div>
    )
  }

  return (
    <div className="layout-dashboard">
      <Navbar items={navItems} />

      <div className="layout-main">
        {/* Header */}
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800 }}>
              Welcome, {user?.full_name?.split(' ')[0]} 👋
            </h1>
            <span className={`badge ${isConnected ? 'badge-success' : 'badge-error'}`}>
              <span className={isConnected ? 'live-dot' : ''} style={{ marginRight: 4 }} />
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            Your personalized learning dashboard
          </p>
        </div>

        {/* Stats */}
        <div className="grid-4" style={{ marginBottom: 'var(--space-8)' }}>
          <div className="stat-card animate-fade-in-up stagger-1">
            <div className="stat-icon" style={{ background: 'rgba(124,58,237,0.15)' }}>📚</div>
            <div className="stat-value">{completedCount}/{totalContent}</div>
            <div className="stat-label">Content Completed</div>
          </div>
          <div className="stat-card animate-fade-in-up stagger-2">
            <div className="stat-icon" style={{ background: 'rgba(6,182,212,0.15)' }}>🎯</div>
            <div className="stat-value">{avgScore}%</div>
            <div className="stat-label">Average Score</div>
          </div>
          <div className="stat-card animate-fade-in-up stagger-3">
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>⏱️</div>
            <div className="stat-value">{totalTimeMin}</div>
            <div className="stat-label">Minutes Spent</div>
          </div>
          <div className="stat-card animate-fade-in-up stagger-4">
            <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)' }}>📝</div>
            <div className="stat-value">{quizResults.length}</div>
            <div className="stat-label">Quizzes Taken</div>
          </div>
        </div>

        {/* DSL Recommendation */}
        {recommendation && (
          <div className="glass-card-static animate-fade-in-up" style={{ marginBottom: 'var(--space-8)', borderLeft: '4px solid var(--accent-cyan)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
              <span style={{ fontSize: '1.3rem' }}>🧠</span>
              <span style={{ fontWeight: 700 }}>Adaptive Recommendation</span>
              <span className="badge badge-purple">DSL Engine</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
              {recommendation.message || 'New content has been recommended based on your performance.'}
            </p>
          </div>
        )}

        {/* Recent Quiz Results */}
        {quizResults.length > 0 && (
          <div style={{ marginBottom: 'var(--space-8)' }}>
            <h2 className="section-title">Recent Quiz Results</h2>
            <div className="glass-card-static" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Score</th>
                    <th>Date</th>
                    <th>Recommendation</th>
                  </tr>
                </thead>
                <tbody>
                  {quizResults.slice(-5).reverse().map(r => (
                    <tr key={r.id}>
                      <td><span className="badge badge-purple">{r.topic}</span></td>
                      <td>
                        <span style={{ color: r.score >= 70 ? 'var(--success)' : r.score >= 50 ? 'var(--warning)' : 'var(--error)', fontWeight: 600 }}>
                          {r.score}%
                        </span>
                      </td>
                      <td>{new Date(r.submitted_at).toLocaleDateString()}</td>
                      <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>
                        {r.recommendation?.actions?.[0]?.action || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Content Grid */}
        <h2 className="section-title">Available Content</h2>
        <div className="grid-3">
          {content.map(c => (
            <ContentCard key={c.id} content={c} progress={getProgressForContent(c.id)} />
          ))}
        </div>
      </div>
    </div>
  )
}
