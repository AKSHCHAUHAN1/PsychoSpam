"""
stats.py — Statistical Analysis Engine

Performs all Unit II + Unit III analyses on the enriched dataset.
Returns JSON-serializable dicts for API consumption.
"""

import numpy as np
import pandas as pd
from scipy import stats
from typing import Dict, List
import warnings
warnings.filterwarnings('ignore')

PSYCHO_DIMS = ['urgency', 'fear', 'greed', 'authority', 'scarcity', 'social_proof']
ALL_NUMERIC  = PSYCHO_DIMS + [
    'manipulation_score', 'shannon_entropy', 'lexical_diversity',
    'emotional_intensity', 'message_length', 'word_count',
    'exclamation_count', 'capital_ratio', 'capital_count', 'digit_count'
]


def safe_float(v):
    """Convert numpy types to Python float, handling NaN/Inf."""
    if v is None:
        return None
    try:
        f = float(v)
        return None if (np.isnan(f) or np.isinf(f)) else round(f, 6)
    except Exception:
        return None


def descriptive_stats(df: pd.DataFrame) -> Dict:
    """Full descriptive statistics split by class."""
    result = {}
    for feat in ALL_NUMERIC:
        if feat not in df.columns:
            continue
        feat_data = {}
        for label in ['spam', 'ham', 'all']:
            sub = df if label == 'all' else df[df['label'] == label]
            s   = sub[feat].dropna()
            if len(s) == 0:
                continue
            q1, q3 = float(s.quantile(0.25)), float(s.quantile(0.75))
            feat_data[label] = {
                'count'   : int(len(s)),
                'mean'    : safe_float(s.mean()),
                'median'  : safe_float(s.median()),
                'std'     : safe_float(s.std()),
                'variance': safe_float(s.var()),
                'min'     : safe_float(s.min()),
                'max'     : safe_float(s.max()),
                'q1'      : safe_float(q1),
                'q3'      : safe_float(q3),
                'iqr'     : safe_float(q3 - q1),
                'cv_pct'  : safe_float(s.std() / s.mean() * 100) if s.mean() != 0 else None,
                'skewness': safe_float(float(stats.skew(s))),
                'kurtosis': safe_float(float(stats.kurtosis(s))),
            }
        result[feat] = feat_data
    return result


def hypothesis_tests(df: pd.DataFrame) -> Dict:
    """Run all hypothesis tests between spam and ham."""
    spam_df = df[df['label'] == 'spam']
    ham_df  = df[df['label'] == 'ham']
    results = []

    for feat in ALL_NUMERIC:
        if feat not in df.columns:
            continue
        a = ham_df[feat].dropna().values
        b = spam_df[feat].dropna().values
        if len(a) < 5 or len(b) < 5:
            continue

        # Levene test
        _, p_lev = stats.levene(a, b)
        equal_var = p_lev > 0.05

        # t-test
        t_stat, t_p = stats.ttest_ind(a, b, equal_var=equal_var)

        # Mann-Whitney U
        u_stat, u_p = stats.mannwhitneyu(a, b, alternative='two-sided')

        # Cohen's d
        na, nb = len(a), len(b)
        pooled = np.sqrt(((na-1)*a.std(ddof=1)**2 + (nb-1)*b.std(ddof=1)**2) / (na+nb-2))
        d = float((b.mean() - a.mean()) / pooled) if pooled != 0 else 0.0
        effect = ('large' if abs(d) >= 0.8 else
                  'medium' if abs(d) >= 0.5 else
                  'small'  if abs(d) >= 0.2 else 'negligible')

        results.append({
            'feature'    : feat,
            'ham_mean'   : safe_float(a.mean()),
            'spam_mean'  : safe_float(b.mean()),
            'mean_diff'  : safe_float(b.mean() - a.mean()),
            't_stat'     : safe_float(t_stat),
            't_pval'     : safe_float(t_p),
            'mw_stat'    : safe_float(u_stat),
            'mw_pval'    : safe_float(u_p),
            'cohens_d'   : safe_float(d),
            'effect_size': effect,
            'significant': bool(t_p < 0.05),
            'stars'      : ('***' if t_p < 0.001 else '**' if t_p < 0.01
                            else '*' if t_p < 0.05 else 'ns'),
        })

    return {
        'tests'        : results,
        'significant'  : [r for r in results if r['significant']],
        'not_significant': [r for r in results if not r['significant']],
    }


def chi_square_tests(df: pd.DataFrame) -> List[Dict]:
    """Chi-square for binary + binned features."""
    from scipy.stats import chi2_contingency
    results = []

    binary_features = ['has_link', 'has_number']
    for feat in binary_features:
        if feat not in df.columns:
            continue
        ct = pd.crosstab(df['label'], df[feat])
        if ct.shape[1] < 2:
            continue
        chi2, p, dof, _ = chi2_contingency(ct)
        n  = ct.values.sum()
        r, c = ct.shape
        cramers_v = float(np.sqrt(chi2 / (n * (min(r, c) - 1))))
        results.append({
            'feature'   : feat,
            'chi2'      : safe_float(chi2),
            'p_value'   : safe_float(p),
            'dof'       : int(dof),
            'cramers_v' : safe_float(cramers_v),
            'significant': bool(p < 0.05),
        })

    # Also test dominant_tactic distribution
    if 'dominant_tactic' in df.columns:
        ct2 = pd.crosstab(df['label'], df['dominant_tactic'])
        chi2, p, dof, _ = chi2_contingency(ct2)
        n = ct2.values.sum()
        r, c = ct2.shape
        cramers_v = float(np.sqrt(chi2 / (n * (min(r, c) - 1))))
        results.append({
            'feature'   : 'dominant_tactic',
            'chi2'      : safe_float(chi2),
            'p_value'   : safe_float(p),
            'dof'       : int(dof),
            'cramers_v' : safe_float(cramers_v),
            'significant': bool(p < 0.05),
        })

    return results


def correlation_matrix(df: pd.DataFrame) -> Dict:
    """Pearson and Spearman correlation matrices for psycholinguistic features."""
    cols = [c for c in (PSYCHO_DIMS + ['manipulation_score', 'message_length',
             'exclamation_count', 'capital_ratio', 'shannon_entropy',
             'lexical_diversity']) if c in df.columns]

    sub = df[cols].dropna()

    def _matrix_to_dict(mat, columns):
        return {
            'features': columns,
            'matrix': [[safe_float(mat.iloc[i, j]) for j in range(len(columns))]
                       for i in range(len(columns))]
        }

    pearson  = sub.corr(method='pearson')
    spearman = sub.corr(method='spearman')

    return {
        'pearson' : _matrix_to_dict(pearson,  cols),
        'spearman': _matrix_to_dict(spearman, cols),
    }


def tactic_distribution(df: pd.DataFrame) -> Dict:
    """Distribution of dominant manipulation tactics by class."""
    if 'dominant_tactic' not in df.columns:
        return {}

    result = {}
    for label in ['spam', 'ham', 'all']:
        sub = df if label == 'all' else df[df['label'] == label]
        counts = sub['dominant_tactic'].value_counts().to_dict()
        total  = len(sub)
        result[label] = {k: {'count': int(v), 'pct': round(v/total*100, 2)}
                         for k, v in counts.items()}
    return result


def manipulation_score_distribution(df: pd.DataFrame) -> Dict:
    """Histogram data for manipulation score by class."""
    bins  = list(range(0, 105, 5))
    result = {}
    for label in ['spam', 'ham']:
        sub   = df[df['label'] == label]['manipulation_score'].dropna()
        hist, edges = np.histogram(sub, bins=bins)
        result[label] = {
            'bins' : [round(float(e), 1) for e in edges[:-1]],
            'counts': [int(c) for c in hist],
            'mean'  : safe_float(sub.mean()),
            'median': safe_float(sub.median()),
            'std'   : safe_float(sub.std()),
        }
    return result
