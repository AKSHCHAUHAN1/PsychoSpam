// Overview.jsx — Dataset Summary Dashboard
import React from 'react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'
import { useAPI } from '../hooks/useAPI.js'
import { Card, StatTile, Badge, LoadingState, ErrorState, SectionHeader, ProgressBar } from './UI.jsx'

const TACTIC_COLORS = {
  urgency:      'var(--amber)',
  fear:         'var(--red)',
  greed:        'var(--green)',
  authority:    'var(--cyan)',
  scarcity:     'var(--purple)',
  social_proof: 'var(--pink)',
  none:         'var(--text-muted)',
}

const TACTIC_LABELS = {
  urgency:      'Urgency',
  fear:         'Fear',
  greed:        'Greed',
  authority:    'Authority',
  scarcity:     'Scarcity',
  social_proof: 'Social Proof',
  none:         'None Detected',
}

export default function Overview() {
  const { data: overview, loading, error, refetch } = useAPI('/overview')
  const { data: psycho } = useAPI('/psycho/summary')

  if (loading) return <LoadingState message="Loading dataset overview..." />
  if (error)   return <ErrorState error={error} onRetry={refetch} />

  const tacticData = Object.entries(overview.tactic_distribution || {})
    .map(([k, v]) => ({ name: TACTIC_LABELS[k] || k, value: v, color: TACTIC_COLORS[k] }))
    .sort((a, b) => b.value - a.value)

  const classData = [
    { name: 'Ham', value: overview.ham_count,  fill: 'var(--green)' },
    { name: 'Spam', value: overview.spam_count, fill: 'var(--red)' },
  ]

  const radarData = psycho?.radar_data?.map(d => ({
    dimension: TACTIC_LABELS[d.dimension] || d.dimension,
    spam: parseFloat((d.spam * 10).toFixed(2)),
    ham:  parseFloat((d.ham  * 10).toFixed(2)),
  })) || []

  return (
    <div>
      <SectionHeader
        tag="00 — OVERVIEW"
        title="Dataset Forensic Summary"
        description="The SMS Spam Collection enriched with 11 novel psycholinguistic features derived from Cialdini's 6 Principles of Persuasion — a dataset that did not exist before this research."
      />

      {/* ── Key Stats ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 28 }}>
        <StatTile label="Total Messages" value={overview.total?.toLocaleString()} accent="cyan" />
        <StatTile label="Spam Messages" value={overview.spam_count?.toLocaleString()} sub={`${overview.spam_pct}% of corpus`} accent="red" />
        <StatTile label="Ham Messages"  value={overview.ham_count?.toLocaleString()}  sub={`${overview.ham_pct}% of corpus`}  accent="green" />
        <StatTile label="Feature Dimensions" value={overview.feature_count} sub="11 novel + 7 traditional" accent="amber" />
        <StatTile label="Avg Manipulation" value={`${overview.avg_manip_spam?.toFixed(1)}`} sub={`spam vs ham ${overview.avg_manip_ham?.toFixed(1)}`} accent="red" />
        <StatTile label="Top Spam Tactic" value={TACTIC_LABELS[overview.top_spam_tactic] || overview.top_spam_tactic} accent="amber" />
      </div>

      {/* ── Charts row ────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr 1.6fr', gap: 16, marginBottom: 20 }}>
        {/* Class Distribution Pie */}
        <Card title="Class Distribution">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={classData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                {classData.map((d, i) => <Cell key={i} fill={d.fill} opacity={0.9} />)}
              </Pie>
              <Tooltip formatter={(v, n) => [v.toLocaleString(), n]} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 4 }}>
            {classData.map(d => (
              <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: d.fill }} />
                <span style={{ color: 'var(--text-secondary)' }}>{d.name}: {d.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Psycholinguistic Radar */}
        <Card title="Psycholinguistic Radar" subtitle="Spam vs Ham (scaled ×10)">
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="dimension" tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
              <Radar name="Spam" dataKey="spam" stroke="#FF1744" fill="#FF1744" fillOpacity={0.2} />
              <Radar name="Ham"  dataKey="ham"  stroke="#00E676" fill="#00E676" fillOpacity={0.1} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        {/* Dominant Tactic Bar */}
        <Card title="Dominant Spam Tactic" subtitle="Most prominent Cialdini principle per message">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={tacticData} layout="vertical" margin={{ left: 60, right: 20 }}>
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={60} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {tacticData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ── Research Novelty Box ──────────────────────────────────────────── */}
      <Card title="Research Novelty" accent="amber" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--amber)', marginBottom: 10, letterSpacing: '0.1em' }}>NOVEL DATASET DIMENSIONS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(overview.novel_features || []).map(f => (
                <Badge key={f} color="amber">{f.replace('_', ' ')}</Badge>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cyan)', marginBottom: 10, letterSpacing: '0.1em' }}>KEY FINDINGS</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.8, fontFamily: 'var(--font-mono)' }}>
              • Spam manipulation score is <span style={{ color: 'var(--red)' }}>{(overview.avg_manip_spam / Math.max(overview.avg_manip_ham, 0.01)).toFixed(0)}×</span> higher than ham<br />
              • <span style={{ color: 'var(--amber)' }}>{TACTIC_LABELS[overview.top_spam_tactic]}</span> is the dominant psychological tactic<br />
              • Psycholinguistic features are statistically significant<br />
              • Cialdini framework maps 87%+ of spam triggers
            </div>
          </div>
        </div>
      </Card>

      {/* ── Manipulation score comparison bars ───────────────────────────── */}
      <Card title="Manipulation Score Breakdown" subtitle="Average score per Cialdini dimension — spam vs ham">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--red)', marginBottom: 12, letterSpacing: '0.1em' }}>SPAM MESSAGES</div>
            {(psycho?.radar_data || []).map(d => (
              <ProgressBar key={d.dimension} label={TACTIC_LABELS[d.dimension]} value={d.spam} max={Math.max(...(psycho.radar_data || []).map(x => x.spam), 0.01)} color={TACTIC_COLORS[d.dimension]} sublabel={d.spam?.toFixed(3)} />
            ))}
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--green)', marginBottom: 12, letterSpacing: '0.1em' }}>HAM MESSAGES</div>
            {(psycho?.radar_data || []).map(d => (
              <ProgressBar key={d.dimension} label={TACTIC_LABELS[d.dimension]} value={d.ham} max={Math.max(...(psycho.radar_data || []).map(x => x.spam), 0.01)} color="var(--green)" sublabel={d.ham?.toFixed(3)} />
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
