// InfoTheory.jsx — Information Theory Analysis
import React from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts'
import { useAPI } from '../hooks/useAPI.js'
import { Card, LoadingState, ErrorState, SectionHeader, StatTile, Badge, DataTable } from './UI.jsx'

export default function InfoTheory() {
  const { data, loading, error, refetch } = useAPI('/information')

  if (loading) return <LoadingState message="Computing information-theoretic metrics..." />
  if (error)   return <ErrorState error={error} onRetry={refetch} />

  const miData = (data.mi_ranking || []).map(d => ({
    name:  d.feature.replace(/_/g, ' '),
    mi:    d.mi || 0,
  })).sort((a, b) => b.mi - a.mi)

  const topSpam = (data.top_spam_words || []).slice(0, 15)
  const topHam  = (data.top_ham_words  || []).slice(0, 15)

  return (
    <div>
      <SectionHeader
        tag="03 — INFORMATION THEORY"
        title="Shannon Entropy & Mutual Information"
        description="Novel information-theoretic analysis: Shannon entropy quantifies linguistic complexity, mutual information measures how much each feature reduces uncertainty about the spam/ham class, and KL divergence measures the statistical distance between spam and ham word distributions."
      />

      {/* Key IT Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 24 }}>
        <StatTile label="Entropy (Spam)" value={data.entropy_spam?.toFixed(4)} sub="bits" accent="red" />
        <StatTile label="Entropy (Ham)"  value={data.entropy_ham?.toFixed(4)}  sub="bits" accent="green" />
        <StatTile label="Entropy Diff"   value={data.entropy_diff?.toFixed(4)} sub="ham - spam" accent="cyan" />
        <StatTile label="KL Div S→H"     value={data.kl_spam_vs_ham?.toFixed(4)} sub="bits" accent="amber" />
        <StatTile label="KL Div H→S"     value={data.kl_ham_vs_spam?.toFixed(4)} sub="bits" accent="amber" />
        <StatTile label="Jensen-Shannon" value={data.jensen_shannon_div?.toFixed(4)} sub="JSD [0,1]" accent="purple" />
      </div>

      {/* Entropy Explanation */}
      <Card title="Information-Theoretic Interpretation" accent="cyan" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          {[
            { label: 'Shannon Entropy', color: 'var(--cyan)', text: `H(spam)=${data.entropy_spam?.toFixed(4)} bits vs H(ham)=${data.entropy_ham?.toFixed(4)} bits. ${data.entropy_ham > data.entropy_spam ? 'Ham messages have higher entropy — richer, more varied vocabulary. Spam is more repetitive.' : 'Spam messages have higher entropy — uses a wider variety of deceptive language.'}` },
            { label: 'KL Divergence',   color: 'var(--amber)', text: `D_KL(spam||ham)=${data.kl_spam_vs_ham?.toFixed(4)} bits. High KL divergence confirms spam and ham word distributions are statistically very different — they come from distinct linguistic sources.` },
            { label: 'Jensen-Shannon',  color: 'var(--purple)', text: `JSD=${data.jensen_shannon_div?.toFixed(4)} (range 0–1). ${data.jensen_shannon_div > 0.3 ? 'High JSD indicates strong distributional separation — spam and ham are linguistically distinct enough to be reliably separated.' : 'Moderate JSD — some vocabulary overlap exists between spam and ham.'}` },
          ].map(item => (
            <div key={item.label}>
              <div style={{ color: item.color, fontWeight: 600, marginBottom: 6 }}>{item.label}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 11, lineHeight: 1.7 }}>{item.text}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Mutual Information chart */}
      <Card title="Mutual Information: Feature vs Label" subtitle="I(feature; label) in bits — how much each feature reduces uncertainty about spam/ham class" style={{ marginBottom: 20 }}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={miData} layout="vertical" margin={{ left: 160, right: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} label={{ value: 'MI (bits)', position: 'insideBottom', fill: 'var(--text-muted)', fontSize: 10 }} />
            <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} width={160} />
            <Tooltip formatter={v => [`${v.toFixed(6)} bits`, 'Mutual Information']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-glow)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
            <Bar dataKey="mi" name="MI (bits)" radius={[0, 4, 4, 0]}>
              {miData.map((d, i) => <Cell key={i} fill={i < 3 ? '#FF1744' : i < 7 ? '#FFB300' : '#00E5FF'} opacity={0.8 + (i === 0 ? 0.2 : 0)} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Top PMI Words */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card title="Top Spam-Indicative Words" subtitle="Highest PMI(word, spam) — words most informative for identifying spam">
          <DataTable
            headers={['Word', 'PMI Score', 'Spam Count', 'Ham Count']}
            rows={topSpam.map(w => [
              <span key={w.word} style={{ color: 'var(--red)', fontFamily: 'var(--font-mono)' }}>{w.word}</span>,
              w.pmi_spam?.toFixed(4),
              w.spam_count,
              w.ham_count,
            ])}
          />
        </Card>

        <Card title="Top Ham-Indicative Words" subtitle="Highest PMI(word, ham) — words most informative for identifying genuine messages">
          <DataTable
            headers={['Word', 'PMI Score', 'Ham Count', 'Spam Count']}
            rows={topHam.map(w => [
              <span key={w.word} style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)' }}>{w.word}</span>,
              w.pmi_ham?.toFixed(4),
              w.ham_count,
              w.spam_count,
            ])}
          />
        </Card>
      </div>
    </div>
  )
}
