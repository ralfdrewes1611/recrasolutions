"""Iteration 31 — Tests for:
  (1) Shared lease formula applied across /api/products endpoints and Chalet flow
  (2) Pydantic validation on POST /api/acquisition/pdf
  (3) Acquisition reports persistence (list/get/delete)
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://lease-simulator.preview.emergentagent.com").rstrip("/")


def expected_lease(investment: float) -> float:
    if investment <= 0:
        return 0.0
    base = investment + max(investment * 0.10, 500)
    return round(base * 0.0219, 2)


# ----- (1) Lease formula on /api/products -----

class TestLeaseFormula:
    def test_products_list_uses_formula(self):
        r = requests.get(f"{BASE_URL}/api/products", timeout=30)
        assert r.status_code == 200
        products = r.json()
        assert len(products) > 0
        mismatches = []
        for p in products:
            inv = p["price_purchase"] + p["installation_cost"]
            exp = expected_lease(inv)
            if abs(p["price_lease_monthly"] - exp) > 0.01:
                mismatches.append((p["name"], p["price_lease_monthly"], exp))
        assert not mismatches, f"Lease mismatches: {mismatches[:5]}"

    def test_compact_sanitair_specific_value(self):
        r = requests.get(f"{BASE_URL}/api/products", timeout=30)
        products = r.json()
        compact = next((p for p in products if p["name"] == "Compact Sanitair Unit"), None)
        assert compact is not None
        # purchase 18500 + install 2500 = 21000 → 505.89
        assert abs(compact["price_lease_monthly"] - 505.89) < 0.01

    def test_products_by_category_uses_formula(self):
        r = requests.get(f"{BASE_URL}/api/products/category/sanitair", timeout=30)
        assert r.status_code == 200
        for p in r.json():
            inv = p["price_purchase"] + p["installation_cost"]
            assert abs(p["price_lease_monthly"] - expected_lease(inv)) < 0.01

    def test_product_by_id_uses_formula(self):
        r = requests.get(f"{BASE_URL}/api/products", timeout=30)
        pid = r.json()[0]["id"]
        r2 = requests.get(f"{BASE_URL}/api/products/{pid}", timeout=30)
        assert r2.status_code == 200
        p = r2.json()
        inv = p["price_purchase"] + p["installation_cost"]
        assert abs(p["price_lease_monthly"] - expected_lease(inv)) < 0.01


class TestChaletLease:
    def test_chalet_calculate_uses_formula(self):
        # First fetch a chalet model
        r = requests.get(f"{BASE_URL}/api/chalet/models", timeout=30)
        if r.status_code != 200:
            pytest.skip("chalet/models endpoint not available")
        models = r.json()
        if not models:
            pytest.skip("no chalet models seeded")
        model = models[0]
        model_id = model.get("id")
        basisprijs = model.get("basisprijs")
        payload = {"model_id": model_id, "upgrades": {}}
        r2 = requests.post(f"{BASE_URL}/api/chalet/calculate-with-upgrades", json=payload, timeout=30)
        assert r2.status_code == 200, r2.text
        data = r2.json()
        assert "error" not in data, data
        pricing = data.get("pricing", {})
        lease = pricing.get("lease_monthly")
        assert lease is not None
        # formula uses totaal_excl_btw (basisprijs + upgrades) — no upgrades = basisprijs
        exp = round(expected_lease(basisprijs))
        assert abs(lease - exp) <= 1, f"lease={lease} vs formula={exp} (basisprijs={basisprijs})"


# ----- (2) Acquisition PDF Pydantic validation -----

class TestAcquisitionPdfValidation:
    def test_empty_body_returns_422(self):
        r = requests.post(f"{BASE_URL}/api/acquisition/pdf", json={}, timeout=30)
        assert r.status_code == 422, f"Expected 422, got {r.status_code}: {r.text}"

    def test_empty_analysis_returns_400(self):
        r = requests.post(f"{BASE_URL}/api/acquisition/pdf", json={"analysis": {}}, timeout=30)
        assert r.status_code == 400
        assert "Analysis ontbreekt" in r.json().get("detail", "")

    def test_valid_analysis_returns_html(self):
        payload = {"analysis": {
            "object_summary": {"name": "TEST Camping", "address": "Test 1", "type": "camping",
                                "asking_price": 1500000, "yearly_revenue": 450000,
                                "num_units": 80, "occupancy_pct": 55, "current_state": "matig"},
            "valuation": {"low": 1000000, "mid": 1500000, "high": 2000000,
                          "multiplier_used": "2.5x – 3.2x – 4.1x", "rationale": "test"},
            "region": {"drukte_index": "gemiddeld", "seizoenslengte_maanden": 7,
                       "grote_attracties": [], "concurrentie_dichtheid": "gemiddeld",
                       "demografie": "x", "trends": [], "samenvatting": "x"},
            "opportunities": [], "risks": [], "upgrade_scenarios": [],
            "subsidies": [], "recommended_partners": [],
            "investment_thesis": "ok", "roi_indicatief": {},
        }}
        r = requests.post(f"{BASE_URL}/api/acquisition/pdf", json=payload, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "html" in data and data["html"].startswith("<!DOCTYPE html>")
        assert "project_name" in data


# ----- (3) Acquisition history endpoints -----

@pytest.fixture(scope="module")
def created_report_id():
    payload = {
        "obj": {"name": "TEST_iter31_obj", "address": "Pad 1", "province": "Drenthe",
                "type": "camping", "asking_price": 1200000, "yearly_revenue": 400000,
                "current_state": "matig", "year_last_renovation": 2008},
        "perspective": "buyer",
    }
    r = requests.post(f"{BASE_URL}/api/acquisition/analyze", json=payload, timeout=120)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data.get("report_id"), "report_id missing in analyze response"
    return data["report_id"]


class TestAcquisitionReports:
    def test_analyze_returns_report_id(self, created_report_id):
        assert isinstance(created_report_id, str) and len(created_report_id) >= 8

    def test_list_reports(self, created_report_id):
        r = requests.get(f"{BASE_URL}/api/acquisition/reports", timeout=30)
        assert r.status_code == 200
        reports = r.json()
        assert isinstance(reports, list) and len(reports) >= 1
        first = reports[0]
        for k in ("id", "name", "address", "type", "perspective",
                  "asking_price", "yearly_revenue", "valuation_mid", "generated_at"):
            assert k in first, f"missing key {k}"
        ids = [r["id"] for r in reports]
        assert created_report_id in ids

    def test_list_reports_with_query(self, created_report_id):
        r = requests.get(f"{BASE_URL}/api/acquisition/reports?q=TEST_iter31", timeout=30)
        assert r.status_code == 200
        reports = r.json()
        assert len(reports) >= 1
        for rep in reports:
            assert "TEST_iter31" in rep["name"] or "test_iter31" in rep["name"].lower()

    def test_get_report_full(self, created_report_id):
        r = requests.get(f"{BASE_URL}/api/acquisition/reports/{created_report_id}", timeout=30)
        assert r.status_code == 200
        doc = r.json()
        assert doc["id"] == created_report_id
        assert "analysis" in doc
        assert "object_summary" in doc["analysis"]

    def test_get_report_404(self):
        r = requests.get(f"{BASE_URL}/api/acquisition/reports/does-not-exist-xxx", timeout=30)
        assert r.status_code == 404

    def test_delete_report(self, created_report_id):
        r = requests.delete(f"{BASE_URL}/api/acquisition/reports/{created_report_id}", timeout=30)
        assert r.status_code == 200
        r2 = requests.get(f"{BASE_URL}/api/acquisition/reports/{created_report_id}", timeout=30)
        assert r2.status_code == 404

    def test_delete_unknown_404(self):
        r = requests.delete(f"{BASE_URL}/api/acquisition/reports/unknown-xxx", timeout=30)
        assert r.status_code == 404
