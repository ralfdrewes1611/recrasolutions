"""Iteration 56: TVR pool country/depth/pricing integrity and persistence checks."""
import os
import uuid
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


# Palette/profile module checks for TVR pools and country guidance.
def test_palette_contains_exact_three_tvr_pools_for_camping_and_chalet():
    for mode, category in [("camping", "voorzieningen"), ("chalet", "wellness")]:
        resp = requests.get(f"{BASE_URL}/api/park-builder/palette", params={"mode": mode}, timeout=30)
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert category in data

        tvr = [i for i in data[category] if str(i.get("key", "")).startswith("tvr_pool_")]
        assert len(tvr) == 3
        keys = {i["key"] for i in tvr}
        assert keys == {"tvr_pool_4x2", "tvr_pool_6x3", "tvr_pool_8x4"}

        for item in tvr:
            pool = item.get("pool") or {}
            assert item.get("leverancier") == "Partner TVR"
            assert pool.get("technology_included") is True
            assert pool.get("country") == "NL"
            assert pool.get("base_price_eur") == {4: 65750, 6: 78750, 8: 92000}[pool["basin_length_m"]]
            assert pool.get("country_technology_surcharge_eur") is None


def test_palette_fec_unchanged_contains_no_tvr_pool_items():
    resp = requests.get(f"{BASE_URL}/api/park-builder/palette", params={"mode": "fec"}, timeout=30)
    assert resp.status_code == 200
    data = resp.json()
    all_items = []
    for _, items in data.items():
        all_items.extend(items)
    assert not any(str(i.get("key", "")).startswith("tvr_pool_") for i in all_items)


def test_pool_country_profiles_include_nl_de_be_and_be_regions():
    resp = requests.get(f"{BASE_URL}/api/park-builder/pool-country-profiles", timeout=30)
    assert resp.status_code == 200
    data = resp.json()

    assert set(data.keys()) == {"NL", "DE", "BE"}
    assert data["NL"]["label"] == "Nederland"
    assert data["DE"]["region_label"] == "Bundesland"
    be_regions = data["BE"].get("regions", [])
    values = {r.get("value") for r in be_regions}
    assert values == {"vlaanderen", "wallonie", "brussel"}


def test_tvr_glb_assets_return_200_and_manifest_bbox_matches_expected_footprints():
    manifest_resp = requests.get(f"{BASE_URL}/park/models/manifest.json", timeout=30)
    assert manifest_resp.status_code == 200
    manifest = manifest_resp.json()
    by_name = {m.get("name"): m for m in manifest}

    expected = {
        "tvr-pool-4x2": (6.2, 2.6),
        "tvr-pool-6x3": (8.2, 3.6),
        "tvr-pool-8x4": (10.2, 4.6),
    }
    for name, (exp_x, exp_z) in expected.items():
        assert name in by_name
        item = by_name[name]
        size = item.get("size_m", [])
        assert len(size) == 3
        # manifest axis convention: [X(length), Y(height), Z(width/depth)]
        assert abs(float(size[0]) - exp_x) < 0.05
        assert abs(float(size[2]) - exp_z) < 0.05

        glb = requests.get(f"{BASE_URL}/park/models/{name}.glb", timeout=30)
        assert glb.status_code == 200
        assert glb.headers.get("content-type", "").lower().startswith(("model/gltf-binary", "application/octet-stream"))


def _project_with_pool(name: str):
    return {
        "name": name,
        "builder_mode": "chalet",
        "base_image": "",
        "scale_m_per_px": 0.2,
        "canvas_w": 1200,
        "canvas_h": 700,
        "elements": [
            {
                "type_key": "tvr_pool_6x3",
                "label": "TEST_iter56_TVR_6x3",
                "categorie": "zwembad",
                "leverancier": "Partner TVR",
                "x": 220,
                "y": 240,
                "w_m": 8.2,
                "h_m": 3.6,
                "height_m": 1.35,
                "rotation": 0,
                "color": "#56a7b1",
                "model_glb": "/park/models/tvr-pool-6x3.glb",
                "locked": False,
                "pool": {
                    "basin_length_m": 6,
                    "basin_width_m": 3,
                    "country": "BE",
                    "region": "vlaanderen",
                    "water_depth_m": 1.4,
                    "sun_platform_depth_m": 0.2,
                    "depth_status": "concept",
                    "safety_status": "not_assessed",
                    "technology_included": True,
                    "technology_specification_status": "to_confirm",
                    "base_price_eur": None,
                    "country_technology_surcharge_eur": None,
                },
            }
        ],
    }


# Project API validation/persistence for strict pool constraints.
def test_project_save_load_preserves_nested_pool_fields_and_null_prices():
    payload = _project_with_pool(f"TEST_iter56_{uuid.uuid4().hex[:8]}")
    create = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=45)
    assert create.status_code in (200, 201), create.text
    created = create.json()
    project_id = created["id"]

    pool = created["elements"][0]["pool"]
    assert pool["country"] == "BE"
    assert pool["region"] == "vlaanderen"
    assert pool["water_depth_m"] == 1.4
    assert pool["sun_platform_depth_m"] == 0.2
    assert pool["technology_included"] is True
    assert pool["base_price_eur"] == 78750  # Owner supplied the 6x3 starting price after iteration 56.
    assert pool["country_technology_surcharge_eur"] is None

    fetched = requests.get(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert fetched.status_code == 200
    doc = fetched.json()
    pool2 = doc["elements"][0]["pool"]
    assert pool2["country"] == "BE"
    assert pool2["region"] == "vlaanderen"
    assert pool2["water_depth_m"] == 1.4
    assert pool2["sun_platform_depth_m"] == 0.2
    assert pool2["base_price_eur"] == 78750
    assert pool2["country_technology_surcharge_eur"] is None

    # Clear sun platform depth back to null and persist.
    update_payload = {**doc}
    update_payload.pop("id", None)
    update_payload.pop("created_at", None)
    update_payload.pop("updated_at", None)
    update_payload["elements"][0]["pool"]["sun_platform_depth_m"] = None
    upd = requests.put(f"{BASE_URL}/api/park-builder/projects/{project_id}", json=update_payload, timeout=45)
    assert upd.status_code == 200, upd.text
    assert upd.json()["elements"][0]["pool"]["sun_platform_depth_m"] is None

    delete = requests.delete(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert delete.status_code == 200


def test_reject_invalid_pool_basin_size_for_selected_tvr_package():
    payload = _project_with_pool(f"TEST_iter56_badbasin_{uuid.uuid4().hex[:6]}")
    payload["elements"][0]["pool"]["basin_length_m"] = 8
    resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=30)
    assert resp.status_code == 422


def test_reject_invalid_fixed_tvr_footprint_dimensions():
    payload = _project_with_pool(f"TEST_iter56_baddim_{uuid.uuid4().hex[:6]}")
    payload["elements"][0]["w_m"] = 8.5
    resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=30)
    assert resp.status_code == 422


def test_reject_invalid_pool_safety_status_or_invented_prices_or_bad_be_region():
    # Invalid safety status
    bad_safety = _project_with_pool(f"TEST_iter56_badsafety_{uuid.uuid4().hex[:6]}")
    bad_safety["elements"][0]["pool"]["safety_status"] = "approved"
    s_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=bad_safety, timeout=30)
    assert s_resp.status_code == 422

    # Invented non-null base price
    bad_price = _project_with_pool(f"TEST_iter56_badprice_{uuid.uuid4().hex[:6]}")
    bad_price["elements"][0]["pool"]["base_price_eur"] = 1000
    p_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=bad_price, timeout=30)
    assert p_resp.status_code == 422

    # Invalid Belgium region
    bad_region = _project_with_pool(f"TEST_iter56_badregion_{uuid.uuid4().hex[:6]}")
    bad_region["elements"][0]["pool"]["region"] = "limburg"
    r_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=bad_region, timeout=30)
    assert r_resp.status_code == 422


def test_crm_quote_registration_records_tvr_context_text():
    email = f"test_iter56_{uuid.uuid4().hex[:8]}@example.com"
    description = (
        "TVR 6x3 Partner TVR; land BE / vlaanderen; waterdiepte 140cm concept; "
        "zonneplatform 20cm concept; inclusief techniek; eventuele techniektoeslag op aanvraag; "
        "veiligheid/toezicht niet beoordeeld"
    )
    payload = {
        "naam": "TEST Iter56 TVR Quote",
        "email": email,
        "telefoon": "0612345678",
        "bedrijf": "TEST_iter56 BV",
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
    assert "TVR 6x3" in (hits[0].get("project_beschrijving") or "")
    assert "veiligheid/toezicht niet beoordeeld" in (hits[0].get("project_beschrijving") or "")
