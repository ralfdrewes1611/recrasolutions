"""
RECRA Connect - Park Builder (Fase 1)
2D/3D park-editor: plattegrond/luchtfoto als ondergrond, gebouwen plaatsen,
techniek & leverancierproducten toevoegen. Projecten in MongoDB.
"""
import os
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any, Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ConfigDict, model_validator
from motor.motor_asyncio import AsyncIOMotorClient
from bson import BSON
from builder_product_schema import BuilderCatalogProduct
from builder_catalog import scoped_palette
from pool_catalog import PoolConfiguration, POOL_COUNTRIES, TVR_POOLS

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
    {"key": "camperplaats", "label": "Kampeerplaats met caravan", "categorie": "gebouw", "w_m": 8, "h_m": 5, "height_m": 2.6, "color": "#a3a380"},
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

# Local authored concept models. Supplier matches do not imply a supplier-accurate BIM asset.
MODEL_MAP = {
    "chalet": "lodge-terras", "sanitair": "sanitair-unit", "horeca": "receptie", "receptie": "receptie",
    "techniek_ruimte": "sanitair-unit", "camperplaats": "camperplaats", "hottub": "wellness-hottub",
    "speeltoestel": "speeltoestel", "boom": "loofboom", "camera": "camera", "wifi_ap": "lichtmast",
    "sensor_temp": "servicezuil", "sensor_energie": "servicezuil", "sensor_water": "servicezuil",
    "laadpaal": "servicezuil", "slagboom": "slagboom", "lichtmast": "lichtmast", "sfeerlicht": "lichtmast", "afvalpunt": "servicezuil",
}
for _item in BUILDING_TYPES + TECHNIEK_TYPES + LEVERANCIER_TYPES:
    if _item["key"] in MODEL_MAP:
        _item["model_glb"] = f'/park/models/{MODEL_MAP[_item["key"]]}.glb'
BUILDING_TYPES.extend([
    {"key": "lodge_kap", "label": "Lodge met zadeldak", "categorie": "gebouw", "w_m": 9, "h_m": 7, "height_m": 4.5, "color": "#aa9578", "model_glb": "/park/models/chalet-kap.glb"},
    {"key": "glamping", "label": "Glamping safaritent", "categorie": "gebouw", "w_m": 6.5, "h_m": 7.4, "height_m": 4, "color": "#b6b099", "model_glb": "/park/models/glamping-tent.glb"},
])
WELLNESS_TYPES = [
    {"key": "hottub", "label": "Hottub met vlonder", "categorie": "wellness", "w_m": 3, "h_m": 3, "height_m": 1.2, "color": "#71989a", "model_glb": "/park/models/wellness-hottub.glb"},
    {"key": "sauna", "label": "Barrel sauna", "categorie": "wellness", "w_m": 3.7, "h_m": 4.2, "height_m": 3.8, "color": "#aa9578", "model_glb": "/park/models/barrel-sauna.glb"},
    {"key": "zwembad", "label": "Zwembad", "categorie": "wellness", "w_m": 12, "h_m": 6, "height_m": .15, "color": "#629f9d"},
    {"key": "picknicktafel", "label": "Picknicktafel", "categorie": "meubilair", "w_m": 2, "h_m": 1.8, "height_m": .92, "color": "#a69478", "model_glb": "/park/models/picknicktafel.glb"},
]
LANDSCAPE_TYPES = [
    {"key": "weg", "label": "Parkweg · asfalt", "categorie": "terrein", "w_m": 5, "h_m": 20, "height_m": .07, "color": "#7f8380"},
    {"key": "pad", "label": "Wandelpad · halfverhard", "categorie": "terrein", "w_m": 2, "h_m": 12, "height_m": .045, "color": "#c2bba5"},
    {"key": "terras", "label": "Terras · bestrating", "categorie": "terrein", "w_m": 6, "h_m": 4, "height_m": .06, "color": "#c3c2b6"},
    {"key": "vijver", "label": "Natuurlijke vijver", "categorie": "terrein", "w_m": 12, "h_m": 8, "height_m": .025, "color": "#6eaaa5"},
    {"key": "grasveld", "label": "Grasveld", "categorie": "terrein", "w_m": 10, "h_m": 8, "height_m": .015, "color": "#8b9e75"},
    {"key": "boom", "label": "Loofboom", "categorie": "groen", "w_m": 4, "h_m": 4, "height_m": 5.4, "color": "#779663", "model_glb": "/park/models/loofboom.glb"},
    {"key": "den", "label": "Den", "categorie": "groen", "w_m": 3.5, "h_m": 3.5, "height_m": 6.3, "color": "#5c7952", "model_glb": "/park/models/den.glb"},
    {"key": "haag", "label": "Groene haag", "categorie": "groen", "w_m": 4, "h_m": 1.2, "height_m": 1.5, "color": "#6c8759", "model_glb": "/park/models/haag.glb"},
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
    model_config = ConfigDict(extra="ignore", allow_inf_nan=False)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type_key: str
    label: str = ""
    categorie: str = "gebouw"
    leverancier: str = ""
    x: float = 100          # px op canvas
    y: float = 100
    w_m: float = Field(default=4, gt=0, le=1000)
    h_m: float = Field(default=4, gt=0, le=1000)
    height_m: float = Field(default=3, gt=0, le=1000)
    rotation: float = 0
    color: str = "#8B5E3C"
    model_glb: str = ""
    render_url: str = ""
    finish: Literal["natural", "sand", "dark"] = "natural"
    locked: bool = False
    catalog_id: str = ""
    catalog_version: int = 1
    asset_origin: str = "concept"
    dimension_status: str = "indicative"
    source_urls: List[str] = Field(default_factory=list)
    spec_note: str = ""
    role: str = "object"
    pitch_kind: str = ""
    pitch_tier: Literal["basic", "private", "luxury"] = "basic"
    sanitary_capacity: Literal[0, 1, 2, 4] = 0
    linked_pitch_ids: List[str] = Field(default_factory=list, max_length=4)
    fec_product_id: str = ""
    pricing_status: str = "indicative"
    pool: Optional[PoolConfiguration] = None
    pool_parent_id: str = ""
    anchor_home_id: str = ""

    @model_validator(mode="after")
    def validate_tvr_pool(self):
        preset = next((p for p in TVR_POOLS if p["key"] == self.type_key), None)
        if preset:
            if self.pool is None:
                self.pool = PoolConfiguration(**preset["pool"])
            self.pricing_status = "starting_price"
            if (self.pool.basin_length_m, self.pool.basin_width_m) != (preset["pool"]["basin_length_m"], preset["pool"]["basin_width_m"]):
                raise ValueError("Bassinmaat past niet bij het gekozen TVR-pakket.")
            dimensions = preset if self.pool.technology_placement == "integrated" else {"w_m": self.pool.basin_length_m + .6, "h_m": self.pool.basin_width_m + .6, "height_m": .865}
            if any(abs(getattr(self, key) - dimensions[key]) > .001 for key in ["w_m", "h_m", "height_m"]):
                raise ValueError("De plaatsingsmaten van dit TVR-pakket zijn vast; kies een andere pakketmaat.")
        if self.type_key == "tvr_pool_technology":
            if not self.pool_parent_id or self.role != "pool_technology" or self.pool is not None:
                raise ValueError("Een techniekunit moet bij één TVR-zwembadpakket horen.")
            if any(abs(getattr(self, key) - value) > .001 for key, value in {"w_m": 1.6, "h_m": 1.4, "height_m": 1.35}.items()):
                raise ValueError("De conceptmaten van de TVR-techniekunit zijn vast.")
        elif self.pool_parent_id or self.anchor_home_id:
            raise ValueError("Alleen een TVR-techniekunit kan een zwembad of gebouw koppelen.")
        return self


class Project(BaseModel):
    model_config = ConfigDict(extra="ignore", allow_inf_nan=False)
    name: str = "Nieuw park"
    base_image: str = ""            # data-url of URL van plattegrond/luchtfoto
    scale_m_per_px: float = Field(default=0.1, gt=0, le=1000)
    canvas_w: int = Field(default=1200, ge=1, le=16000)
    canvas_h: int = Field(default=700, ge=1, le=16000)
    elements: List[Element] = Field(default_factory=list, max_length=2000)
    dxf: Optional[Dict[str, Any]] = None          # {bbox:{minX,minY,maxX,maxY}, disp, polylines:[{layer,rgb,vertices}]}
    dxf_layers: Dict[str, bool] = {}
    dxf_walls: bool = True
    dxf_wall_height: float = 2.6
    terrain_style: Literal["grass", "sand", "indoor"] = "grass"
    show_base_plan: bool = True
    snap_m: float = Field(default=0.5, ge=0, le=10)
    builder_mode: Literal["camping", "chalet", "fec"] = "camping"
    catalog_schema_version: int = 2
    custom_products: List[BuilderCatalogProduct] = Field(default_factory=list, max_length=100)
    fec_context: Optional[Dict[str, Any]] = None
    ceiling_height_m: float = Field(default=5, gt=0, le=30)

    @model_validator(mode="after")
    def validate_sanitary_links(self):
        elements = {e.id: e for e in self.elements}
        if len(elements) != len(self.elements):
            raise ValueError("Object-ID's moeten uniek zijn.")
        used = set()
        pool_units = {}
        for unit in self.elements:
            if not unit.pool_parent_id:
                continue
            pool = elements.get(unit.pool_parent_id)
            if not pool or not pool.pool or pool.type_key not in {p["key"] for p in TVR_POOLS}:
                raise ValueError("Techniekunit verwijst naar een niet-bestaand TVR-bad.")
            if unit.pool_parent_id in pool_units or pool.pool.technology_placement == "integrated":
                raise ValueError("Een los zwembadpakket heeft precies één techniekunit.")
            pool_units[unit.pool_parent_id] = unit.id
            if unit.anchor_home_id:
                home = elements.get(unit.anchor_home_id)
                if not home or home.categorie != "gebouw" or home.pool or home.pool_parent_id:
                    raise ValueError("Techniek kan alleen aan een bestaand gebouw worden gekoppeld.")
                if pool.pool.technology_placement not in ["beside_home", "inside_home"]:
                    raise ValueError("Kies techniek naast of in het gebouw voor een gebouwkoppeling.")
        for pool in self.elements:
            if pool.pool and pool.pool.technology_placement != "integrated" and pool.id not in pool_units:
                raise ValueError("Een los zwembadpakket mist zijn inbegrepen techniekunit.")
        for unit in self.elements:
            if unit.linked_pitch_ids and unit.role != "sanitary":
                raise ValueError("Alleen privé-sanitairunits kunnen standplaatsen koppelen.")
            if len(unit.linked_pitch_ids) > unit.sanitary_capacity:
                raise ValueError("Meer standplaatsen gekoppeld dan privéruimtes beschikbaar.")
            if len(set(unit.linked_pitch_ids)) != len(unit.linked_pitch_ids):
                raise ValueError("Een plaats kan niet tweemaal aan dezelfde unit gekoppeld zijn.")
            for pitch_id in unit.linked_pitch_ids:
                if pitch_id not in elements or elements[pitch_id].role != "pitch":
                    raise ValueError("Sanitair mag alleen aan bestaande standplaatsen gekoppeld zijn.")
                if pitch_id in used:
                    raise ValueError("Een standplaats kan maar aan één privé-sanitairunit gekoppeld zijn.")
                used.add(pitch_id)
        return self


class StoredProject(Project):
    id: str
    created_at: str
    updated_at: str
    legacy_project: bool = False


class ProjectSummary(BaseModel):
    id: str
    name: str
    created_at: str
    updated_at: str
    builder_mode: Optional[Literal["camping", "chalet", "fec"]] = None
    legacy_project: bool = False


def check_document_size(document):
    if len(BSON.encode(document)) > 14 * 1024 * 1024:
        raise HTTPException(413, "Dit plan is te groot om op te slaan. Verminder de DXF-geometrie of afbeeldingsgrootte.")


@park_router.get("/palette")
async def get_palette(mode: Optional[Literal["camping", "chalet", "fec"]] = None):
    base = {"gebouwen": BUILDING_TYPES, "techniek": TECHNIEK_TYPES, "leveranciers": LEVERANCIER_TYPES, "wellness": WELLNESS_TYPES, "landschap": LANDSCAPE_TYPES}
    palette = scoped_palette(mode, base) if mode else base
    return {category: [{"catalog_id": f'recra:{p["key"]}', "catalog_version": 1, "asset_origin": "concept", "dimension_status": "indicative", "source_urls": [], "spec_note": "Conceptmodel; maatvoering, vrije ruimte en gebruiksrechten met leverancier afstemmen.", **p} for p in items] for category, items in palette.items()}


@park_router.post("/validate-product", response_model=BuilderCatalogProduct)
async def validate_product(product: BuilderCatalogProduct):
    return product


@park_router.get("/pool-country-profiles")
async def pool_country_profiles():
    return POOL_COUNTRIES


@park_router.get("/supplier-suggestions")
async def supplier_suggestions(type_key: str = "", categorie: str = ""):
    """Regel-gebaseerde leverancier-suggesties voor een product."""
    hits = [_P(None, "Partner TVR")] if type_key.startswith("tvr_pool_") else SUPPLIER_MATCH_TYPE.get(type_key)
    if not hits:
        hits = SUPPLIER_MATCH_CAT.get(categorie, [])
    return {"suggestions": hits}


@park_router.get("/projects", response_model=List[ProjectSummary])
async def list_projects(mode: Optional[Literal["camping", "chalet", "fec"]] = None):
    db = get_db()
    query = {} if not mode else {"builder_mode": mode} if mode == "fec" else {"$or": [{"builder_mode": mode}, {"builder_mode": {"$exists": False}}]}
    docs = await db.park_projects.find(query, {"_id": 0, "id": 1, "name": 1, "created_at": 1, "updated_at": 1, "builder_mode": 1}).sort("updated_at", -1).to_list(100)
    for doc in docs:
        doc["legacy_project"] = "builder_mode" not in doc
    return docs


@park_router.get("/projects/{project_id}", response_model=StoredProject)
async def get_project(project_id: str):
    db = get_db()
    doc = await db.park_projects.find_one({"id": project_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Project niet gevonden")
    doc["legacy_project"] = "builder_mode" not in doc
    return doc


@park_router.post("/projects", response_model=StoredProject)
async def create_project(project: Project):
    db = get_db()
    doc = {"id": str(uuid.uuid4()), **project.model_dump(), "created_at": _now(), "updated_at": _now()}
    check_document_size(doc)
    await db.park_projects.insert_one(doc)
    doc.pop("_id", None)
    return doc


@park_router.put("/projects/{project_id}", response_model=StoredProject)
async def update_project(project_id: str, project: Project):
    db = get_db()
    existing = await db.park_projects.find_one({"id": project_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Project niet gevonden")
    if existing.get("builder_mode") and existing["builder_mode"] != project.builder_mode:
        raise HTTPException(409, "Dit project hoort bij een andere builder. Maak een nieuwe kopie.")
    update = {**project.model_dump(), "updated_at": _now()}
    check_document_size({**existing, **update})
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
