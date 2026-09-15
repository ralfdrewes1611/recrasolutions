"""
RECRA Connect - Pleisureworld module (MongoDB-backed)
Kennisevents & groepsreizen van Pleisureworld met:
- Beheer (CRUD) van events
- Capaciteit per type (max leveranciers + max camping/resort eigenaren)
- Deelnemerslijst met klikbare profielen (LinkedIn / Community)
"""
import os
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger("pleisureworld")
pleisureworld_router = APIRouter(prefix="/pleisureworld", tags=["Pleisureworld"])

_db = None


def get_db():
    global _db
    if _db is None:
        client = AsyncIOMotorClient(os.environ['MONGO_URL'])
        _db = client[os.environ['DB_NAME']]
    return _db


def _now():
    return datetime.now(timezone.utc).isoformat()


# ─── MODELS ─────────────────────────────────────────────────────

class Location(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = ""
    city: str = ""
    address: str = ""
    maps_query: str = ""


class Participant(BaseModel):
    model_config = ConfigDict(extra="ignore")
    naam: str
    deelnemer_type: str = "eigenaar"  # 'leverancier' | 'eigenaar'
    organisatie: str = ""             # bedrijf / camping / resort
    functie: str = ""
    foto: str = ""
    linkedin_url: str = ""
    community_url: str = ""


class ItineraryStop(BaseModel):
    model_config = ConfigDict(extra="ignore")
    day: str = ""           # bv. "Dag 1 · di 6 okt"
    time: str = ""          # bv. "07:00"
    type: str = "bezoek"    # verzamelen | reis | eten | bezoek | overnachting | vrij
    title: str = ""
    location: str = ""
    maps_query: str = ""
    description: str = ""


class EventBase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    type: str = "kennistafel"          # kennistafel | groepsreis | netwerk
    type_label: str = "Kennistafel"
    title: str
    subtitle: str = ""
    date_label: str = ""
    date_start: str = ""
    date_end: str = ""
    duur: str = ""
    start_point: Optional[str] = None
    location: Location = Field(default_factory=Location)
    description: str = ""
    highlights: List[str] = []
    image: str = ""
    price_label: str = ""
    book_url: str = ""
    info_url: str = ""
    featured: bool = False
    max_leveranciers: int = 10
    max_eigenaren: int = 30
    itinerary: List[ItineraryStop] = []


INTRO = {
    "naam": "Pleisureworld",
    "tagline": "Kennisevents & groepsreizen voor de recreatiesector",
    "beschrijving": (
        "Pleisureworld is het adviesbureau en de community van Richard Otten, met experts "
        "op het gebied van leisure, dag- en verblijfsrecreatie en horeca. Via kennistafels, "
        "inspiratiereizen en netwerkevents breng je jouw park en team naar een hoger niveau."
    ),
    "partner_worden_url": "https://pleisureworld.nl/partner-worden/",
    "website_url": "https://pleisureworld.nl/",
}

TYPES = [
    {"key": "alles", "label": "Alle events"},
    {"key": "kennistafel", "label": "Kennistafels"},
    {"key": "groepsreis", "label": "Groepsreizen"},
    {"key": "netwerk", "label": "Netwerkevents"},
]

IMG_PUYDUFOU = "/pw-puydufou.webp"
IMG_MINIRESORTS = "https://images.unsplash.com/photo-1759150594926-69079830088f?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600"
IMG_NETWERKLUNCH = "/pw-netwerklunch.jpeg"

ITINERARY_PUYDUFOU = [
    {"day": "Dag 1 · di 6 okt", "time": "07:00", "type": "verzamelen", "title": "Verzamelen & ontvangst",
     "location": "Rotterdam Centraal", "maps_query": "Rotterdam Centraal Station",
     "description": "Verzamelpunt bij de hoofdingang, ontvangst met koffie en een korte kennismaking met de groep."},
    {"day": "Dag 1 · di 6 okt", "time": "07:30", "type": "reis", "title": "Vertrek per luxe touringcar",
     "location": "Rotterdam CS → Frankrijk", "maps_query": "",
     "description": "Comfortabele heenreis met onderweg toelichting op het programma."},
    {"day": "Dag 1 · di 6 okt", "time": "12:30", "type": "eten", "title": "Lunchstop onderweg",
     "location": "Noord-Frankrijk", "maps_query": "",
     "description": "Gezamenlijke lunch tijdens een tussenstop om de benen te strekken."},
    {"day": "Dag 1 · di 6 okt", "time": "18:00", "type": "overnachting", "title": "Aankomst & inchecken hotel",
     "location": "Hotel nabij Puy du Fou", "maps_query": "Puy du Fou hotels",
     "description": "Inchecken en even bijkomen voor het diner."},
    {"day": "Dag 1 · di 6 okt", "time": "19:30", "type": "eten", "title": "Welkomstdiner",
     "location": "Hotelrestaurant", "maps_query": "",
     "description": "Gezamenlijk diner en informeel netwerken met de groep."},

    {"day": "Dag 2 · wo 7 okt", "time": "08:00", "type": "eten", "title": "Ontbijt", "location": "Hotel", "maps_query": "",
     "description": "Uitgebreid ontbijt voor een volle dag inspiratie."},
    {"day": "Dag 2 · wo 7 okt", "time": "09:30", "type": "bezoek", "title": "VIP-tour Puy du Fou",
     "location": "Puy du Fou, Les Epesses", "maps_query": "Puy du Fou, Les Epesses, France",
     "description": "Exclusieve tour achter de schermen: storytelling, theming en gastbeleving van wereldklasse."},
    {"day": "Dag 2 · wo 7 okt", "time": "13:00", "type": "eten", "title": "Lunch in het park",
     "location": "Puy du Fou", "maps_query": "",
     "description": "Lunch tussen de shows door."},
    {"day": "Dag 2 · wo 7 okt", "time": "20:00", "type": "bezoek", "title": "Avondshow Cinéscénie",
     "location": "Puy du Fou", "maps_query": "",
     "description": "De legendarische avondvoorstelling, een van de grootste ter wereld."},

    {"day": "Dag 3 · do 8 okt", "time": "08:00", "type": "eten", "title": "Ontbijt & uitchecken", "location": "Hotel", "maps_query": "",
     "description": "Ontbijt en koffers in de bus."},
    {"day": "Dag 3 · do 8 okt", "time": "10:00", "type": "reis", "title": "Transfer naar Salon Atlantica",
     "location": "Richting Nantes", "maps_query": "Nantes, France",
     "description": "Reis naar de internationale vakbeurs."},
    {"day": "Dag 3 · do 8 okt", "time": "13:00", "type": "eten", "title": "Lunch", "location": "Nantes", "maps_query": "",
     "description": "Lunch voor aanvang van de beurs."},
    {"day": "Dag 3 · do 8 okt", "time": "14:00", "type": "bezoek", "title": "Vakbeurs Salon Atlantica",
     "location": "Salon Atlantica", "maps_query": "Salon Atlantica",
     "description": "Nieuwste trends, leveranciers en concepten voor leisure en verblijfsrecreatie."},
    {"day": "Dag 3 · do 8 okt", "time": "19:30", "type": "eten", "title": "Netwerkdiner",
     "location": "Nantes", "maps_query": "",
     "description": "Diner met de groep en ruimte om ideeen uit te wisselen."},

    {"day": "Dag 4 · vr 9 okt", "time": "09:00", "type": "bezoek", "title": "Vervolg beurs & inspiratiebezoeken",
     "location": "Salon Atlantica e.o.", "maps_query": "",
     "description": "Verdiepende gesprekken en best-practice bezoeken in de omgeving."},
    {"day": "Dag 4 · vr 9 okt", "time": "13:00", "type": "eten", "title": "Lunch", "location": "Onderweg", "maps_query": "",
     "description": "Gezamenlijke lunch."},
    {"day": "Dag 4 · vr 9 okt", "time": "15:00", "type": "bezoek", "title": "Bezoek voorbeeldpark",
     "location": "Regio Frankrijk", "maps_query": "",
     "description": "Rondleiding bij een toonaangevend recreatiebedrijf."},
    {"day": "Dag 4 · vr 9 okt", "time": "19:00", "type": "vrij", "title": "Avond ter vrije invulling",
     "location": "Hotel / centrum", "maps_query": "",
     "description": "Tijd voor eigen invulling en informeel netwerken."},

    {"day": "Dag 5 · za 10 okt", "time": "08:00", "type": "eten", "title": "Ontbijt & uitchecken", "location": "Hotel", "maps_query": "",
     "description": "Laatste ontbijt voordat we terugreizen."},
    {"day": "Dag 5 · za 10 okt", "time": "09:00", "type": "reis", "title": "Terugreis naar Nederland",
     "location": "Frankrijk → Rotterdam", "maps_query": "",
     "description": "Terugreis per touringcar."},
    {"day": "Dag 5 · za 10 okt", "time": "13:00", "type": "eten", "title": "Lunchstop onderweg", "location": "Onderweg", "maps_query": "",
     "description": "Laatste gezamenlijke lunch."},
    {"day": "Dag 5 · za 10 okt", "time": "19:00", "type": "verzamelen", "title": "Aankomst",
     "location": "Rotterdam Centraal", "maps_query": "Rotterdam Centraal Station",
     "description": "Einde van een inspirerende reis, tot de volgende keer!"},
]


def _p(naam, deelnemer_type, organisatie, functie, linkedin_url="", community_url=""):
    return {
        "id": str(uuid.uuid4()),
        "naam": naam,
        "deelnemer_type": deelnemer_type,
        "organisatie": organisatie,
        "functie": functie,
        "foto": "",
        "linkedin_url": linkedin_url,
        "community_url": community_url,
        "created_at": _now(),
    }


SEED_EVENTS = [
    {
        "id": "inspiratietour-puy-du-fou-2026",
        "type": "groepsreis", "type_label": "Groepsreis",
        "title": "Inspiratietour Salon Atlantica & VIP tour Puy du Fou",
        "subtitle": "De internationale inspiratiereis van 2026",
        "date_label": "6 t/m 10 oktober 2026", "date_start": "2026-10-06", "date_end": "2026-10-10",
        "duur": "5 dagen", "start_point": "Rotterdam CS",
        "location": {"name": "Puy du Fou & Salon Atlantica", "city": "Frankrijk",
                     "address": "Puy du Fou, Les Epesses, Frankrijk", "maps_query": "Puy du Fou, Les Epesses, France"},
        "description": ("Vijf dagen internationale inspiratie: bezoek de vakbeurs Salon Atlantica en beleef "
                        "een exclusieve VIP-tour door themapark Puy du Fou. Reis samen met collega-ondernemers "
                        "en doe ideeen op die je direct naar je eigen park vertaalt."),
        "highlights": ["VIP-tour door Puy du Fou", "Vakbeurs Salon Atlantica",
                       "Reizen met collega-ondernemers", "Vertrek vanaf Rotterdam CS"],
        "price_label": "Beperkt aantal plekken", "image": IMG_PUYDUFOU,
        "book_url": "https://pleisureworld.nl/product/inspiratietour-salon-atlantica-vip-tour-puy-du-fou-6-t-m-10-oktober-2026/",
        "info_url": "https://pleisureworld.nl/event/6-t-m-10-oktober-2026-inspiratietour-salon-atlantica-vip-tour-puy-du-fou/",
        "featured": True, "max_leveranciers": 8, "max_eigenaren": 20,
        "itinerary": ITINERARY_PUYDUFOU,
        "participants": [
            _p("Richard Otten", "leverancier", "Pleisureworld", "Host & adviseur", "https://www.linkedin.com/in/richardotten/"),
            _p("Sanne de Vries", "eigenaar", "Vakantiepark De Veluwe", "Eigenaar", "https://www.linkedin.com/"),
            _p("Mark Jansen", "eigenaar", "Kustcamping Zeeland", "Directeur", "https://www.linkedin.com/"),
            _p("Libelnet", "leverancier", "Libelnet Maasbree", "PMS & connectiviteit", "https://www.linkedin.com/"),
        ],
    },
    {
        "id": "kennistafel-7-mini-resorts-2026",
        "type": "kennistafel", "type_label": "Kennistafel",
        "title": "Kennistafel #7 editie XL: Opkomst mini-resorts als succesvolle (her)ontwikkeling",
        "subtitle": "Vervanging & renovatie",
        "date_label": "Dinsdag 17 november 2026", "date_start": "2026-11-17", "date_end": "2026-11-17",
        "duur": "Dagdeel", "start_point": None,
        "location": {"name": "Recreatievakbeurs Hardenberg", "city": "Hardenberg",
                     "address": "Evenementenhal Hardenberg, Nederland", "maps_query": "Evenementenhal Hardenberg"},
        "description": ("XL-editie van de kennistafel over de opkomst van mini-resorts als succesvolle "
                        "(her)ontwikkeling. Ontdek hoe vervanging en renovatie van je park kunnen leiden tot "
                        "een hoogwaardiger, toekomstbestendig concept, samen met experts en collega's."),
        "highlights": ["Mini-resorts als (her)ontwikkeling", "Vervanging & renovatie van parken",
                       "Experts en praktijkcases", "Tijdens de Recreatievakbeurs Hardenberg"],
        "price_label": "Ticket via Pleisureworld", "image": IMG_MINIRESORTS,
        "book_url": "https://vakantiehuisvandetoekomst.nl/product/ticket-kennistafel-7-editie-xl-opkomst-mini-resorts-als-succesvolle-herontwikkeling/",
        "info_url": "https://vakantiehuisvandetoekomst.nl/event/kennistafel-opkomst-mini-resorts-als-succesvolle-herontwikkeling/",
        "featured": False, "max_leveranciers": 10, "max_eigenaren": 30,
        "participants": [
            _p("Factor Architecten", "leverancier", "Factor Architecten", "Ontwerp & ontwikkeling", "https://www.linkedin.com/"),
            _p("Peter Bakker", "eigenaar", "Recreatiepark 't Bos", "Eigenaar", "https://www.linkedin.com/"),
        ],
    },
    {
        "id": "nationale-netwerklunch-2026",
        "type": "netwerk", "type_label": "Netwerkevent",
        "title": "De Nationale Netwerklunch 2026",
        "subtitle": "Het netwerkmoment van de leisure-sector",
        "date_label": "Dinsdag 8 december 2026", "date_start": "2026-12-08", "date_end": "2026-12-08",
        "duur": "Lunch", "start_point": None,
        "location": {"name": "Fun Village Rotterdam", "city": "Rotterdam",
                     "address": "Fun Village Rotterdam, Nederland", "maps_query": "Fun Village Rotterdam"},
        "description": ("Sluit het jaar af tijdens de Nationale Netwerklunch bij Fun Village Rotterdam. "
                        "Ontmoet ondernemers, leveranciers en experts uit de hele leisure-, recreatie- en "
                        "horecasector in een informele setting."),
        "highlights": ["Netwerken met de hele sector", "Informele lunchsetting",
                       "Bij Fun Village Rotterdam", "Jaarafsluiting van de community"],
        "price_label": "Ticket via Pleisureworld", "image": IMG_NETWERKLUNCH,
        "book_url": "https://pleisureworld.nl/product/ticket-nationale-netwerklunch-2026/",
        "info_url": "https://pleisureworld.nl/event/8-december-2026-de-nationale-netwerklunch/",
        "featured": False, "max_leveranciers": 15, "max_eigenaren": 50,
        "participants": [
            _p("Booking Experts", "leverancier", "Booking Experts", "PMS partner", "https://www.linkedin.com/"),
            _p("Lisa Vermeer", "eigenaar", "Waddenpark Texel", "Mede-eigenaar", "https://www.linkedin.com/"),
            _p("RedOnline Marketing", "leverancier", "RedOnline", "Marketingpartner", "https://www.linkedin.com/"),
        ],
    },
]


async def _seed_if_empty():
    db = get_db()
    count = await db.pleisureworld_events.count_documents({})
    if count == 0:
        for ev in SEED_EVENTS:
            doc = {**ev, "created_at": _now(), "updated_at": _now()}
            await db.pleisureworld_events.insert_one(doc)
        logger.info(f"Seeded {len(SEED_EVENTS)} Pleisureworld events")


async def _ensure_itinerary():
    """Patch bestaand groepsreis-event met reisprogramma als het nog ontbreekt."""
    db = get_db()
    ev = await db.pleisureworld_events.find_one({"id": "inspiratietour-puy-du-fou-2026"})
    if ev is not None and not ev.get("itinerary"):
        await db.pleisureworld_events.update_one(
            {"id": "inspiratietour-puy-du-fou-2026"},
            {"$set": {"itinerary": ITINERARY_PUYDUFOU}},
        )


def _enrich(ev: dict) -> dict:
    parts = ev.get("participants", []) or []
    lev = [p for p in parts if p.get("deelnemer_type") == "leverancier"]
    eig = [p for p in parts if p.get("deelnemer_type") == "eigenaar"]
    max_lev = ev.get("max_leveranciers", 0)
    max_eig = ev.get("max_eigenaren", 0)
    ev["leveranciers_count"] = len(lev)
    ev["eigenaren_count"] = len(eig)
    ev["plekken_totaal"] = max_lev + max_eig
    ev["bezet_totaal"] = len(lev) + len(eig)
    ev["beschikbaar_leveranciers"] = max(0, max_lev - len(lev))
    ev["beschikbaar_eigenaren"] = max(0, max_eig - len(eig))
    return ev


# ─── PUBLIC ─────────────────────────────────────────────────────

@pleisureworld_router.get("/catalog")
async def get_catalog():
    await _seed_if_empty()
    await _ensure_itinerary()
    db = get_db()
    events = await db.pleisureworld_events.find({}, {"_id": 0}).sort("date_start", 1).to_list(200)
    events = [_enrich(e) for e in events]
    return {"intro": INTRO, "types": TYPES, "events": events}


@pleisureworld_router.post("/events/{event_id}/participants")
async def add_participant(event_id: str, participant: Participant):
    db = get_db()
    ev = await db.pleisureworld_events.find_one({"id": event_id}, {"_id": 0})
    if not ev:
        raise HTTPException(status_code=404, detail="Event niet gevonden")
    ptype = participant.deelnemer_type if participant.deelnemer_type in ("leverancier", "eigenaar") else "eigenaar"
    parts = ev.get("participants", []) or []
    current = len([p for p in parts if p.get("deelnemer_type") == ptype])
    limit = ev.get("max_leveranciers", 0) if ptype == "leverancier" else ev.get("max_eigenaren", 0)
    if current >= limit:
        label = "leveranciers" if ptype == "leverancier" else "camping/resort eigenaren"
        raise HTTPException(status_code=409, detail=f"Vol: het maximum aantal {label} is bereikt")
    new_p = {
        "id": str(uuid.uuid4()),
        **participant.model_dump(),
        "deelnemer_type": ptype,
        "created_at": _now(),
    }
    await db.pleisureworld_events.update_one({"id": event_id}, {"$push": {"participants": new_p}})
    return {"ok": True, "participant": new_p}


# ─── ADMIN / BEHEER ─────────────────────────────────────────────

@pleisureworld_router.post("/events")
async def create_event(event: EventBase):
    db = get_db()
    doc = {
        "id": str(uuid.uuid4()),
        **event.model_dump(),
        "participants": [],
        "created_at": _now(),
        "updated_at": _now(),
    }
    await db.pleisureworld_events.insert_one(doc)
    doc.pop("_id", None)
    return _enrich(doc)


@pleisureworld_router.put("/events/{event_id}")
async def update_event(event_id: str, event: EventBase):
    db = get_db()
    existing = await db.pleisureworld_events.find_one({"id": event_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Event niet gevonden")
    update = {**event.model_dump(), "updated_at": _now()}
    if not update.get("itinerary"):
        update.pop("itinerary", None)  # bewaar bestaand programma bij beheer-edits
    await db.pleisureworld_events.update_one({"id": event_id}, {"$set": update})
    doc = await db.pleisureworld_events.find_one({"id": event_id}, {"_id": 0})
    return _enrich(doc)


@pleisureworld_router.delete("/events/{event_id}")
async def delete_event(event_id: str):
    db = get_db()
    result = await db.pleisureworld_events.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event niet gevonden")
    return {"ok": True}


@pleisureworld_router.delete("/events/{event_id}/participants/{participant_id}")
async def remove_participant(event_id: str, participant_id: str):
    db = get_db()
    result = await db.pleisureworld_events.update_one(
        {"id": event_id}, {"$pull": {"participants": {"id": participant_id}}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Deelnemer niet gevonden")
    return {"ok": True}
