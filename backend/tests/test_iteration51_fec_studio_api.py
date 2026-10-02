"""
Iteration 51 - FEC studio API regression tests
- Covers products catalog, revenue calculations, and HTML report output.
"""
import os
import requests


BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")


def test_fec_products_include_entree_and_expected_volume():
    # Module: FEC products catalog
    res = requests.get(f"{BASE_URL}/api/fec/products", timeout=20)
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) >= 20
    categories = {p.get("category") for p in data}
    assert "entree" in categories
    assert "arcade" in categories
    assert "interactive" in categories
    assert "horeca" in categories


def test_fec_example_like_payload_returns_non_mocked_metrics():
    # Module: Revenue report generation
    payload = {
        "products": [
            {"product_id": "fec-0", "quantity": 1},
            {"product_id": "fec-1", "quantity": 1},
            {"product_id": "fec-2", "quantity": 1},
        ],
        "operating_hours": 10,
        "operating_days": 30,
        "project": {"total_area_m2": 500, "ceiling_height_m": 5, "zones": []},
    }
    res = requests.post(f"{BASE_URL}/api/fec/calculate-revenue", json=payload, timeout=30)
    assert res.status_code == 200
    report = res.json()
    assert report["total_investment"] > 0
    assert report["total_monthly_revenue"] > 0
    assert report["occupancy_pct"] > 0
    assert isinstance(report.get("top_performers"), list)
    assert len(report["top_performers"]) >= 1


def test_fec_negative_net_case_returns_payback_not_profitable():
    # Module: Business assumptions impact on payback/net logic
    payload = {
        "products": [{"product_id": "fec-0", "quantity": 1}],
        "operating_hours": 1,
        "operating_days": 5,
        "occupancy": {
            "laag_doordeweeks": 1,
            "laag_weekend": 1,
            "hoog_doordeweeks": 1,
            "hoog_weekend": 1,
            "weekend_share": 30,
            "hoogseizoen_share": 35,
        },
        "opex": {
            "personeel_pct": 60,
            "energie_per_m2": 25,
            "onderhoud_pct_jaar": 20,
            "huisvesting_per_m2": 35,
            "overig_pct": 30,
        },
        "project": {"total_area_m2": 500, "ceiling_height_m": 5, "zones": []},
    }
    res = requests.post(f"{BASE_URL}/api/fec/calculate-revenue", json=payload, timeout=30)
    assert res.status_code == 200
    report = res.json()
    assert report["net_operating_monthly"] < 0
    assert report["payback_months"] >= 999


def test_fec_pdf_html_uses_revenue_minus_lease_wording_and_contains_report():
    # Module: Legacy businesscase HTML report output
    payload = {
        "products": [{"product_id": "fec-0", "quantity": 1}, {"product_id": "fec-3", "quantity": 1}],
        "operating_hours": 10,
        "operating_days": 30,
        "project": {"total_area_m2": 500, "ceiling_height_m": 5, "target_audience": "families", "zones": []},
    }
    res = requests.post(f"{BASE_URL}/api/fec/pdf", json=payload, timeout=45)
    assert res.status_code == 200
    data = res.json()
    html = data.get("html", "")
    assert "FEC Business Case" in html
    assert "Omzet min lease (vóór operationele kosten)" in html
    assert "document.write" not in html
