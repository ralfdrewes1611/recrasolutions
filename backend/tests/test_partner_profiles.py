"""Tests for partner profiles bugfix - verify 6 new partners seeded and detail endpoints work."""
import os
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://lease-simulator.preview.emergentagent.com").rstrip("/")

NEW_IDS = ["tvr", "qiox", "interact_kiosk", "e_rs", "shuffly", "xwall"]
EXPECTED_EXISTING = {"madino", "ticra-outdoor"}


def test_profiles_list_contains_all_15():
    r = requests.get(f"{BASE_URL}/api/partners/profiles", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    ids = {p.get("id") for p in data if isinstance(p, dict)}
    assert len(data) == 15, f"Expected 15 profiles, got {len(data)}"
    for pid in NEW_IDS:
        assert pid in ids, f"Missing new partner id: {pid}"
    for pid in EXPECTED_EXISTING:
        assert pid in ids, f"Missing existing partner id: {pid}"


@pytest.mark.parametrize("pid", NEW_IDS)
def test_profile_detail_valid(pid):
    r = requests.get(f"{BASE_URL}/api/partners/profiles/{pid}", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert "error" not in data, f"Unexpected error field for {pid}: {data}"
    assert data.get("name"), f"Missing name for {pid}"
    assert isinstance(data.get("top_producten"), list), f"top_producten not list for {pid}"
    assert len(data["top_producten"]) > 0, f"Empty top_producten for {pid}"


def _prices(detail):
    return [p.get("prijs") for p in detail.get("top_producten", [])]


def test_tvr_prices():
    d = requests.get(f"{BASE_URL}/api/partners/profiles/tvr", timeout=15).json()
    prices = _prices(d)
    for expected in (65750, 78750, 92000):
        assert expected in prices, f"TVR missing price {expected}; got {prices}"


def test_qiox_prices():
    d = requests.get(f"{BASE_URL}/api/partners/profiles/qiox", timeout=15).json()
    prices = _prices(d)
    for expected in (2236, 2346, 4379):
        assert expected in prices, f"QIOX missing price {expected}; got {prices}"


def test_ers_price():
    d = requests.get(f"{BASE_URL}/api/partners/profiles/e_rs", timeout=15).json()
    prices = _prices(d)
    assert 4950 in prices, f"e-RS missing price 4950; got {prices}"


def test_interact_kiosk_null_prices():
    d = requests.get(f"{BASE_URL}/api/partners/profiles/interact_kiosk", timeout=15).json()
    prices = _prices(d)
    # At least one product should have null price (prijs op aanvraag)
    assert any(p is None for p in prices), f"Interact Kiosk expected null prices; got {prices}"
