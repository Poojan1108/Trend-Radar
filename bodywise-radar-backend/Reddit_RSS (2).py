import feedparser
import pandas as pd
from datetime import datetime
import time

# Define subreddits relevant to Be Bodywise
SUBREDDITS = [
    "IndianSkincareAddicts",
    "SkincareAddiction",
    "HaircareScience",
    "TwoXIndia",
    "Supplements"
]

def fetch_reddit_data(keyword):
    all_posts = []

    for subreddit in SUBREDDITS:
        url = f"https://www.reddit.com/r/{subreddit}/search.rss?q={keyword.replace(' ','+')}&restrict_sr=1&sort=new"
        
        feed = feedparser.parse(url)
        
        for entry in feed.entries:
            try:
                published_date = datetime(*entry.published_parsed[:6])
                days_old = (datetime.now() - published_date).days
                
                all_posts.append({
                    "keyword": keyword,
                    "subreddit": subreddit,
                    "title": entry.title,
                    "published": published_date,
                    "days_old": days_old
                })
            except:
                continue
        
        time.sleep(1)  # avoid hitting too fast

    return all_posts

def calculate_social_score(posts):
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

def run_reddit_engine(keywords):
    results = []

    for keyword in keywords:
        print(f"Fetching Reddit data for: {keyword}")
        posts = fetch_reddit_data(keyword)
        total, recent, score = calculate_social_score(posts)

        results.append({
            "keyword": keyword,
            "total_mentions": total,
            "recent_mentions_30d": recent,
            "social_score": score
        })

    return pd.DataFrame(results)


if __name__ == "__main__":
    # Load your keywords
    keywords_df = pd.read_csv("keywords_clean.csv")
    keywords = keywords_df["keyword"].tolist()

    reddit_df = run_reddit_engine(keywords)
    reddit_df.to_csv("reddit_social_signals.csv", index=False)

    print("Reddit Social Signals Saved!")