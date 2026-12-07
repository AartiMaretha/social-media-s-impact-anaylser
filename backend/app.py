"""
Flask REST API server for Social Media Impact Analyzer.

Loads and cleans backend/dataset/students.csv once at startup and serves
filtered analytics, student explorer records, and dynamically generated insights.
"""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, Tuple

from flask import Flask, jsonify, request
from flask_cors import CORS

from analysis import (
    apply_filters,
    generate_dynamic_insights,
    get_filter_options,
    get_overview_data,
    get_sleep_data,
    get_social_media_data,
    get_students_page,
)
from data_cleaning import DEFAULT_DATASET_PATH, load_and_clean_data

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


def _extract_filter_params() -> Dict[str, Any]:
    return {
        "age_group": request.args.get("age_group"),
        "gender": request.args.get("gender"),
        "academic_level": request.args.get("academic_level"),
        "platform": request.args.get("platform"),
        "device_type": request.args.get("device_type"),
        "usage_group": request.args.get("usage_group"),
        "min_usage": request.args.get("min_usage"),
        "max_usage": request.args.get("max_usage"),
        "sleep_quality": request.args.get("sleep_quality"),
    }


def create_app(csv_path: str = DEFAULT_DATASET_PATH) -> Flask:
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    dataset_error: str | None = None
    df = None
    cleaning_report: Dict[str, Any] = {}
    filter_options: Dict[str, Any] = {}

    try:
        df, cleaning_report = load_and_clean_data(csv_path)
        filter_options = get_filter_options(df)
    except FileNotFoundError as exc:
        dataset_error = str(exc)
        logger.error("Dataset missing: %s", dataset_error)
    except Exception as exc:  # noqa: BLE001
        dataset_error = f"Failed to load dataset: {exc}"
        logger.exception("Failed to initialize dataset")

    def _require_dataset() -> Tuple[Any, Any]:
        if dataset_error or df is None:
            return None, (
                jsonify(
                    {
                        "error": "Dataset unavailable",
                        "message": dataset_error or "Dataset could not be loaded.",
                    }
                ),
                500,
            )
        return df, None

    @app.get("/api/health")
    def health():
        if dataset_error or df is None:
            return (
                jsonify(
                    {
                        "status": "error",
                        "dataset_loaded": False,
                        "error": dataset_error,
                    }
                ),
                500,
            )
        return jsonify(
            {
                "status": "ok",
                "dataset_loaded": True,
                "total_records": int(len(df)),
                "cleaning_report": cleaning_report,
                "filter_options": filter_options,
            }
        )

    @app.get("/api/overview")
    def overview():
        data, err_resp = _require_dataset()
        if err_resp:
            return err_resp
        params = _extract_filter_params()
        filtered = apply_filters(data, params)
        payload = get_overview_data(filtered, total_dataset_count=len(data))
        payload["applied_filters"] = {k: v for k, v in params.items() if v}
        return jsonify(payload)

    @app.get("/api/dashboard")
    def dashboard():
        """Unified dashboard endpoint combining overview stats, filter options, and top insights."""
        data, err_resp = _require_dataset()
        if err_resp:
            return err_resp
        params = _extract_filter_params()
        filtered = apply_filters(data, params)
        overview_payload = get_overview_data(filtered, total_dataset_count=len(data))
        insights_payload = generate_dynamic_insights(filtered, total_dataset_count=len(data))
        return jsonify(
            {
                **overview_payload,
                "filter_options": filter_options,
                "cleaning_report": cleaning_report,
                "insights": insights_payload["insights"],
                "applied_filters": {k: v for k, v in params.items() if v},
            }
        )

    @app.get("/api/social-media")
    def social_media():
        data, err_resp = _require_dataset()
        if err_resp:
            return err_resp
        params = _extract_filter_params()
        filtered = apply_filters(data, params)
        payload = get_social_media_data(filtered)
        payload["total_dataset_students"] = int(len(data))
        payload["applied_filters"] = {k: v for k, v in params.items() if v}
        return jsonify(payload)

    @app.get("/api/sleep")
    def sleep():
        data, err_resp = _require_dataset()
        if err_resp:
            return err_resp
        params = _extract_filter_params()
        filtered = apply_filters(data, params)
        payload = get_sleep_data(filtered)
        payload["total_dataset_students"] = int(len(data))
        payload["applied_filters"] = {k: v for k, v in params.items() if v}
        return jsonify(payload)

    @app.get("/api/students")
    def students():
        data, err_resp = _require_dataset()
        if err_resp:
            return err_resp
        params = _extract_filter_params()
        filtered = apply_filters(data, params)

        search = request.args.get("search", "")
        sort_by = request.args.get("sort_by", "student_id")
        sort_dir = request.args.get("sort_dir", "asc")

        try:
            page = int(request.args.get("page", 1))
            page_size = int(request.args.get("page_size", 20))
        except ValueError:
            return (
                jsonify(
                    {
                        "error": "Invalid pagination parameters",
                        "message": "page and page_size must be valid integers.",
                    }
                ),
                400,
            )

        payload = get_students_page(
            filtered,
            search=search,
            sort_by=sort_by,
            sort_dir=sort_dir,
            page=page,
            page_size=page_size,
        )
        payload["total_dataset_students"] = int(len(data))
        payload["applied_filters"] = {k: v for k, v in params.items() if v}
        return jsonify(payload)

    @app.get("/api/insights")
    def insights():
        data, err_resp = _require_dataset()
        if err_resp:
            return err_resp
        params = _extract_filter_params()
        filtered = apply_filters(data, params)
        payload = generate_dynamic_insights(filtered, total_dataset_count=len(data))
        payload["applied_filters"] = {k: v for k, v in params.items() if v}
        return jsonify(payload)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found"}), 404

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="127.0.0.1", port=port, debug=True)
