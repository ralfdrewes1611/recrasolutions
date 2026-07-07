"""Iteration 35 backend tests: multi-photo-scan endpoint + campings floorplan_image field."""
import base64
import io
import os
import pytest
import requests
from PIL import Image

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')


def _make_jpeg_base64(color=(200, 100, 50), size=(200, 200)) -> str:
    img = Image.new('RGB', size, color)
    buf = io.BytesIO()
    img.save(buf, format='JPEG', quality=70)
    return base64.b64encode(buf.getvalue()).decode('ascii')


# ─── Multi-Photo AI Scan Endpoint ──────────────────────────────
class TestMultiPhotoScan:
    def test_multi_photo_scan_success(self):
        """POST /api/ai/multi-photo-scan with 2 base64 jpegs returns valid analysis."""
        img1 = _make_jpeg_base64(color=(180, 90, 40))
        img2 = _make_jpeg_base64(color=(120, 160, 60), size=(180, 220))
        payload = {
            "images_base64": [img1, img2],
            "context": "Kleine test camping in Gelderland, sanitair en receptie foto's",
            "flow_type": "camping"
        }
        r = requests.post(f"{BASE_URL}/api/ai/multi-photo-scan", json=payload, timeout=180)
        assert r.status_code == 200, f"Status={r.status_code}, body={r.text[:400]}"
        data = r.json()
        # Structure checks
        assert "overall_condition" in data
        assert data["overall_condition"] in ("uitstekend", "goed", "matig", "slecht")
        assert isinstance(data.get("observations"), list)
        assert isinstance(data.get("recommendations"), list)
        assert isinstance(data.get("recra_modules"), list)
        assert data.get("photos_analyzed") == 2
        assert isinstance(data.get("summary"), str) and len(data["summary"]) > 0

    def test_multi_photo_scan_too_few(self):
        img1 = _make_jpeg_base64()
        r = requests.post(f"{BASE_URL}/api/ai/multi-photo-scan",
                          json={"images_base64": [img1], "context": "", "flow_type": "camping"},
                          timeout=30)
        assert r.status_code == 400

    def test_multi_photo_scan_too_many(self):
        imgs = [_make_jpeg_base64() for _ in range(9)]
        r = requests.post(f"{BASE_URL}/api/ai/multi-photo-scan",
                          json={"images_base64": imgs, "context": "", "flow_type": "camping"},
                          timeout=30)
        assert r.status_code == 400


# ─── Campings for Sale: floorplan_image field ─────────────────
class TestCampingsFloorplan:
    def test_list_returns_all_campings(self):
        r = requests.get(f"{BASE_URL}/api/campings-for-sale/list", timeout=15)
        assert r.status_code == 200
        data = r.json()
        # Could be list or dict wrapper
        items = data.get("campings") if isinstance(data, dict) else data
        assert isinstance(items, list)
        assert len(items) >= 10, f"Expected >=10 campings, got {len(items)}"

    def test_all_campings_have_floorplan_image(self):
        r = requests.get(f"{BASE_URL}/api/campings-for-sale/list", timeout=15)
        assert r.status_code == 200
        data = r.json()
        items = data.get("campings") if isinstance(data, dict) else data
        for c in items:
            cid = c.get("id")
            # Fetch detail
            r2 = requests.get(f"{BASE_URL}/api/campings-for-sale/{cid}", timeout=15)
            assert r2.status_code == 200, f"Detail failed for {cid}"
            d = r2.json()
            assert "floorplan_image" in d, f"Missing floorplan_image on {cid}"
            fp = d["floorplan_image"]
            assert isinstance(fp, str) and fp.startswith("https://"), f"Bad floorplan url for {cid}: {fp}"
            assert "emergentagent.com" in fp, f"URL not on emergentagent.com for {cid}: {fp}"

    def test_acsi_groene_heuvels_detail(self):
        r = requests.get(f"{BASE_URL}/api/campings-for-sale/acsi-groene-heuvels", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "floorplan_image" in d
        assert d["floorplan_image"].startswith("https://static.prod-images.emergentagent.com")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
