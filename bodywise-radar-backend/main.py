from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
import os
import subprocess
import sys
import threading
import logging
import math
from datetime import datetime

# === LOGGING ===
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("bodywise-radar")

# === APP ===
app = FastAPI(title="Be Bodywise Trend Radar API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# === FILE PATHS ===
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
KEYWORDS_FILE = os.path.join(BASE_DIR, "keywords_clean.csv")
RANKED_FILE = os.path.join(BASE_DIR, "ranked_trends.csv")
TRENDS_FILE = os.path.join(BASE_DIR, "trends_signals.csv")
REDDIT_FILE = os.path.join(BASE_DIR, "reddit_social_signals.csv")

# === SCAN STATE ===
scan_state = {
    "running": False,
    "progress": 0,
    "step": 0,
    "total_steps": 3,
    "message": "Idle",
    "started_at": None,
    "completed_at": None,
    "error": False,
}
scan_lock = threading.Lock()

# === MODELS ===
class KeywordCreate(BaseModel):
    keyword: str
    bucket: str = "Uncategorized"
    reason: str = ""

class ScanResponse(BaseModel):
    status: str
    message: str

# === HELPERS ===
def load_csv_safe(path: str) -> pd.DataFrame:
    """Load a CSV file safely, returning empty DataFrame if not found."""
    if os.path.exists(path):
        logger.info(f"Loading {path}")
        return pd.read_csv(path)
    logger.warning(f"File not found: {path}")
    return pd.DataFrame()

def safe_float(value, default=0.0) -> float:
    """Convert to float, returning default for NaN/Inf/None."""
    try:
        v = float(value)
        return default if math.isnan(v) or math.isinf(v) else v
    except (ValueError, TypeError):
        return default

def safe_int(value, default=0) -> int:
    """Convert to int safely, handling NaN/None."""
    try:
        v = float(value)
        return default if math.isnan(v) or math.isinf(v) else int(v)
    except (ValueError, TypeError):
        return default

def get_velocity_label(growth_90d: float) -> str:
    if growth_90d >= 50:
        return "Very High"
    elif growth_90d >= 20:
        return "High"
    elif growth_90d >= 5:
        return "Medium"
    elif growth_90d >= 0:
        return "Low"
    else:
        return "Declining"

def get_consistency_label(volatility: float) -> str:
    if volatility <= 8:
        return "Stable"
    elif volatility <= 15:
        return "Moderate"
    else:
        return "Volatile"

# =====================
# ENDPOINTS
# =====================

@app.get("/")
def root():
    return {"status": "ok", "service": "Be Bodywise Trend Radar API"}


@app.get("/api/stats")
def get_stats():
    """Dashboard summary statistics."""
    logger.info("GET /api/stats")
    ranked = load_csv_safe(RANKED_FILE)
    keywords = load_csv_safe(KEYWORDS_FILE)

    if ranked.empty:
        return {
            "total_keywords": len(keywords),
            "active_breakouts": 0,
            "avg_velocity": 0,
            "reddit_mentions_30d": 0,
        }

    return {
        "total_keywords": len(keywords),
        "active_breakouts": safe_int(ranked["breakout"].sum()) if "breakout" in ranked.columns else 0,
        "avg_velocity": round(safe_float(ranked["growth_90d"].mean()), 1) if "growth_90d" in ranked.columns else 0,
        "reddit_mentions_30d": safe_int(ranked["recent_mentions_30d"].sum()) if "recent_mentions_30d" in ranked.columns else 0,
    }


@app.get("/api/trends")
def get_trends(limit: int = 0, min_score: float = 0):
    """Return all ranked trends, optionally filtered."""
    logger.info(f"GET /api/trends (limit={limit}, min_score={min_score})")
    ranked = load_csv_safe(RANKED_FILE)
    keywords_df = load_csv_safe(KEYWORDS_FILE)

    if ranked.empty:
        return []

    # Merge category (Bucket) from keywords file
    if not keywords_df.empty and "keyword" in keywords_df.columns:
        keywords_df["keyword"] = keywords_df["keyword"].str.lower().str.strip()
        ranked["keyword"] = ranked["keyword"].str.lower().str.strip()
        ranked = ranked.merge(
            keywords_df[["keyword", "Bucket"]].rename(columns={"Bucket": "category"}),
            on="keyword",
            how="left",
        )
        ranked["category"] = ranked["category"].fillna("Uncategorized")
    else:
        ranked["category"] = "Uncategorized"

    # Filter by min score
    if min_score > 0:
        ranked = ranked[ranked["opportunity_score"] >= min_score]

    # Build response
    results = []
    for _, row in ranked.iterrows():
        growth_90d = safe_float(row.get("growth_90d", 0))
        results.append({
            "rank": safe_int(row.get("rank", 0)),
            "keyword": str(row["keyword"]),
            "slug": str(row["keyword"]).replace(" ", "-"),
            "category": str(row.get("category", "Uncategorized")),
            "opportunity_score": round(safe_float(row.get("opportunity_score", 0)), 1),
            "velocity_score": round(safe_float(row.get("velocity_score", 0)), 1),
            "acceleration_score": round(safe_float(row.get("acceleration_score", 0)), 1),
            "consistency_score": round(safe_float(row.get("consistency_score", 0)), 1),
            "reddit_score": round(safe_float(row.get("reddit_score", 0)), 1),
            "baseline_score": round(safe_float(row.get("baseline_score", 0)), 1),
            "growth_90d": round(growth_90d, 1),
            "growth_180d": round(safe_float(row.get("growth_180d", 0)), 1),
            "breakout": bool(row.get("breakout", 0)),
            "velocity_label": get_velocity_label(growth_90d),
            "consistency_label": get_consistency_label(safe_float(row.get("volatility", 10))),
        })

    if limit > 0:
        results = results[:limit]

    return results


@app.get("/api/trends/{slug}")
def get_trend_detail(slug: str):
    """Return a single trend by its keyword slug."""
    logger.info(f"GET /api/trends/{slug}")
    keyword = slug.replace("-", " ").lower().strip()

    ranked = load_csv_safe(RANKED_FILE)
    keywords_df = load_csv_safe(KEYWORDS_FILE)

    if ranked.empty:
        raise HTTPException(status_code=404, detail="No trend data available")

    ranked["keyword"] = ranked["keyword"].str.lower().str.strip()
    match = ranked[ranked["keyword"] == keyword]

    if match.empty:
        raise HTTPException(status_code=404, detail=f"Trend '{keyword}' not found")

    row = match.iloc[0]

    # Get category
    category = "Uncategorized"
    if not keywords_df.empty:
        keywords_df["keyword"] = keywords_df["keyword"].str.lower().str.strip()
        cat_match = keywords_df[keywords_df["keyword"] == keyword]
        if not cat_match.empty:
            category = str(cat_match.iloc[0].get("Bucket", "Uncategorized"))

    growth_90d = safe_float(row.get("growth_90d", 0))

    return {
        "rank": safe_int(row.get("rank", 0)),
        "keyword": str(row["keyword"]),
        "slug": slug,
        "category": category,
        "opportunity_score": round(safe_float(row.get("opportunity_score", 0)), 1),
        "velocity_score": round(safe_float(row.get("velocity_score", 0)), 1),
        "acceleration_score": round(safe_float(row.get("acceleration_score", 0)), 1),
        "consistency_score": round(safe_float(row.get("consistency_score", 0)), 1),
        "reddit_score": round(safe_float(row.get("reddit_score", 0)), 1),
        "baseline_score": round(safe_float(row.get("baseline_score", 0)), 1),
        "growth_90d": round(growth_90d, 1),
        "growth_180d": round(safe_float(row.get("growth_180d", 0)), 1),
        "slope_8w": round(safe_float(row.get("slope_8w", 0)), 4),
        "volatility": round(safe_float(row.get("volatility", 0)), 2),
        "baseline": round(safe_float(row.get("baseline", 0)), 2),
        "breakout": bool(row.get("breakout", 0)),
        "total_mentions": safe_int(row.get("total_mentions", 0)),
        "recent_mentions_30d": safe_int(row.get("recent_mentions_30d", 0)),
        "velocity_label": get_velocity_label(growth_90d),
        "consistency_label": get_consistency_label(safe_float(row.get("volatility", 10))),
    }


@app.get("/api/keywords")
def get_keywords():
    """Return the master keyword list."""
    logger.info("GET /api/keywords")
    df = load_csv_safe(KEYWORDS_FILE)
    if df.empty:
        return []
    return df.to_dict(orient="records")


@app.post("/api/keywords")
def add_keyword(data: KeywordCreate):
    """Add a new keyword to the master list."""
    logger.info(f"POST /api/keywords: {data.keyword}")
    df = load_csv_safe(KEYWORDS_FILE)

    new_kw = data.keyword.lower().strip()
    if not df.empty and new_kw in df["keyword"].str.lower().str.strip().values:
        raise HTTPException(status_code=400, detail="Keyword already exists")

    new_row = pd.DataFrame([{
        "Bucket": data.bucket,
        "keyword": new_kw,
        "Reason": data.reason,
    }])
    df = pd.concat([df, new_row], ignore_index=True)
    df.to_csv(KEYWORDS_FILE, index=False)
    return {"status": "ok", "keyword": new_kw}


@app.delete("/api/keywords/{keyword}")
def delete_keyword(keyword: str):
    """Remove a keyword from the master list."""
    kw = keyword.replace("-", " ").lower().strip()
    logger.info(f"DELETE /api/keywords/{kw}")
    df = load_csv_safe(KEYWORDS_FILE)

    if df.empty:
        raise HTTPException(status_code=404, detail="Keywords file not found")

    df["keyword_lower"] = df["keyword"].str.lower().str.strip()
    if kw not in df["keyword_lower"].values:
        raise HTTPException(status_code=404, detail=f"Keyword '{kw}' not found")

    df = df[df["keyword_lower"] != kw].drop(columns=["keyword_lower"])
    df.to_csv(KEYWORDS_FILE, index=False)
    return {"status": "ok", "deleted": kw}


@app.post("/api/scan")
def start_scan():
    """Trigger a full trend analysis scan."""
    logger.info("POST /api/scan")
    with scan_lock:
        if scan_state["running"]:
            return {"status": "already_running", "message": "A scan is already in progress."}
        scan_state["running"] = True
        scan_state["progress"] = 0
        scan_state["step"] = 0
        scan_state["message"] = "Initializing scan..."
        scan_state["started_at"] = datetime.now().isoformat()
        scan_state["completed_at"] = None
        scan_state["error"] = False

    thread = threading.Thread(target=run_scan_pipeline, daemon=True)
    thread.start()
    return {"status": "started", "message": "Scan pipeline started."}


@app.get("/api/scan/status")
def get_scan_status():
    """Return current scan progress."""
    with scan_lock:
        return dict(scan_state)


def _update_scan(updates: dict):
    """Thread-safe update of scan_state."""
    with scan_lock:
        scan_state.update(updates)


def _run_script(script_name: str):
    """Run a Python script as a subprocess in the backend directory. Returns (success, message)."""
    script_path = os.path.join(BASE_DIR, script_name)
    if not os.path.exists(script_path):
        return False, f"Script not found: {script_name}"
    try:
        result = subprocess.run(
            [sys.executable, script_path],
            cwd=BASE_DIR,
            capture_output=True,
            text=True,
            timeout=600,
        )
        if result.returncode != 0:
            logger.error(f"{script_name} stderr: {result.stderr[-500:]}")
            return False, f"{script_name} failed: {result.stderr[-200:]}"
        logger.info(f"{script_name} completed successfully")
        return True, "OK"
    except subprocess.TimeoutExpired:
        return False, f"{script_name} timed out after 10 minutes"
    except Exception as e:
        return False, f"{script_name} error: {str(e)}"


def run_scan_pipeline():
    """Execute the full pipeline: trends → reddit → scoring."""
    errors = []
    try:
        # Step 1: Google Trends
        _update_scan({"step": 1, "progress": 10, "message": "Fetching Google Trends data..."})
        logger.info("Scan Step 1: Google Trends")
        ok, msg = _run_script("trends_engine (1).py")
        if not ok:
            errors.append(msg)
            logger.error(f"Trends engine: {msg}")
        _update_scan({"progress": 35})

        # Step 2: Reddit
        _update_scan({"step": 2, "progress": 40, "message": "Scraping Reddit community data..."})
        logger.info("Scan Step 2: Reddit RSS")
        ok, msg = _run_script("Reddit_RSS (1).py")
        if not ok:
            errors.append(msg)
            logger.error(f"Reddit engine: {msg}")
        _update_scan({"progress": 70})

        # Step 3: Scoring
        _update_scan({"step": 3, "progress": 75, "message": "Running opportunity scoring..."})
        logger.info("Scan Step 3: Scoring Engine")
        ok, msg = _run_script("scoring_engine (1).py")
        if not ok:
            errors.append(msg)
            logger.error(f"Scoring engine: {msg}")

        if errors:
            _update_scan({
                "progress": 100,
                "message": f"Scan finished with {len(errors)} error(s): {errors[0][:100]}",
                "completed_at": datetime.now().isoformat(),
                "error": True,
            })
        else:
            _update_scan({
                "progress": 100,
                "message": "Scan complete! Data refreshed.",
                "completed_at": datetime.now().isoformat(),
                "error": False,
            })

    except Exception as e:
        logger.error(f"Scan pipeline error: {e}")
        _update_scan({"message": f"Scan failed: {str(e)}", "error": True})
    finally:
        with scan_lock:
            scan_state["running"] = False
