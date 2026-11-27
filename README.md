# PsychoSpam: Statistical Forensic Analysis of Spam

**Course:** Statistics and Data Analysis (CSEG3057) — B.Tech CSE Semester 6 — UPES

## Overview

This project presents a novel research contribution to the academic study of unsolicited communications. It maps spam messages to Robert Cialdini's Six Principles of Persuasion (Urgency, Fear, Greed, Authority, Scarcity, Social Proof) utilizing a weighted psycholinguistic scoring framework. The system statistically quantifies manipulation tactics to determine their prevalence, effectiveness, and informative value for spam classification.

## Repository Access

To clone this repository, execute the following command:
```bash
git clone https://github.com/AKSHCHAUHAN1/PsychoSpam.git
cd PsychoSpam
```

## System Architecture

The application is structured into two main components:
- **Backend:** A Python Flask REST API responsible for dataset parsing, psycholinguistic scoring, information-theoretic calculations, statistical testing, and machine learning model evaluations.
- **Frontend:** A React/Vite dashboard providing interactive visualization, real-time message classification, and data exploration.

```text
psychospam/
├── backend/
│   ├── main.py                     (Flask API endpoints)
│   ├── requirements.txt            (Python dependencies)
│   ├── data/
│   │   └── dataset.py              (Dataset loading and enrichment)
│   └── analysis/
│       ├── psycho.py               (Cialdini psycholinguistic scorer)
│       ├── information_theory.py   (Shannon entropy, KL, JSD, PMI indices)
│       ├── stats.py                (Descriptive statistics and hypothesis testing)
│       └── ml.py                   (Machine learning model comparison)
├── frontend/
│   ├── package.json                (Node dependencies)
│   ├── vite.config.js              (Build configuration)
│   ├── index.html
│   └── src/                        (React Application and UI Components)
├── docs/                           (Project reports and publication guidelines)
├── .gitignore                      (Repository exclusion rules)
└── start_backend.py                (Backend initialization script)
```

## Setup and Installation

### Backend Initialization

1. Navigate to the root directory of the project.
2. (Optional but recommended) Create and activate a Python virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
3. Install the necessary Python dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
4. Execute the startup script. The application will automatically download the SMS Spam Collection dataset (if unavailable) and compute the enriched psycholinguistic features.
   ```bash
   python start_backend.py
   ```
   The backend service will be available at `http://localhost:5000`.

### Frontend Initialization

1. Open a separate terminal session and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install Node.js dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   The user interface will be available at `http://localhost:3000`.

### SCAPE deployment

The root `Dockerfile` builds the React dashboard and packages it with the Flask API.
The container serves both from port `3000`; `/health` is the load-balancer health
check endpoint. The GitHub Actions workflow installs Python dependencies from
`backend/requirements.txt`, runs the backend tests, builds the image, and deploys
it to ECS.

## Syllabus Integration (CSEG3057)

- **Unit I:** Data types, cleaning, feature engineering, and exploratory data analysis (implemented in `dataset.py`).
- **Unit II:** Measures of central tendency, dispersion, skewness, and kurtosis (implemented in `stats.py` via `/api/descriptive`).
- **Unit III:** Hypothesis testing including t-tests, Mann-Whitney U, Chi-Square, and ANOVA (implemented in `stats.py` via `/api/hypothesis`).
- **Unit IV:** Regression models, AIC, BIC, VIF, cross-validation, and performance metrics (implemented in `ml.py` via `/api/models`).

Novel additions absent from standard syllabi include information theory metrics (Shannon entropy, KL divergence, Jensen-Shannon divergence) and isolated multi-feature-set machine learning comparisons (Psycholinguistic vs. TF-IDF).

## References

1. Cialdini, R. (1984). Influence: The Psychology of Persuasion. Harper Business.
2. Shannon, C. E. (1948). A Mathematical Theory of Communication. Bell System Technical Journal.
3. Montgomery, D. C., & Runger, G. C. (2020). Applied Statistics and Probability for Engineers (7th ed.). Wiley.
