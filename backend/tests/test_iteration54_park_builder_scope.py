"""Iteration 54: Park Builder API regression for scoped 3D builder changes."""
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


def _project_payload(name: str):
    return {
        "name": name,
        "base_image": "",
        "scale_m_per_px": 0.2,
        "canvas_w": 900,
        "canvas_h": 600,
        "elements": [
            {
                "type_key": "chalet",
                "label": "TEST_chalet",
                "categorie": "gebouw",
                "leverancier": "",
                "x": 120,
                "y": 180,
                "w_m": 8,
                "h_m": 4,
                "height_m": 3.2,
                "rotation": 15,
                "color": "#8B5E3C",
                "model_glb": "/park/models/lodge-terras.glb",
                "finish": "sand",
                "locked": False,
            }
        ],
        "dxf": {
            "bbox": {"minX": 0, "minY": 0, "maxX": 10, "maxY": 5},
            "disp": 100,
            "polylines": [{"layer": "MUREN", "vertices": [[0, 0], [10, 0], [10, 5]]}],
        },
        "dxf_layers": {"MUREN": True, "MEUBILAIR": False},
        "dxf_walls": True,
        "dxf_wall_height": 2.7,
        "terrain_style": "sand",
        "show_base_plan": True,
        "snap_m": 1,
    }


# Park builder palette and static asset surface checks
def test_palette_categories_and_model_assets():
    resp = requests.get(f"{BASE_URL}/api/park-builder/palette", timeout=30)
    assert resp.status_code == 200
    data = resp.json()

    for category in ["gebouwen", "techniek", "leveranciers", "wellness", "landschap"]:
        assert category in data
        assert isinstance(data[category], list)
        assert len(data[category]) > 0

    all_items = data["gebouwen"] + data["techniek"] + data["leveranciers"] + data["wellness"] + data["landschap"]
    author_glbs = {x.get("model_glb") for x in all_items if isinstance(x.get("model_glb"), str) and x.get("model_glb", "").startswith("/park/models/")}
    assert len(author_glbs) >= 17

    manifest = requests.get(f"{BASE_URL}/park/models/manifest.json", timeout=30)
    assert manifest.status_code == 200
    manifest_data = manifest.json()
    assert isinstance(manifest_data, list)
    assert len(manifest_data) == 17


# Park builder project CRUD and persistence checks
def test_project_crud_persists_new_fields_and_coordinates():
    name = f"TEST_iter54_{uuid.uuid4().hex[:8]}"
    payload = _project_payload(name)

    create = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=45)
    assert create.status_code in (200, 201), create.text
    created = create.json()
    project_id = created["id"]

    assert created["name"] == name
    assert created["terrain_style"] == "sand"
    assert created["show_base_plan"] is True
    assert created["snap_m"] == 1
    assert created["elements"][0]["model_glb"] == "/park/models/lodge-terras.glb"
    assert created["elements"][0]["finish"] == "sand"
    assert created["elements"][0]["locked"] is False
    assert "_id" not in created

    fetched = requests.get(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert fetched.status_code == 200
    doc = fetched.json()
    assert doc["elements"][0]["x"] == 120
    assert doc["elements"][0]["y"] == 180
    assert doc["dxf_layers"] == {"MUREN": True, "MEUBILAIR": False}
    assert doc["dxf_wall_height"] == 2.7
    assert "_id" not in doc

    update_payload = _project_payload(name + "_upd")
    update_payload["terrain_style"] = "grass"
    update_payload["show_base_plan"] = False
    update_payload["snap_m"] = 0.5
    update_payload["elements"][0]["locked"] = True
    update_payload["elements"][0]["x"] = 150
    update_payload["elements"][0]["y"] = 210

    updated = requests.put(
        f"{BASE_URL}/api/park-builder/projects/{project_id}",
        json=update_payload,
        timeout=45,
    )
    assert updated.status_code == 200, updated.text
    updated_doc = updated.json()
    assert updated_doc["name"] == name + "_upd"
    assert updated_doc["terrain_style"] == "grass"
    assert updated_doc["show_base_plan"] is False
    assert updated_doc["elements"][0]["locked"] is True
    assert updated_doc["elements"][0]["x"] == 150
    assert updated_doc["elements"][0]["y"] == 210

    listed = requests.get(f"{BASE_URL}/api/park-builder/projects", timeout=30)
    assert listed.status_code == 200
    lst = listed.json()
    matched = [p for p in lst if p.get("id") == project_id]
    assert matched
    assert matched[0]["name"] == name + "_upd"
    assert "elements" not in matched[0]
    assert "_id" not in matched[0]

    deleted = requests.delete(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert deleted.status_code == 200
    assert deleted.json().get("ok") is True

    missing = requests.get(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert missing.status_code == 404


# Legacy compatibility for projects without newer fields
def test_legacy_minimal_payload_still_reads_with_defaults():
    name = f"TEST_legacy_{uuid.uuid4().hex[:8]}"
    create = requests.post(f"{BASE_URL}/api/park-builder/projects", json={"name": name}, timeout=30)
    assert create.status_code in (200, 201), create.text
    created = create.json()
    project_id = created["id"]
    assert created["terrain_style"] in ["grass", "sand"]
    assert isinstance(created["show_base_plan"], bool)
    assert isinstance(created["snap_m"], (int, float))

    fetched = requests.get(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)
    assert fetched.status_code == 200
    data = fetched.json()
    assert data["name"] == name
    assert isinstance(data["elements"], list)
    assert data["scale_m_per_px"] > 0

    requests.delete(f"{BASE_URL}/api/park-builder/projects/{project_id}", timeout=30)


# Validation for positive finite dimensions and scale
def test_validation_rejects_non_positive_sizes_and_scale():
    bad = _project_payload(f"TEST_bad_{uuid.uuid4().hex[:6]}")
    bad["scale_m_per_px"] = -1
    bad["elements"][0]["w_m"] = 0
    resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=bad, timeout=30)
    assert resp.status_code == 422


# BSON 14MiB guard should reject too-large payload before insert
def test_payload_over_14mib_rejected_with_413_on_create():
    huge = _project_payload(f"TEST_huge_{uuid.uuid4().hex[:6]}")
    huge["base_image"] = "data:image/png;base64," + ("A" * (15 * 1024 * 1024))
    resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=huge, timeout=90)
    assert resp.status_code == 413


# Supplier suggestion endpoint remains operational for project flow
def test_supplier_suggestions_available():
    resp = requests.get(
        f"{BASE_URL}/api/park-builder/supplier-suggestions",
        params={"type_key": "chalet", "categorie": "gebouw"},
        timeout=30,
    )
    assert resp.status_code == 200
    suggestions = resp.json().get("suggestions", [])
    names = [s.get("naam", "") for s in suggestions]
    assert any("Kunert" in n for n in names)


# CRM lead flow should still work from park/chalet contexts
def test_crm_lead_creation_still_works_for_builder_context():
    email = f"test_iter54_{uuid.uuid4().hex[:8]}@example.com"
    payload = {
        "naam": "TEST Iter54 Park",
        "email": email,
        "telefoon": "0612345678",
        "bedrijf": "TEST BV",
        "bron": "recreatie",
        "project_beschrijving": "Terreinindeling TEST iter54 met chalet en wellness.",
        "notities": "test-only",
    }
    create = requests.post(f"{BASE_URL}/api/crm/leads", json=payload, timeout=30)
    assert create.status_code in (200, 201), create.text

    listed = requests.get(f"{BASE_URL}/api/crm/leads", timeout=30)
    assert listed.status_code == 200
    found = [l for l in listed.json() if l.get("email") == email]
    assert found
    assert found[0].get("bron") == "recreatie"
