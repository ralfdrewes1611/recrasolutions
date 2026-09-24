"""Iteration 43: Park Builder extensions - Madino GLB products, lighting, supplier-suggestions."""
import os
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or \
    open("/app/frontend/.env").read().split("REACT_APP_BACKEND_URL=")[1].split("\n")[0].strip()


# --- Palette --------------------------------------------------------------
class TestPalette:
    def test_palette_has_lichtmast_sfeerlicht(self):
        r = requests.get(f"{BASE_URL}/api/park-builder/palette", timeout=15)
        assert r.status_code == 200
        d = r.json()
        techniek_keys = [t["key"] for t in d["techniek"]]
        techniek_labels = [t["label"] for t in d["techniek"]]
        assert "lichtmast" in techniek_keys
        assert "sfeerlicht" in techniek_keys
        assert "LED lichtmast" in techniek_labels
        assert "Sfeerverlichting" in techniek_labels

    def test_palette_has_4_madino_items_with_glb(self):
        r = requests.get(f"{BASE_URL}/api/park-builder/palette", timeout=15)
        d = r.json()
        madino = [x for x in d["leveranciers"] if x.get("leverancier") == "Madino"]
        assert len(madino) == 4, f"Expected 4 Madino items, got {len(madino)}"
        for m in madino:
            assert m.get("model_glb", "").startswith("/madino/") and m["model_glb"].endswith(".glb")
        labels = [m["label"] for m in madino]
        assert "Madino Daybed" in labels

    def test_madino_glb_files_reachable(self):
        r = requests.get(f"{BASE_URL}/api/park-builder/palette", timeout=15)
        for m in [x for x in r.json()["leveranciers"] if x.get("model_glb")]:
            # frontend serves /madino/*.glb via public folder (host root)
            url = f"{BASE_URL}{m['model_glb']}"
            head = requests.head(url, timeout=20, allow_redirects=True)
            assert head.status_code == 200, f"GLB not reachable: {url} -> {head.status_code}"


# --- Supplier suggestions -------------------------------------------------
class TestSupplierSuggestions:
    def test_custom_custom_includes_madino(self):
        r = requests.get(
            f"{BASE_URL}/api/park-builder/supplier-suggestions",
            params={"type_key": "custom", "categorie": "custom"}, timeout=15
        )
        assert r.status_code == 200
        names = [s["naam"] for s in r.json()["suggestions"]]
        assert "Madino" in names

    def test_lichtmast_techniek_signify_inlite(self):
        r = requests.get(
            f"{BASE_URL}/api/park-builder/supplier-suggestions",
            params={"type_key": "lichtmast", "categorie": "techniek"}, timeout=15
        )
        assert r.status_code == 200
        names = [s["naam"] for s in r.json()["suggestions"]]
        assert "Signify" in names and "In-Lite" in names

    def test_chalet_type_returns_chalet_suppliers(self):
        r = requests.get(
            f"{BASE_URL}/api/park-builder/supplier-suggestions",
            params={"type_key": "chalet"}, timeout=15
        )
        assert r.status_code == 200
        names = [s["naam"] for s in r.json()["suggestions"]]
        for expected in ["Kunert", "Arcabo", "BBS", "Campsolutions"]:
            assert any(expected.lower() in n.lower() for n in names), \
                f"Expected supplier '{expected}' in {names}"


# --- Regression: CRM lead from chalet flow --------------------------------
class TestChaletCrmLead:
    def test_create_chalet_lead(self):
        payload = {
            "naam": "TEST_it43 Chalet",
            "email": "test_it43_chalet@example.com",
            "bron": "chalet",
            "project_beschrijving": "Terreinindeling met Madino Lounge Set + LED lichtmast",
        }
        r = requests.post(f"{BASE_URL}/api/crm/leads", json=payload, timeout=15)
        assert r.status_code in (200, 201), r.text
        rl = requests.get(f"{BASE_URL}/api/crm/leads", timeout=15)
        matched = [l for l in rl.json() if l.get("email") == payload["email"]]
        assert matched and matched[0].get("bron") == "chalet"
