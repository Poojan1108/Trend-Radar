# Project Analysis: Be Bodywise Trend Radar & Opportunity Engine

## 1. Overview
The provided project is an automated **Market Intelligence & Trend Detection Pipeline** designed for a D2C (Direct-to-Consumer) women's wellness and beauty brand in India, explicitly referencing "Be Bodywise". Its primary purpose is to scan search and social data to identify emerging trends in skincare, haircare, and wellness, and automatically generate founder-ready product opportunity briefs. 

The system takes a seed list of relevant keywords, fetches real-time demand data from Google Trends and Reddit, scores and ranks these keywords based on an "Opportunity Score", and finally feeds the top-scoring trends into GPT-4o to write structured product briefs.

## 2. Architecture & Workflow

The project consists of 4 main Python scripts that act as stages in a data pipeline:

### Phase 1: Signal Collection
*   **`trends_engine.py` (and `CatchingTrends.py`)**: 
    *   **Purpose**: Gathers search volume data from Google Trends (focusing on the `IN` region).
    *   **Mechanism**: Uses the `pytrends` library. It looks at both 12-month metrics for recent velocity and 5-year metrics for long-term historical context.
    *   **Outputs**: Computes crucial metrics like 90-day growth, 180-day growth, recent slope (acceleration), volatility, and a "breakout" flag (detecting sudden spikes > 2x trailing average). It saves this data to `trends_signals.csv`.
*   **`Reddit_RSS.py`**:
    *   **Purpose**: Gathers qualitative social signals. 
    *   **Mechanism**: Parses RSS feeds of specific target subreddits like `r/IndianSkincareAddicts`, `r/TwoXIndia`, and `r/SkincareAddiction`. It calculates a "Social Score" based on total mentions, recent mentions (last 30 days), and post freshness.
    *   **Outputs**: Saves social signals to `reddit_social_signals.csv`.

### Phase 2: Scoring & Ranking
*   **`scoring_engine.py`**:
    *   **Purpose**: Merges the Google Trends and Reddit data to rank the keywords.
    *   **Mechanism**: Normalizes and weights various metrics to calculate a final **Opportunity Score**:
        *   Velocity (40%)
        *   Acceleration (20%)
        *   Consistency (inverse volatility) (15%)
        *   Reddit Demand (15%)
        *   Baseline Search Volume (10%)
        *   *Bonus*: +5 points for triggering a "breakout" spike.
    *   **Outputs**: Sorts and outputs the comprehensive dataset to `ranked_trends.csv`.

### Phase 3: Insight Generation
*   **`brief_generator.py`**:
    *   **Purpose**: AI-driven synthesis. 
    *   **Mechanism**: Takes the top `N` trends from the ranked list and injects their specific data metrics into a highly tailored prompt. It uses the OpenAI API (GPT-4o) acting as a "senior product strategist".
    *   **Outputs**: Generates actionable, markdown-formatted briefs (`.md` files) into a `briefs/` directory. The briefs cover the trend logic, target persona, recommended product formats, pricing, distribution, and validation steps.

## 3. Data Inputs
*   **`keywords_clean.csv`**: A curated seed list of ~160 keywords separated into strategic buckets: Skin Concerns, Hair Concerns, Body Concerns, Hormonal Concerns, Skincare/Hair Ingredients, Supplements, and Routine Trends. This serves as the foundation of what the pipeline searches for.
*   **PDF References**: `gpt thread reference.pdf` and `CATEGORY GUIDELINES.pdf` appear to be human-provided strategic context. They likely inform the categorization of the seed keywords and the structure of the AI prompts (e.g., tone, brand constraints, product guidelines).

## 4. Key Takeaway & Client Idea
The core idea your client has built is a **predictive product development tool**.
Instead of relying on gut feeling to decide what serum, shampoo, or supplement to launch next in the Indian market, this tool quantifies consumer intent. If "rosemary oil hair" or "collagen gummies" starts spiking on Google and Reddit, the system detects it, ranks it highly, and automatically writes a strategic brief on how to build and sell a product for it before competitors catch on.
