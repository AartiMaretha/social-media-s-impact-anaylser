"""
Statistical aggregation, filtering, and dynamic insight generation module
for Social Media Impact Analyzer.

All computations operate strictly on the cleaned Pandas DataFrame in memory
and reflect observational associations (never causal claims).
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

from data_cleaning import SLEEP_QUALITY_ORDER

USAGE_GROUP_ORDER = ["Low (<3h)", "Moderate (3-6h)", "High (>6h)"]
AGE_GROUP_ORDER = ["15-17", "18-20", "21-23", "24-26+"]


def _safe_float(val: Any, decimals: int = 2) -> Optional[float]:
    if val is None or pd.isna(val):
        return None
    return round(float(val), decimals)


def _split_multi_param(raw: Optional[str]) -> List[str]:
    if not raw:
        return []
    items = [p.strip() for p in str(raw).split(",") if p.strip()]
    return [i for i in items if i.lower() != "all"]


def get_filter_options(df: pd.DataFrame) -> Dict[str, Any]:
    """Return all unique filter values and ranges observed in the cleaned dataset."""
    platforms_set = set()
    for plist in df["platforms_list"]:
        platforms_set.update(plist)

    age_groups = [g for g in AGE_GROUP_ORDER if g in set(df["age_group"].unique())]
    sleep_qualities = [q for q in SLEEP_QUALITY_ORDER if q in set(df["sleep_quality"].unique())]
    usage_groups = [u for u in USAGE_GROUP_ORDER if u in set(df["usage_group"].unique())]

    return {
        "age_groups": age_groups,
        "genders": sorted(df["gender"].dropna().unique().tolist()),
        "academic_levels": [
            lvl
            for lvl in ["High School", "Undergraduate", "Postgraduate"]
            if lvl in set(df["academic_level"].unique())
        ]
        + sorted(
            [
                lvl
                for lvl in df["academic_level"].dropna().unique().tolist()
                if lvl not in {"High School", "Undergraduate", "Postgraduate"}
            ]
        ),
        "platforms": sorted(platforms_set),
        "device_types": sorted(df["device_type"].dropna().unique().tolist()),
        "usage_groups": usage_groups,
        "sleep_qualities": sleep_qualities,
        "usage_range": {
            "min": float(np.floor(df["daily_usage_hours"].min() * 10) / 10),
            "max": float(np.ceil(df["daily_usage_hours"].max() * 10) / 10),
        },
        "age_range": {
            "min": int(df["age"].min()),
            "max": int(df["age"].max()),
        },
    }


def apply_filters(df: pd.DataFrame, params: Dict[str, Any]) -> pd.DataFrame:
    """Filter the student DataFrame according to query parameters."""
    filtered = df

    age_groups = _split_multi_param(params.get("age_group"))
    if age_groups:
        filtered = filtered[filtered["age_group"].isin(age_groups)]

    genders = _split_multi_param(params.get("gender"))
    if genders:
        filtered = filtered[filtered["gender"].isin(genders)]

    academic_levels = _split_multi_param(params.get("academic_level"))
    if academic_levels:
        filtered = filtered[filtered["academic_level"].isin(academic_levels)]

    platforms = _split_multi_param(params.get("platform"))
    if platforms:
        platform_set = set(platforms)
        filtered = filtered[
            filtered["platforms_list"].apply(lambda lst: any(p in platform_set for p in lst))
        ]

    device_types = _split_multi_param(params.get("device_type"))
    if device_types:
        filtered = filtered[filtered["device_type"].isin(device_types)]

    usage_groups = _split_multi_param(params.get("usage_group"))
    if usage_groups:
        filtered = filtered[filtered["usage_group"].isin(usage_groups)]

    min_usage = params.get("min_usage")
    if min_usage is not None and str(min_usage).strip() != "":
        try:
            filtered = filtered[filtered["daily_usage_hours"] >= float(min_usage)]
        except ValueError:
            pass

    max_usage = params.get("max_usage")
    if max_usage is not None and str(max_usage).strip() != "":
        try:
            filtered = filtered[filtered["daily_usage_hours"] <= float(max_usage)]
        except ValueError:
            pass

    sleep_qualities = _split_multi_param(params.get("sleep_quality"))
    if sleep_qualities:
        filtered = filtered[filtered["sleep_quality"].isin(sleep_qualities)]

    return filtered


def _compute_platform_breakdown(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """
    Explode multi-platform selections cleanly so every selected platform is counted
    against the students who use it without inflating overall student counts.
    """
    if df.empty:
        return []

    exploded = df.explode("platforms_list").rename(columns={"platforms_list": "single_platform"})
    total_students = len(df)
    grouped = (
        exploded.groupby("single_platform", as_index=False)
        .agg(
            student_count=("student_id", "nunique"),
            avg_usage=("daily_usage_hours", "mean"),
            median_usage=("daily_usage_hours", "median"),
            avg_sleep=("sleep_duration", "mean"),
            avg_sleep_quality=("sleep_quality_score", "mean"),
        )
        .sort_values(by="student_count", ascending=False)
    )

    records: List[Dict[str, Any]] = []
    for _, row in grouped.iterrows():
        cnt = int(row["student_count"])
        records.append(
            {
                "platform": row["single_platform"],
                "count": cnt,
                "percentage": round((cnt / total_students) * 100, 1) if total_students else 0.0,
                "avg_usage": _safe_float(row["avg_usage"], 2),
                "median_usage": _safe_float(row["median_usage"], 2),
                "avg_sleep": _safe_float(row["avg_sleep"], 2),
                "avg_sleep_quality": _safe_float(row["avg_sleep_quality"], 2),
            }
        )
    return records


def _compute_sleep_quality_distribution(df: pd.DataFrame) -> List[Dict[str, Any]]:
    total = len(df)
    counts = df["sleep_quality"].value_counts().to_dict() if not df.empty else {}
    score_lookup = {label: idx + 1 for idx, label in enumerate(SLEEP_QUALITY_ORDER)}
    result: List[Dict[str, Any]] = []
    for label in SLEEP_QUALITY_ORDER:
        cnt = int(counts.get(label, 0))
        result.append(
            {
                "label": label,
                "score": score_lookup[label],
                "count": cnt,
                "percentage": round((cnt / total) * 100, 1) if total else 0.0,
            }
        )
    return result


def _compute_usage_histogram(df: pd.DataFrame) -> List[Dict[str, Any]]:
    bins = [0.0, 2.0, 4.0, 6.0, 8.0, 10.0, 24.01]
    labels = ["0-2h", "2-4h", "4-6h", "6-8h", "8-10h", "10+h"]
    if df.empty:
        return [{"bucket": b, "count": 0, "percentage": 0.0} for b in labels]

    binned = pd.cut(
        df["daily_usage_hours"],
        bins=bins,
        labels=labels,
        right=False,
        include_lowest=True,
    )
    counts = binned.value_counts().to_dict()
    total = len(df)
    return [
        {
            "bucket": lbl,
            "count": int(counts.get(lbl, 0)),
            "percentage": round((int(counts.get(lbl, 0)) / total) * 100, 1) if total else 0.0,
        }
        for lbl in labels
    ]


def _compute_scatter_and_correlation(
    df: pd.DataFrame, max_points: int = 800
) -> Tuple[List[Dict[str, Any]], Optional[float], Optional[List[Dict[str, float]]]]:
    if df.empty:
        return [], None, None

    corr: Optional[float] = None
    trendline: Optional[List[Dict[str, float]]] = None
    if len(df) >= 2 and df["daily_usage_hours"].nunique() > 1 and df["sleep_duration"].nunique() > 1:
        r_val = float(df["daily_usage_hours"].corr(df["sleep_duration"]))
        if not np.isnan(r_val):
            corr = round(r_val, 3)
            slope, intercept = np.polyfit(df["daily_usage_hours"], df["sleep_duration"], 1)
            x_min = float(df["daily_usage_hours"].min())
            x_max = float(df["daily_usage_hours"].max())
            trendline = [
                {"x": round(x_min, 2), "y": round(float(slope * x_min + intercept), 2)},
                {"x": round(x_max, 2), "y": round(float(slope * x_max + intercept), 2)},
            ]

    if len(df) > max_points:
        sampled_df = df.sample(n=max_points, random_state=42)
    else:
        sampled_df = df

    points = [
        {
            "x": float(row.daily_usage_hours),
            "y": float(row.sleep_duration),
            "sleep_quality": row.sleep_quality,
            "platform": row.platform,
            "student_id": row.anonymized_id,
        }
        for row in sampled_df[
            ["daily_usage_hours", "sleep_duration", "sleep_quality", "platform", "anonymized_id"]
        ].itertuples(index=False)
    ]
    return points, corr, trendline


def _compute_group_comparison(df: pd.DataFrame, group_col: str, order: Optional[List[str]] = None) -> List[Dict[str, Any]]:
    if df.empty:
        return []

    total = len(df)
    grouped = (
        df.groupby(group_col, as_index=False)
        .agg(
            count=("student_id", "count"),
            avg_usage=("daily_usage_hours", "mean"),
            median_usage=("daily_usage_hours", "median"),
            avg_sleep=("sleep_duration", "mean"),
            avg_sleep_quality=("sleep_quality_score", "mean"),
        )
    )

    row_map = {str(r[group_col]): r for _, r in grouped.iterrows()}
    keys = order if order else sorted(row_map.keys())
    result: List[Dict[str, Any]] = []
    for key in keys:
        if key not in row_map:
            if order:
                result.append(
                    {
                        "group": key,
                        "count": 0,
                        "percentage": 0.0,
                        "avg_usage": None,
                        "median_usage": None,
                        "avg_sleep": None,
                        "avg_sleep_quality": None,
                    }
                )
            continue
        r = row_map[key]
        cnt = int(r["count"])
        result.append(
            {
                "group": key,
                "count": cnt,
                "percentage": round((cnt / total) * 100, 1) if total else 0.0,
                "avg_usage": _safe_float(r["avg_usage"], 2),
                "median_usage": _safe_float(r["median_usage"], 2),
                "avg_sleep": _safe_float(r["avg_sleep"], 2),
                "avg_sleep_quality": _safe_float(r["avg_sleep_quality"], 2),
            }
        )
    return result


def get_overview_data(df: pd.DataFrame, total_dataset_count: int) -> Dict[str, Any]:
    """Compute Overview KPIs and all 7 overview charts for the filtered DataFrame."""
    total_students = int(len(df))
    if total_students == 0:
        return {
            "empty": True,
            "kpis": {
                "total_students": 0,
                "total_dataset_students": total_dataset_count,
                "percent_of_dataset": 0.0,
                "avg_daily_usage": None,
                "median_daily_usage": None,
                "avg_sleep_duration": None,
                "median_sleep_duration": None,
                "most_popular_platform": None,
                "most_popular_platform_count": 0,
                "most_popular_platform_pct": 0.0,
                "avg_sleep_quality_score": None,
            },
            "charts": {
                "platform_popularity": [],
                "usage_distribution": _compute_usage_histogram(df),
                "sleep_quality_distribution": _compute_sleep_quality_distribution(df),
                "device_comparison": [],
                "age_wise_usage": [],
                "gender_comparison": [],
                "scatter_plot": {
                    "points": [],
                    "total_points": 0,
                    "sampled": False,
                    "correlation_r": None,
                    "trendline": None,
                },
            },
        }

    platform_popularity = _compute_platform_breakdown(df)
    top_platform = platform_popularity[0] if platform_popularity else None

    age_wise = (
        df.groupby("age", as_index=False)
        .agg(
            count=("student_id", "count"),
            avg_usage=("daily_usage_hours", "mean"),
            avg_sleep=("sleep_duration", "mean"),
        )
        .sort_values(by="age")
    )
    age_wise_records = [
        {
            "age": int(r["age"]),
            "count": int(r["count"]),
            "avg_usage": _safe_float(r["avg_usage"], 2),
            "avg_sleep": _safe_float(r["avg_sleep"], 2),
        }
        for _, r in age_wise.iterrows()
    ]

    scatter_points, corr, trendline = _compute_scatter_and_correlation(df, max_points=800)

    return {
        "empty": False,
        "kpis": {
            "total_students": total_students,
            "total_dataset_students": total_dataset_count,
            "percent_of_dataset": round((total_students / total_dataset_count) * 100, 1)
            if total_dataset_count
            else 0.0,
            "avg_daily_usage": _safe_float(df["daily_usage_hours"].mean(), 2),
            "median_daily_usage": _safe_float(df["daily_usage_hours"].median(), 2),
            "avg_sleep_duration": _safe_float(df["sleep_duration"].mean(), 2),
            "median_sleep_duration": _safe_float(df["sleep_duration"].median(), 2),
            "most_popular_platform": top_platform["platform"] if top_platform else None,
            "most_popular_platform_count": top_platform["count"] if top_platform else 0,
            "most_popular_platform_pct": top_platform["percentage"] if top_platform else 0.0,
            "avg_sleep_quality_score": _safe_float(df["sleep_quality_score"].mean(), 2),
        },
        "charts": {
            "platform_popularity": platform_popularity,
            "usage_distribution": _compute_usage_histogram(df),
            "sleep_quality_distribution": _compute_sleep_quality_distribution(df),
            "device_comparison": sorted(
                _compute_group_comparison(df, "device_type"),
                key=lambda x: x["count"],
                reverse=True,
            ),
            "age_wise_usage": age_wise_records,
            "gender_comparison": sorted(
                _compute_group_comparison(df, "gender"),
                key=lambda x: x["count"],
                reverse=True,
            ),
            "scatter_plot": {
                "points": scatter_points,
                "total_points": total_students,
                "sampled": total_students > len(scatter_points),
                "correlation_r": corr,
                "trendline": trendline,
            },
        },
    }


def get_social_media_data(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute detailed Social Media Analysis metrics for the filtered DataFrame."""
    total = int(len(df))
    if total == 0:
        return {
            "empty": True,
            "total_students": 0,
            "platforms": [],
            "usage_by_age": [],
            "usage_by_age_group": [],
            "usage_by_gender": [],
            "usage_by_device": [],
            "usage_by_academic_level": [],
        }

    platforms = _compute_platform_breakdown(df)

    age_wise = (
        df.groupby("age", as_index=False)
        .agg(
            count=("student_id", "count"),
            avg_usage=("daily_usage_hours", "mean"),
            median_usage=("daily_usage_hours", "median"),
        )
        .sort_values(by="age")
    )
    usage_by_age = [
        {
            "age": int(r["age"]),
            "count": int(r["count"]),
            "avg_usage": _safe_float(r["avg_usage"], 2),
            "median_usage": _safe_float(r["median_usage"], 2),
        }
        for _, r in age_wise.iterrows()
    ]

    academic_order = ["High School", "Undergraduate", "Postgraduate"]
    present_levels = [lvl for lvl in academic_order if lvl in set(df["academic_level"].unique())]
    other_levels = [
        lvl for lvl in sorted(df["academic_level"].unique()) if lvl not in academic_order
    ]

    return {
        "empty": False,
        "total_students": total,
        "avg_daily_usage": _safe_float(df["daily_usage_hours"].mean(), 2),
        "platforms": platforms,
        "usage_by_age": usage_by_age,
        "usage_by_age_group": _compute_group_comparison(df, "age_group", AGE_GROUP_ORDER),
        "usage_by_gender": sorted(
            _compute_group_comparison(df, "gender"), key=lambda x: x["count"], reverse=True
        ),
        "usage_by_device": sorted(
            _compute_group_comparison(df, "device_type"), key=lambda x: x["count"], reverse=True
        ),
        "usage_by_academic_level": _compute_group_comparison(
            df, "academic_level", present_levels + other_levels
        ),
    }


def get_sleep_data(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute Sleep Analysis metrics, correlations, and Low/Moderate/High usage comparison."""
    total = int(len(df))
    if total == 0:
        return {
            "empty": True,
            "total_students": 0,
            "summary": {
                "avg_sleep_duration": None,
                "median_sleep_duration": None,
                "min_sleep_duration": None,
                "max_sleep_duration": None,
                "under_7h_pct": 0.0,
                "avg_sleep_quality_score": None,
            },
            "sleep_quality_distribution": _compute_sleep_quality_distribution(df),
            "usage_by_sleep_quality": [],
            "usage_group_comparison": _compute_group_comparison(df, "usage_group", USAGE_GROUP_ORDER),
            "scatter_plot": {
                "points": [],
                "total_points": 0,
                "sampled": False,
                "correlation_r": None,
                "trendline": None,
            },
        }

    under_7h = int((df["sleep_duration"] < 7.0).sum())
    scatter_points, corr, trendline = _compute_scatter_and_correlation(df, max_points=800)

    # Screen time vs Sleep quality (ordered Very Poor -> Excellent)
    usage_by_sq: List[Dict[str, Any]] = []
    for label in SLEEP_QUALITY_ORDER:
        sub = df[df["sleep_quality"] == label]
        cnt = int(len(sub))
        usage_by_sq.append(
            {
                "sleep_quality": label,
                "count": cnt,
                "percentage": round((cnt / total) * 100, 1) if total else 0.0,
                "avg_usage": _safe_float(sub["daily_usage_hours"].mean(), 2) if cnt else None,
                "avg_sleep": _safe_float(sub["sleep_duration"].mean(), 2) if cnt else None,
            }
        )

    # Low, Moderate, High usage group comparison with poor-sleep % & quality breakdown
    group_comparison = _compute_group_comparison(df, "usage_group", USAGE_GROUP_ORDER)
    for item in group_comparison:
        sub = df[df["usage_group"] == item["group"]]
        cnt = len(sub)
        if cnt > 0:
            poor_cnt = int(sub["sleep_quality"].isin(["Very Poor", "Poor"]).sum())
            good_cnt = int(sub["sleep_quality"].isin(["Good", "Excellent"]).sum())
            item["poor_sleep_pct"] = round((poor_cnt / cnt) * 100, 1)
            item["good_sleep_pct"] = round((good_cnt / cnt) * 100, 1)
            item["under_7h_pct"] = round((int((sub["sleep_duration"] < 7.0).sum()) / cnt) * 100, 1)
        else:
            item["poor_sleep_pct"] = 0.0
            item["good_sleep_pct"] = 0.0
            item["under_7h_pct"] = 0.0

    return {
        "empty": False,
        "total_students": total,
        "summary": {
            "avg_sleep_duration": _safe_float(df["sleep_duration"].mean(), 2),
            "median_sleep_duration": _safe_float(df["sleep_duration"].median(), 2),
            "min_sleep_duration": _safe_float(df["sleep_duration"].min(), 2),
            "max_sleep_duration": _safe_float(df["sleep_duration"].max(), 2),
            "under_7h_pct": round((under_7h / total) * 100, 1),
            "avg_sleep_quality_score": _safe_float(df["sleep_quality_score"].mean(), 2),
        },
        "sleep_quality_distribution": _compute_sleep_quality_distribution(df),
        "usage_by_sleep_quality": usage_by_sq,
        "usage_group_comparison": group_comparison,
        "scatter_plot": {
            "points": scatter_points,
            "total_points": total,
            "sampled": total > len(scatter_points),
            "correlation_r": corr,
            "trendline": trendline,
        },
    }


def get_students_page(
    df: pd.DataFrame,
    search: str = "",
    sort_by: str = "student_id",
    sort_dir: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> Dict[str, Any]:
    """Return searchable, sortable, paginated student records from the filtered DataFrame."""
    working = df

    search_term = (search or "").strip().lower()
    if search_term:
        mask = (
            working["anonymized_id"].str.lower().str.contains(search_term, na=False, regex=False)
            | working["gender"].str.lower().str.contains(search_term, na=False, regex=False)
            | working["academic_level"].str.lower().str.contains(search_term, na=False, regex=False)
            | working["platform_display"].str.lower().str.contains(search_term, na=False, regex=False)
            | working["device_type"].str.lower().str.contains(search_term, na=False, regex=False)
            | working["sleep_quality"].str.lower().str.contains(search_term, na=False, regex=False)
        )
        working = working[mask]

    allowed_sort_cols = {
        "student_id": "anonymized_id",
        "age": "age",
        "gender": "gender",
        "academic_level": "academic_level",
        "platform": "platform_display",
        "daily_usage_hours": "daily_usage_hours",
        "device_type": "device_type",
        "sleep_duration": "sleep_duration",
        "sleep_quality": "sleep_quality_score",
    }
    sort_col = allowed_sort_cols.get(sort_by, "anonymized_id")
    ascending = str(sort_dir).lower() != "desc"
    if not working.empty:
        working = working.sort_values(by=sort_col, ascending=ascending, kind="mergesort")

    total_records = int(len(working))
    page_size = max(1, min(100, int(page_size)))
    total_pages = max(1, int(np.ceil(total_records / page_size))) if total_records else 1
    page = max(1, min(int(page), total_pages))

    start = (page - 1) * page_size
    end = start + page_size
    page_df = working.iloc[start:end]

    records = []
    for _, row in page_df.iterrows():
        records.append(
            {
                "student_id": row["anonymized_id"],
                "age": int(row["age"]),
                "gender": row["gender"],
                "academic_level": row["academic_level"],
                "platform": row["platform_display"],
                "daily_usage_hours": float(row["daily_usage_hours"]),
                "device_type": row["device_type"],
                "sleep_duration": float(row["sleep_duration"]),
                "sleep_quality": row["sleep_quality"],
                "sleep_quality_score": int(row["sleep_quality_score"])
                if not pd.isna(row["sleep_quality_score"])
                else None,
            }
        )

    return {
        "records": records,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_records": total_records,
            "total_pages": total_pages,
        },
        "sort": {"sort_by": sort_by, "sort_dir": "asc" if ascending else "desc"},
    }


def generate_dynamic_insights(df: pd.DataFrame, total_dataset_count: int) -> Dict[str, Any]:
    """
    Generate dynamic, data-driven findings strictly from the currently filtered DataFrame.
    Framing emphasizes observational patterns and associations rather than causation.
    """
    total = int(len(df))
    if total == 0:
        return {
            "empty": True,
            "total_students": 0,
            "insights": [],
            "methodology_note": "No student records match the active filter combination.",
        }

    insights: List[Dict[str, Any]] = []

    avg_usage = float(df["daily_usage_hours"].mean())
    median_usage = float(df["daily_usage_hours"].median())
    avg_sleep = float(df["sleep_duration"].mean())
    median_sleep = float(df["sleep_duration"].median())
    under_7h_pct = (float((df["sleep_duration"] < 7.0).sum()) / total) * 100

    # 1. Most popular social media platform
    platforms = _compute_platform_breakdown(df)
    if platforms:
        top = platforms[0]
        runner_up = platforms[1] if len(platforms) > 1 else None
        detail = (
            f"{top['platform']} is the most frequently selected primary platform among the "
            f"{total:,} filtered students ({top['count']:,} students, {top['percentage']}%), "
            f"with an average usage of {top['avg_usage']} hrs/day."
        )
        if runner_up:
            detail += (
                f" {runner_up['platform']} ranks second at {runner_up['count']:,} students "
                f"({runner_up['percentage']}%)."
            )
        insights.append(
            {
                "id": "top-platform",
                "category": "Platform Adoption",
                "title": f"{top['platform']} leads platform selection ({top['percentage']}%)",
                "summary": detail,
                "metric_label": "Top Platform Share",
                "metric_value": f"{top['percentage']}%",
            }
        )

    # 2. Average daily screen time
    high_pct = (float((df["usage_group"] == "High (>6h)").sum()) / total) * 100
    insights.append(
        {
            "id": "screen-time",
            "category": "Daily Screen Time",
            "title": f"Students average {avg_usage:.2f} hours/day on social media",
            "summary": (
                f"Across {total:,} students ({(total / total_dataset_count) * 100:.1f}% of the full dataset), "
                f"mean daily social media usage is {avg_usage:.2f} hours (median {median_usage:.2f} hrs). "
                f"{high_pct:.1f}% of these students fall into the High usage group (>6 hrs/day)."
            ),
            "metric_label": "Avg Daily Usage",
            "metric_value": f"{avg_usage:.2f} hrs",
        }
    )

    # 3. Sleep duration overview
    insights.append(
        {
            "id": "sleep-duration",
            "category": "Sleep Patterns",
            "title": f"Average sleep duration is {avg_sleep:.2f} hours/night",
            "summary": (
                f"Mean sleep duration is {avg_sleep:.2f} hours (median {median_sleep:.2f} hrs), "
                f"and {under_7h_pct:.1f}% of students in this cohort report sleeping fewer than 7 hours per night."
            ),
            "metric_label": "Sleep < 7 Hours",
            "metric_value": f"{under_7h_pct:.1f}%",
        }
    )

    # 4. Higher vs Lower screen-time group comparison
    low_df = df[df["usage_group"] == "Low (<3h)"]
    high_df = df[df["usage_group"] == "High (>6h)"]
    mod_df = df[df["usage_group"] == "Moderate (3-6h)"]

    if len(low_df) > 0 and len(high_df) > 0:
        low_sleep = float(low_df["sleep_duration"].mean())
        high_sleep = float(high_df["sleep_duration"].mean())
        diff = low_sleep - high_sleep
        low_poor_pct = (float(low_df["sleep_quality"].isin(["Very Poor", "Poor"]).sum()) / len(low_df)) * 100
        high_poor_pct = (float(high_df["sleep_quality"].isin(["Very Poor", "Poor"]).sum()) / len(high_df)) * 100
        direction = "more" if diff >= 0 else "less"
        insights.append(
            {
                "id": "group-comparison",
                "category": "Usage Group Comparison",
                "title": f"Low-usage students average {abs(diff):.2f} hrs {direction} sleep than High-usage peers",
                "summary": (
                    f"Students in the Low (<3h) group (n={len(low_df):,}) average {low_sleep:.2f} hrs of sleep "
                    f"with {low_poor_pct:.1f}% reporting Poor/Very Poor sleep quality, compared with "
                    f"{high_sleep:.2f} hrs of sleep and {high_poor_pct:.1f}% Poor/Very Poor quality in the "
                    f"High (>6h) group (n={len(high_df):,}). This reflects an observed group difference, not proven causation."
                ),
                "metric_label": "Sleep Gap (Low vs High)",
                "metric_value": f"{diff:+.2f} hrs",
            }
        )
    else:
        # Dynamic fallback when a filter isolates a single usage group
        group_summaries = []
        for label, sub in [("Low (<3h)", low_df), ("Moderate (3-6h)", mod_df), ("High (>6h)", high_df)]:
            if len(sub) > 0:
                group_summaries.append(
                    f"{label}: n={len(sub):,}, avg sleep {sub['sleep_duration'].mean():.2f} hrs"
                )
        insights.append(
            {
                "id": "group-comparison",
                "category": "Usage Group Comparison",
                "title": "Filtered cohort spans a focused usage range",
                "summary": (
                    "Only a subset of usage tiers is present under the active filters ("
                    + "; ".join(group_summaries)
                    + "). Reset or broaden the usage filter to compare Low (<3h) and High (>6h) cohorts."
                ),
                "metric_label": "Active Usage Tiers",
                "metric_value": f"{len(group_summaries)} / 3",
            }
        )

    # 5. Screen time & sleep correlation
    if total >= 2 and df["daily_usage_hours"].nunique() > 1 and df["sleep_duration"].nunique() > 1:
        r_val = float(df["daily_usage_hours"].corr(df["sleep_duration"]))
        if not np.isnan(r_val):
            abs_r = abs(r_val)
            strength = "strong" if abs_r >= 0.6 else ("moderate" if abs_r >= 0.3 else "weak")
            direction_word = "negative" if r_val < 0 else "positive"
            insights.append(
                {
                    "id": "correlation",
                    "category": "Statistical Association",
                    "title": f"{strength.title()} {direction_word} association between usage and sleep (r = {r_val:.3f})",
                    "summary": (
                        f"In the filtered data, daily social media hours and sleep duration exhibit a "
                        f"{strength} {direction_word} linear correlation (Pearson r = {r_val:.3f}). "
                        f"Because this is an observational student dataset, correlation does not establish direct causation."
                    ),
                    "metric_label": "Pearson r",
                    "metric_value": f"{r_val:.3f}",
                }
            )

    # 6. Sleep quality distribution pattern
    sq_dist = _compute_sleep_quality_distribution(df)
    poor_total_pct = sum(item["percentage"] for item in sq_dist if item["label"] in {"Very Poor", "Poor"})
    good_total_pct = sum(item["percentage"] for item in sq_dist if item["label"] in {"Good", "Excellent"})
    most_common_sq = max(sq_dist, key=lambda x: x["count"])
    insights.append(
        {
            "id": "sleep-quality",
            "category": "Sleep Quality Patterns",
            "title": f"\"{most_common_sq['label']}\" is the most common sleep quality rating ({most_common_sq['percentage']}%)",
            "summary": (
                f"{poor_total_pct:.1f}% of filtered students rate their sleep as Poor or Very Poor, "
                f"{most_common_sq['percentage']}% rate it Fair/dominant ({most_common_sq['label']}: {most_common_sq['count']:,} students), "
                f"and {good_total_pct:.1f}% report Good or Excellent sleep quality."
            ),
            "metric_label": "Good/Excellent Sleep",
            "metric_value": f"{good_total_pct:.1f}%",
        }
    )

    # 7. Primary device insight
    device_counts = df["device_type"].value_counts()
    if not device_counts.empty:
        top_dev = str(device_counts.index[0])
        top_dev_cnt = int(device_counts.iloc[0])
        top_dev_pct = (top_dev_cnt / total) * 100
        top_dev_usage = float(df[df["device_type"] == top_dev]["daily_usage_hours"].mean())
        insights.append(
            {
                "id": "device-pattern",
                "category": "Device Behavior",
                "title": f"{top_dev} is the primary access device ({top_dev_pct:.1f}%)",
                "summary": (
                    f"{top_dev_cnt:,} students ({top_dev_pct:.1f}%) primarily use a {top_dev}, "
                    f"averaging {top_dev_usage:.2f} daily social media hours."
                ),
                "metric_label": "Top Device Share",
                "metric_value": f"{top_dev_pct:.1f}%",
            }
        )

    return {
        "empty": False,
        "total_students": total,
        "total_dataset_students": total_dataset_count,
        "insights": insights,
        "methodology_note": (
            "All findings are computed dynamically from the currently filtered CSV cohort. "
            "Observed relationships represent statistical associations, not causal proof."
        ),
    }
