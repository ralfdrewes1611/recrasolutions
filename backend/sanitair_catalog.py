"""
RECRA Connect - Sanitair module (statische catalogus)
- 2 partnerprofielen: Instap (binnenkort) + Premium
- Smart-optiepakket (vaste bundel v1, data per optie los opgeslagen)
- Toegang via bestaande PMS-sync (alleen als badge/kenmerk)
- Maatwerk-showcase met goedkeuringsveld
Geen AI/LLM nodig: puur data-driven.
"""
from fastapi import APIRouter

sanitair_router = APIRouter(prefix="/sanitair", tags=["Sanitair"])

# Foto's (Unsplash) - camping sanitair + premium badkamers + sauna
IMG_PREMIUM_HERO = "https://images.unsplash.com/photo-1730071243836-c58104d7e4ba?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600"
IMG_INSTAP_HERO = "https://images.unsplash.com/photo-1638432054327-5aa32abbff67?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600"
IMG_BATH_1 = "https://images.unsplash.com/photo-1651951646668-46562cfb4518?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
IMG_BATH_2 = "https://images.unsplash.com/photo-1733426107854-ee00a25d72a7?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
IMG_BATH_3 = "https://images.unsplash.com/photo-1756079664354-34944e001f6d?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
IMG_TUB = "https://images.unsplash.com/photo-1642755622932-d1e0cb783dc5?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
IMG_SAUNA = "https://images.unsplash.com/photo-1728404259075-209cfb5bb89c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"

PMS_BADGE = {
    "titel": "Automatische toegang via PMS-sync",
    "beschrijving": (
        "De sanitair-unit wordt een boekbaar product in je PMS/boekingssysteem "
        "(via de bestaande Libelnet-koppeling). Gasten die de add-on boeken krijgen "
        "automatisch toegang voor de duur van hun boeking - via dezelfde toegangs-"
        "controle (Salto KS / UniFi) als de reguliere parktoegang. Geen nieuwe "
        "integratie nodig."
    ),
    "tier": "PMS-sync tier - €10/mnd",
}

PROFILES = [
    {
        "id": "premium",
        "prijsklasse_label": "Premium",
        "prijsklasse_kort": "Kwaliteit / uitstraling",
        "partnernaam": "RECRA Premium Sanitair",
        "coming_soon": False,
        "type_unit": "Duo sanitair unit (premium afwerking)",
        "pitch": "Premiumsegment: kwaliteit waar we zelf ook onder de douche zouden staan.",
        "doelgroep": "Kleinere parken met een eigen verhaal en hoge verwachtingen van gasten.",
        "price_from": 38500,
        "lease_from": 545,
        "solar_ready": True,
        "solar_ready_tekst": "Ja, dak standaard voorbereid voor zonnepanelen",
        "accu_optie": "optioneel",
        "accu_optie_tekst": "Optioneel direct meegeleverd, of ruimte-voorbereiding voor later",
        "rioolaansluiting": "Standaard, functioneert zoals een chalet-aansluiting",
        "wateraansluiting": "Standaard, eenvoudig te koppelen aan bestaande parkinfrastructuur",
        "afmetingen": "Circa 6 x 3 m, 2 douches + 2 toiletten + wastafels",
        "levertijd": "10-14 weken",
        "hero_image": IMG_PREMIUM_HERO,
        "fotos": [IMG_BATH_1, IMG_BATH_2, IMG_BATH_3],
        "usps": [
            "Hoogwaardige, duurzame afwerking",
            "Solar-ready dak, klaar voor eigen opwek",
            "Smart-opties direct toe te voegen",
            "Automatische toegang via PMS-sync",
        ],
        "pms_access": True,
    },
    {
        "id": "instap",
        "prijsklasse_label": "Instap",
        "prijsklasse_kort": "Prijs / instapklaar",
        "partnernaam": "Partner in aanmelding",
        "coming_soon": True,
        "type_unit": "Standaard sanitair unit (volume-uitvoering)",
        "pitch": "Instapsegment: robuust, betaalbaar en snel plaatsbaar - ideaal voor grotere resorts en volume.",
        "doelgroep": "Grotere resorts en parken die volume en een scherpe prijs zoeken.",
        "price_from": None,
        "lease_from": None,
        "solar_ready": False,
        "solar_ready_tekst": "Optioneel, in overleg met partner",
        "accu_optie": "geen",
        "accu_optie_tekst": "Nog te bepalen met partner",
        "rioolaansluiting": "Standaard",
        "wateraansluiting": "Standaard",
        "afmetingen": "Modulair, afhankelijk van capaciteit",
        "levertijd": "In overleg",
        "hero_image": IMG_INSTAP_HERO,
        "fotos": [],
        "usps": [
            "Scherpe prijs voor volume",
            "Snel plaatsbaar, standaard uitvoering",
            "Zelfde toegangskoppeling via PMS-sync",
        ],
        "pms_access": True,
    },
]

# Smart-optiepakket: vaste bundel in v1, opties los opgeslagen voor latere splitsing
SMART_BUNDLE = {
    "id": "smart-bundle",
    "name": "Smart-optiepakket",
    "subtitel": "Premium add-on, boven op het premium profiel",
    "beschrijving": (
        "Voor kleinere parken met een eigen verhaal: maak de sanitair-unit slim en "
        "beleefbaar. In v1 als één pakket, per boeking te activeren."
    ),
    "price_from": 6900,
    "lease_from": 95,
    "opties": [
        {"key": "slimme_verwarming", "label": "Slimme verwarming", "desc": "Instelbaar en op afstand, per boeking te activeren"},
        {"key": "stroomverbruik_inzicht", "label": "Stroomverbruik inzicht", "desc": "Monitoring, koppelbaar aan de solar/accu-optie"},
        {"key": "slimme_verlichting", "label": "Slimme verlichting", "desc": "Sfeer en programmeerbaar"},
        {"key": "smart_spiegel", "label": "Smart spiegel", "desc": "Slimme badkamerspiegel"},
        {"key": "speakers", "label": "Speakers", "desc": "Geluid in de badkamer"},
    ],
}

# Toekomstige modules - benoemd, nog geen partner
FUTURE_MODULES = [
    {"key": "sauna", "label": "Sauna", "desc": "Groter qua ruimte, aansluitingen en prijs - apart uit te werken zodra er een partner is.", "image": IMG_SAUNA},
    {"key": "ligbad", "label": "Ligbad / bubbelbad", "desc": "Extra beleving en wellness - aparte module bij een passende partner.", "image": IMG_TUB},
]

# Maatwerk-showcase: alleen tonen bij approved == True
SHOWCASE = [
    {
        "id": "showcase-beieren",
        "land": "Duitsland",
        "regio": "Beieren",
        "parknaam": "Park in Beieren",
        "anoniem": True,
        "beschrijving": "Premium duo-unit met toegevoegde sauna voor een wellness-beleving bij de standplaatsen.",
        "fotos": [IMG_SAUNA, IMG_TUB],
        "partner": "RECRA Premium Sanitair",
        "approved": True,
    },
    {
        "id": "showcase-veluwe",
        "land": "Nederland",
        "regio": "Veluwe",
        "parknaam": "Vakantiepark op de Veluwe",
        "anoniem": False,
        "beschrijving": "Extra grote premium unit met smart spiegel, sfeerverlichting en solar-ready dak.",
        "fotos": [IMG_BATH_1, IMG_BATH_3],
        "partner": "RECRA Premium Sanitair",
        "approved": True,
    },
    {
        "id": "showcase-zeeland",
        "land": "Nederland",
        "regio": "Zeeland",
        "parknaam": "Kustcamping Zeeland",
        "anoniem": False,
        "beschrijving": "Compacte premium unit met slimme verwarming en verbruik-inzicht, gekoppeld aan zonnepanelen.",
        "fotos": [IMG_BATH_2],
        "partner": "RECRA Premium Sanitair",
        "approved": True,
    },
]


@sanitair_router.get("/catalog")
async def get_catalog():
    return {
        "profiles": PROFILES,
        "smart_bundle": SMART_BUNDLE,
        "future_modules": FUTURE_MODULES,
        "showcase": [s for s in SHOWCASE if s.get("approved")],
        "pms_badge": PMS_BADGE,
    }
