"""Iteration 55: scoped Park Builder + FEC incomplete-economics regression tests."""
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


def _create_project(mode: str, name: str, elements=None):
    payload = {
        "name": name,
        "builder_mode": mode,
        "scale_m_per_px": 0.1,
        "canvas_w": 900,
        "canvas_h": 600,
        "elements": elements or [],
    }
    resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=40)
    assert resp.status_code in (200, 201), resp.text
    return resp.json()


# Builder palette scope and generated model asset availability
def test_palette_mode_scope_and_glb_urls_are_valid():
    expected = {
        "camping": {
            "keys": ["plaatsen", "sanitair", "landschap", "techniek", "voorzieningen"],
            "must_have": [
                "camping_basic", "camping_private", "camping_luxury",
                "camper_basic", "camper_private", "camper_luxury",
                "sanitary_single", "sanitary_duo", "sanitary_quad", "sanitary_common", "sanitary_luxe",
            ],
        },
        "chalet": {
            "keys": ["verblijven", "buiteninrichting", "wellness", "landschap", "techniek"],
            "must_have": ["pod_compact", "pod_family", "madino_lounge", "ticra_sauna", "ticra_shower"],
        },
        "fec": {
            "keys": ["interactief", "socialgaming", "karting", "horeca"],
            "must_have": [
                "fec-f1-simulator", "fec-time-floor", "fec-time-laser",
                "fec-kart-s", "fec-kart-m", "fec-kart-xl",
            ],
        },
    }

    for mode, cfg in expected.items():
        resp = requests.get(f"{BASE_URL}/api/park-builder/palette", params={"mode": mode}, timeout=45)
        assert resp.status_code == 200, f"{mode}: {resp.text}"
        data = resp.json()

        assert sorted(data.keys()) == sorted(cfg["keys"])

        flat = [item for values in data.values() for item in values]
        keys = {item.get("key") for item in flat}
        for k in cfg["must_have"]:
            assert k in keys, f"{mode} missing key {k}"

        # Every palette item with model_glb should resolve over public URL and expose generated GLB.
        glbs = [item.get("model_glb") for item in flat if isinstance(item.get("model_glb"), str) and item.get("model_glb")]
        assert glbs, f"{mode} should expose GLB models"
        for glb in glbs:
            glb_resp = requests.get(f"{BASE_URL}{glb}", timeout=45)
            assert glb_resp.status_code == 200, f"{mode} GLB missing: {glb}"
            assert len(glb_resp.content) > 64, f"{mode} GLB too small/invalid: {glb}"


# Builder project mode isolation and persisted custom-product metadata
def test_project_mode_isolation_persistence_and_conflict_409():
    uid = uuid.uuid4().hex[:8]
    custom = {
        "key": f"custom-{uid}",
        "catalog_id": f"supplier:{uid}",
        "catalog_version": 2,
        "label": "TEST Pod Plus",
        "categorie": "custom",
        "leverancier": "TEST Supplier",
        "w_m": 4.2,
        "h_m": 6.1,
        "height_m": 3.3,
        "model_glb": "/park/models/pod-compact.glb",
        "render_url": "https://example.com/test-render.webp",
        "asset_origin": "supplier_unverified",
        "dimension_status": "indicative",
        "source_urls": ["https://example.com/specs"],
        "spec_note": "TEST metadata",
        "pricing_status": "on_request",
    }
    camping_name = f"TEST_iter55_camping_{uid}"

    create_payload = {
        "name": camping_name,
        "builder_mode": "camping",
        "scale_m_per_px": 0.1,
        "canvas_w": 900,
        "canvas_h": 600,
        "elements": [],
        "custom_products": [custom],
        "fec_context": {"occupancy": {"laag_doordeweeks": 20}, "links": ["https://example.com/context"]},
    }
    created_resp = requests.post(f"{BASE_URL}/api/park-builder/projects", json=create_payload, timeout=45)
    assert created_resp.status_code in (200, 201), created_resp.text
    created = created_resp.json()
    pid = created["id"]

    get_resp = requests.get(f"{BASE_URL}/api/park-builder/projects/{pid}", timeout=30)
    assert get_resp.status_code == 200
    doc = get_resp.json()
    assert doc["builder_mode"] == "camping"
    assert doc["custom_products"][0]["catalog_version"] == 2
    assert doc["custom_products"][0]["render_url"] == "https://example.com/test-render.webp"
    assert doc["custom_products"][0]["source_urls"] == ["https://example.com/specs"]
    assert doc["fec_context"]["occupancy"]["laag_doordeweeks"] == 20
    assert "_id" not in doc

    list_camping = requests.get(f"{BASE_URL}/api/park-builder/projects", params={"mode": "camping"}, timeout=30)
    assert list_camping.status_code == 200
    assert any(p.get("id") == pid for p in list_camping.json())

    list_fec = requests.get(f"{BASE_URL}/api/park-builder/projects", params={"mode": "fec"}, timeout=30)
    assert list_fec.status_code == 200
    assert not any(p.get("id") == pid for p in list_fec.json())

    conflict_payload = {
        "name": camping_name,
        "builder_mode": "fec",
        "scale_m_per_px": 0.1,
        "canvas_w": 900,
        "canvas_h": 600,
        "elements": [],
    }
    conflict = requests.put(f"{BASE_URL}/api/park-builder/projects/{pid}", json=conflict_payload, timeout=45)
    assert conflict.status_code == 409

    requests.delete(f"{BASE_URL}/api/park-builder/projects/{pid}", timeout=30)


# Sanitary link validation edge-cases must return 422
def test_sanitary_link_validation_for_invalid_duplicate_and_dangling_cases():
    base_pitch_1 = {
        "id": "pitch-1",
        "type_key": "camping_private",
        "label": "Pitch 1",
        "categorie": "plaats",
        "role": "pitch",
        "pitch_tier": "private",
        "x": 100,
        "y": 100,
        "w_m": 10,
        "h_m": 10,
        "height_m": 3,
    }
    base_pitch_2 = {**base_pitch_1, "id": "pitch-2", "label": "Pitch 2", "x": 220}

    # Duplicate same linked pitch inside one unit
    bad_duplicate = [
        base_pitch_1,
        {
            "id": "san-1",
            "type_key": "sanitary_duo",
            "label": "San Duo",
            "categorie": "sanitair",
            "role": "sanitary",
            "sanitary_capacity": 2,
            "linked_pitch_ids": ["pitch-1", "pitch-1"],
            "x": 130,
            "y": 100,
            "w_m": 4,
            "h_m": 3,
            "height_m": 3,
        },
    ]
    dup_resp = requests.post(
        f"{BASE_URL}/api/park-builder/projects",
        json={"name": f"TEST_iter55_dup_{uuid.uuid4().hex[:6]}", "builder_mode": "camping", "elements": bad_duplicate},
        timeout=40,
    )
    assert dup_resp.status_code == 422

    # Capacity exceeded
    bad_capacity = [
        base_pitch_1,
        base_pitch_2,
        {
            "id": "san-2",
            "type_key": "sanitary_single",
            "label": "San Single",
            "categorie": "sanitair",
            "role": "sanitary",
            "sanitary_capacity": 1,
            "linked_pitch_ids": ["pitch-1", "pitch-2"],
            "x": 150,
            "y": 100,
            "w_m": 3,
            "h_m": 2.5,
            "height_m": 3,
        },
    ]
    cap_resp = requests.post(
        f"{BASE_URL}/api/park-builder/projects",
        json={"name": f"TEST_iter55_cap_{uuid.uuid4().hex[:6]}", "builder_mode": "camping", "elements": bad_capacity},
        timeout=40,
    )
    assert cap_resp.status_code == 422

    # Dangling pitch link
    bad_dangling = [
        base_pitch_1,
        {
            "id": "san-3",
            "type_key": "sanitary_duo",
            "label": "San Dangling",
            "categorie": "sanitair",
            "role": "sanitary",
            "sanitary_capacity": 2,
            "linked_pitch_ids": ["pitch-1", "missing-pitch"],
            "x": 150,
            "y": 100,
            "w_m": 4,
            "h_m": 3,
            "height_m": 3,
        },
    ]
    dangling_resp = requests.post(
        f"{BASE_URL}/api/park-builder/projects",
        json={"name": f"TEST_iter55_dang_{uuid.uuid4().hex[:6]}", "builder_mode": "camping", "elements": bad_dangling},
        timeout=40,
    )
    assert dangling_resp.status_code == 422


# Validate-product URL and dimensions checks
def test_validate_product_accepts_valid_local_and_rejects_invalid_links_or_dimensions():
    good_local = {
        "key": f"custom-{uuid.uuid4().hex[:6]}",
        "catalog_id": "supplier:test",
        "catalog_version": 1,
        "label": "TEST local pod",
        "leverancier": "TEST",
        "w_m": 3,
        "h_m": 4,
        "height_m": 2.5,
        "model_glb": "/park/models/pod-compact.glb",
        "render_url": "https://example.com/render.webp",
    }
    ok = requests.post(f"{BASE_URL}/api/park-builder/validate-product", json=good_local, timeout=30)
    assert ok.status_code == 200, ok.text
    assert ok.json()["model_glb"] == "/park/models/pod-compact.glb"

    bad_url = {**good_local, "key": f"custom-{uuid.uuid4().hex[:6]}", "model_glb": "http://localhost/evil.glb"}
    bad_url_resp = requests.post(f"{BASE_URL}/api/park-builder/validate-product", json=bad_url, timeout=30)
    assert bad_url_resp.status_code == 422

    bad_dim = {**good_local, "key": f"custom-{uuid.uuid4().hex[:6]}", "w_m": 0}
    bad_dim_resp = requests.post(f"{BASE_URL}/api/park-builder/validate-product", json=bad_dim, timeout=30)
    assert bad_dim_resp.status_code == 422


# FEC incomplete economics for unknown/unpriced products must not fake ROI/lease completeness
def test_fec_incomplete_financials_for_unpriced_custom_products_and_pdf():
    payload = {
        "products": [{"product_id": "fec-0", "quantity": 1}],
        "unpriced_custom_products": ["F1"],
        "operating_hours": 10,
        "operating_days": 30,
        "project": {"total_area_m2": 500, "ceiling_height_m": 5, "zones": []},
    }
    calc = requests.post(f"{BASE_URL}/api/fec/calculate-revenue", json=payload, timeout=45)
    assert calc.status_code == 200, calc.text
    data = calc.json()
    assert data.get("financials_complete") is False
    assert "F1" in data.get("unpriced_products", [])
    assert data.get("payback_months") == 999
    assert isinstance(data.get("total_lease_monthly"), (int, float))
    assert data.get("total_lease_monthly") >= 0

    pdf = requests.post(f"{BASE_URL}/api/fec/pdf", json=payload, timeout=60)
    assert pdf.status_code == 200, pdf.text
    html = pdf.json().get("html", "")
    assert "onvolledig" in html.lower()
    assert "F1" in html
