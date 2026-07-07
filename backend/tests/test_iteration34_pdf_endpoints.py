"""
Iteration 34 — PDF endpoints regression testing.
Verifies POST /api/acquisition/pdf and POST /api/quote/pdf return proper HTML.
Motivated by bug: "Als ik een pdf wil downloaden uit ai advies van camping te koop dan word alleen het scherm wit"
"""
import os
import pytest
import requests

BASE_URL = ""
try:
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.strip().split("=", 1)[1]
except Exception:
    pass
BASE_URL = BASE_URL.rstrip("/")
assert BASE_URL, "REACT_APP_BACKEND_URL missing"


# ---- Acquisition PDF ----

def _acq_payload():
    return {
        "obj": {
            "name": "Camping PDF Test",
            "address": "Drenthe",
            "province": "Drenthe",
            "type": "camping",
            "total_area_ha": 5.0,
            "num_units": 80,
            "pct_unit_rental": 60.0,
            "year_last_renovation": 2010,
            "current_state": "matig",
            "asking_price": 1500000,
            "yearly_revenue": 450000,
            "yearly_costs": 280000,
            "occupancy_pct": 55.0,
            "seasonality": "voorjaar-najaar",
            "has_horeca": False,
            "has_pool": False,
            "has_wellness": False,
            "usps": ["bos-locatie"],
            "issues": ["verouderd sanitair"],
            "nearby_attractions": "",
        },
        "perspective": "buyer",
    }


class TestAcquisitionPdfEndpoint:
    def test_pdf_endpoint_returns_html(self):
        # analyze first (allow LLM 60s)
        r = requests.post(f"{BASE_URL}/api/acquisition/analyze",
                          json=_acq_payload(), timeout=120)
        assert r.status_code == 200, r.text[:400]
        analysis = r.json()
        # request pdf
        r2 = requests.post(f"{BASE_URL}/api/acquisition/pdf",
                           json={"analysis": analysis}, timeout=30)
        assert r2.status_code == 200, r2.text[:400]
        d = r2.json()
        assert "html" in d
        assert "project_name" in d
        html = d["html"]
        assert isinstance(html, str) and len(html) > 500, f"HTML too short: {len(html)}"
        assert html.startswith("<!DOCTYPE html>"), html[:80]
        assert "RECRA" in html
        assert "Waardering" in html or "waardering" in html.lower()
        assert "Camping PDF Test" in html
        assert d["project_name"].startswith("Acquisitie")

    def test_pdf_endpoint_400_on_incomplete(self):
        r = requests.post(f"{BASE_URL}/api/acquisition/pdf",
                          json={"analysis": {}}, timeout=15)
        assert r.status_code == 400, r.text[:200]


# ---- Quote PDF ----

class TestQuotePdfEndpoint:
    def test_quote_pdf_returns_html(self):
        # 1. Create a project
        create = requests.post(
            f"{BASE_URL}/api/projects",
            json={
                "name": "TEST_PDF Project",
                "project_type": "camping",
                "num_spots": 40,
                "placed_products": [],
            },
            timeout=20,
        )
        assert create.status_code in (200, 201), create.text[:400]
        project = create.json()
        project_id = project.get("id")
        assert project_id, f"No id in {project}"

        try:
            # 2. Request pdf
            r = requests.post(
                f"{BASE_URL}/api/quote/pdf",
                params={"project_id": project_id},
                timeout=30,
            )
            assert r.status_code == 200, r.text[:400]
            d = r.json()
            assert "html" in d and "project_name" in d
            html = d["html"]
            assert isinstance(html, str) and len(html) > 500, f"HTML too short: {len(html)}"
            assert html.startswith("<!DOCTYPE html>"), html[:80]
            assert "RECRA" in html
            assert d["project_name"] == "TEST_PDF Project"
        finally:
            # 3. cleanup
            try:
                requests.delete(f"{BASE_URL}/api/projects/{project_id}", timeout=10)
            except Exception:
                pass

    def test_quote_pdf_404_on_unknown_id(self):
        r = requests.post(
            f"{BASE_URL}/api/quote/pdf",
            params={"project_id": "does-not-exist-xyz-123"},
            timeout=15,
        )
        assert r.status_code == 404
