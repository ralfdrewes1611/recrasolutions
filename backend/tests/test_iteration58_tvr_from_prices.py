"""Iteration 58: TVR fixed from-pricing, strict validation, and legacy enrichment checks."""
import os
import uuid
import copy
import requests


BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    env_path = "/app/frontend/.env"
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    BASE_URL = line.split("=", 1)[1].strip()
                    break
if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is required for public endpoint testing")
BASE_URL = BASE_URL.rstrip("/")


EXPECTED_PRICES = {4: 65750, 6: 78750, 8: 92000}


# TVR payload module for pricing/site-field validation and persistence assertions.
def _pool_payload(name: str, length: int = 6, width: int = 3):
    return {
        "name": name,
        "builder_mode": "chalet",
        "base_image": "",
        "scale_m_per_px": 0.2,
        "canvas_w": 1200,
        "canvas_h": 700,
        "elements": [
            {
                "id": f"pool_{uuid.uuid4().hex[:10]}",
                "type_key": f"tvr_pool_{length}x{width}",
                "label": f"TEST_iter58_{length}x{width}",
                "categorie": "zwembad",
                "leverancier": "Partner TVR",
                "x": 150,
                "y": 180,
                "w_m": length + 2.2,
                "h_m": width + 0.6,
                "height_m": 1.35,
                "rotation": 0,
                "color": "#56a7b1",
                "model_glb": f"/park/models/tvr-pool-{length}x{width}.glb",
                "pool": {
                    "basin_length_m": length,
                    "basin_width_m": width,
                    "country": "NL",
                    "region": "",
                    "water_depth_m": 1.5,
                    "sun_platform_depth_m": None,
                    "depth_status": "concept",
                    "safety_status": "not_assessed",
                    "technology_included": True,
                    "technology_specification_status": "to_confirm",
                    "technology_placement": "integrated",
                    "base_price_eur": None,
                    "country_technology_surcharge_eur": None,
                    "price_source": "owner_supplied",
                    "price_type": "starting_price",
                    "vat_status": "to_confirm",
                    "excavation_included": False,
                    "soil_removal_included": False,
                    "ground_type": "unknown",
                    "groundwater": "unknown",
                    "site_access": "unknown",
                    "site_surcharge_eur": None,
                },
            }
        ],
    }


def test_palette_tvr_from_prices_present_in_camping_and_chalet_with_expected_status_fields():
    for mode, category in [("camping", "voorzieningen"), ("chalet", "wellness")]:
        resp = requests.get(f"{BASE_URL}/api/park-builder/palette", params={"mode": mode}, timeout=30)
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert category in data

        pools = [i for i in data[category] if str(i.get("key", "")).startswith("tvr_pool_")]
        assert len(pools) == 3

        for item in pools:
            pool = item["pool"]
            assert pool["base_price_eur"] == EXPECTED_PRICES[pool["basin_length_m"]]
            assert pool["price_source"] == "owner_supplied"
            assert pool["price_type"] == "starting_price"
            assert pool["technology_included"] is True
            assert pool["excavation_included"] is False
            assert pool["soil_removal_included"] is False
            assert pool["vat_status"] == "to_confirm"
            assert pool["country_technology_surcharge_eur"] is None
            assert pool["site_surcharge_eur"] is None


def test_fec_palette_has_no_tvr_pools():
    resp = requests.get(f"{BASE_URL}/api/park-builder/palette", params={"mode": "fec"}, timeout=30)
    assert resp.status_code == 200
    data = resp.json()
    all_items = [item for items in data.values() for item in items]
    assert not any(str(i.get("key", "")).startswith("tvr_pool_") for i in all_items)


def test_project_with_none_or_missing_base_price_is_enriched_to_owner_from_price_without_geometry_change():
    created_ids = []
    try:
        for length, width in [(4, 2), (6, 3), (8, 4)]:
            payload = _pool_payload(f"TEST_iter58_none_{length}x{width}_{uuid.uuid4().hex[:6]}", length, width)
            expected_w, expected_h, expected_height = payload["elements"][0]["w_m"], payload["elements"][0]["h_m"], payload["elements"][0]["height_m"]

            none_create = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=45)
            assert none_create.status_code in (200, 201), none_create.text
            none_doc = none_create.json()
            created_ids.append(none_doc["id"])
            pool = none_doc["elements"][0]["pool"]
            el = none_doc["elements"][0]
            assert pool["base_price_eur"] == EXPECTED_PRICES[length]
            assert el["w_m"] == expected_w and el["h_m"] == expected_h and el["height_m"] == expected_height

            # Legacy style: missing base_price_eur key entirely.
            legacy = _pool_payload(f"TEST_iter58_missing_{length}x{width}_{uuid.uuid4().hex[:6]}", length, width)
            legacy["elements"][0]["pool"].pop("base_price_eur", None)
            legacy_create = requests.post(f"{BASE_URL}/api/park-builder/projects", json=legacy, timeout=45)
            assert legacy_create.status_code in (200, 201), legacy_create.text
            legacy_doc = legacy_create.json()
            created_ids.append(legacy_doc["id"])
            legacy_pool = legacy_doc["elements"][0]["pool"]
            legacy_el = legacy_doc["elements"][0]
            assert legacy_pool["base_price_eur"] == EXPECTED_PRICES[length]
            assert legacy_el["w_m"] == expected_w and legacy_el["h_m"] == expected_h and legacy_el["height_m"] == expected_height
    finally:
        for pid in created_ids:
            requests.delete(f"{BASE_URL}/api/park-builder/projects/{pid}", timeout=30)


def test_reject_wrong_from_price_and_zero_and_nan_base_price_values():
    wrong = _pool_payload(f"TEST_iter58_wrongprice_{uuid.uuid4().hex[:6]}", 6, 3)
    wrong["elements"][0]["pool"]["base_price_eur"] = 1000
    wrong_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=wrong, timeout=30)
    assert wrong_resp.status_code == 422

    zero = _pool_payload(f"TEST_iter58_zeroprice_{uuid.uuid4().hex[:6]}", 6, 3)
    zero["elements"][0]["pool"]["base_price_eur"] = 0
    zero_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=zero, timeout=30)
    assert zero_resp.status_code == 422

    nan_payload = _pool_payload(f"TEST_iter58_nanprice_{uuid.uuid4().hex[:6]}", 6, 3)
    nan_payload["elements"][0]["pool"]["base_price_eur"] = "NaN"
    nan_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=nan_payload, timeout=30)
    assert nan_resp.status_code in (400, 422)


def test_reject_claimed_vat_or_excavation_or_soil_removal_included_flags():
    vat = _pool_payload(f"TEST_iter58_vatclaim_{uuid.uuid4().hex[:6]}")
    vat["elements"][0]["pool"]["vat_status"] = "included"
    vat_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=vat, timeout=30)
    assert vat_resp.status_code == 422

    excavation = _pool_payload(f"TEST_iter58_excavation_{uuid.uuid4().hex[:6]}")
    excavation["elements"][0]["pool"]["excavation_included"] = True
    excavation_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=excavation, timeout=30)
    assert excavation_resp.status_code == 422

    soil = _pool_payload(f"TEST_iter58_soil_{uuid.uuid4().hex[:6]}")
    soil["elements"][0]["pool"]["soil_removal_included"] = True
    soil_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=soil, timeout=30)
    assert soil_resp.status_code == 422


def test_reject_unsupported_ground_type_and_forged_surcharges():
    ground = _pool_payload(f"TEST_iter58_ground_{uuid.uuid4().hex[:6]}")
    ground["elements"][0]["pool"]["ground_type"] = "gravel"
    ground_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=ground, timeout=30)
    assert ground_resp.status_code == 422

    country_surcharge = _pool_payload(f"TEST_iter58_countrysur_{uuid.uuid4().hex[:6]}")
    country_surcharge["elements"][0]["pool"]["country_technology_surcharge_eur"] = 2500
    cs_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=country_surcharge, timeout=30)
    assert cs_resp.status_code == 422

    site_surcharge = _pool_payload(f"TEST_iter58_sitesur_{uuid.uuid4().hex[:6]}")
    site_surcharge["elements"][0]["pool"]["site_surcharge_eur"] = 4500
    ss_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=site_surcharge, timeout=30)
    assert ss_resp.status_code == 422


def test_site_choices_save_get_reload_with_same_price_and_condition_flags():
    payload = _pool_payload(f"TEST_iter58_sitechoices_{uuid.uuid4().hex[:8]}", 6, 3)
    payload["elements"][0]["pool"].update({
        "ground_type": "clay",
        "groundwater": "high",
        "site_access": "restricted",
    })

    create = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=45)
    assert create.status_code in (200, 201), create.text
    created = create.json()
    project_id = created["id"]

    try:
        pool = created["elements"][0]["pool"]
        assert pool["base_price_eur"] == 78750
        assert pool["ground_type"] == "clay"
        assert pool["groundwater"] == "high"
        assert pool["site_access"] == "restricted"

        fetched = requests.get(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
        assert fetched.status_code == 200
        pool2 = fetched.json()["elements"][0]["pool"]
        assert pool2["base_price_eur"] == 78750
        assert pool2["ground_type"] == "clay"
        assert pool2["groundwater"] == "high"
        assert pool2["site_access"] == "restricted"
    finally:
        requests.delete(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)


def test_crm_lead_registration_accepts_tvr_summary_with_price_scope_and_location_context():
    email = f"test_iter58_{uuid.uuid4().hex[:8]}@example.com"
    description = (
        "TVR 4x2 vanaf € 65.750 incl techniek; excl graafwerk en grondafvoer; btw-status te bevestigen; "
        "land NL; ondergrond klei; grondwater hoog; bereikbaarheid beperkt; geen extra techniekunit of meerprijs"
    )
    payload = {
        "naam": "TEST Iter58 TVR Quote",
        "email": email,
        "telefoon": "0612345678",
        "bedrijf": "TEST_iter58 BV",
        "flow_type": "chalet",
        "bron": "chalet-builder",
        "project_beschrijving": description,
    }

    create = requests.post(f"{BASE_URL}/api/crm/leads", json=payload, timeout=30)
    assert create.status_code in (200, 201), create.text

    listed = requests.get(f"{BASE_URL}/api/crm/leads", timeout=30)
    assert listed.status_code == 200
    hits = [l for l in listed.json() if l.get("email") == email]
    assert hits
    text = hits[0].get("project_beschrijving") or ""
    assert "vanaf" in text.lower()
    assert "incl techniek" in text.lower()
    assert "excl graafwerk" in text.lower()
