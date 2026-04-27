import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useWebSocket } from '../hooks/useWebSocket'
import { edgeCache } from '../services/cache'
import api from '../services/api'

export default function ContentViewer() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [content, setContent] = useState(null)
  const [cacheSource, setCacheSource] = useState(null)
  const [progress, setProgress] = useState(0)
  const [timeSpent, setTimeSpent] = useState(0)
  const [quiz, setQuiz] = useState(null)
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizResult, setQuizResult] = useState(null)
  const [showQuiz, setShowQuiz] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const timerRef = useRef(null)

  // ── WebSocket ────────────────────────────────────────────────────
  const wsUrl = user ? `ws://localhost:8000/ws/student/${user.id}` : null
  const { sendMessage, isConnected } = useWebSocket(wsUrl)

  // ── Fetch content (with edge cache) ──────────────────────────────
  useEffect(() => {
    const fetchContent = async () => {
      // Check local cache first
      const cached = edgeCache.get(`content_${id}`)
      if (cached) {
        setContent(cached.data)
        setCacheSource({ source: 'local_cache', age: Math.round(cached.age / 1000) })
      }

      // Also try server cache
      try {
        const res = await api.get(`/api/cache/content/${id}`)
        setContent(res.data.content)
        if (!cached) {
          setCacheSource({ source: res.data.source, latency: res.data.latency_ms })
        }
        // Update local cache
        edgeCache.set(`content_${id}`, res.data.content)
      } catch {
        // Fallback to direct API
        try {
          const res = await api.get(`/api/content/${id}`)
          setContent(res.data)
          edgeCache.set(`content_${id}`, res.data)
          setCacheSource({ source: 'api_direct' })
        } catch {
          navigate('/student')
        }
      }
    }

    fetchContent()

    // Fetch quiz
    api.get(`/api/quiz/${id}`).then(res => {
      if (res.data.length > 0) setQuiz(res.data)
    }).catch(() => {})
  }, [id, navigate])

  // ── Time tracking ────────────────────────────────────────────────
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeSpent(prev => prev + 1)
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  // ── Progress simulation (auto-increment for demo) ────────────────
  useEffect(() => {
    if (progress >= 100) return
    const interval = setInterval(() => {
      setProgress(prev => {
        const next = Math.min(prev + Math.random() * 3, 100)
        // Send WS event
        sendMessage({
          event: 'video_progress',
          data: {
            content_id: id,
            progress: Math.round(next),
            device_type: /Mobi/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
          },
        })
        return next
      })
    }, 5000)
    return () => clearInterval(interval)
  }, [progress, id, sendMessage])

  // ── Save progress to backend ─────────────────────────────────────
  useEffect(() => {
    const saveProgress = async () => {
      if (timeSpent > 0 && timeSpent % 10 === 0) {
        try {
          await api.post('/api/progress', {
            content_id: id,
            progress_pct: Math.round(progress),
            time_spent_sec: timeSpent,
            completed: progress >= 95,
          })
        } catch {}
      }
    }
    saveProgress()
  }, [timeSpent, progress, id])

  // ── Quiz submission ──────────────────────────────────────────────
  const handleSubmitQuiz = async () => {
    if (!quiz) return
    setSubmitting(true)
    try {
      const answers = quiz.map(q => ({
        question_id: q.id,
        answer: quizAnswers[q.id] || '',
      }))
      const res = await api.post('/api/quiz/submit', { content_id: id, answers })
      setQuizResult(res.data)

      // Send WS event
      sendMessage({
        event: 'quiz_submitted',
        data: { content_id: id, score: res.data.score, topic: res.data.topic },
      })
    } catch (err) {
      alert('Failed to submit quiz')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Extract YouTube embed URL ────────────────────────────────────
  const getEmbedUrl = (url) => {
    if (!url) return null
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([a-zA-Z0-9_-]+)/)
    return match ? `https://www.youtube.com/embed/${match[1]}` : null
  }

  if (!content) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="skeleton" style={{ width: 300, height: 24 }} /></div>
  }

  const embedUrl = getEmbedUrl(content.content_url)

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 'var(--space-8)' }}>
      {/* Back button */}
      <button className="btn btn-ghost" onClick={() => navigate(-1)} style={{ marginBottom: 'var(--space-4)' }}>
        ← Back to Dashboard
      </button>

      {/* Content header */}
      <div className="glass-card-static" style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <h1 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>{content.title}</h1>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <span className="badge badge-purple">{content.topic}</span>
            <span className={`badge ${content.difficulty === 'beginner' ? 'badge-success' : content.difficulty === 'intermediate' ? 'badge-warning' : 'badge-error'}`}>
              {content.difficulty}
            </span>
          </div>
        </div>
        {content.description && (
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-4)' }}>
            {content.description}
          </p>
        )}

        {/* Progress bar */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-1)' }}>
            <span>Progress: {Math.round(progress)}%</span>
            <span>Time: {Math.floor(timeSpent / 60)}:{(timeSpent % 60).toString().padStart(2, '0')}</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Connection + Cache status */}
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginTop: 'var(--space-3)', fontSize: 'var(--font-size-xs)' }}>
          <span className={`badge ${isConnected ? 'badge-success' : 'badge-error'}`}>
            <span className={isConnected ? 'live-dot' : ''} style={{ marginRight: 4 }} />
            {isConnected ? 'Tracking Live' : 'Offline'}
          </span>
          {cacheSource && (
            <span className="badge badge-info">
              📦 Source: {cacheSource.source} {cacheSource.latency ? `(${cacheSource.latency}ms)` : cacheSource.age ? `(${cacheSource.age}s ago)` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Video / Content display */}
      {embedUrl ? (
        <div className="video-wrapper" style={{ marginBottom: 'var(--space-6)' }}>
          <iframe
            src={embedUrl}
            title={content.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="glass-card-static" style={{ marginBottom: 'var(--space-6)', textAlign: 'center', padding: 'var(--space-12)' }}>
          <div style={{ fontSize: '3rem', marginBottom: 'var(--space-4)' }}>
            {content.content_type === 'gdrive' ? '📁' : '🔗'}
          </div>
          <a href={content.content_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            Open {content.content_type === 'gdrive' ? 'Google Drive' : 'External'} Link →
          </a>
        </div>
      )}

      {/* Quiz Section */}
      {quiz && (
        <div className="glass-card-static">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h2 className="section-title" style={{ marginBottom: 0 }}>📝 Quiz ({quiz.length} questions)</h2>
            {!showQuiz && !quizResult && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowQuiz(true)}>
                Start Quiz
              </button>
            )}
          </div>

          {quizResult && (
            <div className="animate-fade-in-up">
              <div style={{
                padding: 'var(--space-6)', borderRadius: 'var(--radius-lg)', textAlign: 'center', marginBottom: 'var(--space-4)',
                background: quizResult.score >= 70 ? 'var(--success-bg)' : quizResult.score >= 50 ? 'var(--warning-bg)' : 'var(--error-bg)',
              }}>
                <div style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 900, marginBottom: 'var(--space-2)', color: quizResult.score >= 70 ? 'var(--success)' : quizResult.score >= 50 ? 'var(--warning)' : 'var(--error)' }}>
                  {quizResult.score}%
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {quizResult.score >= 70 ? '🎉 Great job!' : quizResult.score >= 50 ? '💪 Good effort!' : '📚 Keep practicing!'}
                </div>
              </div>

              {quizResult.recommendation && (
                <div style={{ padding: 'var(--space-4)', background: 'rgba(124,58,237,0.1)', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--accent-purple)' }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-1)' }}>
                    🧠 DSL Adaptive Recommendation:
                  </div>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                    {quizResult.recommendation.message || JSON.stringify(quizResult.recommendation.actions?.[0])}
                  </p>
                </div>
              )}
            </div>
          )}

          {showQuiz && !quizResult && (
            <div className="animate-fade-in-up">
              {quiz.map((q, qi) => (
                <div key={q.id} style={{ marginBottom: 'var(--space-6)' }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-3)' }}>
                    {qi + 1}. {q.question}
                  </div>
                  {q.options.map((opt, oi) => (
                    <button
                      key={oi}
                      className={`quiz-option ${quizAnswers[q.id] === opt ? 'selected' : ''}`}
                      onClick={() => setQuizAnswers(prev => ({ ...prev, [q.id]: opt }))}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ))}
              <button
                className="btn btn-primary btn-lg"
                onClick={handleSubmitQuiz}
                disabled={submitting || Object.keys(quizAnswers).length < quiz.length}
                style={{ width: '100%' }}
              >
                {submitting ? '⏳ Submitting…' : `Submit Quiz (${Object.keys(quizAnswers).length}/${quiz.length} answered)`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
