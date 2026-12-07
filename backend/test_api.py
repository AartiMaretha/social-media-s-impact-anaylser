"""Automated tests for Social Media Impact Analyzer Flask backend."""

import os
import tempfile

import pytest

from app import create_app


@pytest.fixture(scope="module")
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert data["dataset_loaded"] is True
    assert data["total_records"] == 4500
    assert "filter_options" in data
    assert len(data["filter_options"]["platforms"]) == 7


def test_overview_and_dashboard_endpoints(client):
    resp = client.get("/api/overview")
    assert resp.status_code == 200
    ov = resp.get_json()
    assert ov["empty"] is False
    assert ov["kpis"]["total_students"] == 4500
    assert ov["kpis"]["most_popular_platform"] == "Instagram"
    assert len(ov["charts"]["platform_popularity"]) == 7
    assert len(ov["charts"]["sleep_quality_distribution"]) == 5
    assert ov["charts"]["scatter_plot"]["correlation_r"] is not None

    dash_resp = client.get("/api/dashboard")
    assert dash_resp.status_code == 200
    dash = dash_resp.get_json()
    assert dash["kpis"]["total_students"] == 4500
    assert len(dash["insights"]) >= 5


def test_filters_update_all_endpoints(client):
    query = "?gender=Female&platform=TikTok&usage_group=High%20(%3E6h)"
    ov = client.get(f"/api/overview{query}").get_json()
    sm = client.get(f"/api/social-media{query}").get_json()
    sl = client.get(f"/api/sleep{query}").get_json()
    st = client.get(f"/api/students{query}&page=1&page_size=10").get_json()
    ins = client.get(f"/api/insights{query}").get_json()

    assert 0 < ov["kpis"]["total_students"] < 4500
    assert sm["total_students"] == ov["kpis"]["total_students"]
    assert sl["total_students"] == ov["kpis"]["total_students"]
    assert st["pagination"]["total_records"] == ov["kpis"]["total_students"]
    assert ins["total_students"] == ov["kpis"]["total_students"]
    assert all(rec["gender"] == "Female" for rec in st["records"])
    assert all("TikTok" in rec["platform"] for rec in st["records"])


def test_empty_filter_result_handled_gracefully(client):
    query = "?min_usage=20&max_usage=24"
    ov = client.get(f"/api/overview{query}").get_json()
    sl = client.get(f"/api/sleep{query}").get_json()
    ins = client.get(f"/api/insights{query}").get_json()
    assert ov["empty"] is True
    assert ov["kpis"]["total_students"] == 0
    assert sl["empty"] is True
    assert ins["empty"] is True
    assert ins["insights"] == []


def test_students_search_sort_pagination(client):
    resp = client.get("/api/students?search=STU_202400&sort_by=daily_usage_hours&sort_dir=desc&page=1&page_size=5")
    assert resp.status_code == 200
    data = resp.get_json()
    assert len(data["records"]) == 5
    usages = [r["daily_usage_hours"] for r in data["records"]]
    assert usages == sorted(usages, reverse=True)


def test_multi_platform_csv_support():
    csv_content = (
        "Student_ID,Age,Gender,Academic_Level,Primary_Platform,Daily_Usage_Hours,Device_Type,Sleep_Duration_Hours,Sleep_Quality_Score\n"
        "S1,19,Female,Undergraduate,\"Instagram, TikTok\",5.5,Smartphone,6.5,3\n"
        "S2,21,Male,Postgraduate,YouTube,2.0,Laptop/PC,8.0,4\n"
    )
    with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as tmp:
        tmp.write(csv_content)
        tmp_path = tmp.name

    try:
        app = create_app(tmp_path)
        with app.test_client() as c:
            sm = c.get("/api/social-media").get_json()
            assert sm["total_students"] == 2
            platforms = {p["platform"]: p["count"] for p in sm["platforms"]}
            assert platforms["Instagram"] == 1
            assert platforms["TikTok"] == 1
            assert platforms["YouTube"] == 1
            filtered = c.get("/api/students?platform=TikTok").get_json()
            assert filtered["pagination"]["total_records"] == 1
            assert filtered["records"][0]["student_id"] == "S1"
    finally:
        os.remove(tmp_path)


def test_missing_csv_returns_500():
    app = create_app("nonexistent_students_file.csv")
    with app.test_client() as c:
        resp = c.get("/api/health")
        assert resp.status_code == 500
        assert resp.get_json()["dataset_loaded"] is False
