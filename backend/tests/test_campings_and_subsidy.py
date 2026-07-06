"""
Backend tests for Iteration 33:
- Campings-for-sale catalog endpoints (list + filters + detail + 404)
- Subsidy-catalog /match and /generate-application (LLM concept-aanvraag)
"""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://lease-simulator.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"


# ==================== CAMPINGS-FOR-SALE ====================

class TestCampingsForSaleList:
    def test_list_returns_10_campings_with_required_fields(self):
        r = requests.get(f"{API}/campings-for-sale/list", timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["count"] == 10
        assert len(data["campings"]) == 10
        # meta
        assert isinstance(data["provinces"], list)
        assert len(data["provinces"]) == 9  # 9 unique provinces expected
        assert isinstance(data["types"], list)
        assert set(data["types"]) >= {"camping", "vakantiepark", "glamping", "mixed"}
        # required fields per camping
        required = {"id", "name", "address", "province", "type", "num_units",
                    "asking_price", "yearly_revenue", "yearly_costs",
                    "occupancy_pct", "current_state", "hero_image", "upgrade_potential"}
        for c in data["campings"]:
            missing = required - set(c.keys())
            assert not missing, f"Missing fields {missing} in {c.get('id')}"
            assert isinstance(c["yearly_costs"], (int, float)) and c["yearly_costs"] > 0

    def test_filter_by_gelderland(self):
        r = requests.get(f"{API}/campings-for-sale/list", params={"province": "Gelderland"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["count"] >= 1
        for c in data["campings"]:
            assert c["province"] == "Gelderland"

    def test_filter_by_type_glamping(self):
        r = requests.get(f"{API}/campings-for-sale/list", params={"type": "glamping"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["count"] >= 1
        for c in data["campings"]:
            assert c["type"] == "glamping"

    def test_filter_by_max_price_2M(self):
        r = requests.get(f"{API}/campings-for-sale/list", params={"max_price": 2000000}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["count"] >= 1
        for c in data["campings"]:
            assert c["asking_price"] <= 2000000


class TestCampingDetail:
    def test_get_veluwe_lodge_returns_full_detail(self):
        r = requests.get(f"{API}/campings-for-sale/acsi-veluwe-lodge", timeout=30)
        assert r.status_code == 200
        c = r.json()
        assert c["id"] == "acsi-veluwe-lodge"
        for f in ("usps", "issues", "upgrade_potential", "nearby_attractions",
                  "total_area_ha", "year_last_renovation", "seasonality"):
            assert f in c, f"Missing detail field {f}"
        assert isinstance(c["usps"], list) and len(c["usps"]) > 0

    def test_nonexistent_camping_returns_404(self):
        r = requests.get(f"{API}/campings-for-sale/nonexistent-id-xyz", timeout=30)
        assert r.status_code == 404


# ==================== SUBSIDY MATCH & GENERATE ====================

MATCH_PAYLOAD = {
    "sector": "recreatie",
    "rechtsvorm": "BV",
    "provincie": "Gelderland",
    "investering_eur": 250000,
    "eigen_investering_eur": 75000,
    "thema": ["verduurzaming"],
    "duurzaamheid": True,
    "innovatie": False,
    "samenwerking": False,
    "projectomschrijving": "Zonnepanelen en warmtepomp op vakantiepark",
    "doel": "Verduurzaming",
}


class TestSubsidyMatch:
    def test_match_returns_scored_matches(self):
        r = requests.post(f"{API}/subsidy-catalog/match", json=MATCH_PAYLOAD, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "matches" in data and isinstance(data["matches"], list)
        assert len(data["matches"]) > 0
        # verify required fields on each match
        m = data["matches"][0]
        for f in ("subsidy_id", "naam", "bron", "thema", "max_bedrag", "link", "match_score", "reasons"):
            assert f in m, f"Missing match field {f}"
        # sorted desc by score
        scores = [m["match_score"] for m in data["matches"]]
        assert scores == sorted(scores, reverse=True)


class TestSubsidyGenerateApplication:
    def test_generate_concept_application(self):
        # First get a matching subsidy id
        r_match = requests.post(f"{API}/subsidy-catalog/match", json=MATCH_PAYLOAD, timeout=30)
        assert r_match.status_code == 200
        matches = r_match.json()["matches"]
        assert len(matches) > 0
        first_id = matches[0]["subsidy_id"]

        # Call generate-application (LLM — may take up to 90s)
        r = requests.post(
            f"{API}/subsidy-catalog/generate-application/{first_id}",
            json=MATCH_PAYLOAD,
            timeout=120,
        )
        assert r.status_code == 200, f"Status {r.status_code}: {r.text[:500]}"
        data = r.json()
        assert "subsidy" in data and data["subsidy"]["id"] == first_id
        assert "draft" in data and isinstance(data["draft"], str)
        assert len(data["draft"]) > 200, f"Draft too short: {data['draft']!r}"
        assert "generated_at" in data
