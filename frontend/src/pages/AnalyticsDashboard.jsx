import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import api from '../services/api'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, RadialLinearScale, Filler, Tooltip, Legend, Title,
} from 'chart.js'
import { Bar, Line, Doughnut, Radar } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, RadialLinearScale, Filler, Tooltip, Legend, Title
)

// Dark theme defaults for Chart.js
ChartJS.defaults.color = '#94a3b8'
ChartJS.defaults.borderColor = 'rgba(255,255,255,0.06)'

const navItems = [
  { path: '/teacher', label: 'Dashboard', icon: '🏠' },
  { path: '/analytics', label: 'Analytics (EDA)', icon: '📊' },
]

export default function AnalyticsDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [scoreData, setScoreData] = useState(null)
  const [topicData, setTopicData] = useState(null)
  const [engagementData, setEngagementData] = useState(null)
  const [completionData, setCompletionData] = useState(null)
  const [deviceData, setDeviceData] = useState(null)
  const [studentSummary, setStudentSummary] = useState(null)
  const [cacheStats, setCacheStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [score, topic, engagement, completion, device, summary, cache] = await Promise.all([
          api.get('/api/eda/score-distribution'),
          api.get('/api/eda/topic-performance'),
          api.get('/api/eda/engagement-trends'),
          api.get('/api/eda/completion-rates'),
          api.get('/api/eda/device-analytics'),
          api.get('/api/eda/student-summary'),
          api.get('/api/cache/stats'),
        ])
        setScoreData(score.data)
        setTopicData(topic.data)
        setEngagementData(engagement.data)
        setCompletionData(completion.data)
        setDeviceData(device.data)
        setStudentSummary(summary.data)
        setCacheStats(cache.data)
      } catch (err) {
        console.error('Failed to fetch EDA data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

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

  // ── Chart configs ──────────────────────────────────────────────
  const scoreChartData = {
    labels: scoreData?.data?.map(d => d.range) || [],
    datasets: [{
      label: 'Students',
      data: scoreData?.data?.map(d => d.count) || [],
      backgroundColor: 'rgba(124, 58, 237, 0.5)',
      borderColor: '#7c3aed',
      borderWidth: 1,
      borderRadius: 6,
    }],
  }

  const topicChartData = {
    labels: topicData?.data?.map(d => d.topic) || [],
    datasets: [{
      label: 'Average Score',
      data: topicData?.data?.map(d => d.avg_score) || [],
      backgroundColor: 'rgba(6, 182, 212, 0.2)',
      borderColor: '#06b6d4',
      borderWidth: 2,
      pointBackgroundColor: '#06b6d4',
    }],
  }

  const engagementChartData = {
    labels: engagementData?.data?.map(d => d.date?.slice(5)) || [],
    datasets: [
      {
        label: 'Total Events',
        data: engagementData?.data?.map(d => d.events) || [],
        borderColor: '#7c3aed',
        backgroundColor: 'rgba(124, 58, 237, 0.1)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Unique Students',
        data: engagementData?.data?.map(d => d.unique_students) || [],
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  }

  const completionChartData = {
    labels: completionData?.data?.map(d => d.title?.slice(0, 25)) || [],
    datasets: [{
      label: 'Completion Rate %',
      data: completionData?.data?.map(d => d.rate) || [],
      backgroundColor: completionData?.data?.map(d =>
        d.rate >= 70 ? 'rgba(16, 185, 129, 0.5)' :
        d.rate >= 40 ? 'rgba(245, 158, 11, 0.5)' :
        'rgba(239, 68, 68, 0.5)'
      ) || [],
      borderColor: completionData?.data?.map(d =>
        d.rate >= 70 ? '#10b981' : d.rate >= 40 ? '#f59e0b' : '#ef4444'
      ) || [],
      borderWidth: 1,
      borderRadius: 4,
    }],
  }

  const deviceChartData = {
    labels: deviceData?.data?.map(d => d.device) || [],
    datasets: [{
      data: deviceData?.data?.map(d => d.count) || [],
      backgroundColor: ['rgba(124,58,237,0.6)', 'rgba(6,182,212,0.6)', 'rgba(245,158,11,0.6)', 'rgba(16,185,129,0.6)'],
      borderColor: ['#7c3aed', '#06b6d4', '#f59e0b', '#10b981'],
      borderWidth: 2,
    }],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { family: 'Inter' } } },
    },
  }

  return (
    <div className="layout-dashboard">
      <Navbar items={navItems} />

      <div className="layout-main">
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, marginBottom: 'var(--space-2)' }}>
            📊 EDA Analytics Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            Exploratory Data Analysis — aggregated insights from student performance, engagement, and device usage.
          </p>
        </div>

        {/* Charts Grid */}
        <div className="grid-2" style={{ marginBottom: 'var(--space-6)' }}>
          {/* Score Distribution */}
          <div className="chart-container">
            <div className="chart-title">📊 Score Distribution</div>
            <div className="chart-desc">{scoreData?.description}</div>
            <div style={{ height: 280 }}>
              <Bar data={scoreChartData} options={{ ...chartOptions, indexAxis: 'x' }} />
            </div>
          </div>

          {/* Topic Performance */}
          <div className="chart-container">
            <div className="chart-title">🎯 Topic-wise Performance</div>
            <div className="chart-desc">{topicData?.description}</div>
            <div style={{ height: 280 }}>
              <Radar data={topicChartData} options={chartOptions} />
            </div>
          </div>

          {/* Engagement Trends */}
          <div className="chart-container">
            <div className="chart-title">📈 Engagement Trends</div>
            <div className="chart-desc">{engagementData?.description}</div>
            <div style={{ height: 280 }}>
              <Line data={engagementChartData} options={chartOptions} />
            </div>
          </div>

          {/* Device Analytics */}
          <div className="chart-container">
            <div className="chart-title">📱 Device Usage (IoT Simulation)</div>
            <div className="chart-desc">{deviceData?.description}</div>
            <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 250, height: 250 }}>
                <Doughnut data={deviceChartData} options={{ ...chartOptions, cutout: '60%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Completion Rates (full width) */}
        <div className="chart-container" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="chart-title">✅ Content Completion Rates</div>
          <div className="chart-desc">{completionData?.description}</div>
          <div style={{ height: 320 }}>
            <Bar data={completionChartData} options={{ ...chartOptions, indexAxis: 'y' }} />
          </div>
        </div>

        {/* Student Summary Table */}
        <div className="glass-card-static" style={{ marginBottom: 'var(--space-6)' }}>
          <h3 className="section-title">👥 Student Learning Summary</h3>
          <p className="chart-desc">{studentSummary?.description}</p>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Avg Score</th>
                  <th>Time (min)</th>
                  <th>Completed</th>
                  <th>Quizzes</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {studentSummary?.data?.map(s => (
                  <tr key={s.student_id}>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td>
                      <span style={{ color: s.avg_score >= 70 ? 'var(--success)' : s.avg_score >= 50 ? 'var(--warning)' : 'var(--error)', fontWeight: 600 }}>
                        {s.avg_score}%
                      </span>
                    </td>
                    <td>{s.total_time_min}</td>
                    <td>{s.content_completed}</td>
                    <td>{s.quiz_attempts}</td>
                    <td>
                      <span className={`badge ${s.avg_score >= 70 ? 'badge-success' : s.avg_score >= 50 ? 'badge-warning' : 'badge-error'}`}>
                        {s.avg_score >= 70 ? 'Excelling' : s.avg_score >= 50 ? 'On Track' : 'Needs Help'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Cache Stats */}
        {cacheStats && (
          <div className="glass-card-static">
            <h3 className="section-title">⚡ Edge Cache Performance</h3>
            <div className="grid-4">
              <div className="stat-card">
                <div className="stat-value">{cacheStats.hits}</div>
                <div className="stat-label">Cache Hits</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{cacheStats.misses}</div>
                <div className="stat-label">Cache Misses</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{cacheStats.hit_rate}%</div>
                <div className="stat-label">Hit Rate</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{cacheStats.cached_keys}</div>
                <div className="stat-label">Cached Items</div>
              </div>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-4)', lineHeight: 1.6 }}>
              {cacheStats.explanation?.concept}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
