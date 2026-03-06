# Be Bodywise Trend Radar: UI/UX Architecture & Page Specifications

## Overview
This document specifies the required pages, user flows, and detailed UI elements for the "Be Bodywise Trend Radar" platform. The platform transforms raw Python data scripts (Google Trends scraping, Reddit RSS scraping, and GPT-4o opportunity generation) into a modern, accessible internal SaaS dashboard.

**Core Aesthetic:**
*   **Theme:** Modern, data-centric, subtle dark mode with glassmorphism elements.
*   **Typography:** Clean, sans-serif (e.g., Inter, Plus Jakarta Sans) for high legibility on data tables.
*   **Color Palette:**
    *   *Primary:* Brand specific (e.g., deep health-focused green or premium neutral).
    *   *Accents (Data):* High-contrast vibrant Green (surging trends), Amber (volatile), Soft Red (declining).
    *   *Highlights:* Subtle flame icon/color for "Breakout" flags.

---

## 1. Global Dashboard (Home / "The Hot List")
**Objective:** Provide a high-level, immediate view of the most critical market opportunities right now.

### Detailed UI Elements:
*   **Global Layout:**
    *   **Sidebar (Left):** Collapsible navigation (Dashboard, Full DB, Settings).
    *   **Top Nav (Header):** Logo, Global Search (Type a keyword to jump to its brief), User Profile.
*   **Top Bar (Action & Status):**
    *   Primary Action Button: **`[+ New Trend Scan]`** (Opens the "Run Scan" modal).
    *   Last Updated Timestamp (e.g., "Data last refreshed: 2 hours ago").
*   **Key Metric Cards (Row 1):**
    *   *Card 1:* "Total Tracked Keywords" (Large number, e.g., 162).
    *   *Card 2:* "Active Breakouts Today" (Large number, colored red/orange with a 🔥 icon).
    *   *Card 3:* "Total Reddit Volume (30D)" (Aggregated mentions).
    *   *Card 4:* "Highest Velocity Category" (e.g., "Skin Concerns +45%").
*   **The "Top 10 Opportunities" Table (Hero Component):**
    *   A styled, highly visual data table.
    *   **Columns:**
        1.  **Rank:** Large numeral, highlighting Top 3 with distinct styling (gold/silver/bronze accents).
        2.  **Keyword:** Bold, clickable link to the Trend Detail Page.
        3.  **Opp Score:** Large visual progress ring or colored badge (e.g., Score 92 displays very green).
        4.  **Trendline (90D):** A minimalist sparkline chart (SVG line graph) showing the trajectory.
        5.  **Velocity %:** Text colored green/red indicating 90-day vs 180-day growth.
        6.  **Social Heat:** A qualitative indicator (e.g., a "heat" meter based on Reddit score).
        7.  **Alert:** A 🔥 badge if the `breakout` flag is True.

---

## 2. The Master Radar Data Grid (Full Database View)
**Objective:** Allow data analysts to slice, dice, filter, and sort the entire dataset (`ranked_trends.csv`) to find hidden gems.

### Detailed UI Elements:
*   **Advanced Filtering Strip (Sticky beneath Top Nav):**
    *   *Dropdowns:* "Select Category" (Skin Concerns, Hair Concerns, Supplements, etc.).
    *   *Range Sliders:* "Min. Opportunity Score", "Min. 90-Day Velocity".
    *   *Toggles (Pills):* `[Has Reddit Mentions]`, `[Breakouts Only]`, `[High Consistency]`.
    *   *Search Input:* Inline table filtering.
*   **The Data Table (Full Width):**
    *   Dense typography to fit more rows without horizontal scrolling if possible.
    *   Sticky column headers.
    *   Clickable headers for ASC/DESC sorting on every metric.
    *   **Required Columns:**
        *   Rank, Keyword, Opportunity Score.
        *   Velocity Score (Sortable math column).
        *   Acceleration Score (Slope metric).
        *   Consistency Score (Inverse volatility).
        *   Reddit Score (Social signal).
        *   Baseline Awareness (Base search vol).
    *   **Cell Styling:** Use background color gradients (heatmapping) within the score cells so analysts can instantly spot anomalies (e.g., a row with a low baseline but blazing bright green velocity).

---

## 3. Trend Detail & AI Opportunity Brief Page
**Objective:** The core deliverable for product founders. This page visualizes the math of a single keyword and presents the GPT-4o generated strategic plan.

### Detailed UI Elements:
*   **Page Header (The Identity):**
    *   Breadcrumb navigation (e.g., `Home > Skin Concerns > Snail Mucin`).
    *   Huge H1 Title: **"Snail Mucin"**
    *   Beside Title: Opportunity Score Badge (e.g., **[ 88 / 100 ]**) and a 🔥 Breakout status if applicable.
    *   Action Buttons (Top Right): `[Export PDF]`, `[Regenerate AI Brief]`.
*   **Layout Structure (Two-Column Approach):**
    *   **Left Column (30% width) - The Hard Data:**
        *   *Line Chart Widget:* A large, interactive chart showing the `pytrends` 12-month and 5-year data. Tooltips on hover.
        *   *Stat Block (Grid of 4):* 90-Day Growth (%), 180-Day Growth (%), Weekly Slope (Decimals), Baseline Search Volume.
        *   *Social Block:* Reddit Mention count (Total vs Recent 30 Days).
    *   **Right Column (70% width) - The AI Strategy (Markdown Render):**
        *   A distinct, styled container designed for readability (like a beautifully formatted medium article).
        *   This area must parse and render the output from `brief_generator.py`.
        *   *Specific styled sections (H3 headers with distinct icons/colors):*
            *   **What Is This Trend** (Explain it plainly).
            *   **Why It's Early** (Data-backed bullet points).
            *   **Target Persona** (Who is she?).
            *   **Product Opportunity** (What format to build).
            *   **Price Band & Positioning** (Market positioning).
            *   **Distribution Channel** (Where to sell).
            *   **Key Risks** (Warning flags).
            *   **Next Validation Steps** (48-hour experiment).

---

## 4. "Run Scan" Interface (Modal or Dedicated Page)
**Objective:** The interface to trigger the Python backend scripts without causing browser timeouts.

### Detailed UI Elements:
*   **Input Method (Tabs):**
    *   *Tab 1 (Bulk Select):* Checkboxes to scan specific pre-defined categories (e.g., `[] Supplements`, `[] Hair Ingredients`).
    *   *Tab 2 (Custom Entry):* A large text area to paste comma-separated custom keywords.
*   **The Execution Button:**
    *   Large, primary button: **`[Initialize Radar Scan]`**.
*   **The Execution State (Crucial UX for long-running Python scripts):**
    *   The UI must transition to a highly engaging loading state to stop users from refreshing.
    *   *Stepper Component (Vertical checklist):*
        1.  🟢 `[Done] Authenticating with Google Trends...`
        2.  🟡 `[In Progress] Fetching 12-month search signals (Batch 1 of 5)...` (Include a smooth progress bar underneath).
        3.  ⚪ `[Waiting] Scraping Reddit Social Feeds...`
        4.  ⚪ `[Waiting] Running Scoring Engine...`
        5.  ⚪ `[Waiting] Generating AI Strategy Briefs...`
    *   *Success State:* Confetti animation or smooth transition directly to the updated Global Dashboard.

---

## 5. Settings & Configuration Page
**Objective:** Manage the underlying system parameters that feed the Python scripts.

### Detailed UI Elements:
*   **API Key Management:**
    *   Password-masked input fields for API keys (e.g., `OPENAI_API_KEY`).
    *   Status indicator (e.g., "🟢 connected", "🔴 invalid key").
*   **Keyword Master List Editor:**
    *   A simple UI to view and edit the `keywords_clean.csv` list.
    *   Fields to add [Bucket], [Keyword], and [Reason].
*   **Algorithm Tuner (Advanced Module):**
    *   A section allowing product managers to adjust the weights mapped in `scoring_engine.py` using sliders.
    *   *Sliders (Must sum to 100%):* Velocity Weight, Acceleration Weight, Consistency Weight, Reddit Weight, Baseline Weight.
    *   Button: `[Save Pipeline Configuration]`.
