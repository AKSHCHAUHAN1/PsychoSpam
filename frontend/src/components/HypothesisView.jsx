// HypothesisView.jsx — Hypothesis Testing Results
import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { useAPI } from '../hooks/useAPI.js'
import { Card, LoadingState, ErrorState, SectionHeader, Badge, DataTable } from './UI.jsx'

const EFFECT_COLOR = { large:'#FF1744', medium:'#FFB300', small:'#00E5FF', negligible:'#444466' }

export default function HypothesisView() {
  const { data, loading, error, refetch } = useAPI('/hypothesis')
  const [activeTab, setActiveTab] = useState('ttest')

  if (loading) return <LoadingState message="Running hypothesis tests..." />
  if (error)   return <ErrorState error={error} onRetry={refetch} />

  const { ttest, chisquare } = data
  const tests = ttest?.tests || []

  const pvalData = tests.map(t => ({
    name: t.feature.replace(/_/g, ' '),
    val:  t.t_pval > 0 ? -Math.log10(t.t_pval) : 0,
    sig:  t.significant,
    effect: t.effect_size,
    stars:  t.stars,
    feature: t.feature,
  })).sort((a, b) => b.val - a.val)

  const cohenData = tests.map(t => ({
    name:   t.feature.replace(/_/g, ' '),
    d:      t.cohens_d || 0,
    effect: t.effect_size,
    feature: t.feature,
  })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))

  const tableRows = tests.map(t => [
    t.feature.replace(/_/g, ' '),
    t.ham_mean?.toFixed(3),
    t.spam_mean?.toFixed(3),
    t.mean_diff > 0 ? `+${t.mean_diff?.toFixed(3)}` : t.mean_diff?.toFixed(3),
    t.t_stat?.toFixed(3),
    t.t_pval < 0.001 ? '<0.001' : t.t_pval?.toFixed(4),
    t.cohens_d?.toFixed(3),
    <Badge key={t.feature} color={t.effect_size === 'large' ? 'red' : t.effect_size === 'medium' ? 'amber' : 'cyan'}>{t.effect_size}</Badge>,
    <Badge key={`sig-${t.feature}`} color={t.significant ? 'red' : 'green'}>{t.stars}</Badge>,
  ])

  return (
    <div>
      <SectionHeader
        tag="02 — HYPOTHESIS TESTING"
        title="Statistical Significance Analysis"
        description="Independent samples t-test, Mann-Whitney U, Chi-Square and ANOVA testing whether psycholinguistic features significantly differ between spam and ham. Backed by effect sizes (Cohen's d) and p-values."
      />

      {/* Summary counts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Features Tested',   value: tests.length,                                          accent: 'cyan' },
          { label: 'Significant (p<.05)', value: ttest?.significant?.length,                          accent: 'red' },
          { label: 'Large Effect',       value: tests.filter(t => t.effect_size === 'large').length,  accent: 'red' },
          { label: 'Chi-Square Tests',   value: chisquare?.length,                                    accent: 'amber' },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px 16px' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: s.accent === 'red' ? 'var(--red)' : s.accent === 'amber' ? 'var(--amber)' : 'var(--cyan)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card title="-log₁₀(p-value)" subtitle="Higher = more statistically significant. Dashed = α=0.05 threshold.">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={pvalData} layout="vertical" margin={{ left: 120, right: 40 }}>
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={120} />
              <Tooltip formatter={(v, _, p) => [`-log₁₀p = ${v.toFixed(2)}  (${p.payload.stars})`, '']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <ReferenceLine x={-Math.log10(0.05)} stroke="#FFB300" strokeDasharray="4 2" />
              <Bar dataKey="val" radius={[0,4,4,0]}>
                {pvalData.map((d, i) => <Cell key={i} fill={d.sig ? '#FF1744' : '#444466'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Cohen's d Effect Size" subtitle="Practical significance: small < 0.2, medium < 0.8, large ≥ 0.8">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={cohenData} layout="vertical" margin={{ left: 120, right: 20 }}>
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={120} />
              <ReferenceLine x={0} stroke="var(--text-muted)" />
              <ReferenceLine x={0.8} stroke="#FF1744" strokeDasharray="3 3" />
              <ReferenceLine x={-0.8} stroke="#FF1744" strokeDasharray="3 3" />
              <Tooltip formatter={v => [`d = ${v.toFixed(3)}`, "Cohen's d"]} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Bar dataKey="d" radius={[0,4,4,0]}>
                {cohenData.map((d, i) => <Cell key={i} fill={EFFECT_COLOR[d.effect] || 'var(--cyan)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Chi-Square Results */}
      {chisquare?.length > 0 && (
        <Card title="Chi-Square Tests of Independence" subtitle="Testing whether binary/categorical features are independent of spam/ham class" style={{ marginBottom: 20 }}>
          <DataTable
            headers={['Feature', 'χ² Statistic', 'p-value', 'DoF', "Cramér's V", 'Significant']}
            rows={chisquare.map(r => [
              r.feature.replace(/_/g, ' '),
              r.chi2?.toFixed(4),
              r.p_value < 0.001 ? '<0.001' : r.p_value?.toFixed(4),
              r.dof,
              r.cramers_v?.toFixed(4),
              <Badge key={r.feature} color={r.significant ? 'red' : 'green'}>{r.significant ? '✓ YES' : '✗ NO'}</Badge>,
            ])}
          />
        </Card>
      )}

      {/* Full Results Table */}
      <Card title="Complete t-Test Results Table" subtitle="All features — sorted by -log₁₀(p-value)">
        <DataTable
          headers={['Feature', 'Ham μ', 'Spam μ', 'Δ Mean', 't-stat', 'p-value', "Cohen's d", 'Effect', 'Sig']}
          rows={tableRows}
        />
      </Card>
    </div>
  )
}
