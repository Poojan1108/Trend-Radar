# Be Bodywise Trend Radar — Project Criteria Tracker

> **Last Updated:** March 6, 2026
> **Legend:** ✅ Done | ⚠️ Partial | ❌ Not Started

---

## 1. CORE SYSTEM CAPABILITIES

### 1.1 Data Source Monitoring

| # | Criterion | Status | Evidence / Notes |
|---|-----------|--------|------------------|
| 1.1.1 | Monitor **Google Trends** for emerging wellness signals in India | ✅ Done | `trends_engine (1).py` queries pytrends with `geo='IN'` for 12-month and 5-year timeframes per keyword |
| 1.1.2 | Monitor **Reddit** for social signals | ✅ Done | `Reddit_RSS (1).py` scrapes 5 subreddits via RSS: `IndianSkincareAddicts`, `SkincareAddiction`, `HaircareScience`, `TwoXIndia`, `Supplements` |
| 1.1.3 | Monitor **YouTube** for emerging signals | ❌ Not Started | No YouTube scraper, API integration, or data pipeline exists anywhere in the codebase |
| 1.1.4 | Monitor **Instagram** for social signals | ❌ Not Started | No Instagram scraper or API integration exists |
| 1.1.5 | Monitor **Twitter/X** for social signals | ❌ Not Started | No Twitter/X scraper or API integration exists |
| 1.1.6 | Track **research publications** for early indicators | ❌ Not Started | No PubMed, Google Scholar, or any research paper source integration |
| 1.1.7 | Track **ingredient databases** for early indicators | ❌ Not Started | No integration with ingredient databases (e.g., INCI, EWG, CosDNA) |
| 1.1.8 | Track **regulatory changes** for early indicators | ❌ Not Started | No FSSAI, CDSCO, or regulatory feed integration |

### 1.2 Trend Detection & Analysis

| # | Criterion | Status | Evidence / Notes |
|---|-----------|--------|------------------|
| 1.2.1 | Generate **concrete trend alerts** with evidence | ⚠️ Partial | Trends are ranked in `ranked_trends.csv` with scores, but there are no formatted "alerts" with evidence summaries — just raw numeric data |
| 1.2.2 | Include **market sizing** in trend alerts | ❌ Not Started | No market size estimation logic exists. No TAM/SAM/SOM or revenue potential calculations |
| 1.2.3 | Score trends by **velocity** | ✅ Done | `scoring_engine` calculates velocity_score from 90-day (60%) + 180-day (40%) growth, normalized 0-100 |
| 1.2.4 | Score trends by **market size potential** | ❌ Not Started | Baseline search volume is tracked but not translated into market size. No revenue/volume estimation |
| 1.2.5 | Score trends by **competition intensity** | ❌ Not Started | No competitor analysis, no search ad competition data, no brand landscape scanning |
| 1.2.6 | Score trends by **time-to-mainstream** | ❌ Not Started | No estimation of when a trend will hit mainstream. The 5-year peak data exists but is not used for forecasting |
| 1.2.7 | **Distinguish real trends from fads** with clear reasoning | ❌ Not Started | The breakout flag detects spikes, and consistency score exists, but there is no explicit fad-vs-trend classification logic, no reasoning output, no confidence label |
| 1.2.8 | Use **historical pattern matching** to validate trends | ❌ Not Started | 5-year data is fetched but only `peak_5y` is stored. No pattern comparison against known historical trend shapes (e.g., fad curve vs steady growth curve) |

### 1.3 Output: Opportunity Briefs

| # | Criterion | Status | Evidence / Notes |
|---|-----------|--------|------------------|
| 1.3.1 | Generate **actionable opportunity briefs** per trend | ❌ Not Started | `brief_generator.py` is referenced in `project_analysis.md` but the file does not exist in the repo |
| 1.3.2 | Briefs contain **specific product/category recommendations** | ❌ Not Started | No product recommendation logic exists |
| 1.3.3 | Briefs a **founder can act on immediately** | ❌ Not Started | No actionable output format — the trend detail page shows only raw metrics |
| 1.3.4 | Brief includes: **What is this trend** | ❌ Not Started | No narrative explanation generated for any trend |
| 1.3.5 | Brief includes: **Why it's early** | ❌ Not Started | No early-signal reasoning logic |
| 1.3.6 | Brief includes: **Target persona** | ❌ Not Started | No persona generation |
| 1.3.7 | Brief includes: **Product opportunity** (format to build) | ❌ Not Started | No product format recommendations |
| 1.3.8 | Brief includes: **Price band & positioning** | ❌ Not Started | No pricing analysis |
| 1.3.9 | Brief includes: **Distribution channel** | ❌ Not Started | No distribution strategy logic |
| 1.3.10 | Brief includes: **Key risks** | ❌ Not Started | No risk assessment |
| 1.3.11 | Brief includes: **Next validation steps** | ❌ Not Started | No validation step generation |

---

## 2. DATA REQUIREMENTS

| # | Criterion | Status | Evidence / Notes |
|---|-----------|--------|------------------|
| 2.1 | Use **live Google Trends data** sourced via API | ✅ Done | `trends_engine` uses `pytrends` library with real-time Google Trends API calls |
| 2.2 | Use **real-time Reddit data** | ✅ Done | `Reddit_RSS` scrapes live Reddit RSS feeds per keyword |
| 2.3 | Use **real-time Instagram data** | ❌ Not Started | No Instagram integration |
| 2.4 | Use **real-time YouTube data** | ❌ Not Started | No YouTube integration |
| 2.5 | Use **real-time Twitter/X data** | ❌ Not Started | No Twitter integration |
| 2.6 | **No sample/mock data** — demonstrate ability to find real signals | ⚠️ Partial | The pipeline CAN generate real data, but the currently shipped CSVs are pre-generated static snapshots. The scan pipeline that regenerates data is broken due to relative file path bugs and `exec()` issues |

---

## 3. SUCCESS CRITERIA

| # | Criterion | Status | Evidence / Notes |
|---|-----------|--------|------------------|
| 3.1 | Identifies **5-10 emerging trends per run**, each backed by quantified data | ⚠️ Partial | The system ranks ALL 155 keywords. It does identify breakouts (currently 15 flagged). But there is no filter to extract specifically the "top 5-10 emerging" — it just ranks everything. No "emerging" classification distinct from "already mainstream" |
| 3.2 | Trends are **genuinely early** — at least 3-6 months before mainstream | ❌ Not Started | No early-detection logic. No comparison against mainstream adoption curves. No "months before mainstream" estimation. A keyword like "hair fall" (rank 41, baseline 73.13) is clearly already mainstream but still appears as a "trend" |
| 3.3 | Each trend comes with a **specific, actionable opportunity brief** | ❌ Not Started | Trend detail page shows only raw scores and Reddit mention counts. No strategy, no product recommendation, no brief |
| 3.4 | Scoring system **accurately distinguishes fads from real trends** | ❌ Not Started | Current scoring is purely mathematical (velocity + acceleration + consistency + reddit + baseline). No fad-detection heuristic. A viral fad with high velocity + high reddit would score HIGH, which is the opposite of desired behavior |
| 3.5 | **Repeatable monthly** with consistent, comparable outputs | ⚠️ Partial | The scan pipeline exists in concept (`POST /api/scan`), but it is currently broken: (a) scripts use relative paths that fail under `exec()`, (b) errors are silently swallowed, (c) no historical run tracking to compare month-over-month. Each run overwrites previous CSVs with no versioning |

---

## 4. SCORING ALGORITHM COMPLETENESS

### Current Scoring Formula (what exists):
```
Opportunity Score = Velocity(40%) + Acceleration(20%) + Consistency(15%) + Reddit(15%) + Baseline(10%) + Breakout Bonus(+5)
```

### Required Scoring Dimensions:

| # | Dimension | Status | Notes |
|---|-----------|--------|-------|
| 4.1 | **Velocity** (how fast is it growing) | ✅ Done | 90d + 180d growth, normalized, weighted 40% |
| 4.2 | **Acceleration** (is growth accelerating) | ✅ Done | 8-week slope, normalized, weighted 20% |
| 4.3 | **Consistency** (steady vs spike-and-die) | ✅ Done | Inverse volatility, weighted 15% |
| 4.4 | **Social signal strength** | ✅ Done | Reddit mentions + freshness score, weighted 15% |
| 4.5 | **Baseline awareness** | ✅ Done | Average 12-month search volume, weighted 10% |
| 4.6 | **Breakout detection** | ✅ Done | Flag when recent value > 2x trailing average, +5 bonus |
| 4.7 | **Market size potential** | ❌ Not Started | Required by criteria but not in scoring formula |
| 4.8 | **Competition intensity** | ❌ Not Started | Required by criteria but not in scoring formula |
| 4.9 | **Time-to-mainstream estimation** | ❌ Not Started | Required by criteria but not in scoring formula |
| 4.10 | **Fad probability score** | ❌ Not Started | Required — need to flag trends likely to die quickly |
| 4.11 | **Historical pattern match confidence** | ❌ Not Started | Required — compare against known trend/fad curves |

---

## 5. FRONTEND / DASHBOARD

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 5.1 | Dashboard with summary metric cards | ✅ Done | 4 cards: total keywords, breakouts, reddit mentions, avg velocity |
| 5.2 | Top opportunities table on homepage | ✅ Done | Shows top 5 trends with scores |
| 5.3 | Full database/data grid page | ✅ Done | All trends with category filter + score slider |
| 5.4 | Trend detail page with score breakdown | ✅ Done | Left column: metrics; right column: reddit stats |
| 5.5 | Run Scan modal with progress tracking | ✅ Done | 3-step stepper with polling, but auto-fires without confirmation |
| 5.6 | Settings page with keyword management | ✅ Done | Add/delete keywords, search filter |
| 5.7 | **Trendline charts / sparklines** | ❌ Not Started | `recharts` installed but never used. No chart on any page |
| 5.8 | **Table sorting** (click column headers) | ❌ Not Started | Column headers are static text |
| 5.9 | **Heatmap cell coloring** in data grid | ❌ Not Started | Plain text values, no conditional coloring |
| 5.10 | **Breakout/Reddit toggle filters** | ❌ Not Started | Only category + score slider exist |
| 5.11 | **Algorithm weight tuner** in settings | ❌ Not Started | No sliders for velocity/acceleration/consistency weights |
| 5.12 | **AI Brief rendering area** on trend detail | ❌ Not Started | Right column shows Reddit stats, not GPT briefs |
| 5.13 | **Export to PDF** | ❌ Not Started | No export functionality |
| 5.14 | **Global keyword search** in nav | ❌ Not Started | No search bar in TopNav |

---

## 6. BACKEND / PIPELINE RELIABILITY

| # | Issue | Status | Notes |
|---|-------|--------|-------|
| 6.1 | Scan pipeline uses `exec()` with broken relative paths | ❌ Bug | Scripts reference `"keywords_clean.csv"` relatively; will fail when uvicorn CWD differs from backend folder |
| 6.2 | Scan silently swallows all errors | ❌ Bug | Frontend shows "Scan Complete!" even if all 3 steps failed internally |
| 6.3 | No thread safety on `scan_state` dict | ❌ Bug | Race condition between background thread writes and API reads |
| 6.4 | NaN values in CSV can crash JSON serialization | ❌ Bug | `float(NaN)` produces invalid JSON that frontend cannot parse |
| 6.5 | No historical run tracking / versioning | ❌ Not Started | Each scan overwrites CSVs. No way to compare month-over-month |
| 6.6 | CORS locked to localhost:3000 only | ⚠️ Partial | Works for local dev, will break in any deployment |

---

## SUMMARY SCORECARD

| Category | Total | ✅ Done | ⚠️ Partial | ❌ Missing |
|----------|-------|---------|------------|-----------|
| **1. Core System Capabilities** | 19 | 3 | 1 | 15 |
| **2. Data Requirements** | 6 | 2 | 1 | 3 |
| **3. Success Criteria** | 5 | 0 | 2 | 3 |
| **4. Scoring Algorithm** | 11 | 6 | 0 | 5 |
| **5. Frontend / Dashboard** | 14 | 6 | 0 | 8 |
| **6. Backend Reliability** | 6 | 0 | 1 | 5 |
| **TOTAL** | **61** | **17 (28%)** | **5 (8%)** | **39 (64%)** |

---

## PRIORITY ORDER FOR REMAINING WORK

### P0 — Must Fix (Pipeline is broken without these)
1. Fix scan pipeline file path bugs (6.1)
2. Fix scan error handling so failures are reported to frontend (6.2)
3. Handle NaN values in API responses (6.4)
4. Add thread safety to scan_state (6.3)

### P1 — Core Deliverable (The project doesn't meet criteria without these)
5. Build YouTube data source (1.1.3)
6. Add competition intensity scoring (1.2.5, 4.8)
7. Add market size estimation (1.2.2, 1.2.4, 4.7)
8. Add time-to-mainstream scoring (1.2.6, 4.9)
9. Build fad-vs-trend classifier (1.2.7, 3.4, 4.10)
10. Build historical pattern matching (1.2.8, 4.11)
11. Filter for genuinely "emerging" trends, exclude mainstream keywords (3.2)
12. Build AI opportunity brief generator with GPT-4o (1.3.1–1.3.11, 3.3)

### P2 — Important for Completeness
13. Add Instagram data source (1.1.4, 2.3)
14. Add Twitter/X data source (1.1.5, 2.5)
15. Add research publication tracking (1.1.6)
16. Add ingredient database tracking (1.1.7)
17. Add regulatory change tracking (1.1.8)
18. Add historical run versioning for monthly comparisons (3.5, 6.5)

### P3 — UI Polish
19. Add trendline charts with recharts (5.7)
20. Add table sorting (5.8)
21. Add heatmap cell coloring (5.9)
22. Add toggle filters (breakout, reddit) (5.10)
23. Add algorithm weight tuner in settings (5.11)
24. Add AI brief rendering on trend detail page (5.12)
25. Add PDF export (5.13)
26. Add global search in nav (5.14)
