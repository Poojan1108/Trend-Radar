import pandas as pd
import numpy as np  # type: ignore[reportUnusedImport]

# === CONFIG ===
TRENDS_FILE = "trends_signals.csv"
REDDIT_FILE = "reddit_social_signals.csv"
OUTPUT_FILE = "ranked_trends.csv"

# === WEIGHTS ===
W_VELOCITY     = 0.40
W_ACCELERATION = 0.20
W_CONSISTENCY  = 0.15
W_REDDIT       = 0.15
W_BASELINE     = 0.10
BREAKOUT_BONUS = 5      # flat points added if breakout == 1

# === LOAD ===
trends = pd.read_csv(TRENDS_FILE)
reddit = pd.read_csv(REDDIT_FILE)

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
    mn, mx = series.min(), series.max()
    if mx == mn:
        return pd.Series([50.0] * len(series), index=series.index)
    norm = (series - mn) / (mx - mn) * 100
    return (100 - norm) if invert else norm

# === COMPONENT SCORES ===

# 1. Velocity Score — weighted blend of 90d and 180d growth
df['vel_raw']          = df['growth_90d'] * 0.6 + df['growth_180d'] * 0.4
df['velocity_score']   = normalize(df['vel_raw']).round(2)

# 2. Acceleration Score — slope of last 8 weeks (still climbing?)
df['acceleration_score'] = normalize(df['slope_8w']).round(2)

# 3. Consistency Score — inverse volatility (steady = good, spike-and-die = bad)
df['consistency_score']  = normalize(df['volatility'], invert=True).round(2)

# 4. Reddit Demand Score — social signal strength
df['reddit_score']       = normalize(df['social_score']).round(2)

# 5. Baseline Score — existing India search awareness
df['baseline_score']     = normalize(df['baseline']).round(2)

# === WEIGHTED OPPORTUNITY SCORE ===
df['opportunity_score'] = (
    df['velocity_score']     * W_VELOCITY     +
    df['acceleration_score'] * W_ACCELERATION +
    df['consistency_score']  * W_CONSISTENCY  +
    df['reddit_score']       * W_REDDIT       +
    df['baseline_score']     * W_BASELINE
).round(2)

# Breakout bonus — rewards sudden spike detection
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
print("=" * 65)
print("  BE BODYWISE -- EMERGING TREND RADAR")
print("  Opportunity Score Rankings")
print("=" * 65)
print(f"{'Rank':<5} {'keyword':<28} {'Score':<8} {'Velocity':<10} {'Reddit':<8} {'Breakout'}")
print("-" * 65)

for _, row in ranked.head(20).iterrows():
    flag = "*" if row['breakout'] else ""
    print(
        f"{int(row['rank']):<5} "
        f"{row['keyword']:<28} "
        f"{row['opportunity_score']:<8} "
        f"{row['velocity_score']:<10.1f} "
        f"{row['reddit_score']:<8.1f} "
        f"{flag}"
    )

print("-" * 65)
print(f"\nTotal keywords ranked : {len(ranked)}")
print(f"Breakout keywords     : {ranked['breakout'].sum()}")
print(f"With Reddit signal    : {(ranked['social_score'] > 0).sum()}")
print(f"Zero Reddit signal    : {(ranked['social_score'] == 0).sum()}")
print(f"Declining keywords    : {(ranked['growth_90d'] < 0).sum()}")
print(f"\nOutput saved -> {OUTPUT_FILE}")
