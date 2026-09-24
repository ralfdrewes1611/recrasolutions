"""Iteration 45: Park Builder DXF-in-3D, layers, calibrate, extra Madino GLBs."""
import os
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://lease-simulator.preview.emergentagent.com").rstrip("/")

MADINO_KEYS = [
    "madino_lounge", "madino_dining", "madino_daybed", "madino_pergola",
    "madino_pergola_antraciet", "madino_sofa", "madino_dining4", "madino_parasol",
]

MADINO_GLBS = [
    "/madino/boavista-lounge.glb",
    "/madino/colma-dining-6p.glb",
    "/madino/mexico-daybed.glb",
    "/madino/move-pergola-sand.glb",
    "/madino/advance-pergola.glb",
    "/madino/boavista-sofa-grey.glb",
    "/madino/stripe-dublin-4p.glb",
    "/madino/premium-parasol.glb",
]


# Palette: 8 Madino leveranciers with model_glb
def test_palette_has_8_madino_with_glb():
    r = requests.get(f"{BASE_URL}/api/park-builder/palette", timeout=15)
    assert r.status_code == 200
    data = r.json()
    lev = data.get("leveranciers", [])
    madino = [x for x in lev if x.get("key", "").startswith("madino_")]
    assert len(madino) == 8, f"Expected 8 madino items, got {len(madino)}: {[m.get('key') for m in madino]}"
    keys = {m["key"] for m in madino}
    for k in MADINO_KEYS:
        assert k in keys, f"Missing madino key: {k}"
    for m in madino:
        assert m.get("model_glb"), f"Missing model_glb on {m.get('key')}"
        assert m["model_glb"].startswith("/madino/")


# GLB static files served via frontend /madino
def test_glb_files_served_200():
    # GLBs are served from frontend/public/madino via REACT_APP_BACKEND_URL host
    for path in MADINO_GLBS:
        r = requests.head(f"{BASE_URL}{path}", timeout=30, allow_redirects=True)
        if r.status_code == 405:  # HEAD not allowed, fallback GET
            r = requests.get(f"{BASE_URL}{path}", timeout=60, stream=True)
        assert r.status_code == 200, f"{path} -> {r.status_code}"


# Project persistence with dxf fields
def test_project_persists_dxf_fields():
    payload = {
        "name": "TEST_dxf_project",
        "dxf": {
            "polylines": [{"layer": "MUREN", "vertices": [[0, 0], [10, 0], [10, 5]]}],
            "bbox": {"minX": 0, "minY": 0, "maxX": 10, "maxY": 5},
            "width_m": 10, "height_m": 5,
        },
        "dxf_layers": {"MUREN": True, "MEUBILAIR": False},
        "dxf_walls": True,
        "dxf_wall_height": 2.4,
    }
    r = requests.post(f"{BASE_URL}/api/park-builder/projects", json=payload, timeout=15)
    assert r.status_code in (200, 201), r.text
    created = r.json()
    pid = created.get("id")
    assert pid

    g = requests.get(f"{BASE_URL}/api/park-builder/projects/{pid}", timeout=15)
    assert g.status_code == 200
    data = g.json()
    assert data.get("dxf") is not None
    assert data["dxf"]["width_m"] == 10
    assert data.get("dxf_layers") == {"MUREN": True, "MEUBILAIR": False}
    assert data.get("dxf_walls") is True
    assert data.get("dxf_wall_height") == 2.4

    # cleanup
    requests.delete(f"{BASE_URL}/api/park-builder/projects/{pid}", timeout=10)
