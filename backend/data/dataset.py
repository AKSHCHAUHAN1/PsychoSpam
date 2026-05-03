"""
dataset.py — Dataset Loading and Psycholinguistic Enrichment Engine

Creates the novel enriched dataset from the SMS Spam Collection.
Caches the enriched dataset to avoid recomputation.
"""

import re
import math
import os
import json
import zipfile
import urllib.request
import pandas as pd
import numpy as np
from pathlib import Path

BASE_DIR   = Path(__file__).parent.parent
DATA_DIR   = BASE_DIR / "data"
RAW_UCI    = DATA_DIR / "SMSSpamCollection"
RAW_KAGGLE = DATA_DIR / "spam.csv"
ENRICHED   = DATA_DIR / "enriched_dataset.csv"
CACHE_JSON = DATA_DIR / "analysis_cache.json"

UCI_URL    = "https://archive.ics.uci.edu/ml/machine-learning-databases/00228/smsspamcollection.zip"

_df_cache  = None   # in-memory cache


def download_dataset():
    """Download the SMS Spam Collection if not present."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if RAW_UCI.exists() or RAW_KAGGLE.exists():
        return

    try:
        zip_path = DATA_DIR / "sms.zip"
        print("Downloading SMS Spam Collection...")
        urllib.request.urlretrieve(UCI_URL, zip_path)
        with zipfile.ZipFile(zip_path, 'r') as zf:
            zf.extractall(DATA_DIR)
        zip_path.unlink(missing_ok=True)
        print("Download complete.")
    except Exception as e:
        print(f"Auto-download failed: {e}")
        print("Place spam.csv in backend/data/ and restart.")


def _load_raw() -> pd.DataFrame:
    """Load raw SMS data."""
    if RAW_UCI.exists():
        df = pd.read_csv(RAW_UCI, sep='\t', names=['label', 'message'],
                         encoding='latin-1')
    elif RAW_KAGGLE.exists():
        df = pd.read_csv(RAW_KAGGLE, encoding='latin-1')
        df = df[['v1', 'v2']].copy()
        df.columns = ['label', 'message']
    else:
        raise FileNotFoundError("No dataset found. Run download_dataset() first.")

    df['label']   = df['label'].str.strip().str.lower()
    df['message'] = df['message'].astype(str).str.strip()
    df = df.dropna(subset=['label', 'message'])
    df = df.drop_duplicates(subset=['message']).reset_index(drop=True)
    return df


def _engineer_base_features(df: pd.DataFrame) -> pd.DataFrame:
    """Engineer traditional NLP features."""
    txt = df['message']

    df['message_length']    = txt.str.len()
    df['word_count']        = txt.str.split().str.len().fillna(0).astype(int)
    df['char_count']        = txt.str.replace(r'\s', '', regex=True).str.len()
    df['exclamation_count'] = txt.str.count(r'!')
    df['question_count']    = txt.str.count(r'\?')
    df['capital_count']     = txt.str.count(r'[A-Z]')
    df['capital_ratio']     = (
        df['capital_count'] / df['char_count'].replace(0, np.nan)
    ).fillna(0).round(4)
    df['digit_count']       = txt.str.count(r'\d')
    df['has_link']          = txt.str.contains(
        r'http[s]?://|www\.|\.com|\.net|bit\.ly', case=False, regex=True
    ).astype(int)
    df['has_number']        = txt.str.contains(r'\d+', regex=True).astype(int)
    df['unique_word_count'] = txt.str.lower().str.split().apply(
        lambda w: len(set(w)) if isinstance(w, list) else 0
    )
    df['avg_word_length']   = txt.apply(lambda t: (
        round(np.mean([len(w) for w in re.findall(r'[a-zA-Z]+', t)]), 4)
        if re.findall(r'[a-zA-Z]+', t) else 0.0
    ))
    df['label_num'] = (df['label'] == 'spam').astype(int)
    return df


def get_enriched_df(force_rebuild: bool = False) -> pd.DataFrame:
    """
    Load and return the fully enriched DataFrame.
    Uses file cache (CSV) to avoid recomputation on every request.
    """
    global _df_cache
    if _df_cache is not None and not force_rebuild:
        return _df_cache

    if ENRICHED.exists() and not force_rebuild:
        _df_cache = pd.read_csv(ENRICHED, encoding='utf-8')
        print(f"Loaded cached enriched dataset: {len(_df_cache):,} rows")
        return _df_cache

    print("Building enriched dataset (first run — may take ~30s)...")
    download_dataset()
    df = _load_raw()
    df = _engineer_base_features(df)

    # ── Psycholinguistic enrichment (the novel contribution) ──────────────────
    from analysis.psycho import score_dataframe
    df = score_dataframe(df)

    ENRICHED.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(ENRICHED, index=False, encoding='utf-8')
    print(f"Enriched dataset saved: {len(df):,} rows × {df.shape[1]} columns")

    _df_cache = df
    return df


def get_summary_stats(df: pd.DataFrame) -> dict:
    """Dataset-level summary for the API /overview endpoint."""
    spam_df = df[df['label'] == 'spam']
    ham_df  = df[df['label'] == 'ham']

    tactic_counts = df[df['label'] == 'spam']['dominant_tactic'].value_counts().to_dict()

    return {
        'total'          : int(len(df)),
        'spam_count'     : int(len(spam_df)),
        'ham_count'      : int(len(ham_df)),
        'spam_pct'       : round(len(spam_df) / len(df) * 100, 2),
        'ham_pct'        : round(len(ham_df)  / len(df) * 100, 2),
        'feature_count'  : int(df.shape[1]),
        'avg_manip_spam' : round(float(spam_df['manipulation_score'].mean()), 2),
        'avg_manip_ham'  : round(float(ham_df['manipulation_score'].mean()),  2),
        'avg_entropy_spam': round(float(spam_df['shannon_entropy'].mean()), 4),
        'avg_entropy_ham' : round(float(ham_df['shannon_entropy'].mean()),  4),
        'top_spam_tactic': max(tactic_counts, key=tactic_counts.get)
                           if tactic_counts else 'none',
        'tactic_distribution': {k: int(v) for k, v in tactic_counts.items()},
        'novel_features' : [
            'urgency', 'fear', 'greed', 'authority', 'scarcity',
            'social_proof', 'manipulation_score', 'shannon_entropy',
            'lexical_diversity', 'emotional_intensity', 'dominant_tactic'
        ],
    }
