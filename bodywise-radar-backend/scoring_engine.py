import pandas as pd
import os
import json

# === CONFIG ===
TRENDS_FILE = "trends_signals.csv"
REDDIT_FILE = "reddit_social_signals.csv"
OUTPUT_FILE = "ranked_trends.csv"
WEIGHTS_FILE = "weights.json"

# === WEIGHTS (load from file or use defaults) ===
def _load_weights():
    defaults = {"velocity": 0.40, "acceleration": 0.20, "consistency": 0.15, "reddit": 0.15, "baseline": 0.10}
    if os.path.exists(WEIGHTS_FILE):
        with open(WEIGHTS_FILE, "r") as _f:
            _loaded = json.load(_f)
            print(f"Loaded custom weights from {WEIGHTS_FILE}", flush=True)
            return {
                "velocity": _loaded.get("velocity", 40) / 100,
                "acceleration": _loaded.get("acceleration", 20) / 100,
                "consistency": _loaded.get("consistency", 15) / 100,
                "reddit": _loaded.get("reddit", 15) / 100,
                "baseline": _loaded.get("baseline", 10) / 100,
            }
    print("Using default weights", flush=True)
    return defaults

_w = _load_weights()
W_VELOCITY     = _w["velocity"]
W_ACCELERATION = _w["acceleration"]
W_CONSISTENCY  = _w["consistency"]
W_REDDIT       = _w["reddit"]
W_BASELINE     = _w["baseline"]
BREAKOUT_BONUS = 5      # flat points added if breakout == 1

# === LOAD (with empty-file safety) ===
try:
    trends = pd.read_csv(TRENDS_FILE)
except (pd.errors.EmptyDataError, FileNotFoundError):
    print(f"[WARN] {TRENDS_FILE} is empty or missing -- creating empty frame", flush=True)
    trends = pd.DataFrame(columns=['keyword','geo','baseline','growth_90d','growth_180d','slope_8w','volatility','peak_5y','breakout'])

try:
    reddit = pd.read_csv(REDDIT_FILE)
except (pd.errors.EmptyDataError, FileNotFoundError):
    print(f"[WARN] {REDDIT_FILE} is empty or missing -- creating empty frame", flush=True)
    reddit = pd.DataFrame(columns=['keyword','total_mentions','recent_mentions_30d','social_score'])

if trends.empty and reddit.empty:
    print("[ERROR] Both input files are empty. Writing empty output.", flush=True)
    pd.DataFrame(columns=['rank','keyword','opportunity_score','velocity_score','acceleration_score',
        'consistency_score','reddit_score','baseline_score','growth_90d','growth_180d',
        'slope_8w','volatility','baseline','social_score','total_mentions',
        'recent_mentions_30d','breakout']).to_csv(OUTPUT_FILE, index=False)
    exit(0)

# If trends is empty but reddit has data, build trends from reddit keywords with zeros
if trends.empty:
    print("[WARN] No trends data -- using reddit keywords with zero scores", flush=True)
    trends = pd.DataFrame({'keyword': reddit['keyword'].unique()})
    for col in ['geo','baseline','growth_90d','growth_180d','slope_8w','volatility','peak_5y','breakout']:
        trends[col] = 0
    trends['geo'] = 'IN'

trends['keyword'] = trends['keyword'].str.lower().str.strip()
reddit['keyword'] = reddit['keyword'].str.lower().str.strip()

# === MERGE ===
df = trends.merge(
    reddit[['keyword', 'total_mentions', 'recent_mentions_30d', 'social_score']],
    on='keyword',
    how='left'
)
df[['total_mentions', 'recent_mentions_30d', 'social_score']] = \
    df[['total_mentions', 'recent_mentions_30d', 'social_score']].fillna(0)

# === NORMALIZE HELPER ===
def normalize(series: pd.Series, invert: bool = False) -> pd.Series:  # type: ignore[type-arg]
    mn, mx = float(series.min()), float(series.max())
    if mx == mn:
        return pd.Series([50.0] * len(series), index=series.index)
    norm = (series - mn) / (mx - mn) * 100
    return (100 - norm) if invert else norm

# === COMPONENT SCORES ===

# 1. Velocity Score -- weighted blend of 90d and 180d growth
df['vel_raw']          = df['growth_90d'] * 0.6 + df['growth_180d'] * 0.4
df['velocity_score']   = normalize(df['vel_raw']).round(2)

# 2. Acceleration Score -- slope of last 8 weeks (still climbing?)
df['acceleration_score'] = normalize(df['slope_8w']).round(2)

# 3. Consistency Score -- inverse volatility (steady = good, spike-and-die = bad)
df['consistency_score']  = normalize(df['volatility'], invert=True).round(2)

# 4. Reddit Demand Score -- social signal strength
df['reddit_score']       = normalize(df['social_score']).round(2)

# 5. Baseline Score -- existing India search awareness
df['baseline_score']     = normalize(df['baseline']).round(2)

# === WEIGHTED OPPORTUNITY SCORE ===
df['opportunity_score'] = (
    df['velocity_score']     * W_VELOCITY     +
    df['acceleration_score'] * W_ACCELERATION +
    df['consistency_score']  * W_CONSISTENCY  +
    df['reddit_score']       * W_REDDIT       +
    df['baseline_score']     * W_BASELINE
).round(2)

# Breakout bonus -- rewards sudden spike detection
df['opportunity_score'] = (
    df['opportunity_score'] + df['breakout'] * BREAKOUT_BONUS
).clip(upper=100).round(2)

# === RANK ===
df = df.sort_values('opportunity_score', ascending=False).reset_index(drop=True)
df['rank'] = df.index + 1

# === FINAL OUTPUT COLUMNS ===
output_cols = [
    'rank',
    'keyword',
    'opportunity_score',
    'velocity_score',
    'acceleration_score',
    'consistency_score',
    'reddit_score',
    'baseline_score',
    'growth_90d',
    'growth_180d',
    'slope_8w',
    'volatility',
    'baseline',
    'social_score',
    'total_mentions',
    'recent_mentions_30d',
    'breakout'
]

ranked = df[output_cols].copy()
ranked.to_csv(OUTPUT_FILE, index=False)

# === PRINT SUMMARY ===
print("=" * 65, flush=True)
print("  BE BODYWISE -- EMERGING TREND RADAR", flush=True)
print("  Opportunity Score Rankings", flush=True)
print("=" * 65, flush=True)
print(f"{'Rank':<5} {'keyword':<28} {'Score':<8} {'Velocity':<10} {'Reddit':<8} {'Breakout'}", flush=True)
print("-" * 65, flush=True)

for _, row in ranked.head(20).iterrows():
    flag = "*" if row['breakout'] else ""
    print(
        f"{int(row['rank']):<5} "
        f"{row['keyword']:<28} "
        f"{row['opportunity_score']:<8} "
        f"{row['velocity_score']:<10.1f} "
        f"{row['reddit_score']:<8.1f} "
        f"{flag}",
        flush=True
    )

print("-" * 65, flush=True)
print(f"\nTotal keywords ranked : {len(ranked)}", flush=True)
print(f"Breakout keywords     : {ranked['breakout'].sum()}", flush=True)
print(f"With Reddit signal    : {(ranked['social_score'] > 0).sum()}", flush=True)
print(f"Zero Reddit signal    : {(ranked['social_score'] == 0).sum()}", flush=True)
print(f"Declining keywords    : {(ranked['growth_90d'] < 0).sum()}", flush=True)
print(f"\nOutput saved -> {OUTPUT_FILE}", flush=True)
