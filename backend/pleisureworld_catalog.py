"""
RECRA Connect - Pleisureworld module (statische catalogus)
Kennisevents & groepsreizen van Pleisureworld (community van Richard Otten).
Boekbaar via externe Pleisureworld-pagina's + interesse-lead in RECRA CRM.
Geen AI/LLM nodig: puur data-driven.
"""
from fastapi import APIRouter

pleisureworld_router = APIRouter(prefix="/pleisureworld", tags=["Pleisureworld"])

IMG_PUYDUFOU = "/pw-puydufou.webp"
IMG_MINIRESORTS = "https://images.unsplash.com/photo-1759150594926-69079830088f?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600"
IMG_NETWERKLUNCH = "/pw-netwerklunch.jpeg"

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

EVENTS = [
    {
        "id": "inspiratietour-puy-du-fou-2026",
        "type": "groepsreis",
        "type_label": "Groepsreis",
        "title": "Inspiratietour Salon Atlantica & VIP tour Puy du Fou",
        "subtitle": "De internationale inspiratiereis van 2026",
        "date_label": "6 t/m 10 oktober 2026",
        "date_start": "2026-10-06",
        "date_end": "2026-10-10",
        "duur": "5 dagen",
        "start_point": "Rotterdam CS",
        "location": {
            "name": "Puy du Fou & Salon Atlantica",
            "city": "Frankrijk",
            "address": "Puy du Fou, Les Epesses, Frankrijk",
            "maps_query": "Puy du Fou, Les Epesses, France",
        },
        "description": (
            "Vijf dagen internationale inspiratie: bezoek de vakbeurs Salon Atlantica en beleef "
            "een exclusieve VIP-tour door themapark Puy du Fou. Reis samen met collega-ondernemers "
            "en doe ideeen op die je direct naar je eigen park vertaalt."
        ),
        "highlights": [
            "VIP-tour door Puy du Fou",
            "Vakbeurs Salon Atlantica",
            "Reizen met collega-ondernemers",
            "Vertrek vanaf Rotterdam CS",
        ],
        "price_label": "Beperkt aantal plekken",
        "image": IMG_PUYDUFOU,
        "book_url": "https://pleisureworld.nl/product/inspiratietour-salon-atlantica-vip-tour-puy-du-fou-6-t-m-10-oktober-2026/",
        "info_url": "https://pleisureworld.nl/event/6-t-m-10-oktober-2026-inspiratietour-salon-atlantica-vip-tour-puy-du-fou/",
        "featured": True,
    },
    {
        "id": "kennistafel-7-mini-resorts-2026",
        "type": "kennistafel",
        "type_label": "Kennistafel",
        "title": "Kennistafel #7 editie XL: Opkomst mini-resorts als succesvolle (her)ontwikkeling",
        "subtitle": "Vervanging & renovatie",
        "date_label": "Dinsdag 17 november 2026",
        "date_start": "2026-11-17",
        "date_end": "2026-11-17",
        "duur": "Dagdeel",
        "start_point": None,
        "location": {
            "name": "Recreatievakbeurs Hardenberg",
            "city": "Hardenberg",
            "address": "Evenementenhal Hardenberg, Nederland",
            "maps_query": "Evenementenhal Hardenberg",
        },
        "description": (
            "XL-editie van de kennistafel over de opkomst van mini-resorts als succesvolle "
            "(her)ontwikkeling. Ontdek hoe vervanging en renovatie van je park kunnen leiden tot "
            "een hoogwaardiger, toekomstbestendig concept, samen met experts en collega's."
        ),
        "highlights": [
            "Mini-resorts als (her)ontwikkeling",
            "Vervanging & renovatie van parken",
            "Experts en praktijkcases",
            "Tijdens de Recreatievakbeurs Hardenberg",
        ],
        "price_label": "Ticket via Pleisureworld",
        "image": IMG_MINIRESORTS,
        "book_url": "https://vakantiehuisvandetoekomst.nl/product/ticket-kennistafel-7-editie-xl-opkomst-mini-resorts-als-succesvolle-herontwikkeling/",
        "info_url": "https://vakantiehuisvandetoekomst.nl/event/kennistafel-opkomst-mini-resorts-als-succesvolle-herontwikkeling/",
        "featured": False,
    },
    {
        "id": "nationale-netwerklunch-2026",
        "type": "netwerk",
        "type_label": "Netwerkevent",
        "title": "De Nationale Netwerklunch 2026",
        "subtitle": "Het netwerkmoment van de leisure-sector",
        "date_label": "Dinsdag 8 december 2026",
        "date_start": "2026-12-08",
        "date_end": "2026-12-08",
        "duur": "Lunch",
        "start_point": None,
        "location": {
            "name": "Fun Village Rotterdam",
            "city": "Rotterdam",
            "address": "Fun Village Rotterdam, Nederland",
            "maps_query": "Fun Village Rotterdam",
        },
        "description": (
            "Sluit het jaar af tijdens de Nationale Netwerklunch bij Fun Village Rotterdam. "
            "Ontmoet ondernemers, leveranciers en experts uit de hele leisure-, recreatie- en "
            "horecasector in een informele setting."
        ),
        "highlights": [
            "Netwerken met de hele sector",
            "Informele lunchsetting",
            "Bij Fun Village Rotterdam",
            "Jaarafsluiting van de community",
        ],
        "price_label": "Ticket via Pleisureworld",
        "image": IMG_NETWERKLUNCH,
        "book_url": "https://pleisureworld.nl/product/ticket-nationale-netwerklunch-2026/",
        "info_url": "https://pleisureworld.nl/event/8-december-2026-de-nationale-netwerklunch/",
        "featured": False,
    },
]

TYPES = [
    {"key": "alles", "label": "Alle events"},
    {"key": "kennistafel", "label": "Kennistafels"},
    {"key": "groepsreis", "label": "Groepsreizen"},
    {"key": "netwerk", "label": "Netwerkevents"},
]


@pleisureworld_router.get("/catalog")
async def get_catalog():
    return {"intro": INTRO, "types": TYPES, "events": EVENTS}
