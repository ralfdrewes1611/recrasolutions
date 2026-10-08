"""Iteration 57: TVR detached technology placement API validation and persistence."""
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


def _pool_id() -> str:
    return f"pool_{uuid.uuid4().hex[:10]}"


def _unit_id() -> str:
    return f"unit_{uuid.uuid4().hex[:10]}"


# Detached TVR payload fixtures for pool-unit-link validation and persistence checks.
def _detached_payload(name: str, placement: str = "inside_home", with_home: bool = True):
    pool_id = _pool_id()
    home_id = f"home_{uuid.uuid4().hex[:10]}"
    unit_anchor = home_id if with_home and placement in {"inside_home", "beside_home"} else ""

    elements = [
        {
            "id": pool_id,
            "type_key": "tvr_pool_6x3",
            "label": "TEST_iter57_pool_6x3",
            "categorie": "zwembad",
            "leverancier": "Partner TVR",
            "x": 150,
            "y": 160,
            "w_m": 6.6,
            "h_m": 3.6,
            "height_m": 0.865,
            "rotation": 15,
            "color": "#56a7b1",
            "model_glb": "/park/models/tvr-basin-6x3.glb",
            "locked": False,
            "pool": {
                "basin_length_m": 6,
                "basin_width_m": 3,
                "country": "NL",
                "region": "",
                "water_depth_m": 1.5,
                "sun_platform_depth_m": None,
                "depth_status": "concept",
                "safety_status": "not_assessed",
                "technology_included": True,
                "technology_specification_status": "to_confirm",
                "technology_placement": placement,
                "base_price_eur": None,
                "country_technology_surcharge_eur": None,
            },
        },
        {
            "id": _unit_id(),
            "type_key": "tvr_pool_technology",
            "label": "TEST_iter57_tvr_unit",
            "categorie": "techniek",
            "role": "pool_technology",
            "leverancier": "Partner TVR",
            "pool_parent_id": pool_id,
            "anchor_home_id": unit_anchor,
            "x": 210,
            "y": 210,
            "w_m": 1.6,
            "h_m": 1.4,
            "height_m": 1.35,
            "rotation": 15,
            "color": "#377f8e",
            "model_glb": "/park/models/tvr-technology.glb",
            "locked": False,
        },
    ]

    if with_home:
        elements.append(
            {
                "id": home_id,
                "type_key": "chalet",
                "label": "TEST_iter57_home",
                "categorie": "gebouw",
                "leverancier": "",
                "x": 240,
                "y": 240,
                "w_m": 8,
                "h_m": 4,
                "height_m": 3.2,
                "rotation": 15,
                "color": "#8B5E3C",
                "model_glb": "/park/models/lodge-terras.glb",
                "locked": False,
            }
        )

    return {
        "name": name,
        "builder_mode": "chalet",
        "base_image": "",
        "scale_m_per_px": 0.2,
        "canvas_w": 1200,
        "canvas_h": 700,
        "elements": elements,
    }


def _create_project(payload):
    return requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=45)


def test_detached_assets_manifest_and_glbs_available_for_all_sizes_and_technology():
    manifest_resp = requests.get(f"{BASE_URL}/park/models/manifest.json", timeout=30)
    assert manifest_resp.status_code == 200
    manifest = manifest_resp.json()
    by_name = {m.get("name"): m for m in manifest}

    for name, exp_x, exp_z in [
        ("tvr-basin-4x2", 4.6, 2.6),
        ("tvr-basin-6x3", 6.6, 3.6),
        ("tvr-basin-8x4", 8.6, 4.6),
    ]:
        assert name in by_name
        size = by_name[name].get("size_m", [])
        assert len(size) == 3
        assert abs(float(size[0]) - exp_x) < 0.05
        assert abs(float(size[2]) - exp_z) < 0.05
        glb = requests.get(f"{BASE_URL}/park/models/{name}.glb", timeout=30)
        assert glb.status_code == 200

    assert "tvr-technology" in by_name
    tech_size = by_name["tvr-technology"].get("size_m", [])
    assert len(tech_size) == 3
    assert abs(float(tech_size[0]) - 1.6) < 0.05
    assert abs(float(tech_size[2]) - 1.4) < 0.05
    tech_glb = requests.get(f"{BASE_URL}/park/models/tvr-technology.glb", timeout=30)
    assert tech_glb.status_code == 200


def test_detached_pool_with_single_unit_and_anchor_persists_and_reloads():
    payload = _detached_payload(f"TEST_iter57_valid_{uuid.uuid4().hex[:8]}", placement="inside_home", with_home=True)
    create = _create_project(payload)
    assert create.status_code in (200, 201), create.text
    created = create.json()

    pool = next(e for e in created["elements"] if e.get("pool"))
    unit = next(e for e in created["elements"] if e.get("type_key") == "tvr_pool_technology")
    home = next(e for e in created["elements"] if e.get("categorie") == "gebouw" and not e.get("pool"))

    assert pool["pool"]["technology_placement"] == "inside_home"
    assert pool["w_m"] == 6.6
    assert pool["h_m"] == 3.6
    assert pool["height_m"] == 0.865
    assert unit["pool_parent_id"] == pool["id"]
    assert unit["anchor_home_id"] == home["id"]
    assert unit["w_m"] == 1.6 and unit["h_m"] == 1.4 and unit["height_m"] == 1.35

    project_id = created["id"]
    fetched = requests.get(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert fetched.status_code == 200
    fetched_data = fetched.json()
    fetched_pool = next(e for e in fetched_data["elements"] if e.get("pool"))
    fetched_unit = next(e for e in fetched_data["elements"] if e.get("type_key") == "tvr_pool_technology")
    assert fetched_pool["pool"]["technology_placement"] == "inside_home"
    assert fetched_unit["pool_parent_id"] == fetched_pool["id"]

    deleted = requests.delete(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert deleted.status_code == 200


def test_reject_orphan_technology_unit_parent_not_found():
    payload = _detached_payload(f"TEST_iter57_orphan_{uuid.uuid4().hex[:8]}", placement="poolside", with_home=False)
    payload["elements"][1]["pool_parent_id"] = "missing_pool_id"
    resp = _create_project(payload)
    assert resp.status_code == 422


def test_reject_two_units_for_one_pool():
    payload = _detached_payload(f"TEST_iter57_twounits_{uuid.uuid4().hex[:8]}", placement="poolside", with_home=False)
    second = copy.deepcopy(payload["elements"][1])
    second["id"] = _unit_id()
    second["x"] = second["x"] + 10
    payload["elements"].append(second)
    resp = _create_project(payload)
    assert resp.status_code == 422


def test_reject_detached_pool_without_unit():
    payload = _detached_payload(f"TEST_iter57_missingunit_{uuid.uuid4().hex[:8]}", placement="beside_home", with_home=True)
    payload["elements"] = [e for e in payload["elements"] if e.get("type_key") != "tvr_pool_technology"]
    resp = _create_project(payload)
    assert resp.status_code == 422


def test_reject_technology_unit_with_wrong_fixed_dimensions():
    payload = _detached_payload(f"TEST_iter57_baddims_{uuid.uuid4().hex[:8]}", placement="poolside", with_home=False)
    payload["elements"][1]["w_m"] = 1.8
    resp = _create_project(payload)
    assert resp.status_code == 422


def test_reject_anchor_home_id_when_anchor_is_not_building():
    payload = _detached_payload(f"TEST_iter57_badanchor_{uuid.uuid4().hex[:8]}", placement="inside_home", with_home=True)
    pool = payload["elements"][0]
    unit = payload["elements"][1]
    unit["anchor_home_id"] = pool["id"]
    resp = _create_project(payload)
    assert resp.status_code == 422


def test_reject_anchor_on_poolside_mode():
    payload = _detached_payload(f"TEST_iter57_anchorpoolside_{uuid.uuid4().hex[:8]}", placement="poolside", with_home=True)
    home = next(e for e in payload["elements"] if e.get("categorie") == "gebouw")
    payload["elements"][1]["anchor_home_id"] = home["id"]
    resp = _create_project(payload)
    assert resp.status_code == 422


def test_legacy_combined_pool_without_new_fields_remains_integrated_and_unmutated_on_load():
    payload = {
        "name": f"TEST_iter57_legacy_{uuid.uuid4().hex[:8]}",
        "builder_mode": "chalet",
        "base_image": "",
        "scale_m_per_px": 0.2,
        "canvas_w": 1200,
        "canvas_h": 700,
        "elements": [
            {
                "id": _pool_id(),
                "type_key": "tvr_pool_6x3",
                "label": "TEST_iter57_legacy_pool",
                "categorie": "zwembad",
                "leverancier": "Partner TVR",
                "x": 100,
                "y": 100,
                "w_m": 8.2,
                "h_m": 3.6,
                "height_m": 1.35,
                "rotation": 30,
                "model_glb": "/park/models/tvr-pool-6x3.glb",
                "pool": {
                    "basin_length_m": 6,
                    "basin_width_m": 3,
                    "country": "NL",
                    "region": "",
                    "water_depth_m": 1.5,
                    "sun_platform_depth_m": None,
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

    create = _create_project(payload)
    assert create.status_code in (200, 201), create.text
    created = create.json()
    pool = created["elements"][0]
    assert pool["pool"]["technology_placement"] == "integrated"
    assert pool["w_m"] == 8.2 and pool["h_m"] == 3.6 and pool["height_m"] == 1.35
    assert pool["model_glb"] == "/park/models/tvr-pool-6x3.glb"
    assert not any(e.get("pool_parent_id") for e in created["elements"])

    deleted = requests.delete(f"{BASE_URL}/api/park-builder/projects/{created['id']}", timeout=30)
    assert deleted.status_code == 200
