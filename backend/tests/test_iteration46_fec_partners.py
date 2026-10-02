"""Iteration 46 - FEC partners / products backend tests."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ============ FEC products ============
def test_fec_products_koplopers(session):
    r = session.get(f"{API}/fec/products", timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) == 22, f"Expected 22 products, got {len(data)}"
    expected_names = [
        "X-Wall Interactive Wall",
        "X-Wall Battle Square",
        "X-Wall Interactive Ball Pit",
        "Shuffly Interactive Shuffleboard",
        "Shuffly Shuffle Showdown",
    ]
    for i, name in enumerate(expected_names):
        p = data[i]
        assert p["id"] == f"fec-{i}"
        assert p["name"] == name, f"Pos {i}: {p['name']} != {name}"
        assert p.get("image"), f"Product {name} missing image"
        assert p.get("website"), f"Product {name} missing website"
        assert p.get("revenue_per_hour", 0) > 0
        assert p.get("price_purchase", 0) > 0
        assert "roi_months" in p


# ============ FEC partners ============
def test_fec_partners_basic(session):
    r = session.get(f"{API}/fec/partners", timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert d["statuses"] == ["prospect", "benaderd", "in_gesprek", "partner"]
    partners = d["partners"]
    assert len(partners) == 23, f"Expected 23 partners, got {len(partners)}"
    by_id = {p["id"]: p for p in partners}

    xw = by_id.get("sup-xwall")
    sh = by_id.get("sup-shuffly")
    assert xw and sh
    for p in (xw, sh):
        assert p["featured"] is True
        assert p["has_products"] is True
        assert p["status"] == "in_gesprek"

    for pid in ("sup-valomotion", "sup-hologate", "sup-sodikart", "sup-qx"):
        assert pid in by_id, f"missing {pid}"
        p = by_id[pid]
        assert p.get("country") and p.get("website") and p.get("specialization")


# ============ Partner status PUT persistence ============
def test_fec_partner_status_persist(session):
    pid = "sup-sodikart"
    # set to benaderd
    r = session.put(f"{API}/fec/partners/{pid}", json={"status": "benaderd"}, timeout=15)
    assert r.status_code == 200
    assert r.json().get("ok") is True

    r2 = session.get(f"{API}/fec/partners", timeout=30)
    assert r2.status_code == 200
    by_id = {p["id"]: p for p in r2.json()["partners"]}
    assert by_id[pid]["status"] == "benaderd"

    # revert to prospect
    r3 = session.put(f"{API}/fec/partners/{pid}", json={"status": "prospect"}, timeout=15)
    assert r3.status_code == 200


def test_fec_partner_invalid_status(session):
    r = session.put(f"{API}/fec/partners/sup-xwall", json={"status": "bogus"}, timeout=15)
    # route returns {ok:false, error:..} with 200
    assert r.status_code == 200
    assert r.json().get("ok") is False


# ============ CRM lead creation via FEC offer flow ============
def test_crm_lead_from_fec(session):
    payload = {
        "naam": "TEST_FEC Lead",
        "email": "test_fec_lead@example.com",
        "telefoon": "0612345678",
        "bron": "fec",
        "project_beschrijving": "Interesse in Interactive X-Wall voor nieuw FEC",
    }
    r = session.post(f"{API}/crm/leads", json=payload, timeout=20)
    assert r.status_code in (200, 201), f"Create lead got {r.status_code}: {r.text[:200]}"

    time.sleep(0.3)
    r2 = session.get(f"{API}/crm/leads", timeout=20)
    assert r2.status_code == 200
    leads = r2.json()
    if isinstance(leads, dict):
        leads = leads.get("leads", [])
    # at least one fec lead that mentions X-Wall
    hits = [l for l in leads if l.get("bron") == "fec" and "X-Wall" in (l.get("project_beschrijving") or "")]
    assert hits, f"No fec lead with X-Wall found. Found {len(leads)} leads."
