#!/usr/bin/env python3
"""
start_backend.py — Start the PsychoSpam Flask API server

Usage:
    python start_backend.py

The backend will:
  1. Auto-download the SMS Spam Collection (if not present)
  2. Build the enriched psycholinguistic dataset (first run ~30s)
  3. Start the API server on http://localhost:5000
"""

import sys
import os

# Add backend to path
backend_dir = os.path.join(os.path.dirname(__file__), 'backend')
sys.path.insert(0, backend_dir)
os.chdir(backend_dir)

if __name__ == '__main__':
    import main
    main.app.run(host='0.0.0.0', port=5000, debug=False)
