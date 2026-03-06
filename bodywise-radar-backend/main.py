from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import pandas as pd
import os
import json

load_dotenv()
import subprocess
import sys
import threading
import logging
import math
from datetime import datetime
from typing import Any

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
WEIGHTS_FILE = os.path.join(BASE_DIR, "weights.json")

DEFAULT_WEIGHTS: dict[str, int] = {
    "velocity": 40,
    "acceleration": 20,
    "consistency": 15,
    "reddit": 15,
    "baseline": 10,
}

def load_weights() -> dict[str, int]:
    if os.path.exists(WEIGHTS_FILE):
        with open(WEIGHTS_FILE, "r") as f:
            data: dict[str, int] = json.load(f)
            return data
    return dict(DEFAULT_WEIGHTS)

def save_weights(w: dict[str, int]) -> None:
    with open(WEIGHTS_FILE, "w") as f:
        json.dump(w, f, indent=2)

# === SCAN STATE ===
scan_state: dict[str, Any] = {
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

class ScanRequest(BaseModel):
    mode: str = "full"  # "quick" or "full"

class WeightsUpdate(BaseModel):
    velocity: int = 40
    acceleration: int = 20
    consistency: int = 15
    reddit: int = 15
    baseline: int = 10

# === HELPERS ===
def load_csv_safe(path: str) -> pd.DataFrame:
    """Load a CSV file safely, returning empty DataFrame if not found."""
    if os.path.exists(path):
        logger.info(f"Loading {path}")
        return pd.read_csv(path)
    logger.warning(f"File not found: {path}")
    return pd.DataFrame()

def safe_float(value: Any, default: float = 0.0) -> float:
    """Convert to float, returning default for NaN/Inf/None."""
    try:
        v = float(value)
        return default if math.isnan(v) or math.isinf(v) else v
    except (ValueError, TypeError):
        return default

def safe_int(value: Any, default: int = 0) -> int:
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
def get_stats() -> dict[str, Any]:
    """Dashboard summary statistics."""
    logger.info("GET /api/stats")
    ranked = load_csv_safe(RANKED_FILE)
    keywords = load_csv_safe(KEYWORDS_FILE)

    last_scan: str | None = None
    with scan_lock:
        last_scan = scan_state.get("completed_at")

    if ranked.empty:
        return {
            "total_keywords": len(keywords),
            "total_ranked": 0,
            "active_breakouts": 0,
            "avg_velocity": 0,
            "reddit_mentions_30d": 0,
            "last_scan_at": last_scan,
        }

    return {
        "total_keywords": len(keywords),
        "total_ranked": len(ranked),
        "active_breakouts": safe_int(ranked["breakout"].sum()) if "breakout" in ranked.columns else 0,
        "avg_velocity": round(safe_float(ranked["growth_90d"].mean()), 1) if "growth_90d" in ranked.columns else 0,
        "reddit_mentions_30d": safe_int(ranked["recent_mentions_30d"].sum()) if "recent_mentions_30d" in ranked.columns else 0,
        "last_scan_at": last_scan,
    }


@app.get("/api/trends")
def get_trends(limit: int = 0, min_score: float = 0) -> list[dict[str, Any]]:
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
    results: list[dict[str, Any]] = []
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
def get_trend_detail(slug: str) -> dict[str, Any]:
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
def get_keywords() -> list[Any]:
    """Return the master keyword list."""
    logger.info("GET /api/keywords")
    df = load_csv_safe(KEYWORDS_FILE)
    if df.empty:
        return []
    df["keyword"] = df["keyword"].str.lower().str.strip()
    df = df.drop_duplicates(subset=["keyword"], keep="first")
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


@app.get("/api/weights")
def get_weights() -> dict[str, int]:
    """Return current scoring weights."""
    return load_weights()


@app.post("/api/weights")
def update_weights(data: WeightsUpdate) -> dict[str, Any]:
    """Save new scoring weights."""
    w: dict[str, int] = {"velocity": data.velocity, "acceleration": data.acceleration, "consistency": data.consistency, "reddit": data.reddit, "baseline": data.baseline}
    total = sum(w.values())
    if total != 100:
        raise HTTPException(status_code=400, detail=f"Weights must sum to 100, got {total}")
    save_weights(w)
    return {"status": "ok", "weights": w}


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


OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")


@app.post("/api/trends/{slug}/brief")
def generate_brief(slug: str) -> dict[str, Any]:
    """Generate an AI-powered market intelligence brief for a trend."""
    logger.info(f"POST /api/trends/{slug}/brief")
    trend = get_trend_detail(slug)

    if OPENAI_API_KEY:
        brief = _generate_openai_brief(trend)
    else:
        brief = _generate_local_brief(trend)

    return {"brief": brief, "keyword": trend["keyword"]}


def _generate_openai_brief(trend: dict[str, Any]) -> str:
    """Generate brief using OpenAI GPT-4o."""
    try:
        import openai
        client = openai.OpenAI(api_key=OPENAI_API_KEY)

        prompt = f"""You are a senior product strategist at a D2C women's wellness and beauty brand in India.

Based on the market intelligence data below, write a founder-ready opportunity brief.
Be specific, data-driven, and actionable. No fluff.

--- TREND DATA ---
Keyword          : {trend['keyword']}
Category         : {trend['category']}
Opportunity Score: {trend['opportunity_score']} / 100
90-Day Growth    : {trend['growth_90d']}%
180-Day Growth   : {trend['growth_180d']}%
Weekly Slope     : {trend['slope_8w']} (positive = still climbing)
Volatility       : {trend['volatility']} (lower = more consistent)
Search Baseline  : {trend['baseline']} / 100 (India awareness level)
Reddit Mentions  : {int(trend['total_mentions'])} total, {int(trend['recent_mentions_30d'])} in last 30 days
Breakout Flag    : {"YES - sudden spike detected" if trend['breakout'] else "No"}
Velocity         : {trend['velocity_label']}
Consistency      : {trend['consistency_label']}

--- OUTPUT FORMAT ---
Write in exactly this structure:

## TREND BRIEF: {trend['keyword'].title()}
**Opportunity Score: {trend['opportunity_score']} / 100**

### What Is This Trend
[2-3 sentences explaining what this trend is in plain language]

### Why It's Early
[3-4 bullet points using the data above as evidence - cite actual numbers]

### Target Persona
[Specific woman - age, lifestyle, pain point, what she's currently using]

### Product Opportunity
[Specific product - format, key ingredients, claims, differentiation]

### Price Band & Positioning
[Recommended price range and positioning vs existing market]

### Distribution Channel
[Where to sell first and why]

### Key Risks
[2-3 honest risks - regulatory, efficacy, market timing, competition]

### Next Validation Steps
[3 fast cheap experiments to validate before full launch]

Keep each section to 2-4 sentences or bullet points maximum.
This brief must be actionable within 48 hours."""

        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "system",
                    "content": "You are a senior product strategist specializing in D2C women's wellness and beauty in India. You write sharp, founder-ready market briefs.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.7,
            max_tokens=1200,
        )
        return response.choices[0].message.content or _generate_local_brief(trend)
    except Exception as e:
        logger.warning(f"OpenAI API failed, falling back to local brief: {e}")
        return _generate_local_brief(trend)


def _generate_local_brief(trend: dict[str, Any]) -> str:
    """Generate a data-driven brief without external AI APIs."""
    kw = trend["keyword"].title()
    score = trend["opportunity_score"]
    g90 = trend["growth_90d"]
    g180 = trend["growth_180d"]
    vel = trend["velocity_label"]
    cons = trend["consistency_label"]
    mentions = trend["total_mentions"]
    recent = trend["recent_mentions_30d"]
    breakout = trend["breakout"]
    cat = trend["category"]
    volatility = trend["volatility"]
    baseline = trend["baseline"]

    # Determine opportunity tier
    if score >= 75:
        tier = "High-Priority Opportunity"
        tier_desc = "This trend shows exceptional potential and warrants immediate strategic attention."
    elif score >= 50:
        tier = "Emerging Opportunity"
        tier_desc = "This trend shows promising signals and should be actively monitored for product development."
    elif score >= 30:
        tier = "Watch-List Candidate"
        tier_desc = "Early signals detected. Worth tracking but not yet strong enough for major investment."
    else:
        tier = "Low-Signal Trend"
        tier_desc = "Minimal traction detected. Consider periodic re-evaluation."

    # Growth narrative
    if g90 > 50:
        growth_narrative = f"explosive short-term growth of {g90}%"
    elif g90 > 20:
        growth_narrative = f"strong short-term growth of {g90}%"
    elif g90 > 0:
        growth_narrative = f"moderate positive growth of {g90}%"
    elif g90 == 0:
        growth_narrative = "flat search interest in the past 90 days"
    else:
        growth_narrative = f"declining interest ({g90}%) in the past 90 days"

    # Long-term trend
    if g180 > g90 > 0:
        long_term = "The 180-day trajectory confirms sustained, accelerating interest -- this is not a flash-in-the-pan trend."
    elif g180 > 0 and g90 <= 0:
        long_term = "While short-term momentum has cooled, the longer 180-day horizon still shows positive growth, suggesting a potential re-acceleration."
    elif g180 > 0:
        long_term = f"The 180-day growth of {g180}% provides a solid foundation of sustained consumer interest."
    else:
        long_term = f"The 180-day growth of {g180}% suggests this trend may be in a cooling phase."

    # Reddit sentiment
    if recent > 10:
        reddit_signal = f"Active community discussion with {recent} mentions in the last 30 days out of {mentions} total. Consumers are actively seeking solutions and sharing experiences."
    elif recent > 0:
        reddit_signal = f"Moderate online buzz with {recent} recent mentions ({mentions} total). There is growing awareness but room for brand-led education."
    else:
        reddit_signal = f"Limited social media discussion detected ({mentions} total mentions). This could indicate a whitespace opportunity for a first-mover advantage."

    # Breakout flag
    breakout_note = ""
    if breakout:
        breakout_note = "\n\n> **Breakout Alert**: Google Trends has flagged this as a breakout keyword, indicating a dramatic spike in search interest. This is a rare, high-urgency signal."

    # Recommendations
    recs: list[str] = []
    if score >= 60:
        recs.append(f"**Prioritize product development** around {kw} -- consumer demand signals are strong enough to justify R&D investment.")
    if recent > 5:
        recs.append(f"**Launch educational content** addressing common consumer questions about {kw} found on Reddit and social platforms.")
    if breakout:
        recs.append(f"**Fast-track a campaign** capitalizing on the breakout moment. Timing is critical; breakout windows typically last 4-8 weeks.")
    if g90 > 20 and baseline < 30:
        recs.append(f"**First-mover advantage**: Low baseline interest ({baseline}) combined with high growth means the market is unsaturated.")
    if cons == "Highly Consistent":
        recs.append(f"**Reliable demand**: This trend shows consistent, predictable interest patterns -- ideal for inventory planning and evergreen content.")
    if volatility > 20:
        recs.append(f"**Monitor volatility**: Interest levels fluctuate significantly (volatility: {volatility}). Consider phased rollout to manage risk.")
    if score < 30:
        recs.append(f"**Hold and monitor**: Add {kw} to the quarterly review cycle. Re-evaluate if search interest exceeds baseline.")
    if not recs:
        recs.append(f"**Continue monitoring** {kw} in the {cat} category for emerging signals.")

    recs_text = "\n".join(f"- {r}" for r in recs)

    brief = f"""## Executive Summary

**{kw}** is classified as a **{tier}** with an opportunity score of **{score}/100** in the **{cat}** category. {tier_desc}{breakout_note}

## Market Signal Analysis

Google Trends data reveals {growth_narrative} for "{kw}" searches in India. {long_term}

The trend is currently labeled as **{vel}** velocity with **{cons.lower()}** consistency, and a baseline search interest index of **{baseline}**. Volatility stands at **{volatility}**, indicating {"stable and predictable" if volatility < 10 else "moderate" if volatility < 20 else "high fluctuation in"} search patterns.

## Consumer Sentiment

{reddit_signal}

Reddit discussions in wellness, skincare, and health subreddits provide real-world consumer intent signals that complement search data. {"The strong recent activity suggests consumers are actively in the consideration or purchase phase." if recent > 5 else "Building brand presence in these communities could drive early awareness."}

## Opportunity Assessment

| Metric | Value | Signal |
|--------|-------|--------|
| Opportunity Score | {score}/100 | {"Strong" if score >= 60 else "Moderate" if score >= 35 else "Weak"} |
| 90-Day Growth | {g90}% | {"Positive" if g90 > 0 else "Flat" if g90 == 0 else "Negative"} |
| 180-Day Growth | {g180}% | {"Positive" if g180 > 0 else "Flat" if g180 == 0 else "Negative"} |
| Reddit Buzz | {recent} (30d) / {mentions} (all) | {"High" if recent > 10 else "Moderate" if recent > 0 else "Low"} |
| Consistency | {cons} | {"Reliable" if cons == "Highly Consistent" else "Watch"} |

## Recommended Actions for Be Bodywise

{recs_text}

---
*Brief generated from Be Bodywise Trend Radar data. Scores are relative to the current keyword universe.*"""

    return brief


@app.post("/api/scan")
def start_scan(body: ScanRequest = ScanRequest()):
    """Trigger a trend analysis scan. mode='quick' uses ~15 keywords for a fast demo."""
    scan_mode = body.mode if body.mode in ("quick", "full") else "full"
    logger.info(f"POST /api/scan (mode={scan_mode})")
    with scan_lock:
        if scan_state["running"]:
            return {"status": "already_running", "message": "A scan is already in progress."}
        scan_state["running"] = True
        scan_state["progress"] = 0
        scan_state["step"] = 0
        scan_state["message"] = f"Initializing {'quick' if scan_mode == 'quick' else 'full'} scan..."
        scan_state["started_at"] = datetime.now().isoformat()
        scan_state["completed_at"] = None
        scan_state["error"] = False
        scan_state["mode"] = scan_mode

    thread = threading.Thread(target=run_scan_pipeline, args=(scan_mode,), daemon=True)
    thread.start()
    return {"status": "started", "message": f"{scan_mode.capitalize()} scan started."}


@app.get("/api/scan/status")
def get_scan_status() -> dict[str, Any]:
    """Return current scan progress."""
    with scan_lock:
        return dict(scan_state)


def _update_scan(updates: dict[str, Any]) -> None:
    """Thread-safe update of scan_state."""
    with scan_lock:
        scan_state.update(updates)


def _run_script(script_name: str, scan_mode: str = "full"):
    """Run a Python script as a subprocess in the backend directory. Returns (success, message)."""
    script_path = os.path.join(BASE_DIR, script_name)
    if not os.path.exists(script_path):
        return False, f"Script not found: {script_name}"
    env = os.environ.copy()
    env["SCAN_MODE"] = scan_mode
    try:
        result = subprocess.run(
            [sys.executable, script_path],
            cwd=BASE_DIR,
            capture_output=True,
            text=True,
            timeout=1800,
            env=env,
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


def run_scan_pipeline(scan_mode: str = "full") -> None:
    """Execute the full pipeline: trends -> reddit -> scoring."""
    errors: list[str] = []
    mode_label = "Quick" if scan_mode == "quick" else "Full"
    try:
        # Step 1: Google Trends
        _update_scan({"step": 1, "progress": 10, "message": f"[{mode_label}] Fetching Google Trends data..."})
        logger.info(f"Scan Step 1: Google Trends (mode={scan_mode})")
        ok, msg = _run_script("trends_engine.py", scan_mode)
        if not ok:
            errors.append(msg)
            logger.error(f"Trends engine: {msg}")
        _update_scan({"progress": 35})

        # Step 2: Reddit
        _update_scan({"step": 2, "progress": 40, "message": f"[{mode_label}] Scraping Reddit community data..."})
        logger.info(f"Scan Step 2: Reddit RSS (mode={scan_mode})")
        ok, msg = _run_script("reddit_rss.py", scan_mode)
        if not ok:
            errors.append(msg)
            logger.error(f"Reddit engine: {msg}")
        _update_scan({"progress": 70})

        # Step 3: Scoring
        _update_scan({"step": 3, "progress": 75, "message": f"[{mode_label}] Running opportunity scoring..."})
        logger.info(f"Scan Step 3: Scoring Engine (mode={scan_mode})")
        ok, msg = _run_script("scoring_engine.py", scan_mode)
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
