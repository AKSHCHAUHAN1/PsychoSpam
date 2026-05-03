"""
psycho.py — PsychoSpam Core: Psycholinguistic Manipulation Scoring Engine

NOVEL RESEARCH CONTRIBUTION:
  Maps spam messages to Cialdini's 6 Principles of Persuasion (1984) using
  weighted lexicon scoring. This creates a "Manipulation DNA" fingerprint
  for each message — a dataset dimension that has never existed before.

Cialdini Dimensions:
  1. URGENCY       — Temporal pressure tactics ("NOW", "IMMEDIATE", "EXPIRES")
  2. FEAR          — Threat/penalty signals  ("SUSPENDED", "BLOCKED", "PENALTY")
  3. GREED         — Financial temptation    ("FREE", "WIN", "PRIZE", "CASH")
  4. AUTHORITY     — Fake legitimacy         ("OFFICIAL", "VERIFIED", "GOVERNMENT")
  5. SCARCITY      — Limited availability    ("ONLY", "LAST CHANCE", "EXCLUSIVE")
  6. SOCIAL_PROOF  — Bandwagon pressure      ("EVERYONE", "THOUSANDS", "POPULAR")

Additional Novel Features:
  7. Shannon Entropy         — Linguistic complexity / information density
  8. Manipulation Score      — Composite weighted index (0–100)
  9. Dominant Tactic         — Which Cialdini dimension is most prominent
 10. Emotional Intensity     — Overall emotional charge of the message
"""

import re
import math
import numpy as np
from collections import Counter
from typing import Dict, Tuple

# ─────────────────────────────────────────────────────────────────────────────
# WEIGHTED PSYCHOLINGUISTIC LEXICONS
# Each entry: (pattern, weight)  — weight 1.0 = baseline, >1 = stronger signal
# ─────────────────────────────────────────────────────────────────────────────

URGENCY_LEXICON = [
    (r'\bNOW\b',            2.5), (r'\bIMMEDIATE(LY)?\b',  2.5),
    (r'\bURGENT\b',         2.5), (r'\bEXPIRES?\b',         2.0),
    (r'\bTODAY\b',          1.5), (r'\bLAST CHANCE\b',       2.5),
    (r'\bDEADLINE\b',       2.0), (r'\bACT NOW\b',           3.0),
    (r'\bDONT WAIT\b',      2.0), (r'\bDON\'T WAIT\b',       2.0),
    (r'\bHURRY\b',          2.0), (r'\bFAST\b',              1.2),
    (r'\bQUICK(LY)?\b',     1.5), (r'\bASAP\b',              2.0),
    (r'\bRIGHT NOW\b',      2.5), (r'\bTIME IS RUNNING\b',   3.0),
    (r'\bLIMITED TIME\b',   2.5), (r'\bHOURS? (ONLY|LEFT)\b',2.0),
    (r'\bMINUTES? LEFT\b',  2.0), (r'\bEXPIRING\b',          2.0),
    (r'\bONE TIME\b',       1.8), (r'\bINSTANT(LY)?\b',      1.5),
    (r'\bDAILY\b',          0.8), (r'\bWEEKLY\b',            0.8),
    (r'\bFINAL\b',          1.5), (r'\bLAST DAY\b',           2.5),
]

FEAR_LEXICON = [
    (r'\bSUSPENDED?\b',     3.0), (r'\bBLOCKED?\b',          2.5),
    (r'\bPENALTY\b',        3.0), (r'\bFINE\b',              2.0),
    (r'\bSUSPICIOUS\b',     2.5), (r'\bFRAUD\b',             2.5),
    (r'\bHACKED?\b',        2.5), (r'\bVERIFY\b',            2.0),
    (r'\bSECURITY ALERT\b', 3.0), (r'\bUNAUTHORI[SZ]ED\b',  3.0),
    (r'\bEXPIRED?\b',       2.0), (r'\bINVALID\b',           1.8),
    (r'\bBREACH\b',         3.0), (r'\bCOMPROMISED\b',       3.0),
    (r'\bWARNING\b',        2.0), (r'\bDANGER\b',            2.5),
    (r'\bCRIMINAL\b',       2.5), (r'\bPROSECUT\w+\b',       3.0),
    (r'\bLEGAL ACTION\b',   3.0), (r'\bCOURT\b',             2.0),
    (r'\bARRESTED?\b',      2.5), (r'\bACCOUNT.{0,10}CLOSE', 2.5),
    (r'\bPASSWORD\b',       1.5), (r'\bUPDATE.{0,10}DETAIL', 2.0),
    (r'\bACTIVATE\b',       1.5), (r'\bDEACTIVATE\b',        2.5),
]

GREED_LEXICON = [
    (r'\bFREE\b',           2.0), (r'\bWIN\b',               2.0),
    (r'\bPRIZE\b',          2.5), (r'\bCASH\b',              2.0),
    (r'\bMONEY\b',          1.8), (r'\bGIFT\b',              1.8),
    (r'\bCLAIM\b',          2.0), (r'\bREWARD\b',            2.0),
    (r'\bBONUS\b',          1.8), (r'\bDISCOUNT\b',          1.5),
    (r'\bCONGRATS?\b',      1.5), (r'\bCONGRATULATIONS\b',   2.0),
    (r'\bJACKPOT\b',        3.0), (r'\bLOTTERY\b',           2.5),
    (r'\bSELECTED\b',       2.0), (r'\bCHOSEN\b',            2.0),
    (r'\bWON\b',            2.5), (r'\bEARN\b',              1.5),
    (r'\bPROFIT\b',         2.0), (r'\bINVEST\b',            1.5),
    (r'\bRICH\b',           2.0), (r'\bWEALTH\b',            1.8),
    (r'\bSAVE\b',           1.5), (r'\bOFFER\b',             1.2),
    (r'\bDEAL\b',           1.2), (r'\bPAYOUT\b',            2.5),
    (r'\b\d+[,.]?\d*\s*(POUND|DOLLAR|EURO|GBP|USD|£|\$|€)',   2.5),
    (r'\b(100|1000|5000|50000|1000000)\b',                    1.5),
]

AUTHORITY_LEXICON = [
    (r'\bOFFICIAL\b',       2.5), (r'\bVERIFIED\b',          2.0),
    (r'\bGOVERNMENT\b',     2.5), (r'\bBANK\b',              2.0),
    (r'\bPOLICE\b',         2.5), (r'\bFBI\b',               3.0),
    (r'\bIRS\b',            3.0), (r'\bHMRC\b',              3.0),
    (r'\bMICROSOFT\b',      2.0), (r'\bAPPLE\b',             2.0),
    (r'\bAMAZON\b',         2.0), (r'\bPAYPAL\b',            2.0),
    (r'\bCERTIFIED\b',      2.0), (r'\bAUTHORISED?\b',       2.0),
    (r'\bLEGITIMATE\b',     2.0), (r'\bLEGAL\b',             1.8),
    (r'\bOFFICIAL NOTICE\b',3.0), (r'\bIMPORTANT NOTICE\b',  2.5),
    (r'\bNOTIFICATION\b',   1.5), (r'\bALERT\b',             1.8),
    (r'\bSUPPORT TEAM\b',   2.0), (r'\bHELP DESK\b',         1.5),
    (r'\bCUSTOMER SERVICE\b',2.0),(r'\bACCOUNT TEAM\b',       2.0),
    (r'\bNATIONAL\b',       1.5), (r'\bFEDERAL\b',           2.0),
]

SCARCITY_LEXICON = [
    (r'\bLIMITED\b',        2.0), (r'\bEXCLUSIVE\b',         2.0),
    (r'\bONLY\b',           1.5), (r'\bLAST\b',              1.8),
    (r'\bFEW (LEFT|REMAIN)', 2.5),(r'\bALMOST GONE\b',       2.5),
    (r'\bSOLD OUT\b',       2.0), (r'\bRARE\b',              1.8),
    (r'\bUNIQUE\b',         1.5), (r'\bSPECIAL\b',           1.5),
    (r'\bPRIVATE\b',        1.5), (r'\bMEMBERS? ONLY\b',     2.0),
    (r'\bINVITATION ONLY\b',2.5),(r'\bSELECT FEW\b',         2.5),
    (r'\bONLY \d+ LEFT\b',  2.5),(r'\bONLY \d+ (SPOT|SEAT|PLACE)',2.5),
    (r'\bNOT AVAILABLE.{0,15}LONG', 2.0),
    (r'\bWHILE STOCKS?\b',  2.0), (r'\bWHILE (SUPPLY|SUPPLIES)\b',2.0),
    (r'\bPREMIUM\b',        1.5), (r'\bVIP\b',               2.0),
    (r'\bELITE\b',          1.8), (r'\bINSIDER\b',           2.0),
]

SOCIAL_PROOF_LEXICON = [
    (r'\bEVERYONE\b',       2.0), (r'\bTHOUSANDS\b',         2.0),
    (r'\bMILLIONS\b',       2.5), (r'\bPEOPLE LIKE YOU\b',   2.5),
    (r'\bOUR (CUSTOMERS?|CLIENTS?|MEMBERS?)', 1.5),
    (r'\bJOIN.{0,10}(US|NOW|TODAY)', 2.0),
    (r'\bALREADY\b',        1.5), (r'\bPOPULAR\b',           1.8),
    (r'\bTRUSTED\b',        2.0), (r'\bPROVEN\b',            1.8),
    (r'\bRANKED #?1\b',     2.5), (r'\bNO\.? ?1\b',          2.0),
    (r'\bBEST[ -]SELLING\b',2.0), (r'\bAWARD[ -]WINNING\b',  2.0),
    (r'\bRECOMMENDED\b',    1.8), (r'\bRATED\b',             1.5),
    (r'\b\d+[\.,]?\d*K?\+?\s*PEOPLE\b',  2.0),
    (r'\b\d+[\.,]?\d*K?\+?\s*(CUSTOMER|MEMBER|USER)', 2.0),
    (r'\bCOMMUNITY\b',      1.5), (r'\bTOGETHER\b',          1.2),
    (r'\bNETWORK\b',        1.2), (r'\bNATIONWIDE\b',        1.8),
]

DIMENSIONS = {
    'urgency'     : URGENCY_LEXICON,
    'fear'        : FEAR_LEXICON,
    'greed'       : GREED_LEXICON,
    'authority'   : AUTHORITY_LEXICON,
    'scarcity'    : SCARCITY_LEXICON,
    'social_proof': SOCIAL_PROOF_LEXICON,
}

# Weights for composite manipulation score (tuned empirically)
DIMENSION_WEIGHTS = {
    'urgency'     : 0.20,
    'fear'        : 0.22,
    'greed'       : 0.25,
    'authority'   : 0.15,
    'scarcity'    : 0.10,
    'social_proof': 0.08,
}

MAX_RAW_SCORE = 15.0   # normalization cap per dimension


# ─────────────────────────────────────────────────────────────────────────────
# SCORING FUNCTIONS
# ─────────────────────────────────────────────────────────────────────────────

def _score_dimension(text_upper: str, lexicon: list) -> float:
    """Compute weighted hit score for a single psycholinguistic dimension."""
    score = 0.0
    for pattern, weight in lexicon:
        matches = re.findall(pattern, text_upper)
        score += len(matches) * weight
    return min(score, MAX_RAW_SCORE)   # cap to prevent runaway scores


def score_message(text: str) -> Dict[str, float]:
    """
    Score a single message across all 6 Cialdini dimensions plus composite metrics.

    Returns dict with:
      - urgency, fear, greed, authority, scarcity, social_proof  [0, MAX_RAW_SCORE]
      - manipulation_score   [0, 100] composite weighted index
      - shannon_entropy      information entropy of word distribution
      - lexical_diversity    unique_words / total_words
      - emotional_intensity  normalised total psycholinguistic signal
      - dominant_tactic      dimension with highest score
    """
    text_upper = text.upper()

    # ── Raw dimension scores ──────────────────────────────────────────────────
    dim_scores: Dict[str, float] = {}
    for dim, lexicon in DIMENSIONS.items():
        dim_scores[dim] = round(_score_dimension(text_upper, lexicon), 4)

    # ── Composite manipulation score (0–100) ──────────────────────────────────
    manip = sum(
        dim_scores[d] / MAX_RAW_SCORE * w * 100
        for d, w in DIMENSION_WEIGHTS.items()
    )
    manip = round(min(manip, 100.0), 2)

    # ── Shannon entropy of word distribution ─────────────────────────────────
    words = re.findall(r'[a-zA-Z]+', text.lower())
    entropy = 0.0
    if words:
        counts = Counter(words)
        total  = len(words)
        entropy = -sum((c/total) * math.log2(c/total) for c in counts.values())
    entropy = round(entropy, 4)

    # ── Lexical diversity ─────────────────────────────────────────────────────
    lex_div = round(len(set(words)) / max(len(words), 1), 4) if words else 0.0

    # ── Emotional intensity (total normalised signal) ─────────────────────────
    total_raw  = sum(dim_scores.values())
    emo_intens = round(min(total_raw / (MAX_RAW_SCORE * 2), 1.0), 4)

    # ── Dominant tactic ───────────────────────────────────────────────────────
    dominant = max(dim_scores, key=lambda d: dim_scores[d]) if any(dim_scores.values()) else 'none'

    return {
        **dim_scores,
        'manipulation_score' : manip,
        'shannon_entropy'    : entropy,
        'lexical_diversity'  : lex_div,
        'emotional_intensity': emo_intens,
        'dominant_tactic'    : dominant,
    }


def score_dataframe(df):
    """Vectorised scoring: adds psycholinguistic columns to a pandas DataFrame."""
    import pandas as pd
    scores = df['message'].apply(score_message)
    score_df = pd.DataFrame(list(scores))
    return pd.concat([df.reset_index(drop=True), score_df], axis=1)


# ─────────────────────────────────────────────────────────────────────────────
# PATTERN-LEVEL EXPLAINABILITY
# ─────────────────────────────────────────────────────────────────────────────

def explain_message(text: str) -> Dict:
    """
    Return matched patterns per dimension for explainability.
    Used by the frontend classifier to show WHY a message was flagged.
    """
    text_upper = text.upper()
    explanation = {}

    for dim, lexicon in DIMENSIONS.items():
        hits = []
        for pattern, weight in lexicon:
            matches = re.findall(pattern, text_upper)
            if matches:
                hits.append({
                    'pattern': pattern,
                    'matches': matches,
                    'weight' : weight,
                    'contribution': round(len(matches) * weight, 3),
                })
        explanation[dim] = hits

    return explanation
