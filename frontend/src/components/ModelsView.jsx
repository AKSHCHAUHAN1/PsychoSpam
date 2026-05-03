// ModelsView.jsx — ML Model Comparison across Feature Sets
import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line, CartesianGrid, Legend } from 'recharts'
import { useAPI } from '../hooks/useAPI.js'
import { Card, LoadingState, ErrorState, SectionHeader, Badge, StatTile, DataTable } from './UI.jsx'

const MODEL_COLORS  = { 'Logistic (L1)': 'var(--red)', 'Logistic (L2)': 'var(--cyan)', 'Random Forest': 'var(--green)', 'Gradient Boost': 'var(--amber)' }
const FS_COLORS     = { 'Psycholinguistic Only': 'var(--purple)', 'TF-IDF Only': 'var(--cyan)', 'Combined (Psycho+TFIDF)': 'var(--green)' }

export default function ModelsView() {
  const { data, loading, error, refetch } = useAPI('/models')
  const [selFS, setSelFS] = useState(null)

  if (loading) return <LoadingState message="Training and evaluating all models... (~30s)" />
  if (error)   return <ErrorState error={error} onRetry={refetch} />

  const { results, feature_importance, feature_sets, models } = data

  // If no selFS chosen, default to first
  const activeFS = selFS || feature_sets?.[0]

  // Build comparison data across feature sets for a given metric
  const buildComparison = (metric) => {
    return models.map(m => {
      const row = { model: m }
      ;(feature_sets || []).forEach(fs => {
        row[fs.replace(' Only', '').replace(' (Psycho+TFIDF)', ' Combined')] = results?.[fs]?.[m]?.[metric] || 0
      })
      return row
    })
  }

  const aucData = buildComparison('auc')
  const f1Data  = buildComparison('f1_spam')
  const cvData  = buildComparison('cv_f1_mean')

  // Build table rows for the active feature set
  const tableRows = (models || []).map(m => {
    const r = results?.[activeFS]?.[m] || {}
    return [
      m,
      r.accuracy?.toFixed(4),
      r.precision_spam?.toFixed(4),
      r.recall_spam?.toFixed(4),
      r.f1_spam?.toFixed(4),
      r.auc?.toFixed(4),
      r.cv_f1_mean?.toFixed(4) + ' ±' + r.cv_f1_std?.toFixed(4),
      r.aic?.toFixed(0),
      r.bic?.toFixed(0),
    ]
  })

  const confMatrix = (model) => {
    const cm = results?.[activeFS]?.[model]?.confusion_matrix || [[0,0],[0,0]]
    return cm
  }

  const bestModel = (models || []).reduce((best, m) => {
    const auc = results?.[activeFS]?.[m]?.auc || 0
    return auc > (results?.[activeFS]?.[best]?.auc || 0) ? m : best
  }, models?.[0] || '')

  return (
    <div>
      <SectionHeader
        tag="04 — ML MODELS"
        title="Multi-Feature-Set Model Comparison"
        description="Key novel comparison: Psycholinguistic-Only features vs TF-IDF baseline vs Combined. This quantifies the standalone predictive power of our novel Cialdini features — without any word-level NLP."
      />

      {/* Feature set selector */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {(feature_sets || []).map(fs => (
          <button key={fs} onClick={() => setSelFS(fs)} style={{
            background: activeFS === fs ? `${FS_COLORS[fs]}22` : 'var(--bg-card)',
            border: `1px solid ${activeFS === fs ? FS_COLORS[fs] : 'var(--border)'}`,
            color: activeFS === fs ? FS_COLORS[fs] : 'var(--text-secondary)',
            fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.05em',
            padding: '8px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            transition: 'all 0.15s',
          }}>{fs}</button>
        ))}
      </div>

      {/* Stats row for active FS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        <StatTile label="Best AUC"       value={(results?.[activeFS]?.[bestModel]?.auc || 0).toFixed(4)} sub={bestModel} accent="cyan" />
        <StatTile label="Best Accuracy"  value={(results?.[activeFS]?.[bestModel]?.accuracy || 0).toFixed(4)} sub="test set" accent="green" />
        <StatTile label="Best F1 (Spam)" value={(results?.[activeFS]?.[bestModel]?.f1_spam || 0).toFixed(4)} sub="spam class" accent="red" />
        <StatTile label="Best CV F1"     value={(results?.[activeFS]?.[bestModel]?.cv_f1_mean || 0).toFixed(4)} sub="5-fold" accent="amber" />
      </div>

      {/* AUC comparison across feature sets */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card title="AUC Comparison: All Feature Sets" subtitle="Key finding: Psycholinguistic-Only AUC vs TF-IDF-Only AUC">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={aucData} margin={{ top: 4 }}>
              <XAxis dataKey="model" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis domain={[0.5, 1]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontFamily: 'var(--font-mono)', fontSize: 10 }} />
              {(feature_sets || []).map(fs => {
                const key = fs.replace(' Only', '').replace(' (Psycho+TFIDF)', ' Combined')
                return <Bar key={fs} dataKey={key} fill={FS_COLORS[fs]} opacity={0.85} radius={[4,4,0,0]} />
              })}
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Cross-Validated F1 Score" subtitle="5-fold CV F1 — more reliable than single test split">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={cvData} margin={{ top: 4 }}>
              <XAxis dataKey="model" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis domain={[0, 1]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontFamily: 'var(--font-mono)', fontSize: 10 }} />
              {(feature_sets || []).map(fs => {
                const key = fs.replace(' Only', '').replace(' (Psycho+TFIDF)', ' Combined')
                return <Bar key={fs} dataKey={key} fill={FS_COLORS[fs]} opacity={0.85} radius={[4,4,0,0]} />
              })}
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Feature Importance */}
      {feature_importance?.length > 0 && (
        <Card title="Psycholinguistic Feature Importance" subtitle="Random Forest importance on Psycholinguistic-Only features — what drives spam classification?" style={{ marginBottom: 20 }}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={feature_importance.slice(0, 15)} layout="vertical" margin={{ left: 160, right: 30 }}>
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis type="category" dataKey="feature" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={160} />
              <Tooltip formatter={v => [`${(v*100).toFixed(2)}%`, 'Importance']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                {feature_importance.slice(0, 15).map((d, i) => <Cell key={i} fill={i === 0 ? '#FF1744' : i < 3 ? '#FFB300' : '#00E5FF'} opacity={1 - i * 0.03} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Full Results Table */}
      <Card title={`Model Metrics — ${activeFS}`} subtitle="Sorted by AUC. AIC/BIC: lower = better model selection criterion.">
        <DataTable
          headers={['Model', 'Accuracy', 'Precision', 'Recall', 'F1 (Spam)', 'AUC', 'CV F1 (5-fold)', 'AIC', 'BIC']}
          rows={tableRows}
        />
      </Card>
    </div>
  )
}
