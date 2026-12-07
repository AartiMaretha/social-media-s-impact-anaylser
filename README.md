# Social Media Impact Analyzer

An interactive student analytics dashboard built with **React (Vite)**, **Chart.js**, **Axios**, **Python (Flask)**, **Pandas**, and **NumPy** to analyze social media usage patterns and their relationship with students' sleep habits across **4,500 anonymized student records**.

> **Important Scope Note:** This is a **data analysis and visualization website**, **not** a machine learning prediction model. All metrics, charts, and dynamic insights reflect descriptive statistics and observational associations computed directly from the collected CSV dataset—not causal proof or predictive modeling.

---

## Project Overview

**Social Media Impact Analyzer** provides an interactive, SaaS-style analytics workspace where users can explore how daily social media screen time, platform choices, device preferences, and demographics relate to student sleep duration and sleep quality. Every KPI card, Chart.js visualization, data table page, and insight card updates dynamically from the Flask + Pandas backend when global cohort filters change—without page reloads.

---

## Problem Statement

Students increasingly spend multiple hours daily on social media platforms across smartphones, laptops, and tablets. Understanding how usage duration, platform preferences, and device habits vary across age groups, genders, and academic levels—and how those patterns co-occur with shorter sleep duration or lower sleep quality—requires an interactive analytical tool rather than static spreadsheets.

---

## Objectives

- Analyze social media usage distribution and platform popularity across 4,500 student records.
- Compare daily screen-time patterns across demographic segments (age group, gender, academic level) and device types.
- Explore observational associations between daily social media hours, sleep duration, and sleep quality ratings.
- Compare **Low (<3h)**, **Moderate (3–6h)**, and **High (>6h)** screen-time cohorts dynamically.
- Provide anonymized student-level data exploration with search, sorting, filtering, and pagination.
- Generate dynamic, filter-aware analytical findings directly from the active dataset slice.

---

## Features & Modules

### Global Interactive Filter Panel
Shared across all analytical views via React Context (`FilterContext`), allowing simultaneous filtering by:
1. **Age Group** (`15-17`, `18-20`, `21-23`, `24-26+`)
2. **Gender** (`Female`, `Male`, `Non-Binary`, `Prefer not to say`)
3. **Academic Level** (`High School`, `Undergraduate`, `Postgraduate`)
4. **Social Media Platform** (`Instagram`, `TikTok`, `YouTube`, `Snapchat`, `Reddit`, `X (Twitter)`, `LinkedIn`)
5. **Device Type** (`Smartphone`, `Laptop/PC`, `Tablet`)
6. **Daily Usage Tier & Range** (`Low (<3h)`, `Moderate (3-6h)`, `High (>6h)` plus Min/Max hours)
7. **Sleep Quality** (`Very Poor`, `Poor`, `Fair`, `Good`, `Excellent`)

Includes a **Reset All Filters** button, dismissible active filter chips, live loading indicators, and empty-cohort handling.

### Website Pages
- **Overview Dashboard (`/`):** 5 KPI cards (Total Students, Avg Daily Usage, Avg Sleep Duration, Most Popular Platform, Avg Sleep Quality) and 7 Chart.js visualizations (Platform Popularity Doughnut, Daily Screen-Time Histogram, Sleep Quality Distribution, Device Type Comparison, Age-Wise Usage & Sleep Trend, Gender-Wise Comparison, and Screen Time vs. Sleep Duration Scatter Plot with linear trendline and Pearson `r`).
- **Social Media Analysis (`/social-media`):** Platform popularity ranking, student counts, mean/median daily usage hours, demographic breakdowns (age, gender, academic level, device), and a platform statistics table.
- **Sleep Analysis (`/sleep`):** Sleep duration summary (`<7h` percentage, median, range), sleep quality distribution, screen time vs. sleep quality comparison, scatter correlation, and Low/Moderate/High usage tier comparisons.
- **Student Explorer (`/students`):** Searchable, multi-column sortable, paginated table of anonymized student records.
- **Insights & Findings (`/insights`):** Dynamically computed observational findings that adapt automatically to active filters.
- **About Project (`/about`):** Research objectives, live dataset cleaning summary, methodology, technology stack, and study limitations.

---

## Technologies Used

### Frontend
- **React 18** + **Vite 6**
- **Chart.js 4** + **react-chartjs-2**
- **Axios** (API communication)
- **React Router DOM v6** (client-side routing)
- **Lucide React** (icons)
- **CSS3** (responsive minimal dashboard styling)

### Backend
- **Python 3**
- **Flask** & **Flask-CORS** (REST API server)
- **Pandas** & **NumPy** (startup CSV cleaning, filtering, aggregations, and statistical calculations)
- **Pytest** (automated API verification suite in `backend/test_api.py`)

---

## Frontend & Backend Architecture

```text
React + Vite Frontend (port 5173)
  ├── FilterContext (shared global filter state across all pages)
  ├── Axios Client (src/services/api.js -> /api/* via Vite proxy)
  └── Pages & Chart.js Views (Overview, Social Media, Sleep, Explorer, Insights, About)
          │
          ▼  HTTP / JSON (?age_group=...&gender=...&platform=...&...)
Flask REST API (port 5000)
  ├── Startup Loader (backend/data_cleaning.py reads backend/dataset/students.csv once)
  ├── Analysis Engine (backend/analysis.py filters & computes Pandas/NumPy metrics)
  └── Endpoints (/api/health, /api/overview, /api/dashboard, /api/social-media, /api/sleep, /api/students, /api/insights)
```

---

## Dataset Description

- **File Location:** `backend/dataset/students.csv`
- **Size:** `4,500` unique student records across `16` columns (loaded and cleaned once at Flask startup).
- **Primary Fields Used:** `Student_ID`, `Age`, `Gender`, `Academic_Level`, `Primary_Platform`, `Daily_Usage_Hours`, `Device_Type`, `Sleep_Duration_Hours`, `Sleep_Quality_Score` (mapped 1–5 to `Very Poor`–`Excellent`), plus contextual survey attributes (`Weekend_Extra_Hours`, `Late_Night_Usage`, `Social_Comparison_Frequency`, `Perceived_Stress_Score`, `Mental_Health_Index`, `Academic_Performance_GPA`, `Overall_Impact`).
- **Privacy & Anonymization:** All records use anonymized study IDs (`STU_2024000`–`STU_20244499`) and contain **no names, emails, phone numbers, or other personally identifiable information (PII)**.
- **Cleaning Summary:** Zero duplicate `Student_ID` entries and zero exact duplicate rows were found; all 4,500 rows are preserved without dropping rows missing optional fields (`Perceived_Stress_Score`: 46 missing, `Academic_Performance_GPA`: 85 missing).

---

## Project Folder Structure

```text
Social-Media-Impact-Analyzer/
├── backend/
│   ├── dataset/
│   │   └── students.csv          # Cleaned-on-startup student survey dataset (4,500 rows)
│   ├── analysis.py               # Filtering, aggregations, correlations, dynamic insights
│   ├── app.py                    # Flask REST API server
│   ├── data_cleaning.py          # CSV ingestion, validation, label standardization
│   ├── requirements.txt          # Python runtime dependencies
│   └── test_api.py               # Pytest API test suite
├── frontend/
│   ├── src/
│   │   ├── components/           # Layout, FilterPanel, KpiCard, ChartCard, ChartConfig, etc.
│   │   ├── context/              # Global FilterContext
│   │   ├── pages/                # Overview, SocialMedia, Sleep, StudentExplorer, Insights, About
│   │   ├── services/             # Axios API client
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Installation & Running Locally

### Prerequisites
- **Python 3.10+** (verified on Python 3.13)
- **Node.js 18+** & **npm**

### 1. Backend Setup & Run (`http://127.0.0.1:5000`)

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment and install packages:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  python app.py
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  pip install -r requirements.txt
  python app.py
  ```

### 2. Frontend Setup & Run (`http://localhost:5173`)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

> **Windows PowerShell Note:** If script execution policy blocks `npm`, run `npm.cmd install` and `npm.cmd run dev`.

The Vite server proxies `/api/*` requests to `http://127.0.0.1:5000`.

### 3. Running Backend Tests (Optional)

```bash
cd backend
pip install pytest
pytest -v test_api.py
```

---

## API Overview

All analytical endpoints accept optional filter query parameters: `age_group`, `gender`, `academic_level`, `platform`, `device_type`, `usage_group`, `min_usage`, `max_usage`, and `sleep_quality`.

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Server health, total record count, startup cleaning report, and filter options |
| `/api/overview` | `GET` | Filtered overview KPIs and 7 overview chart datasets |
| `/api/dashboard` | `GET` | Unified overview stats, filter metadata, cleaning report, and top insights |
| `/api/social-media` | `GET` | Platform rankings, usage by age, gender, device type, and academic level |
| `/api/sleep` | `GET` | Sleep metrics, quality distribution, scatter correlation, and Low/Moderate/High usage comparison |
| `/api/students` | `GET` | Searchable (`search`), sortable (`sort_by`, `sort_dir`), paginated (`page`, `page_size`) student records |
| `/api/insights` | `GET` | Dynamically generated findings computed from the active filtered cohort |

---

## Screenshots

> Add screenshots of your local dashboard to `docs/screenshots/` and update the image paths below before or after uploading to GitHub.

| Overview Dashboard | Social Media Analysis |
| :---: | :---: |
| ![Overview Dashboard Placeholder](docs/screenshots/overview-dashboard.png) | ![Social Media Analysis Placeholder](docs/screenshots/social-media-analysis.png) |

| Sleep Analysis | Student Explorer |
| :---: | :---: |
| ![Sleep Analysis Placeholder](docs/screenshots/sleep-analysis.png) | ![Student Explorer Placeholder](docs/screenshots/student-explorer.png) |

| Insights & Findings | About Project |
| :---: | :---: |
| ![Insights Placeholder](docs/screenshots/insights-findings.png) | ![About Project Placeholder](docs/screenshots/about-project.png) |

---

## Limitations & Future Scope

### Limitations
- **Observational & Cross-Sectional:** Correlations and group differences show statistical associations, not proof that social media directly causes poor sleep.
- **Self-Reported Data:** Daily usage hours, sleep duration, and sleep quality scores may reflect recall or estimation bias.
- **Unmeasured Confounders:** Academic workload, caffeine intake, late-night study schedules, and stress levels can influence both screen time and sleep.

### Future Scope
- Add longitudinal time-series tracking across semesters to observe behavioral changes over time.
- Support optional CSV export of filtered summary tables and cohort reports.
- Add multi-select filter chips for comparing multiple platforms or academic levels side by side.
