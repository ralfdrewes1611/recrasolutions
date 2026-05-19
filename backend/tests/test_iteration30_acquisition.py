"""
Iteration 30 — Acquisition & Potentie flow + ACSI Broker partner.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # frontend/.env has it; load if not in env
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.strip().split("=", 1)[1]
    except Exception:
        pass
BASE_URL = BASE_URL.rstrip("/")


# ---- Partner profile tests ----

class TestPartnerProfiles:
    def test_all_profiles_has_acsi_broker(self):
        r = requests.get(f"{BASE_URL}/api/partners/profiles", timeout=15)
        assert r.status_code == 200
        ids = [p.get("id") for p in r.json()]
        expected = {"ticra-outdoor", "kunert-group", "arcabo", "campsolutions",
                    "bbs-systeembouw", "eijsink", "madino", "acsi-broker"}
        assert expected.issubset(set(ids)), f"Missing: {expected - set(ids)}"
        assert len(ids) >= 8

    def test_acsi_broker_full_profile(self):
        r = requests.get(f"{BASE_URL}/api/partners/profiles/acsi-broker", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d.get("name") == "ACSI Broker Services"
        assert "aan- en verkoop" in d.get("tagline", "").lower()
        podcast = d.get("podcast", {})
        assert "Leisure Talk #24" in podcast.get("titel", "")
        assert "Mochtar Velders" in podcast.get("gast", "")
        assert "Stefan Thurau" in podcast.get("gast", "")
        assert len(d.get("usps", [])) >= 6
        top = d.get("top_producten", [])
        assert len(top) == 3
        names = [p.get("name", "") for p in top]
        assert any("Due Diligence" in n for n in names)
        assert any("bemiddeling" in n.lower() for n in names)
        assert any("RECRA Potentie" in n for n in names)


# ---- Acquisition analyze tests ----

def _payload(**overrides):
    obj = {
        "name": "Camping Test",
        "address": "Drenthe",
        "province": "Drenthe",
        "type": "camping",
        "total_area_ha": 5.0,
        "num_units": 80,
        "pct_unit_rental": 60.0,
        "year_last_renovation": 2008,
        "current_state": "matig",
        "asking_price": 2200000,
        "yearly_revenue": 620000,
        "yearly_costs": 380000,
        "occupancy_pct": 58.0,
        "seasonality": "voorjaar-najaar",
        "has_horeca": True,
        "has_pool": False,
        "has_wellness": False,
        "usps": ["bos-locatie"],
        "issues": ["verouderd sanitair"],
        "nearby_attractions": "",
    }
    obj.update(overrides)
    return {"obj": obj, "perspective": "buyer"}


class TestAcquisitionAnalyze:
    def test_analyze_structure(self):
        r = requests.post(f"{BASE_URL}/api/acquisition/analyze", json=_payload(), timeout=90)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        # structure
        for key in ("valuation", "region", "opportunities", "risks",
                    "upgrade_scenarios", "subsidies", "recommended_partners",
                    "investment_thesis", "roi_indicatief", "object_summary"):
            assert key in d, f"Missing key: {key}"

        # valuation
        v = d["valuation"]
        assert v["low"] > 0 and v["mid"] > 0 and v["high"] > 0
        assert v["low"] < v["mid"] < v["high"]
        # For test case: mid ~ 620k * 3.23 ≈ 2,000,000 (allow large tolerance for rounding)
        assert 1_500_000 <= v["mid"] <= 2_500_000

        # region
        reg = d["region"]
        for k in ("drukte_index", "seizoenslengte_maanden", "grote_attracties",
                  "concurrentie_dichtheid", "demografie", "trends", "samenvatting"):
            assert k in reg

        # opportunities/risks
        assert len(d["opportunities"]) <= 5
        assert all(o.get("type") == "opportunity" for o in d["opportunities"])
        assert len(d["risks"]) <= 5
        assert all(o.get("type") == "risk" for o in d["risks"])

        # upgrade scenarios
        assert len(d["upgrade_scenarios"]) == 3

        # subsidies — ≥4 including BMKB, LEADER, MIA/Vamil
        sub_names = " ".join(s["naam"] for s in d["subsidies"])
        assert len(d["subsidies"]) >= 4
        assert "BMKB" in sub_names
        assert "LEADER" in sub_names
        assert "MIA" in sub_names or "Vamil" in sub_names

        # partners 1-5
        assert 1 <= len(d["recommended_partners"]) <= 5

        # investment thesis non-empty
        assert d["investment_thesis"].strip() != ""

        # roi
        assert "terugverdientijd_jaren" in d["roi_indicatief"]

    def test_partner_recommendations(self):
        # state=matig + has_wellness=False → kunert + arcabo + ticra + madino
        r = requests.post(f"{BASE_URL}/api/acquisition/analyze", json=_payload(), timeout=90)
        assert r.status_code == 200
        ids = [p["partner_id"] for p in r.json()["recommended_partners"]]
        assert "kunert-group" in ids
        assert "arcabo" in ids
        assert "ticra-outdoor" in ids
        assert "madino" in ids

    def test_subsidies_no_verduurzaming_when_excellent(self):
        # state=uitstekend, year=2023 → no verduurzaming subsidies should be added
        r = requests.post(f"{BASE_URL}/api/acquisition/analyze",
                          json=_payload(current_state="uitstekend",
                                        year_last_renovation=2023), timeout=90)
        assert r.status_code == 200
        sub = r.json()["subsidies"]
        names = " ".join(s["naam"] for s in sub).lower()
        # Should not contain MIA/Vamil or SDE++
        assert "mia" not in names and "sde" not in names, f"Unexpected verduurzaming subsidy: {names}"

    def test_no_500_on_failure(self):
        # Send minimal data — should not crash
        r = requests.post(f"{BASE_URL}/api/acquisition/analyze",
                          json={"obj": {"name": "X"}, "perspective": "buyer"}, timeout=90)
        assert r.status_code == 200, r.text[:400]


class TestAcquisitionPdf:
    def test_pdf_returns_html(self):
        # First get an analysis
        r = requests.post(f"{BASE_URL}/api/acquisition/analyze", json=_payload(), timeout=90)
        assert r.status_code == 200
        analysis = r.json()
        # Then request PDF
        r2 = requests.post(f"{BASE_URL}/api/acquisition/pdf",
                           json={"analysis": analysis}, timeout=30)
        assert r2.status_code == 200
        d = r2.json()
        assert "html" in d and "project_name" in d
        assert d["html"].startswith("<!DOCTYPE html>")
        assert "ACSI Broker" in d["html"]
