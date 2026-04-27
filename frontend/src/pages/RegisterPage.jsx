import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'student' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true)
    try {
      const user = await register(form.email, form.password, form.full_name, form.role)
      navigate(user.role === 'teacher' ? '/teacher' : '/student')
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', width: 400, height: 400, background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div className="auth-card animate-fade-in-up">
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-2)' }}>
          <span style={{ fontSize: '2rem' }}>🚀</span>
        </div>
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join the adaptive learning platform</p>

        {error && (
          <div style={{ padding: 'var(--space-3)', background: 'var(--error-bg)', borderRadius: 'var(--radius-md)', color: 'var(--error)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-4)', textAlign: 'center' }}>
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input id="register-name" className="form-input" value={form.full_name} onChange={(e) => update('full_name', e.target.value)} placeholder="John Doe" required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input id="register-email" className="form-input" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input id="register-password" className="form-input" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Min 6 characters" required />
          </div>

          <div className="form-group">
            <label className="form-label">I am a…</label>
            <div className="role-selector">
              <button type="button" className={`role-option ${form.role === 'student' ? 'active' : ''}`} onClick={() => update('role', 'student')}>
                <span className="role-icon">🎓</span>
                <span className="role-name">Student</span>
              </button>
              <button type="button" className={`role-option ${form.role === 'teacher' ? 'active' : ''}`} onClick={() => update('role', 'teacher')}>
                <span className="role-icon">👨‍🏫</span>
                <span className="role-name">Teacher</span>
              </button>
            </div>
          </div>

          <button id="register-submit" className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? '⏳ Creating…' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  )
}
