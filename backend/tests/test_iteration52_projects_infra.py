"""
Iteration 52 - Projects API infra estimate persistence and validation regression tests.
"""
import os
import uuid
import pytest
import requests


def _resolve_base_url() -> str:
    env_url = os.environ.get("REACT_APP_BACKEND_URL", "").strip()
    if env_url:
        return env_url.rstrip("/")
    env_file = "/app/frontend/.env"
    if os.path.exists(env_file):
        with open(env_file, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    return line.split("=", 1)[1].strip().rstrip("/")
    return ""


BASE_URL = _resolve_base_url()

if not BASE_URL:
    pytest.skip("REACT_APP_BACKEND_URL is unavailable", allow_module_level=True)


@pytest.fixture(scope="module")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="module")
def created_project_ids():
    ids = []
    yield ids


@pytest.fixture(scope="module", autouse=True)
def cleanup_projects(api_client, created_project_ids):
    yield
    for project_id in created_project_ids:
        try:
            api_client.delete(f"{BASE_URL}/api/projects/{project_id}", timeout=20)
        except Exception:
            pass


def _new_name(prefix: str) -> str:
    return f"TEST_{prefix}_{uuid.uuid4().hex[:8]}"


def _assert_infra_values(infra: dict, expected: dict):
    for key, value in expected.items():
        assert infra.get(key) == value


def test_base_url_available():
    # Module: test precondition for public endpoint usage
    assert BASE_URL.startswith("http")


def test_create_get_project_with_infra_estimate_persists_all_fields(api_client, created_project_ids):
    # Module: /api/projects create + get persistence with infra_estimate
    payload = {
        "name": _new_name("infra_create"),
        "project_type": "camping",
        "project_flow": "recreatie",
        "address": "Teststraat 1",
        "num_spots": 30,
        "num_large_spots": 5,
        "placed_products": [],
        "zones": [],
        "infra_estimate": {
            "trench_length_m": 100,
            "trench_width_m": 0.6,
            "trench_depth_m": 0.8,
            "earth_rate_eur": 20,
            "water_length_m": 100,
            "water_rate_eur": 30,
            "electric_length_m": 100,
            "electric_rate_eur": 40,
            "sewer_length_m": 100,
            "sewer_rate_eur": 75,
            "contingency_pct": 10,
        },
    }

    create_res = api_client.post(f"{BASE_URL}/api/projects", json=payload, timeout=25)
    assert create_res.status_code == 200
    created = create_res.json()
    created_project_ids.append(created["id"])

    assert created["name"] == payload["name"]
    assert created["num_large_spots"] == 5
    assert "_id" not in created
    assert isinstance(created["infra_estimate"], dict)
    _assert_infra_values(created["infra_estimate"], payload["infra_estimate"])

    get_res = api_client.get(f"{BASE_URL}/api/projects/{created['id']}", timeout=25)
    assert get_res.status_code == 200
    fetched = get_res.json()

    assert fetched["id"] == created["id"]
    assert fetched["num_large_spots"] == 5
    assert "_id" not in fetched
    _assert_infra_values(fetched["infra_estimate"], payload["infra_estimate"])


def test_update_project_with_infra_and_num_large_spots_persists(api_client, created_project_ids):
    # Module: /api/projects put + get persistence for nested infra + num_large_spots
    create_payload = {
        "name": _new_name("infra_update"),
        "project_type": "camping",
        "project_flow": "recreatie",
        "num_spots": 30,
        "num_large_spots": 5,
        "placed_products": [],
        "zones": [],
    }
    create_res = api_client.post(f"{BASE_URL}/api/projects", json=create_payload, timeout=25)
    assert create_res.status_code == 200
    project_id = create_res.json()["id"]
    created_project_ids.append(project_id)

    update_payload = {
        "num_large_spots": 7,
        "infra_estimate": {
            "trench_length_m": 120,
            "trench_width_m": 0.7,
            "trench_depth_m": 0.8,
            "earth_rate_eur": 21,
            "water_length_m": 90,
            "water_rate_eur": 29,
            "electric_length_m": 80,
            "electric_rate_eur": 39,
            "sewer_length_m": 70,
            "sewer_rate_eur": 74,
            "contingency_pct": 9,
        },
    }
    put_res = api_client.put(f"{BASE_URL}/api/projects/{project_id}", json=update_payload, timeout=25)
    assert put_res.status_code == 200
    updated = put_res.json()

    assert updated["num_large_spots"] == 7
    _assert_infra_values(updated["infra_estimate"], update_payload["infra_estimate"])

    get_res = api_client.get(f"{BASE_URL}/api/projects/{project_id}", timeout=25)
    assert get_res.status_code == 200
    fetched = get_res.json()

    assert fetched["num_large_spots"] == 7
    _assert_infra_values(fetched["infra_estimate"], update_payload["infra_estimate"])


def test_legacy_project_without_infra_returns_null_and_is_usable(api_client, created_project_ids):
    # Module: /api/projects backward compatibility when infra_estimate is absent
    payload = {
        "name": _new_name("legacy_no_infra"),
        "project_type": "camping",
        "project_flow": "recreatie",
        "num_spots": 12,
        "num_large_spots": 1,
        "placed_products": [],
        "zones": [],
    }
    create_res = api_client.post(f"{BASE_URL}/api/projects", json=payload, timeout=25)
    assert create_res.status_code == 200
    project_id = create_res.json()["id"]
    created_project_ids.append(project_id)

    get_res = api_client.get(f"{BASE_URL}/api/projects/{project_id}", timeout=25)
    assert get_res.status_code == 200
    fetched = get_res.json()
    assert fetched["id"] == project_id
    assert fetched.get("infra_estimate") is None

    put_res = api_client.put(
        f"{BASE_URL}/api/projects/{project_id}",
        json={"name": f"{payload['name']}_updated"},
        timeout=25,
    )
    assert put_res.status_code == 200
    assert put_res.json()["name"].endswith("_updated")


@pytest.mark.parametrize(
    "bad_infra",
    [
        {"earth_rate_eur": -1},
        {"trench_length_m": -5},
        {"contingency_pct": 101},
        {"trench_width_m": 0},
        {"earth_rate_eur": "NaN"},
        {"unknown_nested_field": 123},
    ],
)
def test_invalid_infra_estimate_is_rejected_422(api_client, bad_infra):
    # Module: /api/projects schema validation for invalid nested infra fields
    payload = {
        "name": _new_name("infra_invalid"),
        "project_type": "camping",
        "project_flow": "recreatie",
        "num_spots": 10,
        "num_large_spots": 2,
        "placed_products": [],
        "zones": [],
        "infra_estimate": {
            "trench_length_m": 50,
            "trench_width_m": 0.6,
            "trench_depth_m": 0.8,
            "contingency_pct": 5,
            **bad_infra,
        },
    }
    res = api_client.post(f"{BASE_URL}/api/projects", json=payload, timeout=25)
    assert res.status_code == 422


def test_quote_and_pdf_do_not_add_infra_budget_and_pdf_badge_is_renamed(api_client, created_project_ids):
    # Module: quote/pdf behavior should exclude infra estimate and keep renamed Parkontwerp badge
    payload = {
        "name": _new_name("infra_pdf"),
        "project_type": "camping",
        "project_flow": "recreatie",
        "num_spots": 30,
        "num_large_spots": 5,
        "placed_products": [],
        "zones": [],
        "infra_estimate": {
            "trench_length_m": 100,
            "trench_width_m": 0.6,
            "trench_depth_m": 0.8,
            "earth_rate_eur": 20,
            "water_length_m": 100,
            "water_rate_eur": 30,
            "electric_length_m": 100,
            "electric_rate_eur": 40,
            "sewer_length_m": 100,
            "sewer_rate_eur": 75,
            "contingency_pct": 10,
        },
    }
    create_res = api_client.post(f"{BASE_URL}/api/projects", json=payload, timeout=25)
    assert create_res.status_code == 200
    project_id = create_res.json()["id"]
    created_project_ids.append(project_id)

    quote_res = api_client.post(f"{BASE_URL}/api/quote/calculate?project_id={project_id}", timeout=25)
    assert quote_res.status_code == 200
    quote = quote_res.json()
    assert quote["capex_total"] == 0
    assert quote["opex_monthly"] == 0
    assert quote["project_total"] == 0

    pdf_res = api_client.post(f"{BASE_URL}/api/quote/pdf?project_id={project_id}", timeout=40)
    assert pdf_res.status_code == 200
    html = pdf_res.json().get("html", "")

    assert "Parkontwerp &amp; Inrichting" in html
    assert "Operational Lease Optie" in html
    assert "Infra-werkraming" not in html
    assert "grondwerk" not in html.lower()
