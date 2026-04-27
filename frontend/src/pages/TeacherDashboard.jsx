import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useWebSocket } from '../hooks/useWebSocket'
import Navbar from '../components/Navbar'
import LiveActivityFeed from '../components/LiveActivityFeed'
import DSLEditor from '../components/DSLEditor'
import api from '../services/api'

const navItems = [
  { path: '/teacher', label: 'Dashboard', icon: '🏠' },
  { path: '/analytics', label: 'Analytics (EDA)', icon: '📊' },
]

export default function TeacherDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('monitor')
  const [wsEvents, setWsEvents] = useState([])
  const [content, setContent] = useState([])
  const [dslRules, setDslRules] = useState([])
  const [students, setStudents] = useState([])
  const [showAddContent, setShowAddContent] = useState(false)
  const [contentForm, setContentForm] = useState({ title: '', description: '', content_url: '', content_type: 'youtube', topic: '', difficulty: 'beginner' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // ── WebSocket for live monitoring ──────────────────────────────
  const wsUrl = user ? `ws://localhost:8000/ws/teacher/${user.id}` : null
  const { isConnected } = useWebSocket(wsUrl, {
    onMessage: (msg) => {
      setWsEvents(prev => [...prev, msg].slice(-50))
    },
  })

  // ── Fetch data ────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [contentRes, rulesRes, usersRes] = await Promise.all([
        api.get('/api/content'),
        api.get('/api/dsl/rules'),
        api.get('/api/users?role=student'),
      ])
      setContent(contentRes.data)
      setDslRules(rulesRes.data)
      setStudents(usersRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Add content ───────────────────────────────────────────────
  const handleAddContent = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/api/content', contentForm)
      setShowAddContent(false)
      setContentForm({ title: '', description: '', content_url: '', content_type: 'youtube', topic: '', difficulty: 'beginner' })
      fetchData()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add content')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteContent = async (id) => {
    try {
      await api.delete(`/api/content/${id}`)
      fetchData()
    } catch (err) {
      alert('Failed to delete')
    }
  }

  const handleDeleteRule = async (id) => {
    try {
      await api.delete(`/api/dsl/rules/${id}`)
      fetchData()
    } catch (err) {
      alert('Failed to delete rule')
    }
  }

  const activeStudentCount = wsEvents.filter(e => e.event === 'active_students_snapshot').pop()?.data?.count
    || wsEvents.filter(e => e.event === 'student_online').length

  const tabs = [
    { id: 'monitor', label: '📡 Live Monitor', badge: activeStudentCount },
    { id: 'content', label: '📚 Content' },
    { id: 'dsl', label: '🧠 DSL Rules' },
    { id: 'students', label: '👥 Students' },
  ]

  return (
    <div className="layout-dashboard">
      <Navbar items={navItems} />

      <div className="layout-main">
        {/* Header */}
        <div style={{ marginBottom: 'var(--space-6)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-1)' }}>
              Teacher Dashboard
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <span className={`badge ${isConnected ? 'badge-success' : 'badge-error'}`}>
                <span className={isConnected ? 'live-dot' : ''} style={{ marginRight: 4 }} />
                {isConnected ? 'WebSocket Connected' : 'Disconnected'}
              </span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>
                {students.length} registered students
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/analytics')}>
              📊 EDA Analytics
            </button>
            <button className="btn btn-primary" onClick={() => { setActiveTab('content'); setShowAddContent(true) }}>
              + Add Content
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid-4" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>👥</div>
            <div className="stat-value">{students.length}</div>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(124,58,237,0.15)' }}>📚</div>
            <div className="stat-value">{content.length}</div>
            <div className="stat-label">Content Items</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(6,182,212,0.15)' }}>🧠</div>
            <div className="stat-value">{dslRules.length}</div>
            <div className="stat-label">Active DSL Rules</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)' }}>📡</div>
            <div className="stat-value">{wsEvents.length}</div>
            <div className="stat-label">WS Events</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 'var(--space-1)', marginBottom: 'var(--space-6)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 'var(--space-1)' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`btn btn-ghost ${activeTab === tab.id ? 'btn-secondary' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              style={activeTab === tab.id ? { background: 'rgba(124,58,237,0.12)', color: 'var(--accent-purple-light)' } : {}}
            >
              {tab.label}
              {tab.badge != null && <span className="badge badge-success" style={{ marginLeft: 6 }}>{tab.badge}</span>}
            </button>
          ))}
        </div>

        {/* TAB: Real-time Monitor */}
        {activeTab === 'monitor' && (
          <div className="grid-2">
            <div className="glass-card-static">
              <h3 className="section-title">
                <span className="live-dot" style={{ marginRight: 8 }} />
                Live Activity Feed
              </h3>
              <LiveActivityFeed events={wsEvents} />
            </div>
            <div className="glass-card-static">
              <h3 className="section-title">📊 Active Students</h3>
              {students.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>No students registered yet.</p>
              ) : (
                <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                  {students.map(s => (
                    <div key={s.id} style={{
                      display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
                      padding: 'var(--space-3) var(--space-4)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-surface)',
                      marginBottom: 'var(--space-2)',
                    }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: 'var(--accent-gradient)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 'var(--font-size-sm)',
                      }}>
                        {s.full_name?.[0] || '?'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>{s.full_name}</div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>{s.email}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Content Management */}
        {activeTab === 'content' && (
          <div>
            {showAddContent && (
              <div className="glass-card-static animate-fade-in-up" style={{ marginBottom: 'var(--space-6)' }}>
                <h3 className="section-title">Add New Content</h3>
                <form onSubmit={handleAddContent} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input className="form-input" value={contentForm.title} onChange={e => setContentForm(p => ({ ...p, title: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Content URL</label>
                    <input className="form-input" value={contentForm.content_url} onChange={e => setContentForm(p => ({ ...p, content_url: e.target.value }))} placeholder="YouTube / Drive / Link URL" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={contentForm.content_type} onChange={e => setContentForm(p => ({ ...p, content_type: e.target.value }))}>
                      <option value="youtube">YouTube</option>
                      <option value="gdrive">Google Drive</option>
                      <option value="link">External Link</option>
                      <option value="document">Document</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Topic</label>
                    <input className="form-input" value={contentForm.topic} onChange={e => setContentForm(p => ({ ...p, topic: e.target.value }))} placeholder="e.g. arrays, sorting" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Difficulty</label>
                    <select className="form-select" value={contentForm.difficulty} onChange={e => setContentForm(p => ({ ...p, difficulty: e.target.value }))}>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={contentForm.description} onChange={e => setContentForm(p => ({ ...p, description: e.target.value }))} rows={2} />
                  </div>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 'var(--space-3)' }}>
                    <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? '⏳ Saving…' : '💾 Save Content'}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => setShowAddContent(false)}>Cancel</button>
                  </div>
                </form>
              </div>
            )}

            {!showAddContent && (
              <button className="btn btn-primary" onClick={() => setShowAddContent(true)} style={{ marginBottom: 'var(--space-4)' }}>
                + Add Content
              </button>
            )}

            <div className="glass-card-static" style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr><th>Title</th><th>Type</th><th>Topic</th><th>Difficulty</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {content.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 500 }}>{c.title}</td>
                      <td><span className="badge badge-info">{c.content_type}</span></td>
                      <td><span className="badge badge-purple">{c.topic}</span></td>
                      <td>{c.difficulty}</td>
                      <td>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteContent(c.id)} style={{ color: 'var(--error)' }}>🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: DSL Rules */}
        {activeTab === 'dsl' && (
          <div className="grid-2">
            <div className="glass-card-static">
              <h3 className="section-title">Create New Rule</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-xs)', marginBottom: 'var(--space-4)', lineHeight: 1.6 }}>
                Write rules using our DSL syntax. The compiler pipeline (Lexer → Parser → Interpreter)
                will process these to adapt content for students in real time.
              </p>
              <DSLEditor onRuleCreated={fetchData} />
            </div>
            <div className="glass-card-static">
              <h3 className="section-title">Active Rules ({dslRules.length})</h3>
              {dslRules.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>No rules defined yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  {dslRules.map(r => (
                    <div key={r.id} style={{
                      padding: 'var(--space-3) var(--space-4)',
                      background: 'rgba(0,0,0,0.3)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <code style={{ fontSize: 'var(--font-size-sm)', color: 'var(--accent-purple-light)', lineHeight: 1.6 }}>
                          {r.rule_text}
                        </code>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteRule(r.id)} style={{ color: 'var(--error)', flexShrink: 0 }}>×</button>
                      </div>
                      {r.topic && <span className="badge badge-purple" style={{ marginTop: 'var(--space-2)' }}>{r.topic}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Students */}
        {activeTab === 'students' && (
          <div className="glass-card-static">
            <h3 className="section-title">Registered Students</h3>
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 500 }}>{s.full_name}</td>
                    <td>{s.email}</td>
                    <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>{new Date(s.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
