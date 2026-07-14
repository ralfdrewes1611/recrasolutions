"""Iteration 37 — Rekreation Nederland totaalconcept module tests.
Covers: catalog, concept generation, partner profile (9 partners), CRM lead with bron='rekreation'.
"""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fallback to frontend .env parsed manually
    with open("/app/frontend/.env") as f:
        for ln in f:
            if ln.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = ln.split("=", 1)[1].strip().rstrip("/")
                break

API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ===== Rekreation catalog =====
def test_rekreation_catalog(s):
    r = s.get(f"{API}/rekreation/catalog", timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "categories" in data and "services" in data
    assert data["total"] == 6, f"expected 6 services, got {data['total']}"
    assert len(data["services"]) == 6
    assert len(data["categories"]) == 4

    ids = {sv["id"] for sv in data["services"]}
    expected = {"revitaliseringsscan", "visie-strategie", "conceptontwikkeling",
                "herpositionering", "projectregie", "asset-strategie"}
    assert expected.issubset(ids), f"missing services: {expected - ids}"

    # Check pricing for two selected services (matches wizard spec 4500 + 35000 = 39500)
    price_map = {sv["id"]: sv["price_setup"] for sv in data["services"]}
    assert price_map["revitaliseringsscan"] == 4500
    assert price_map["conceptontwikkeling"] == 35000
    assert price_map["revitaliseringsscan"] + price_map["conceptontwikkeling"] == 39500

    # Categories referenced by services
    cat_ids = {c["id"] for c in data["categories"]}
    for sv in data["services"]:
        assert sv["category"] in cat_ids


# ===== Rekreation concept generation =====
def test_rekreation_concept_generation(s):
    payload = {
        "profile": {
            "park_name": "TEST_Vakantiepark De Toekomst",
            "park_type": "vakantiepark",
            "region": "Veluwe, Gelderland",
            "size_ha": 6,
            "num_units": 120,
            "current_state": "matig",
            "ambition": "van seizoenscamping naar jaarrond vakantiepark",
            "budget": 800000,
            "scan_summary": "",
        },
        "selected_service_ids": ["revitaliseringsscan", "conceptontwikkeling"],
    }
    r = s.post(f"{API}/rekreation/concept", json=payload, timeout=180)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "concepten" in data
    assert isinstance(data["concepten"], list)
    assert 1 <= len(data["concepten"]) <= 3
    assert "fasering" in data and isinstance(data["fasering"], list)
    assert len(data["fasering"]) >= 3  # AI is asked for 4, allow slight variance
    assert data.get("revitalisering_urgentie") in ("hoog", "middel", "laag")
    assert data.get("rekreation_rol")
    # Concept fields
    c0 = data["concepten"][0]
    assert c0.get("naam")
    assert isinstance(c0.get("usps", []), list)


# ===== Partner profiles include Rekreation as 9th =====
def test_partner_profiles_include_rekreation(s):
    r = s.get(f"{API}/partners/profiles", timeout=15)
    assert r.status_code == 200
    partners = r.json()
    assert isinstance(partners, list)
    ids = [p["id"] for p in partners]
    assert "rekreation" in ids, f"rekreation missing. Got: {ids}"
    assert len(partners) >= 9, f"expected >=9 partners, got {len(partners)}"


def test_rekreation_partner_detail(s):
    r = s.get(f"{API}/partners/profiles/rekreation", timeout=15)
    assert r.status_code == 200
    p = r.json()
    assert p["id"] == "rekreation"
    assert p["name"] == "Rekreation Nederland"
    assert p.get("top_producten") and len(p["top_producten"]) == 3
    assert p.get("usps") and len(p["usps"]) >= 3
    assert "conceptontwikkeling" in p.get("categorieen", [])


# ===== CRM lead with bron='rekreation' =====
def test_rekreation_lead_created(s):
    payload = {
        "naam": f"TEST Lead Rekreation {int(time.time())}",
        "email": "test.rekreation@example.com",
        "telefoon": "0612345678",
        "bedrijf": "TEST_Vakantiepark",
        "flow_type": "vakantiepark",
        "bron": "rekreation",
        "project_beschrijving": "Totaalconcept test park (vakantiepark, matig) — revitalisering",
        "investering": "€ 800.000",
        "notities": "REKREATION LEAD · diensten: Revitaliseringsscan, Conceptontwikkeling & Masterplan",
    }
    r = s.post(f"{API}/crm/leads", json=payload, timeout=15)
    assert r.status_code == 200, r.text
    body = r.json()
    # Response may return {message, lead_id, ...} or the lead itself
    assert body.get("lead_id") or body.get("id") or body.get("message")

    # Verify persistence via GET /api/crm/leads
    r2 = s.get(f"{API}/crm/leads", timeout=15)
    assert r2.status_code == 200
    leads = r2.json()
    if isinstance(leads, dict):
        leads = leads.get("leads", [])
    assert isinstance(leads, list)
    matches = [l for l in leads if l.get("bron") == "rekreation" and l.get("naam", "").startswith("TEST Lead Rekreation")]
    assert len(matches) >= 1, f"no rekreation lead persisted. bronnen: {[l.get('bron') for l in leads[:20]]}"
    lead = matches[-1]
    assert (lead.get("notities") or "").startswith("REKREATION LEAD")
