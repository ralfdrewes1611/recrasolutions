"""Iteration 36 — Marketing & Vindbaarheid module tests."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fallback to frontend/.env
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL"):
                    BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
    except Exception:
        pass

pytestmark = pytest.mark.skipif(not BASE_URL, reason="REACT_APP_BACKEND_URL missing")


# --- Marketing catalog ---
class TestMarketingCatalog:
    def test_catalog_returns_16_services_5_categories(self):
        r = requests.get(f"{BASE_URL}/api/marketing/catalog", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "categories" in data and "services" in data
        assert len(data["categories"]) == 5
        assert len(data["services"]) == 16
        assert data["total"] == 16

    def test_catalog_has_acsi_services(self):
        r = requests.get(f"{BASE_URL}/api/marketing/catalog", timeout=15)
        data = r.json()
        acsi = [s for s in data["services"] if s["supplier"] == "ACSI"]
        assert len(acsi) >= 5
        ids = [s["id"] for s in data["services"]]
        for expected in ["acsi-eurocampings", "acsi-campingcard", "drone-content"]:
            assert expected in ids

    def test_catalog_categories(self):
        r = requests.get(f"{BASE_URL}/api/marketing/catalog", timeout=15)
        cat_ids = {c["id"] for c in r.json()["categories"]}
        assert cat_ids == {"vermeldingen", "boeken", "online", "reviews", "advertenties"}

    def test_service_pricing_structure(self):
        """Verify totals expected by wizard: acsi-eurocampings + acsi-campingcard + drone-content."""
        r = requests.get(f"{BASE_URL}/api/marketing/catalog", timeout=15)
        svcs = {s["id"]: s for s in r.json()["services"]}
        total_setup = svcs["acsi-eurocampings"]["price_setup"] + svcs["acsi-campingcard"]["price_setup"] + svcs["drone-content"]["price_setup"]
        total_annual = svcs["acsi-eurocampings"]["price_annual"] + svcs["acsi-campingcard"]["price_annual"] + svcs["drone-content"]["price_annual"]
        assert total_setup == 1850
        assert total_annual == 1020


# --- Marketing AI plan ---
class TestMarketingPlan:
    def test_generate_marketing_plan(self):
        payload = {
            "profile": {
                "park_name": "TEST_Camping De Veluwe",
                "park_type": "camping",
                "region": "Veluwe, Gelderland",
                "num_pitches": 120,
                "target_groups": ["Gezinnen met kinderen", "50-plussers"],
                "current_channels": ["Eigen website"],
                "annual_budget": 15000,
                "ambition": "Laagseizoen beter vullen",
            },
            "selected_service_ids": ["acsi-eurocampings", "acsi-campingcard", "drone-content"],
        }
        r = requests.post(f"{BASE_URL}/api/marketing/plan", json=payload, timeout=120)
        assert r.status_code == 200, r.text
        d = r.json()
        # All required fields present + populated
        for k in ["positionering", "kanaal_strategie", "quick_wins", "jaarplanning", "verwachte_impact", "budget_advies", "acsi_tip"]:
            assert k in d, f"missing field {k}"
        assert len(d["positionering"]) > 20
        assert isinstance(d["kanaal_strategie"], list) and len(d["kanaal_strategie"]) >= 1
        assert isinstance(d["quick_wins"], list) and len(d["quick_wins"]) >= 1
        assert isinstance(d["jaarplanning"], list) and len(d["jaarplanning"]) >= 3
        for k in d["kanaal_strategie"]:
            assert "kanaal" in k and "aanpak" in k and "prioriteit" in k
        for k in d["jaarplanning"]:
            assert "kwartaal" in k and "acties" in k
        assert len(d["acsi_tip"]) > 5
