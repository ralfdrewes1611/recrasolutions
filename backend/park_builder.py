"""
RECRA Connect - Park Builder (Fase 1)
2D/3D park-editor: plattegrond/luchtfoto als ondergrond, gebouwen plaatsen,
techniek & leverancierproducten toevoegen. Projecten in MongoDB.
"""
import os
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger("park_builder")
park_router = APIRouter(prefix="/park-builder", tags=["Park Builder"])

_db = None


def get_db():
    global _db
    if _db is None:
        client = AsyncIOMotorClient(os.environ['MONGO_URL'])
        _db = client[os.environ['DB_NAME']]
    return _db


def _now():
    return datetime.now(timezone.utc).isoformat()


# ─── Palet: plaatsbare elementen ────────────────────────────────
BUILDING_TYPES = [
    {"key": "chalet", "label": "Chalet", "categorie": "gebouw", "w_m": 8, "h_m": 4, "height_m": 3.2, "color": "#8B5E3C"},
    {"key": "sanitair", "label": "Sanitair unit", "categorie": "gebouw", "w_m": 6, "h_m": 3, "height_m": 3.0, "color": "#0891b2"},
    {"key": "horeca", "label": "Horeca / bar", "categorie": "gebouw", "w_m": 12, "h_m": 8, "height_m": 4.0, "color": "#b45309"},
    {"key": "receptie", "label": "Receptie", "categorie": "gebouw", "w_m": 8, "h_m": 6, "height_m": 3.5, "color": "#334155"},
    {"key": "zwembad", "label": "Zwembad", "categorie": "gebouw", "w_m": 12, "h_m": 6, "height_m": 0.4, "color": "#38bdf8"},
    {"key": "techniek_ruimte", "label": "Technische ruimte", "categorie": "gebouw", "w_m": 4, "h_m": 3, "height_m": 2.8, "color": "#64748b"},
    {"key": "camperplaats", "label": "Camperplaats", "categorie": "gebouw", "w_m": 8, "h_m": 5, "height_m": 0.1, "color": "#a3a380"},
]

TECHNIEK_TYPES = [
    {"key": "camera", "label": "Camera", "categorie": "techniek", "w_m": 0.6, "h_m": 0.6, "height_m": 3.5, "color": "#ef4444", "leverancier": "UniFi"},
    {"key": "sensor_temp", "label": "Temp-sensor", "categorie": "techniek", "w_m": 0.4, "h_m": 0.4, "height_m": 1.2, "color": "#f59e0b", "leverancier": "Kilo IoT"},
    {"key": "sensor_energie", "label": "Energiemeter", "categorie": "techniek", "w_m": 0.5, "h_m": 0.5, "height_m": 1.2, "color": "#22c55e", "leverancier": "Kilo IoT"},
    {"key": "sensor_water", "label": "Watermeter", "categorie": "techniek", "w_m": 0.5, "h_m": 0.5, "height_m": 1.0, "color": "#3b82f6", "leverancier": "Kilo IoT"},
    {"key": "wifi_ap", "label": "WiFi access point", "categorie": "techniek", "w_m": 0.4, "h_m": 0.4, "height_m": 3.0, "color": "#8b5cf6", "leverancier": "UniFi"},
    {"key": "laadpaal", "label": "Laadpaal", "categorie": "techniek", "w_m": 0.6, "h_m": 0.4, "height_m": 1.3, "color": "#10b981", "leverancier": "Alfen"},
    {"key": "slagboom", "label": "Slagboom", "categorie": "techniek", "w_m": 4, "h_m": 0.4, "height_m": 1.0, "color": "#eab308", "leverancier": "Nedap"},
    {"key": "lichtmast", "label": "LED lichtmast", "categorie": "techniek", "w_m": 0.3, "h_m": 0.3, "height_m": 4.5, "color": "#fbbf24", "leverancier": ""},
    {"key": "sfeerlicht", "label": "Sfeerverlichting", "categorie": "techniek", "w_m": 0.3, "h_m": 0.3, "height_m": 0.6, "color": "#f59e0b", "leverancier": ""},
    {"key": "afvalpunt", "label": "Afvalpunt", "categorie": "techniek", "w_m": 2, "h_m": 1.5, "height_m": 1.2, "color": "#78716c", "leverancier": "Bammens"},
]

LEVERANCIER_TYPES = [
    {"key": "madino_lounge", "label": "Madino Lounge Set", "categorie": "meubilair", "w_m": 3, "h_m": 3, "height_m": 0.8, "color": "#475569", "leverancier": "Madino", "model_glb": "/madino/boavista-lounge.glb"},
    {"key": "madino_dining", "label": "Madino Dining Set", "categorie": "meubilair", "w_m": 2.5, "h_m": 1.2, "height_m": 0.9, "color": "#6b7280", "leverancier": "Madino", "model_glb": "/madino/colma-dining-6p.glb"},
    {"key": "madino_daybed", "label": "Madino Daybed", "categorie": "meubilair", "w_m": 2.4, "h_m": 2.4, "height_m": 1.0, "color": "#64748b", "leverancier": "Madino", "model_glb": "/madino/mexico-daybed.glb"},
    {"key": "madino_pergola", "label": "Madino Pergola", "categorie": "meubilair", "w_m": 4, "h_m": 3, "height_m": 2.5, "color": "#94a3b8", "leverancier": "Madino", "model_glb": "/madino/move-pergola-sand.glb"},
    {"key": "madino_pergola_antraciet", "label": "Madino Advance Pergola", "categorie": "meubilair", "w_m": 4, "h_m": 3, "height_m": 2.6, "color": "#64748b", "leverancier": "Madino", "model_glb": "/madino/advance-pergola.glb"},
    {"key": "madino_sofa", "label": "Madino Boavista Sofa", "categorie": "meubilair", "w_m": 3, "h_m": 1.6, "height_m": 0.8, "color": "#475569", "leverancier": "Madino", "model_glb": "/madino/boavista-sofa-grey.glb"},
    {"key": "madino_dining4", "label": "Madino Dublin Dining 4p", "categorie": "meubilair", "w_m": 2, "h_m": 1.1, "height_m": 0.9, "color": "#6b7280", "leverancier": "Madino", "model_glb": "/madino/stripe-dublin-4p.glb"},
    {"key": "madino_parasol", "label": "Madino Parasol Ø300", "categorie": "meubilair", "w_m": 3, "h_m": 3, "height_m": 2.6, "color": "#a1a1aa", "leverancier": "Madino", "model_glb": "/madino/premium-parasol.glb"},
    {"key": "hottub", "label": "Hottub (Ticra)", "categorie": "meubilair", "w_m": 2.2, "h_m": 2.2, "height_m": 0.9, "color": "#0d9488", "leverancier": "Ticra Outdoor"},
    {"key": "speeltoestel", "label": "Speeltoestel", "categorie": "meubilair", "w_m": 4, "h_m": 4, "height_m": 3, "color": "#f97316", "leverancier": ""},
    {"key": "boom", "label": "Boom / groen", "categorie": "groen", "w_m": 2, "h_m": 2, "height_m": 4, "color": "#16a34a"},
    {"key": "custom", "label": "Eigen product", "categorie": "custom", "w_m": 3, "h_m": 3, "height_m": 2, "color": "#9ca3af", "leverancier": "Leverancier gezocht"},
]


# ─── Leverancier-matching (regel-gebaseerd) ─────────────────────
_P = lambda pid, naam: {"partner_id": pid, "naam": naam}
SUPPLIER_MATCH_TYPE = {
    "chalet": [_P("kunert-group", "Kunert Group"), _P("arcabo", "Arcabo"), _P("bbs-systeembouw", "BBS Systeembouw"), _P("campsolutions", "Campsolutions")],
    "sanitair": [_P(None, "RECRA Sanitair"), _P("bbs-systeembouw", "BBS Systeembouw")],
    "horeca": [_P("eijsink", "Eijsink")],
    "receptie": [_P("bbs-systeembouw", "BBS Systeembouw"), _P("kunert-group", "Kunert Group")],
    "zwembad": [_P(None, "Aquavia"), _P("ticra-outdoor", "Ticra Outdoor")],
    "camera": [_P(None, "UniFi"), _P(None, "Nedap")],
    "wifi_ap": [_P(None, "UniFi")],
    "sensor_temp": [_P(None, "Kilo IoT")],
    "sensor_energie": [_P(None, "Kilo IoT")],
    "sensor_water": [_P(None, "Kilo IoT")],
    "laadpaal": [_P(None, "Alfen"), _P(None, "EVBox")],
    "slagboom": [_P(None, "Nedap"), _P(None, "BFT")],
    "lichtmast": [_P(None, "Signify"), _P(None, "In-Lite")],
    "sfeerlicht": [_P(None, "In-Lite"), _P(None, "Signify")],
    "afvalpunt": [_P(None, "Bammens")],
    "madino_lounge": [_P("madino", "Madino")],
    "madino_dining": [_P("madino", "Madino")],
    "madino_daybed": [_P("madino", "Madino")],
    "madino_pergola": [_P("madino", "Madino")],
    "hottub": [_P("ticra-outdoor", "Ticra Outdoor")],
    "speeltoestel": [_P(None, "Yalp"), _P(None, "Kompan")],
    "boom": [_P(None, "Boomkwekerij Ebben")],
}
SUPPLIER_MATCH_CAT = {
    "gebouw": [_P("kunert-group", "Kunert Group"), _P("arcabo", "Arcabo"), _P("bbs-systeembouw", "BBS Systeembouw")],
    "meubilair": [_P("madino", "Madino"), _P("ticra-outdoor", "Ticra Outdoor")],
    "techniek": [_P(None, "UniFi"), _P(None, "Kilo IoT")],
    "groen": [_P(None, "Boomkwekerij Ebben")],
    "custom": [_P("madino", "Madino"), _P("ticra-outdoor", "Ticra Outdoor"), _P("kunert-group", "Kunert Group")],
}


# ─── Models ─────────────────────────────────────────────────────
class Element(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type_key: str
    label: str = ""
    categorie: str = "gebouw"
    leverancier: str = ""
    x: float = 100          # px op canvas
    y: float = 100
    w_m: float = 4          # afmeting in meters
    h_m: float = 4
    height_m: float = 3
    rotation: float = 0
    color: str = "#8B5E3C"
    model_glb: str = ""


class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = "Nieuw park"
    base_image: str = ""            # data-url of URL van plattegrond/luchtfoto
    scale_m_per_px: float = 0.1     # meters per pixel
    canvas_w: int = 1200
    canvas_h: int = 700
    elements: List[Element] = []
    dxf: Optional[Dict[str, Any]] = None          # {bbox:{minX,minY,maxX,maxY}, disp, polylines:[{layer,rgb,vertices}]}
    dxf_layers: Dict[str, bool] = {}
    dxf_walls: bool = True
    dxf_wall_height: float = 2.6


@park_router.get("/palette")
async def get_palette():
    return {"gebouwen": BUILDING_TYPES, "techniek": TECHNIEK_TYPES, "leveranciers": LEVERANCIER_TYPES}


@park_router.get("/supplier-suggestions")
async def supplier_suggestions(type_key: str = "", categorie: str = ""):
    """Regel-gebaseerde leverancier-suggesties voor een product."""
    hits = SUPPLIER_MATCH_TYPE.get(type_key)
    if not hits:
        hits = SUPPLIER_MATCH_CAT.get(categorie, [])
    return {"suggestions": hits}


@park_router.get("/projects")
async def list_projects():
    db = get_db()
    docs = await db.park_projects.find({}, {"_id": 0, "elements": 0}).sort("updated_at", -1).to_list(100)
    return docs


@park_router.get("/projects/{project_id}")
async def get_project(project_id: str):
    db = get_db()
    doc = await db.park_projects.find_one({"id": project_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project niet gevonden")
    return doc


@park_router.post("/projects")
async def create_project(project: Project):
    db = get_db()
    doc = {"id": str(uuid.uuid4()), **project.model_dump(), "created_at": _now(), "updated_at": _now()}
    await db.park_projects.insert_one(doc)
    doc.pop("_id", None)
    return doc


@park_router.put("/projects/{project_id}")
async def update_project(project_id: str, project: Project):
    db = get_db()
    existing = await db.park_projects.find_one({"id": project_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Project niet gevonden")
    update = {**project.model_dump(), "updated_at": _now()}
    await db.park_projects.update_one({"id": project_id}, {"$set": update})
    doc = await db.park_projects.find_one({"id": project_id}, {"_id": 0})
    return doc


@park_router.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    db = get_db()
    res = await db.park_projects.delete_one({"id": project_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project niet gevonden")
    return {"ok": True}
