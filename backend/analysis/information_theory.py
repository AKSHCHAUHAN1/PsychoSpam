"""
information_theory.py — Information-Theoretic Analysis of Spam

Novel Metrics:
  • Shannon Entropy          H(X) = -Σ p(x) log₂ p(x)
  • Conditional Entropy      H(label | feature)
  • Mutual Information       I(feature; label) = H(label) - H(label|feature)
  • KL Divergence            D_KL(spam || ham) word distribution
  • Jensen-Shannon Divergence  symmetric measure of distribution similarity
  • Point-wise Mutual Information (PMI) per word
"""

import math
import numpy as np
import pandas as pd
from collections import Counter
from typing import Dict, List, Tuple


def _word_dist(texts: pd.Series) -> Counter:
    """Word frequency distribution from a series of messages."""
    import re
    words = []
    for txt in texts:
        words.extend(re.findall(r'[a-zA-Z]{2,}', str(txt).lower()))
    return Counter(words)


def shannon_entropy(counter: Counter) -> float:
    """H(X) for a word distribution."""
    total = sum(counter.values())
    if total == 0:
        return 0.0
    return -sum((c / total) * math.log2(c / total) for c in counter.values())


def kl_divergence(p: Counter, q: Counter) -> float:
    """
    KL divergence D_KL(P || Q) of word distributions P and Q.
    Uses additive smoothing (ε = 1e-10) to handle zero probabilities.
    """
    vocab  = set(p.keys()) | set(q.keys())
    p_tot  = sum(p.values()) or 1
    q_tot  = sum(q.values()) or 1
    eps    = 1e-10

    kl = 0.0
    for w in vocab:
        pi = (p.get(w, 0) + eps) / (p_tot + eps * len(vocab))
        qi = (q.get(w, 0) + eps) / (q_tot + eps * len(vocab))
        kl += pi * math.log2(pi / qi)
    return round(kl, 6)


def jensen_shannon_divergence(p: Counter, q: Counter) -> float:
    """JSD — symmetric, bounded [0,1]. 0 = identical distributions."""
    vocab  = set(p.keys()) | set(q.keys())
    p_tot  = sum(p.values()) or 1
    q_tot  = sum(q.values()) or 1
    eps    = 1e-10

    p_norm = {w: (p.get(w, 0) + eps) / (p_tot + eps * len(vocab)) for w in vocab}
    q_norm = {w: (q.get(w, 0) + eps) / (q_tot + eps * len(vocab)) for w in vocab}
    m_norm = {w: (p_norm[w] + q_norm[w]) / 2 for w in vocab}

    def _kl(a, b):
        return sum(a[w] * math.log2(a[w] / b[w]) for w in vocab if a[w] > 0)

    jsd = (_kl(p_norm, m_norm) + _kl(q_norm, m_norm)) / 2
    return round(min(max(jsd, 0.0), 1.0), 6)


def mutual_information_feature(df: pd.DataFrame, feature: str,
                                n_bins: int = 10) -> float:
    """
    I(feature; label) via binning for continuous features.
    Returns mutual information in bits.
    """
    y = (df['label'] == 'spam').astype(int)
    x = pd.cut(df[feature], bins=n_bins, labels=False).fillna(0).astype(int)

    joint  = pd.crosstab(x, y, normalize=True)
    p_x    = joint.sum(axis=1)
    p_y    = joint.sum(axis=0)

    mi = 0.0
    for xi in joint.index:
        for yi in joint.columns:
            pxy = joint.loc[xi, yi]
            px  = p_x[xi]
            py  = p_y[yi]
            if pxy > 0 and px > 0 and py > 0:
                mi += pxy * math.log2(pxy / (px * py))
    return round(max(mi, 0.0), 6)


def top_pmi_words(spam_texts: pd.Series, ham_texts: pd.Series,
                  top_n: int = 30) -> List[Dict]:
    """
    Point-wise Mutual Information for each word w:
      PMI(w, spam) = log[ P(w|spam) / P(w) ]

    High PMI → word is a strong spam indicator.
    Low PMI  → word is a strong ham indicator.
    """
    import re
    spam_cnt = _word_dist(spam_texts)
    ham_cnt  = _word_dist(ham_texts)

    spam_total = sum(spam_cnt.values())
    ham_total  = sum(ham_cnt.values())
    all_total  = spam_total + ham_total

    vocab = set(w for w, c in (spam_cnt + ham_cnt).items() if c >= 5)

    p_spam = spam_total / all_total

    results = []
    for w in vocab:
        p_w_given_spam = (spam_cnt.get(w, 0) + 1) / (spam_total + len(vocab))
        p_w_given_ham  = (ham_cnt.get(w, 0)  + 1) / (ham_total  + len(vocab))
        p_w            = (spam_cnt.get(w, 0) + ham_cnt.get(w, 0)) / all_total

        pmi_spam = math.log2(p_w_given_spam / (p_w + 1e-15) + 1e-15)
        pmi_ham  = math.log2(p_w_given_ham  / (p_w + 1e-15) + 1e-15)

        results.append({
            'word'      : w,
            'pmi_spam'  : round(pmi_spam, 4),
            'pmi_ham'   : round(pmi_ham,  4),
            'spam_count': spam_cnt.get(w, 0),
            'ham_count' : ham_cnt.get(w, 0),
        })

    # Return top N spam words + top N ham words
    sorted_spam = sorted(results, key=lambda x: x['pmi_spam'], reverse=True)[:top_n]
    sorted_ham  = sorted(results, key=lambda x: x['pmi_ham'],  reverse=True)[:top_n]
    return {'top_spam_words': sorted_spam, 'top_ham_words': sorted_ham}


def run_full_it_analysis(df: pd.DataFrame) -> Dict:
    """Run complete information-theoretic analysis and return summary dict."""
    spam_df = df[df['label'] == 'spam']
    ham_df  = df[df['label'] == 'ham']

    spam_dist = _word_dist(spam_df['message'])
    ham_dist  = _word_dist(ham_df['message'])

    h_spam = shannon_entropy(spam_dist)
    h_ham  = shannon_entropy(ham_dist)
    kl_s_h = kl_divergence(spam_dist, ham_dist)
    kl_h_s = kl_divergence(ham_dist, spam_dist)
    jsd    = jensen_shannon_divergence(spam_dist, ham_dist)

    # Per-feature mutual information (only psycholinguistic + key features)
    psych_features = [
        'urgency', 'fear', 'greed', 'authority', 'scarcity',
        'social_proof', 'manipulation_score', 'shannon_entropy',
        'lexical_diversity', 'emotional_intensity',
        'message_length', 'word_count', 'exclamation_count', 'capital_ratio'
    ]
    mi_results = {}
    for feat in psych_features:
        if feat in df.columns:
            mi_results[feat] = mutual_information_feature(df, feat)

    mi_sorted = sorted(mi_results.items(), key=lambda x: x[1], reverse=True)

    pmi_words = top_pmi_words(spam_df['message'], ham_df['message'], top_n=25)

    return {
        'entropy_spam'          : round(h_spam, 4),
        'entropy_ham'           : round(h_ham, 4),
        'entropy_diff'          : round(h_ham - h_spam, 4),
        'kl_spam_vs_ham'        : kl_s_h,
        'kl_ham_vs_spam'        : kl_h_s,
        'jensen_shannon_div'    : jsd,
        'mutual_information'    : dict(mi_sorted),
        'mi_ranking'            : [{'feature': k, 'mi': v} for k, v in mi_sorted],
        'top_spam_words'        : pmi_words['top_spam_words'],
        'top_ham_words'         : pmi_words['top_ham_words'],
    }
