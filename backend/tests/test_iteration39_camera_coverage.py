"""Iteration 39 — Camera coverage advice AI endpoint (CCTV design feature).

Tests POST /api/ai/camera-coverage-advice:
- 200 happy path with 1 camera → score/samenvatting/gaten/aanbevelingen
- 400 when cameras list is empty
- 200 night mode variant
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or "https://lease-simulator.preview.emergentagent.com"
ENDPOINT = f"{BASE_URL}/api/ai/camera-coverage-advice"


@pytest.fixture(scope="module")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


class TestCameraCoverageAdvice:
    """POST /api/ai/camera-coverage-advice"""

    def test_empty_cameras_returns_400(self, api_client):
        payload = {
            "terrain_width_m": 120,
            "terrain_height_m": 80,
            "coverage_pct": 0,
            "covered_m2": 0,
            "night_mode": False,
            "cameras": [],
            "zones": [],
        }
        r = api_client.post(ENDPOINT, json=payload, timeout=30)
        assert r.status_code == 400, f"expected 400 empty cameras, got {r.status_code} body={r.text[:300]}"
        data = r.json()
        assert "detail" in data
        assert "camera" in data["detail"].lower()

    def test_single_camera_returns_advice(self, api_client):
        payload = {
            "terrain_width_m": 120,
            "terrain_height_m": 80,
            "coverage_pct": 18,
            "covered_m2": 1728,
            "night_mode": False,
            "cameras": [
                {"name": "UniFi G5 Pro", "x_m": 60, "y_m": 40,
                 "richting_graden": 90, "fov_graden": 90, "bereik_m": 40}
            ],
            "zones": [{"type": "entree"}],
        }
        r = api_client.post(ENDPOINT, json=payload, timeout=120)
        assert r.status_code == 200, f"got {r.status_code} body={r.text[:400]}"
        data = r.json()
        assert set(data.keys()) >= {"score", "samenvatting", "gaten", "aanbevelingen"}
        assert data["score"] in {"goed", "voldoende", "onvoldoende"}
        assert isinstance(data["samenvatting"], str) and len(data["samenvatting"]) > 5
        assert isinstance(data["gaten"], list)
        assert isinstance(data["aanbevelingen"], list)
        # Onvoldoende dekking (1 camera 18%) verwacht: minimaal 1 gap of aanbeveling
        assert len(data["gaten"]) + len(data["aanbevelingen"]) >= 1

    def test_night_mode_ir_advice(self, api_client):
        payload = {
            "terrain_width_m": 100,
            "terrain_height_m": 70,
            "coverage_pct": 12,
            "covered_m2": 840,
            "night_mode": True,
            "cameras": [
                {"name": "UniFi G5 Bullet", "x_m": 50, "y_m": 35,
                 "richting_graden": 0, "fov_graden": 85, "bereik_m": 9}
            ],
            "zones": [],
        }
        r = api_client.post(ENDPOINT, json=payload, timeout=120)
        assert r.status_code == 200, f"got {r.status_code} body={r.text[:400]}"
        data = r.json()
        assert "score" in data and "samenvatting" in data
        assert data["score"] in {"goed", "voldoende", "onvoldoende"}
