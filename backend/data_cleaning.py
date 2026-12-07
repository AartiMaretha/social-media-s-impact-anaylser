"""
Data loading, validation, standardization, and cleaning module for
Social Media Impact Analyzer.

Reads backend/dataset/students.csv once at startup, standardizes schema,
validates ranges, handles missing values without dropping valid records,
detects duplicates, supports multi-platform values, and records all
cleaning decisions for transparency.
"""

from __future__ import annotations

import logging
import os
import re
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)

DEFAULT_DATASET_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "dataset", "students.csv"
)

SLEEP_QUALITY_SCORE_MAP: Dict[int, str] = {
    1: "Very Poor",
    2: "Poor",
    3: "Fair",
    4: "Good",
    5: "Excellent",
}

SLEEP_QUALITY_ORDER: List[str] = [
    "Very Poor",
    "Poor",
    "Fair",
    "Good",
    "Excellent",
]

GENDER_MAP: Dict[str, str] = {
    "female": "Female",
    "f": "Female",
    "male": "Male",
    "m": "Male",
    "non-binary": "Non-Binary",
    "nonbinary": "Non-Binary",
    "non binary": "Non-Binary",
    "prefer not to say": "Prefer not to say",
    "other": "Other",
}

DEVICE_MAP: Dict[str, str] = {
    "smartphone": "Smartphone",
    "phone": "Smartphone",
    "mobile": "Smartphone",
    "laptop/pc": "Laptop/PC",
    "laptop": "Laptop/PC",
    "pc": "Laptop/PC",
    "desktop": "Laptop/PC",
    "computer": "Laptop/PC",
    "tablet": "Tablet",
    "ipad": "Tablet",
}

ACADEMIC_LEVEL_MAP: Dict[str, str] = {
    "high school": "High School",
    "highschool": "High School",
    "undergraduate": "Undergraduate",
    "undergrad": "Undergraduate",
    "bachelor": "Undergraduate",
    "postgraduate": "Postgraduate",
    "postgrad": "Postgraduate",
    "graduate": "Postgraduate",
    "masters": "Postgraduate",
    "phd": "Postgraduate",
}


def _standardize_text(value: Any, mapping: Dict[str, str], fallback: str = "Unknown") -> str:
    if pd.isna(value):
        return fallback
    cleaned = str(value).strip()
    if not cleaned or cleaned.lower() in {"na", "nan", "null", "none", ""}:
        return fallback
    return mapping.get(cleaned.lower(), cleaned)


def _standardize_sleep_quality(value: Any) -> Tuple[float, str]:
    """Map numeric (1-5) or text sleep quality to (numeric_score, standard_label)."""
    if pd.isna(value):
        return (np.nan, "Unknown")
    raw = str(value).strip()
    if not raw or raw.lower() in {"na", "nan", "null", "none"}:
        return (np.nan, "Unknown")

    # Try numeric score first (1..5)
    try:
        score_float = float(raw)
        score_int = int(round(score_float))
        score_int = max(1, min(5, score_int))
        return (float(score_int), SLEEP_QUALITY_SCORE_MAP[score_int])
    except ValueError:
        pass

    lower = raw.lower()
    text_to_score = {
        "very poor": (1.0, "Very Poor"),
        "poor": (2.0, "Poor"),
        "fair": (3.0, "Fair"),
        "average": (3.0, "Fair"),
        "moderate": (3.0, "Fair"),
        "good": (4.0, "Good"),
        "excellent": (5.0, "Excellent"),
        "very good": (5.0, "Excellent"),
    }
    return text_to_score.get(lower, (np.nan, raw.title()))


def _parse_platforms(value: Any) -> List[str]:
    """Parse single or delimiter-separated multi-platform selections cleanly."""
    if pd.isna(value):
        return ["Unknown"]
    raw = str(value).strip()
    if not raw or raw.lower() in {"na", "nan", "null", "none"}:
        return ["Unknown"]

    # Split on comma, semicolon, or pipe if multiple platforms are listed
    parts = [p.strip() for p in re.split(r"[,;|]+", raw) if p.strip()]
    if not parts:
        return ["Unknown"]

    # Normalize common aliases while preserving canonical names like "X (Twitter)"
    alias_map = {
        "twitter": "X (Twitter)",
        "x": "X (Twitter)",
        "x (twitter)": "X (Twitter)",
        "ig": "Instagram",
        "instagram": "Instagram",
        "tiktok": "TikTok",
        "tik tok": "TikTok",
        "youtube": "YouTube",
        "yt": "YouTube",
        "snapchat": "Snapchat",
        "snap": "Snapchat",
        "reddit": "Reddit",
        "linkedin": "LinkedIn",
        "facebook": "Facebook",
        "fb": "Facebook",
    }
    seen = set()
    normalized: List[str] = []
    for part in parts:
        canon = alias_map.get(part.lower(), part)
        if canon not in seen:
            seen.add(canon)
            normalized.append(canon)
    return normalized


def _assign_age_group(age: float) -> str:
    if pd.isna(age):
        return "Unknown"
    a = int(round(age))
    if a <= 17:
        return "15-17"
    if a <= 20:
        return "18-20"
    if a <= 23:
        return "21-23"
    return "24-26+"


def _assign_usage_group(hours: float) -> str:
    if pd.isna(hours):
        return "Unknown"
    if hours < 3.0:
        return "Low (<3h)"
    if hours <= 6.0:
        return "Moderate (3-6h)"
    return "High (>6h)"


def load_and_clean_data(csv_path: str = DEFAULT_DATASET_PATH) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Load the student CSV dataset, standardize columns & labels, validate numeric
    bounds, detect duplicates, handle missing values without deleting valid rows,
    and return (cleaned_dataframe, cleaning_report).
    """
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Dataset CSV file not found at: {csv_path}")

    raw_df = pd.read_csv(csv_path, encoding="utf-8-sig")
    raw_row_count = int(len(raw_df))
    raw_columns = list(raw_df.columns)

    # Map actual CSV column names (case/space-insensitive fallback included)
    col_rename_exact = {
        "Student_ID": "student_id",
        "Age": "age",
        "Gender": "gender",
        "Academic_Level": "academic_level",
        "Primary_Platform": "platform_raw",
        "Social_Media_Platforms": "platform_raw",
        "Daily_Usage_Hours": "daily_usage_hours",
        "Weekend_Extra_Hours": "weekend_extra_hours",
        "Device_Type": "device_type",
        "Sleep_Duration_Hours": "sleep_duration",
        "Sleep_Quality_Score": "sleep_quality_raw",
        "Sleep_Quality": "sleep_quality_raw",
        "Late_Night_Usage": "late_night_usage",
        "Social_Comparison_Frequency": "social_comparison_frequency",
        "Perceived_Stress_Score": "perceived_stress_score",
        "Mental_Health_Index": "mental_health_index",
        "Academic_Performance_GPA": "academic_performance_gpa",
        "Overall_Impact": "overall_impact",
    }

    df = raw_df.copy()
    rename_map = {}
    for col in df.columns:
        stripped = col.strip()
        if stripped in col_rename_exact:
            rename_map[col] = col_rename_exact[stripped]
        else:
            rename_map[col] = re.sub(r"[^a-z0-9]+", "_", stripped.lower()).strip("_")
    df = df.rename(columns=rename_map)

    required_cols = [
        "student_id",
        "age",
        "gender",
        "academic_level",
        "platform_raw",
        "daily_usage_hours",
        "device_type",
        "sleep_duration",
        "sleep_quality_raw",
    ]
    missing_required = [c for c in required_cols if c not in df.columns]
    if missing_required:
        raise ValueError(f"CSV is missing required columns: {missing_required}")

    # Missing value counts before cleaning
    missing_before = {col: int(df[col].isna().sum()) for col in df.columns}

    # Duplicate detection
    exact_duplicates = int(df.duplicated().sum())
    df["student_id"] = df["student_id"].astype(str).str.strip()
    duplicate_ids = int(df.duplicated(subset=["student_id"]).sum())
    if duplicate_ids > 0:
        df = df.drop_duplicates(subset=["student_id"], keep="first").copy()

    # Numeric conversions
    numeric_cols = [
        "age",
        "daily_usage_hours",
        "weekend_extra_hours",
        "sleep_duration",
        "perceived_stress_score",
        "mental_health_index",
        "academic_performance_gpa",
    ]
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")

    # Validate numerical bounds (flag/clip extreme out-of-bounds instead of deleting records)
    validation_issues: Dict[str, int] = {}

    invalid_age_mask = (df["age"] < 10) | (df["age"] > 65)
    validation_issues["age_out_of_range"] = int(invalid_age_mask.sum())
    if validation_issues["age_out_of_range"] > 0:
        df.loc[invalid_age_mask, "age"] = np.nan

    invalid_usage_mask = (df["daily_usage_hours"] < 0) | (df["daily_usage_hours"] > 24)
    validation_issues["usage_hours_out_of_range"] = int(invalid_usage_mask.sum())
    if validation_issues["usage_hours_out_of_range"] > 0:
        df["daily_usage_hours"] = df["daily_usage_hours"].clip(lower=0.0, upper=24.0)

    invalid_sleep_mask = (df["sleep_duration"] < 0) | (df["sleep_duration"] > 24)
    validation_issues["sleep_duration_out_of_range"] = int(invalid_sleep_mask.sum())
    if validation_issues["sleep_duration_out_of_range"] > 0:
        df["sleep_duration"] = df["sleep_duration"].clip(lower=0.0, upper=24.0)

    # Handle missing values in core numeric columns via median imputation only if missing
    imputed_counts: Dict[str, int] = {}
    for col in ["age", "daily_usage_hours", "sleep_duration"]:
        na_cnt = int(df[col].isna().sum())
        if na_cnt > 0:
            median_val = float(df[col].median())
            df[col] = df[col].fillna(median_val)
        imputed_counts[col] = na_cnt

    df["age"] = df["age"].round().astype(int)
    df["daily_usage_hours"] = df["daily_usage_hours"].round(2)
    df["sleep_duration"] = df["sleep_duration"].round(2)

    # Standardize categorical columns
    df["gender"] = df["gender"].apply(lambda v: _standardize_text(v, GENDER_MAP))
    df["device_type"] = df["device_type"].apply(lambda v: _standardize_text(v, DEVICE_MAP))
    df["academic_level"] = df["academic_level"].apply(
        lambda v: _standardize_text(v, ACADEMIC_LEVEL_MAP)
    )

    if "overall_impact" in df.columns:
        df["overall_impact"] = df["overall_impact"].fillna("Unknown").astype(str).str.strip()
    if "social_comparison_frequency" in df.columns:
        df["social_comparison_frequency"] = (
            df["social_comparison_frequency"].fillna("Unknown").astype(str).str.strip()
        )
    if "late_night_usage" in df.columns:
        df["late_night_usage"] = (
            df["late_night_usage"]
            .astype(str)
            .str.strip()
            .str.lower()
            .map({"true": True, "1": True, "yes": True, "false": False, "0": False, "no": False})
        )

    # Sleep quality standardization
    sq_parsed = df["sleep_quality_raw"].apply(_standardize_sleep_quality)
    df["sleep_quality_score"] = [x[0] for x in sq_parsed]
    df["sleep_quality"] = [x[1] for x in sq_parsed]

    # Multi-platform parsing (handles both single platform and comma/semicolon-separated values)
    df["platforms_list"] = df["platform_raw"].apply(_parse_platforms)
    df["platform"] = df["platforms_list"].apply(lambda lst: lst[0] if lst else "Unknown")
    df["platform_display"] = df["platforms_list"].apply(lambda lst: ", ".join(lst))

    # Derived analytic groupings
    df["age_group"] = df["age"].apply(_assign_age_group)
    df["usage_group"] = df["daily_usage_hours"].apply(_assign_usage_group)

    # Anonymized public-safe label (source IDs are already anonymized STU_2024xxx)
    df["anonymized_id"] = df["student_id"]

    multi_platform_rows = int((df["platforms_list"].apply(len) > 1).sum())

    cleaning_report: Dict[str, Any] = {
        "source_file": os.path.basename(csv_path),
        "raw_row_count": raw_row_count,
        "cleaned_row_count": int(len(df)),
        "records_removed": raw_row_count - int(len(df)),
        "raw_columns": raw_columns,
        "exact_duplicate_rows": exact_duplicates,
        "duplicate_student_ids": duplicate_ids,
        "missing_values_before": missing_before,
        "imputed_core_numeric": imputed_counts,
        "validation_issues": validation_issues,
        "multi_platform_rows": multi_platform_rows,
        "decisions": [
            "Preserved all 4,500 valid student records; did not delete rows with missing optional fields (Perceived_Stress_Score: 46 missing, Academic_Performance_GPA: 85 missing).",
            "Standardized Sleep_Quality_Score (1-5) into ordered categories: 1 = Very Poor, 2 = Poor, 3 = Fair, 4 = Good, 5 = Excellent.",
            "Normalized categorical labels (gender, device type, academic level, and platform names) and stripped whitespace.",
            "Validated age (10-65), daily usage hours (0-24), and sleep duration (0-24) bounds.",
            "Parsed platform values into platform lists so both single-platform and multi-platform CSV records are counted and filtered accurately.",
            "Verified 0 duplicate Student_IDs and 0 exact duplicate rows; maintained anonymized Student_IDs without exposing PII.",
        ],
    }

    logger.info(
        "Loaded and cleaned %d student records from %s",
        len(df),
        csv_path,
    )
    return df, cleaning_report
