"""
ml.py — Machine Learning Models Engine

Models:
  1. Logistic Regression (L1 / Lasso)
  2. Ridge (L2) Logistic Regression  
  3. Random Forest
  4. Gradient Boosting

Feature sets:
  A. Psycholinguistic-only  (novel: uses only our 10 engineered dimensions)
  B. Traditional NLP-only   (TF-IDF baseline)
  C. Combined               (psycho + TF-IDF)

Comparing A vs B shows the predictive power of psycholinguistic features alone.
"""

import numpy as np
import pandas as pd
import warnings
warnings.filterwarnings('ignore')

from sklearn.model_selection    import StratifiedKFold, cross_val_score
from sklearn.linear_model       import LogisticRegression
from sklearn.ensemble           import RandomForestClassifier, GradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing      import StandardScaler
from sklearn.metrics            import (
    confusion_matrix, roc_curve, auc, accuracy_score,
    precision_recall_curve, average_precision_score, classification_report
)
from sklearn.pipeline           import Pipeline
from typing import Dict, List

PSYCHO_FEATURES = [
    'urgency', 'fear', 'greed', 'authority', 'scarcity', 'social_proof',
    'manipulation_score', 'shannon_entropy', 'lexical_diversity',
    'emotional_intensity', 'message_length', 'word_count',
    'exclamation_count', 'capital_ratio', 'capital_count', 'digit_count',
    'has_link', 'has_number'
]
RANDOM_SEED = 42


def safe_float(v):
    f = float(v)
    return None if (np.isnan(f) or np.isinf(f)) else round(f, 6)


def _to_serializable(obj):
    if isinstance(obj, np.integer): return int(obj)
    if isinstance(obj, np.floating): return safe_float(obj)
    if isinstance(obj, np.ndarray): return obj.tolist()
    return obj


def run_models(df: pd.DataFrame) -> Dict:
    """Train all models on all feature sets and return serializable results."""
    from sklearn.model_selection import train_test_split

    y = (df['label'] == 'spam').astype(int).values

    # ── Feature sets ──────────────────────────────────────────────────────────
    psych_cols = [c for c in PSYCHO_FEATURES if c in df.columns]
    X_psych    = df[psych_cols].fillna(0).values
    scaler     = StandardScaler()
    X_psych_sc = scaler.fit_transform(X_psych)

    tfidf     = TfidfVectorizer(max_features=200, stop_words='english',
                                ngram_range=(1, 2), min_df=2)
    X_tfidf   = tfidf.fit_transform(df['message']).toarray()

    X_combined = np.hstack([X_psych_sc, X_tfidf])

    feature_sets = {
        'Psycholinguistic Only' : X_psych_sc,
        'TF-IDF Only'           : X_tfidf,
        'Combined (Psycho+TFIDF)': X_combined,
    }

    model_defs = {
        'Logistic (L1)': LogisticRegression(penalty='l1', C=1.0, solver='liblinear',
                                             max_iter=1000, random_state=RANDOM_SEED),
        'Logistic (L2)': LogisticRegression(penalty='l2', C=1.0, solver='lbfgs',
                                             max_iter=1000, random_state=RANDOM_SEED),
        'Random Forest' : RandomForestClassifier(n_estimators=100, max_depth=8,
                                                  random_state=RANDOM_SEED),
        'Gradient Boost': GradientBoostingClassifier(n_estimators=100, max_depth=4,
                                                      random_state=RANDOM_SEED),
    }

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_SEED)
    results = {}

    for fs_name, X in feature_sets.items():
        results[fs_name] = {}
        X_tr, X_te, y_tr, y_te = train_test_split(
            X, y, test_size=0.2, stratify=y, random_state=RANDOM_SEED)

        for m_name, model in model_defs.items():
            model.fit(X_tr, y_tr)
            y_pred  = model.predict(X_te)
            y_proba = model.predict_proba(X_te)[:, 1]

            cm        = confusion_matrix(y_te, y_pred)
            fpr, tpr, _ = roc_curve(y_te, y_proba)
            roc_auc   = auc(fpr, tpr)
            prec, rec, _ = precision_recall_curve(y_te, y_proba)
            avg_prec  = average_precision_score(y_te, y_proba)

            cv_scores = cross_val_score(model, X, y, cv=skf,
                                        scoring='f1', n_jobs=1)

            rep  = classification_report(y_te, y_pred,
                                         target_names=['ham', 'spam'],
                                         output_dict=True)

            # AIC / BIC via log-likelihood
            proba_clipped = np.clip(y_proba, 1e-15, 1-1e-15)
            ll = float(np.sum(y_te * np.log(proba_clipped) +
                              (1-y_te) * np.log(1-proba_clipped)))
            k_params = int(X_tr.shape[1]) + 1
            aic = 2*k_params - 2*ll
            bic = k_params * np.log(len(y_te)) - 2*ll

            results[fs_name][m_name] = {
                'accuracy'       : safe_float(accuracy_score(y_te, y_pred)),
                'precision_spam' : safe_float(rep['spam']['precision']),
                'recall_spam'    : safe_float(rep['spam']['recall']),
                'f1_spam'        : safe_float(rep['spam']['f1-score']),
                'auc'            : safe_float(roc_auc),
                'avg_precision'  : safe_float(avg_prec),
                'cv_f1_mean'     : safe_float(cv_scores.mean()),
                'cv_f1_std'      : safe_float(cv_scores.std()),
                'aic'            : safe_float(aic),
                'bic'            : safe_float(bic),
                'confusion_matrix': cm.tolist(),
                'roc_fpr'        : [safe_float(v) for v in fpr[::max(1, len(fpr)//50)]],
                'roc_tpr'        : [safe_float(v) for v in tpr[::max(1, len(tpr)//50)]],
            }

    # Feature importance from psycholinguistic-only Random Forest
    rf_psych = RandomForestClassifier(n_estimators=100, max_depth=8,
                                       random_state=RANDOM_SEED)
    X_tr, _, y_tr, _ = train_test_split(X_psych_sc, y, test_size=0.2,
                                         stratify=y, random_state=RANDOM_SEED)
    rf_psych.fit(X_tr, y_tr)
    importances = rf_psych.feature_importances_

    feature_importance = sorted([
        {'feature': f, 'importance': safe_float(float(imp))}
        for f, imp in zip(psych_cols, importances)
    ], key=lambda x: x['importance'], reverse=True)

    return {
        'results'           : results,
        'feature_importance': feature_importance,
        'feature_sets'      : list(feature_sets.keys()),
        'models'            : list(model_defs.keys()),
    }
