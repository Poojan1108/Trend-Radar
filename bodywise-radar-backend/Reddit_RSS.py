import feedparser  # type: ignore[import-untyped]
import pandas as pd
from datetime import datetime
import time
import os
from typing import Any
from concurrent.futures import ThreadPoolExecutor

# Define subreddits relevant to Be Bodywise
SUBREDDITS = [
    "IndianSkincareAddicts",
    "SkincareAddiction",
    "HaircareScience",
    "TwoXIndia",
    "Supplements"
]

SCAN_MODE = os.environ.get("SCAN_MODE", "full")
QUICK_LIMIT = 15


def _fetch_subreddit(keyword: str, subreddit: str) -> list[dict[str, Any]]:
    """Fetch RSS data from a single subreddit for a keyword."""
    posts: list[dict[str, Any]] = []
    try:
        url = f"https://www.reddit.com/r/{subreddit}/search.rss?q={keyword.replace(' ','+')}&restrict_sr=1&sort=new"
        feed: Any = feedparser.parse(url)  # type: ignore[no-untyped-call]
        for entry in feed.entries:
            try:
                published_date = datetime(*entry.published_parsed[:6])
                days_old = (datetime.now() - published_date).days
                posts.append({
                    "keyword": keyword,
                    "subreddit": subreddit,
                    "title": entry.title,
                    "published": published_date,
                    "days_old": days_old
                })
            except:
                continue
    except:
        pass
    return posts


def fetch_reddit_data(keyword: str) -> list[dict[str, Any]]:
    """Fetch Reddit data -- parallel across subreddits for speed."""
    all_posts: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=5) as executor:
        futures = [executor.submit(_fetch_subreddit, keyword, sub) for sub in SUBREDDITS]
        for f in futures:
            all_posts.extend(f.result())
    return all_posts


def calculate_social_score(posts: list[dict[str, Any]]) -> tuple[int, int, float]:
    if not posts:
        return 0, 0, 0

    total_mentions = len(posts)
    recent_mentions = sum(1 for p in posts if p["days_old"] <= 30)
    freshness_score = sum(1 / (p["days_old"] + 1) for p in posts)

    social_score = (
        (0.4 * total_mentions) +
        (0.4 * recent_mentions) +
        (0.2 * freshness_score)
    )

    return total_mentions, recent_mentions, round(social_score, 2)


def run_reddit_engine(keywords: list[str]) -> pd.DataFrame:
    results: list[dict[str, object]] = []
    batch_size = 10

    for i in range(0, len(keywords), batch_size):
        batch = keywords[i:i+batch_size]
        for keyword in batch:
            print(f"Fetching Reddit data for: {keyword}", flush=True)
            posts = fetch_reddit_data(keyword)
            total, recent, score = calculate_social_score(posts)

            results.append({
                "keyword": keyword,
                "total_mentions": total,
                "recent_mentions_30d": recent,
                "social_score": score
            })

        if SCAN_MODE == "quick":
            time.sleep(0.5)
        else:
            time.sleep(2)

    return pd.DataFrame(results)


if __name__ == "__main__":
    keywords_df = pd.read_csv("keywords_clean.csv")
    keywords = keywords_df["keyword"].tolist()

    if SCAN_MODE == "quick":
        keywords = keywords[:QUICK_LIMIT]
        print(f"[QUICK MODE] Using {len(keywords)} keywords for demo scan", flush=True)

    reddit_df = run_reddit_engine(keywords)
    reddit_df.to_csv("reddit_social_signals.csv", index=False)

    print("Reddit Social Signals Saved!", flush=True)
