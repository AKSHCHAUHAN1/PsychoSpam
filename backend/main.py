"""
main.py — PsychoSpam Flask Backend API

All endpoints return JSON. CORS enabled for React dev server.

Endpoints:
  GET  /api/overview          — dataset summary
  GET  /api/descriptive       — descriptive statistics
  GET  /api/hypothesis        — hypothesis test results
  GET  /api/correlation       — correlation matrices
  GET  /api/information       — information-theoretic metrics
  GET  /api/psycho/summary    — psycholinguistic dimension analysis
  GET  /api/psycho/tactics    — tactic distribution
  GET  /api/psycho/words      — PMI word analysis
  GET  /api/models            — ML model comparison results
  GET  /api/dataset/sample    — sample rows from enriched dataset
  POST /api/classify          — classify a new message
  GET  /api/health            — health check
"""

import sys
import os
import json
import traceback
from pathlib import Path

import numpy as np

# Add parent dir so analysis/ and data/ are importable
sys.path.insert(0, os.path.dirname(__file__))

from flask import Flask, jsonify, request, make_response


FRONTEND_DIST = os.environ.get(
    "FRONTEND_DIST",
    str(Path(__file__).resolve().parents[1] / "frontend" / "dist"),
)
app = Flask(__name__, static_folder=FRONTEND_DIST, static_url_path="")


@app.route("/")
def frontend():
    return app.send_static_file("index.html")


@app.after_request
def add_cors(response):
    response.headers["Access-Control-Allow-Origin"]  = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS"
    return response

@app.route("/api/<path:path>", methods=["OPTIONS"])
def options(path):
    return make_response("", 200)




# ─── Lazy-loaded analysis cache ───────────────────────────────────────────────
_cache = {}


def _safe_json(obj):
    """Recursively convert numpy types to Python native for JSON."""
    if isinstance(obj, dict):
        return {k: _safe_json(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_safe_json(i) for i in obj]
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        v = float(obj)
        return None if (np.isnan(v) or np.isinf(v)) else round(v, 6)
    if isinstance(obj, np.ndarray):
        return _safe_json(obj.tolist())
    if isinstance(obj, bool):
        return obj
    return obj


def get_df():
    if 'df' not in _cache:
        from data.dataset import get_enriched_df
        _cache['df'] = get_enriched_df()
    return _cache['df']


def get_overview():
    if 'overview' not in _cache:
        from data.dataset import get_summary_stats
        _cache['overview'] = get_summary_stats(get_df())
    return _cache['overview']


def get_descriptive():
    if 'descriptive' not in _cache:
        from analysis.stats import descriptive_stats
        _cache['descriptive'] = descriptive_stats(get_df())
    return _cache['descriptive']


def get_hypothesis():
    if 'hypothesis' not in _cache:
        from analysis.stats import hypothesis_tests, chi_square_tests
        df  = get_df()
        ht  = hypothesis_tests(df)
        chi = chi_square_tests(df)
        _cache['hypothesis'] = {'ttest': ht, 'chisquare': chi}
    return _cache['hypothesis']


def get_correlation():
    if 'correlation' not in _cache:
        from analysis.stats import correlation_matrix
        _cache['correlation'] = correlation_matrix(get_df())
    return _cache['correlation']


def get_it_analysis():
    if 'information' not in _cache:
        from analysis.information_theory import run_full_it_analysis
        _cache['information'] = run_full_it_analysis(get_df())
    return _cache['information']


def get_psycho_summary():
    if 'psycho_summary' not in _cache:
        from analysis.stats import (tactic_distribution,
                                     manipulation_score_distribution)
        df  = get_df()
        dims = ['urgency', 'fear', 'greed', 'authority', 'scarcity', 'social_proof']
        dim_stats = {}
        for dim in dims:
            if dim in df.columns:
                spam_mean = float(df[df['label']=='spam'][dim].mean())
                ham_mean  = float(df[df['label']=='ham' ][dim].mean())
                dim_stats[dim] = {
                    'spam_mean': round(spam_mean, 4),
                    'ham_mean' : round(ham_mean,  4),
                    'ratio'    : round(spam_mean / max(ham_mean, 0.001), 2),
                }
        _cache['psycho_summary'] = {
            'dimensions'    : dim_stats,
            'tactics'       : tactic_distribution(df),
            'manip_dist'    : manipulation_score_distribution(df),
            'radar_data'    : [
                {'dimension': d,
                 'spam': round(df[df['label']=='spam'][d].mean(), 4),
                 'ham' : round(df[df['label']=='ham' ][d].mean(), 4)}
                for d in dims if d in df.columns
            ],
        }
    return _cache['psycho_summary']


def get_models():
    if 'models' not in _cache:
        from analysis.ml import run_models
        _cache['models'] = run_models(get_df())
    return _cache['models']


# ─── Routes ───────────────────────────────────────────────────────────────────

@app.route('/health')
@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'message': 'PsychoSpam API is running'})


@app.route('/api/overview')
def overview():
    try:
        return jsonify(_safe_json(get_overview()))
    except Exception as e:
        return jsonify({'error': str(e), 'trace': traceback.format_exc()}), 500


@app.route('/api/descriptive')
def descriptive():
    try:
        return jsonify(_safe_json(get_descriptive()))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/hypothesis')
def hypothesis():
    try:
        return jsonify(_safe_json(get_hypothesis()))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/correlation')
def correlation():
    try:
        return jsonify(_safe_json(get_correlation()))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/information')
def information():
    try:
        return jsonify(_safe_json(get_it_analysis()))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/psycho/summary')
def psycho_summary():
    try:
        return jsonify(_safe_json(get_psycho_summary()))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/psycho/words')
def psycho_words():
    try:
        it = get_it_analysis()
        return jsonify(_safe_json({
            'top_spam_words': it.get('top_spam_words', []),
            'top_ham_words' : it.get('top_ham_words', []),
        }))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/models')
def models():
    try:
        return jsonify(_safe_json(get_models()))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/dataset/sample')
def dataset_sample():
    try:
        n = min(int(request.args.get('n', 50)), 200)
        df = get_df()
        sample = df.sample(n=n, random_state=42).fillna(0)
        cols   = ['label', 'message', 'manipulation_score', 'dominant_tactic',
                  'urgency', 'fear', 'greed', 'authority', 'scarcity',
                  'social_proof', 'shannon_entropy', 'message_length']
        cols   = [c for c in cols if c in sample.columns]
        return jsonify(_safe_json(sample[cols].to_dict(orient='records')))
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/classify', methods=['POST'])
def classify():
    try:
        data = request.get_json()
        if not data or 'message' not in data:
            return jsonify({'error': 'No message provided'}), 400

        text = str(data['message']).strip()
        if not text:
            return jsonify({'error': 'Empty message'}), 400

        from analysis.psycho import score_message, explain_message
        scores  = score_message(text)
        explain = explain_message(text)

        # Rule-based classification using manipulation score
        manip  = scores['manipulation_score']
        if manip >= 35:
            prediction = 'spam'
            confidence = min(0.99, 0.60 + (manip - 35) / 200)
        elif manip >= 15:
            prediction = 'suspicious'
            confidence = 0.50 + (manip - 15) / 200
        else:
            prediction = 'ham'
            confidence = min(0.99, 0.75 + (15 - manip) / 100)

        # Summarise top evidence per dimension
        evidence = {}
        for dim, hits in explain.items():
            if hits:
                evidence[dim] = {
                    'total_weight': round(sum(h['contribution'] for h in hits), 3),
                    'top_patterns': [
                        {'match': h['matches'][0] if h['matches'] else '',
                         'weight': h['weight']}
                        for h in sorted(hits, key=lambda x: x['contribution'],
                                        reverse=True)[:3]
                    ]
                }

        return jsonify(_safe_json({
            'prediction' : prediction,
            'confidence' : round(confidence, 4),
            'scores'     : scores,
            'evidence'   : evidence,
            'message'    : text,
        }))

    except Exception as e:
        return jsonify({'error': str(e), 'trace': traceback.format_exc()}), 500


@app.route('/api/warmup')
def warmup():
    """Pre-load all analyses into cache. Called on startup."""
    try:
        get_overview()
        get_descriptive()
        get_hypothesis()
        get_correlation()
        get_psycho_summary()
        get_it_analysis()
        get_models()
        return jsonify({'status': 'warmed up', 'cached': list(_cache.keys())})
    except Exception as e:
        return jsonify({'error': str(e), 'trace': traceback.format_exc()}), 500


if __name__ == '__main__':
    print("=" * 60)
    print("  PsychoSpam Backend API")
    print("  http://localhost:5000")
    print("=" * 60)
    print("  Pre-loading dataset and analyses...")

    # Pre-load dataset on startup
    try:
        get_df()
        get_overview()
        print("  Dataset loaded. Starting server...\n")
    except Exception as e:
        print(f"  Warning: Could not pre-load data: {e}")

    app.run(host='0.0.0.0', port=5000, debug=False)
