import pandas as pd
import numpy as np
import os
import time
import random
from pytrends.request import TrendReq  # type: ignore[import-untyped]

# === CONFIG ===
INPUT_FILE = "keywords_clean.csv"
OUTPUT_FILE = "trends_signals.csv"
GEO = "IN"
BATCH_SIZE = 5        # pytrends max per call

# === SCAN MODE ===
SCAN_MODE = os.environ.get("SCAN_MODE", "full")
QUICK_LIMIT = 15  # keywords for quick scan (~3 batches)

# Mutable config (lowercase -- depends on scan mode)
sleep_between = 15    # seconds between batches -- generous to avoid 429
max_retries = 5       # retries per batch on 429/connection errors


def new_session() -> TrendReq:  # type: ignore[no-any-return]
    """Create a fresh pytrends session to avoid stale cookie 429s."""
    return TrendReq(hl='en-IN', tz=330)


df = pd.read_csv(INPUT_FILE)
keywords: list[str] = df['keyword'].dropna().unique().tolist()

if SCAN_MODE == "quick":
    keywords = keywords[:QUICK_LIMIT]
    sleep_between = 5
    max_retries = 3
    print(f"[QUICK MODE] Using {len(keywords)} keywords for demo scan", flush=True)

results: list[dict[str, object]] = []


def get_batch_signals(kw_batch: list[str], session: TrendReq) -> list[dict[str, object]]:  # type: ignore[type-arg]
    """Fetch trend data for up to 5 keywords in a single API call."""
    batch_results: list[dict[str, object]] = []

    # 12 month data -- recent velocity (1 API call for all keywords in batch)
    session.build_payload(kw_batch, geo=GEO, timeframe='today 12-m')  # type: ignore[no-untyped-call]
    data_12m: pd.DataFrame = session.interest_over_time()  # type: ignore[no-untyped-call]

    # 5 year data -- skip in quick mode to halve API calls
    if SCAN_MODE == "quick":
        data_5y = pd.DataFrame()
    else:
        time.sleep(3 + random.uniform(1, 3))
        session.build_payload(kw_batch, geo=GEO, timeframe='today 5-y')  # type: ignore[no-untyped-call]
        data_5y = session.interest_over_time()  # type: ignore[no-untyped-call]

    for kw in kw_batch:
        if data_12m.empty or kw not in data_12m.columns:
            print(f"  [SKIP] {kw} -- no data", flush=True)
            continue

        series_12m = np.asarray(data_12m[kw].values)
        series_5y = np.asarray(data_5y[kw].values) if (not data_5y.empty and kw in data_5y.columns) else series_12m

        # Growth: last 90 days vs prior 90 days
        recent_90 = float(np.mean(series_12m[-13:]))
        prior_90 = float(np.mean(series_12m[-26:-13]))
        growth_90d = round(((recent_90 - prior_90) / (prior_90 + 1)) * 100, 2)

        # Growth: last 180 days vs prior 180 days
        recent_180 = float(np.mean(series_12m[-26:]))
        prior_180 = float(np.mean(series_12m[-52:-26]))
        growth_180d = round(((recent_180 - prior_180) / (prior_180 + 1)) * 100, 2)

        # Acceleration: slope of last 8 weeks
        last_8w = series_12m[-8:]
        x = np.arange(len(last_8w))
        slope = round(float(np.polyfit(x, last_8w, 1)[0]), 4)

        # Volatility
        volatility = round(float(np.std(series_12m)), 2)

        # Peak index: max value in 5y series
        peak = int(np.max(series_5y))

        # Baseline: average interest in last 12m
        baseline = round(float(np.mean(series_12m)), 2)

        # Breakout flag
        trailing_avg = float(np.mean(series_12m[:-4]))
        breakout = 1 if (series_12m[-1] > 2 * trailing_avg and trailing_avg > 0) else 0

        batch_results.append({
            "keyword": kw,
            "geo": GEO,
            "baseline": baseline,
            "growth_90d": growth_90d,
            "growth_180d": growth_180d,
            "slope_8w": slope,
            "volatility": volatility,
            "peak_5y": peak,
            "breakout": breakout,
        })
        print(f"  [OK] {kw}", flush=True)

    return batch_results


# === MAIN LOOP ===
api_calls_per_batch = 1 if SCAN_MODE == "quick" else 2
total_batches = (len(keywords) + BATCH_SIZE - 1) // BATCH_SIZE
print(f"Processing {len(keywords)} keywords in {total_batches} batches ({api_calls_per_batch} API call(s) each)...\n", flush=True)

session = new_session()

for i in range(0, len(keywords), BATCH_SIZE):
    batch = keywords[i:i + BATCH_SIZE]
    batch_num = i // BATCH_SIZE + 1
    print(f"Batch {batch_num}/{total_batches}: {batch}", flush=True)

    for attempt in range(1, max_retries + 1):
        try:
            batch_results = get_batch_signals(batch, session)
            results.extend(batch_results)
            break
        except Exception as e:
            err_msg = str(e)
            if attempt < max_retries:
                if SCAN_MODE == "quick":
                    wait = 8 * attempt + random.uniform(1, 3)
                else:
                    wait = 20 * attempt + random.uniform(2, 8)
                print(f"    [RETRY] batch {batch_num} attempt {attempt}/{max_retries} in {wait:.0f}s -- {err_msg}", flush=True)
                time.sleep(wait)
                # Create fresh session on 429 to get new cookies
                if "429" in err_msg:
                    session = new_session()
            else:
                print(f"  [FAIL] batch {batch_num}: {err_msg}", flush=True)

    # Shorter pause in quick mode
    if SCAN_MODE == "quick":
        time.sleep(sleep_between + random.uniform(1, 2))
    else:
        time.sleep(sleep_between + random.uniform(2, 5))

# === SAVE ===
out = pd.DataFrame(results)
out.to_csv(OUTPUT_FILE, index=False)
print(f"\nDone. {len(out)} keywords processed -> {OUTPUT_FILE}", flush=True)
