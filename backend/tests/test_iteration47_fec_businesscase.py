"""Iteration 47 - FEC business case realistic revenue + OPEX + product detail quote flow.

Covers:
- GET /api/fec/products: 22 items, first 5 koploper images onder /fec/, contact_email koplopers.
- Static image serving: GET {BACKEND_URL}/fec/<file> returns 200.
- GET /api/fec/businesscase-defaults: 6 occupancy + 5 opex fields.
- POST /api/fec/calculate-revenue: occupancy, OPEX breakdown, net = gross - opex.
- POST /api/crm/leads bron='fec' + GET /api/crm/leads retrieval (offerte flow backend).
"""
import os
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Products / static images ----------
class TestProducts:
    def test_products_count_and_koplopers(self, session):
        r = session.get(f"{API}/fec/products", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == 22, f"expected 22 products, got {len(data)}"
        expected_imgs = [
            "/fec/xwall-interactive-wall.jpg",
            "/fec/xwall-battle-square.jpg",
            "/fec/xwall-ball-pit.jpg",
            "/fec/shuffly-interactive-shuffleboard.png",
            "/fec/shuffly-shuffle-showdown.png",
        ]
        for i, img in enumerate(expected_imgs):
            assert data[i]["image"] == img, f"product {i} image = {data[i]['image']}"
            assert data[i]["image"].startswith("/fec/")

    def test_koplopers_contact_email(self, session):
        r = session.get(f"{API}/fec/products", timeout=30)
        data = r.json()
        # X-Wall koplopers (0..2): info@interactivexwall.nl
        for i in range(3):
            assert data[i]["contact_email"] == "info@interactivexwall.nl", data[i]["contact_email"]
        # Shuffly koplopers (3..4): info@shuffly.com
        for i in (3, 4):
            assert data[i]["contact_email"] == "info@shuffly.com", data[i]["contact_email"]

    @pytest.mark.parametrize("img", [
        "/fec/xwall-interactive-wall.jpg",
        "/fec/xwall-battle-square.jpg",
        "/fec/xwall-ball-pit.jpg",
        "/fec/shuffly-interactive-shuffleboard.png",
        "/fec/shuffly-shuffle-showdown.png",
    ])
    def test_static_image_served(self, session, img):
        r = session.get(f"{BASE_URL}{img}", timeout=30)
        assert r.status_code == 200, f"{img} => {r.status_code}"
        ct = r.headers.get("content-type", "")
        assert ct.startswith("image/"), f"{img} content-type={ct}"
        assert len(r.content) > 500


# ---------- businesscase defaults ----------
class TestBusinesscaseDefaults:
    def test_defaults_structure(self, session):
        r = session.get(f"{API}/fec/businesscase-defaults", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "occupancy" in data and "opex" in data
        occ_keys = {"laag_doordeweeks", "laag_weekend", "hoog_doordeweeks",
                    "hoog_weekend", "weekend_share", "hoogseizoen_share"}
        opex_keys = {"personeel_pct", "energie_per_m2", "onderhoud_pct_jaar",
                     "huisvesting_per_m2", "overig_pct"}
        assert set(data["occupancy"].keys()) == occ_keys
        assert set(data["opex"].keys()) == opex_keys
        assert len(data["occupancy"]) == 6
        assert len(data["opex"]) == 5


# ---------- calculate-revenue realistic ----------
class TestCalculateRevenue:
    def test_revenue_with_multiple_products(self, session):
        payload = {
            "products": [
                {"product_id": "fec-0", "quantity": 1},
                {"product_id": "fec-1", "quantity": 1},
                {"product_id": "fec-3", "quantity": 2},
            ],
            "operating_hours": 10,
            "operating_days": 30,
            "project": {"total_area_m2": 500},
        }
        r = session.post(f"{API}/fec/calculate-revenue", json=payload, timeout=30)
        assert r.status_code == 200
        d = r.json()
        for k in ("occupancy_pct", "total_monthly_revenue", "theoretical_monthly_revenue",
                  "opex_breakdown", "total_opex_monthly", "net_operating_monthly",
                  "net_margin_pct", "payback_months", "total_investment"):
            assert k in d, f"missing field {k}"

        # realistic < theoretical
        assert d["total_monthly_revenue"] < d["theoretical_monthly_revenue"], (
            d["total_monthly_revenue"], d["theoretical_monthly_revenue"]
        )
        # occupancy between 0 and 100
        assert 0 < d["occupancy_pct"] < 100

        # opex breakdown contains the 5 required keys
        for k in ("personeel", "huisvesting", "energie", "onderhoud", "overig"):
            assert k in d["opex_breakdown"]
            assert d["opex_breakdown"][k] >= 0
        assert sum(d["opex_breakdown"].values()) == d["total_opex_monthly"]

        # net = gross - opex (allow ±2 for rounding)
        diff = d["total_monthly_revenue"] - d["total_opex_monthly"] - d["net_operating_monthly"]
        assert abs(diff) <= 2, f"net mismatch: {diff}"

    def test_revenue_scales_with_occupancy_input(self, session):
        base_payload = {
            "products": [{"product_id": "fec-1", "quantity": 1}],
            "operating_hours": 10, "operating_days": 30,
            "project": {"total_area_m2": 500},
        }
        low = session.post(f"{API}/fec/calculate-revenue",
                           json={**base_payload, "occupancy": {
                               "laag_doordeweeks": 5, "laag_weekend": 10,
                               "hoog_doordeweeks": 10, "hoog_weekend": 15,
                               "weekend_share": 30, "hoogseizoen_share": 35}},
                           timeout=30).json()
        high = session.post(f"{API}/fec/calculate-revenue",
                            json={**base_payload, "occupancy": {
                                "laag_doordeweeks": 60, "laag_weekend": 80,
                                "hoog_doordeweeks": 70, "hoog_weekend": 90,
                                "weekend_share": 30, "hoogseizoen_share": 35}},
                            timeout=30).json()
        assert high["total_monthly_revenue"] > low["total_monthly_revenue"]
        assert high["occupancy_pct"] > low["occupancy_pct"]


# ---------- CRM lead FEC bron (offerte flow backend) ----------
class TestFecQuoteLead:
    def test_create_fec_lead_and_fetch(self, session):
        payload = {
            "naam": "TEST_FEC Quote Lead 47",
            "email": "test47-fec@example.com",
            "flow_type": "fec",
            "bron": "fec",
            "project_beschrijving": "Offerte-aanvraag voor X-Wall Interactive Wall via productdetail-modal",
        }
        r = session.post(f"{API}/crm/leads", json=payload, timeout=30)
        assert r.status_code == 200
        created = r.json()
        assert "id" in created
        # Retrieve and find our lead
        rl = session.get(f"{API}/crm/leads", timeout=30)
        assert rl.status_code == 200
        leads = rl.json()
        found = next((l for l in leads if l["id"] == created["id"]), None)
        assert found is not None, "lead not persisted/retrievable"
        assert found["bron"] == "fec"
        assert found["naam"] == payload["naam"]
        assert "X-Wall" in found["project_beschrijving"]
