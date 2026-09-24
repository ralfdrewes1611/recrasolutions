"""Iteration 42: Verify Park Builder palette + CRM lead creation with source tag."""
import os
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or \
           open("/app/frontend/.env").read().split("REACT_APP_BACKEND_URL=")[1].split("\n")[0].strip()


class TestParkBuilderPalette:
    def test_palette_shape(self):
        r = requests.get(f"{BASE_URL}/api/park-builder/palette", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert len(d["gebouwen"]) == 7
        assert len(d["techniek"]) == 8
        assert len(d["leveranciers"]) == 7
        keys = [x["key"] for x in d["leveranciers"]]
        assert "custom" in keys, "Eigen product (custom) must exist in leveranciers"


class TestCrmLeadFromChalet:
    def test_create_chalet_lead(self):
        payload = {
            "naam": "TEST_Chalet Klant",
            "email": "test_chalet@example.com",
            "telefoon": "0612345678",
            "bedrijf": "TEST Park",
            "bron": "chalet",
            "project_beschrijving": "Terreinindeling met chalet Test Model en zwembad",
            "notities": "",
        }
        r = requests.post(f"{BASE_URL}/api/crm/leads", json=payload, timeout=15)
        assert r.status_code in (200, 201), r.text
        # POST returns lightweight ack {id, status, lead_score, message}; verify via GET
        rl = requests.get(f"{BASE_URL}/api/crm/leads", timeout=15)
        assert rl.status_code == 200
        leads = rl.json()
        matched = [l for l in leads if l.get("email") == payload["email"]]
        assert matched, "Chalet lead not returned in GET /api/crm/leads"
        assert matched[0].get("bron") == "chalet"
        assert "Terrein" in (matched[0].get("project_beschrijving") or "") or \
               "chalet" in (matched[0].get("project_beschrijving") or "").lower()

    def test_create_recreatie_lead(self):
        payload = {
            "naam": "TEST_Recreatie Klant",
            "email": "test_recreatie@example.com",
            "bron": "recreatie",
            "project_beschrijving": "Terreinindeling recreatie: zwembad, speeltoestel",
        }
        r = requests.post(f"{BASE_URL}/api/crm/leads", json=payload, timeout=15)
        assert r.status_code in (200, 201), r.text
        rl = requests.get(f"{BASE_URL}/api/crm/leads", timeout=15)
        assert rl.status_code == 200
        matched = [l for l in rl.json() if l.get("email") == payload["email"]]
        assert matched and matched[0].get("bron") == "recreatie"
