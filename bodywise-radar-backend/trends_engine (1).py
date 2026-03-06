import pandas as pd
import numpy as np
import time
import random
from typing import Any
from pytrends.request import TrendReq  # type: ignore[import-untyped]

# === CONFIG ===
INPUT_FILE = "keywords_clean.csv"
OUTPUT_FILE = "trends_signals.csv"
GEO = "IN"
BATCH_SIZE = 5        # pytrends max per call
SLEEP_BETWEEN = 15    # seconds between batches
MAX_RETRIES = 3       # retries per keyword on 429/connection errors

# === INIT ===
pytrends = TrendReq(hl='en-IN', tz=330, retries=3, backoff_factor=1)  # type: ignore[arg-type]
df = pd.read_csv(INPUT_FILE)
keywords = df['keyword'].dropna().unique().tolist()

results: list[dict[str, Any]] = []

def get_trend_signals(kw: str) -> dict[str, Any] | None:
    try:
        # 12 month data — recent velocity
        pytrends.build_payload([kw], geo=GEO, timeframe='today 12-m')  # type: ignore[arg-type]
        data_12m = pytrends.interest_over_time()

        # 5 year data -- long term context
        pytrends.build_payload([kw], geo=GEO, timeframe='today 5-y')  # type: ignore[arg-type]
        data_5y = pytrends.interest_over_time()

        if data_12m.empty or kw not in data_12m.columns:
            return None

        series_12m = np.asarray(data_12m[kw].values)
        series_5y  = np.asarray(data_5y[kw].values) if not data_5y.empty else series_12m

        # === SIGNAL COMPUTATIONS ===

        # Growth: last 90 days vs prior 90 days
        recent_90   = np.mean(series_12m[-13:])   # ~13 weeks = 90 days
        prior_90    = np.mean(series_12m[-26:-13])
        growth_90d  = round(((recent_90 - prior_90) / (prior_90 + 1)) * 100, 2)

        # Growth: last 180 days vs prior 180 days
        recent_180  = np.mean(series_12m[-26:])
        prior_180   = np.mean(series_12m[-52:-26])
        growth_180d = round(((recent_180 - prior_180) / (prior_180 + 1)) * 100, 2)

        # Acceleration: slope of last 8 weeks
        last_8w     = series_12m[-8:]
        x           = np.arange(len(last_8w))
        slope       = round(np.polyfit(x, last_8w, 1)[0], 4)

        # Volatility: std dev of full 12m series (lower = more consistent)
        volatility  = round(float(np.std(series_12m)), 2)

        # Peak index: max value in 5y series (100 = peak)
        peak        = int(np.max(series_5y))

        # Baseline: average interest in last 12m
        baseline    = round(float(np.mean(series_12m)), 2)

        # Breakout flag: recent spike > 2x trailing average
        trailing_avg = np.mean(series_12m[:-4])
        breakout    = 1 if (series_12m[-1] > 2 * trailing_avg and trailing_avg > 0) else 0

        return {
            "keyword":     kw,
            "geo":         GEO,
            "baseline":    baseline,
            "growth_90d":  growth_90d,
            "growth_180d": growth_180d,
            "slope_8w":    slope,
            "volatility":  volatility,
            "peak_5y":     peak,
            "breakout":    breakout
        }

    except Exception as e:
        print(f"  [ERROR] {kw}: {e}", flush=True)
        raise

# === MAIN LOOP ===
print(f"Processing {len(keywords)} keywords in batches of {BATCH_SIZE}...\n", flush=True)

for i in range(0, len(keywords), BATCH_SIZE):
    batch = keywords[i:i+BATCH_SIZE]
    print(f"Batch {i//BATCH_SIZE + 1}: {batch}", flush=True)

    for kw in batch:
        result = None
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                result = get_trend_signals(kw)
                break
            except Exception as e:
                if attempt < MAX_RETRIES:
                    wait = SLEEP_BETWEEN * attempt + random.uniform(1, 5)
                    print(f"    retry {attempt}/{MAX_RETRIES} for {kw} in {wait:.0f}s", flush=True)
                    time.sleep(wait)
                else:
                    print(f"  [FAIL] {kw}: {e}", flush=True)

        if result:
            results.append(result)
            print(f"  [OK] {kw}", flush=True)
        else:
            print(f"  [SKIP] {kw} -- no data", flush=True)

    time.sleep(SLEEP_BETWEEN + random.uniform(0, 5))

# === SAVE ===
out = pd.DataFrame(results)
out.to_csv(OUTPUT_FILE, index=False)
print(f"\nDone. {len(out)} keywords processed -> {OUTPUT_FILE}", flush=True)
