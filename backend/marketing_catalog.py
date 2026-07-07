"""Marketing & Vindbaarheid module — ACSI marketingdiensten catalogus + AI marketingplan."""
import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("marketing")

marketing_router = APIRouter(prefix="/marketing", tags=["Marketing & Vindbaarheid"])

CATEGORIES = [
    {"id": "vermeldingen", "label": "ACSI Vermeldingen & Gidsen", "description": "Word gevonden door miljoenen kampeerders via ACSI-platformen"},
    {"id": "boeken", "label": "Boekingsplatformen", "description": "Directe boekingen en kanaalbeheer"},
    {"id": "online", "label": "Online zichtbaarheid", "description": "Website, SEO, advertenties en social media"},
    {"id": "reviews", "label": "Reviews & Reputatie", "description": "Gastbeoordelingen verzamelen en beheren"},
    {"id": "advertenties", "label": "Advertentiecampagnes", "description": "Gerichte campagnes via ACSI-media"},
]

MARKETING_SERVICES = [
    {
        "id": "acsi-eurocampings", "category": "vermeldingen", "supplier": "ACSI",
        "name": "ACSI Eurocampings vermelding",
        "description": "Uitgebreide vermelding op Eurocampings.eu met foto's, faciliteiten en directe doorklik — 30 miljoen bezoekers per jaar.",
        "price_setup": 0, "price_annual": 425, "popular": True,
        "best_for": ["camping", "vakantiepark", "glamping"],
    },
    {
        "id": "acsi-campingcard", "category": "vermeldingen", "supplier": "ACSI",
        "name": "CampingCard ACSI deelname",
        "description": "Laagseizoen-actietarief via CampingCard — bereik 750.000+ kaarthouders en verhoog de bezetting buiten het hoogseizoen.",
        "price_setup": 0, "price_annual": 595, "popular": True,
        "best_for": ["camping", "camperplaats"],
    },
    {
        "id": "acsi-campinggids", "category": "vermeldingen", "supplier": "ACSI",
        "name": "ACSI Campinggids print-vermelding",
        "description": "Vermelding in de gedrukte ACSI Campinggids Europa — oplage 300.000+, inclusief inspectie door ACSI-inspecteur.",
        "price_setup": 0, "price_annual": 350, "popular": False,
        "best_for": ["camping"],
    },
    {
        "id": "google-business", "category": "vermeldingen", "supplier": "RECRA Partners",
        "name": "Google Business Profile optimalisatie",
        "description": "Volledige inrichting en optimalisatie van je Google-profiel: foto's, categorieën, openingstijden, posts en Q&A.",
        "price_setup": 295, "price_annual": 0, "popular": False,
        "best_for": ["camping", "vakantiepark", "fec", "horeca"],
    },
    {
        "id": "acsi-boeken", "category": "boeken", "supplier": "ACSI",
        "name": "ACSI Boeken-integratie",
        "description": "Direct boekbaar via ACSI-platformen met realtime beschikbaarheid. Commissie per boeking, geen no-cure-no-pay risico.",
        "price_setup": 0, "price_annual": 495, "popular": True,
        "best_for": ["camping", "vakantiepark", "glamping"],
    },
    {
        "id": "booking-engine", "category": "boeken", "supplier": "RECRA Partners",
        "name": "Booking engine op eigen website",
        "description": "Commissievrije directe boekingen via je eigen site (Booking Experts / Stratech-koppeling), incl. iDEAL-betalingen.",
        "price_setup": 1250, "price_annual": 1140, "popular": True,
        "best_for": ["camping", "vakantiepark", "glamping"],
    },
    {
        "id": "channel-manager", "category": "boeken", "supplier": "RECRA Partners",
        "name": "Channel manager (Booking.com, Pitchup, ACSI)",
        "description": "Eén kalender voor alle boekingskanalen — voorkom dubbelboekingen en beheer prijzen centraal.",
        "price_setup": 750, "price_annual": 900, "popular": False,
        "best_for": ["camping", "vakantiepark"],
    },
    {
        "id": "website-recreatie", "category": "online", "supplier": "RECRA Partners",
        "name": "Recreatie-website (redesign)",
        "description": "Conversiegerichte website op recreatie-template: plattegrond, accommodaties, omgeving en boekingswidget.",
        "price_setup": 4500, "price_annual": 240, "popular": False,
        "best_for": ["camping", "vakantiepark", "fec", "horeca"],
    },
    {
        "id": "seo-lokaal", "category": "online", "supplier": "RECRA Partners",
        "name": "SEO-pakket recreatie",
        "description": "Maandelijkse zoekmachine-optimalisatie: regionale zoektermen, content en linkbuilding gericht op kampeerders.",
        "price_setup": 0, "price_annual": 4740, "popular": False,
        "best_for": ["camping", "vakantiepark", "glamping"],
    },
    {
        "id": "google-ads", "category": "online", "supplier": "RECRA Partners",
        "name": "Google Ads beheer",
        "description": "Campagnebeheer op boekingsintentie-zoekwoorden (excl. mediabudget, advies vanaf € 500/mnd budget).",
        "price_setup": 350, "price_annual": 3540, "popular": False,
        "best_for": ["camping", "vakantiepark", "fec"],
    },
    {
        "id": "social-beheer", "category": "online", "supplier": "RECRA Partners",
        "name": "Social media beheer",
        "description": "2 posts per week op Instagram en Facebook, seizoenscampagnes en community-management.",
        "price_setup": 0, "price_annual": 5100, "popular": False,
        "best_for": ["camping", "vakantiepark", "glamping", "fec"],
    },
    {
        "id": "drone-content", "category": "online", "supplier": "RECRA Partners",
        "name": "Drone-film & fotografie",
        "description": "Professionele luchtopnames en fotoshoot van het park — direct bruikbaar voor ACSI, website en social.",
        "price_setup": 1850, "price_annual": 0, "popular": True,
        "best_for": ["camping", "vakantiepark", "glamping"],
    },
    {
        "id": "review-dashboard", "category": "reviews", "supplier": "RECRA Partners",
        "name": "Review-management dashboard",
        "description": "Alle reviews (Google, Zoover, ACSI) in één dashboard met automatische reactie-templates en alerts.",
        "price_setup": 0, "price_annual": 780, "popular": False,
        "best_for": ["camping", "vakantiepark", "fec", "horeca"],
    },
    {
        "id": "review-campagne", "category": "reviews", "supplier": "RECRA Partners",
        "name": "Review-campagne (QR + e-mail flow)",
        "description": "Eenmalige inrichting van geautomatiseerde review-verzoeken na vertrek — gemiddeld 3x meer beoordelingen.",
        "price_setup": 495, "price_annual": 0, "popular": False,
        "best_for": ["camping", "vakantiepark", "horeca"],
    },
    {
        "id": "acsi-digitaal-pakket", "category": "advertenties", "supplier": "ACSI",
        "name": "ACSI advertentiepakket digitaal",
        "description": "Bannercampagne op ACSI-websites + vermelding in de ACSI-nieuwsbrief (2,1 miljoen abonnees), per campagne.",
        "price_setup": 1250, "price_annual": 0, "popular": True,
        "best_for": ["camping", "vakantiepark", "glamping"],
    },
    {
        "id": "acsi-freelife", "category": "advertenties", "supplier": "ACSI",
        "name": "ACSI FreeLife magazine advertentie",
        "description": "1/2 pagina advertentie in kampeermagazine ACSI FreeLife, per plaatsing (oplage 60.000).",
        "price_setup": 1950, "price_annual": 0, "popular": False,
        "best_for": ["camping", "vakantiepark"],
    },
]


@marketing_router.get("/catalog")
async def get_marketing_catalog():
    return {"categories": CATEGORIES, "services": MARKETING_SERVICES, "total": len(MARKETING_SERVICES)}


class MarketingProfile(BaseModel):
    park_name: str = ""
    park_type: str = "camping"
    region: str = ""
    num_pitches: int = 100
    target_groups: List[str] = []
    current_channels: List[str] = []
    annual_budget: int = 10000
    ambition: str = ""


class MarketingPlanRequest(BaseModel):
    profile: MarketingProfile
    selected_service_ids: List[str] = []


class ChannelStrategy(BaseModel):
    kanaal: str
    aanpak: str
    prioriteit: str = "middel"


class KwartaalPlan(BaseModel):
    kwartaal: str
    acties: List[str] = []


class MarketingPlan(BaseModel):
    positionering: str = ""
    kanaal_strategie: List[ChannelStrategy] = []
    quick_wins: List[str] = []
    jaarplanning: List[KwartaalPlan] = []
    verwachte_impact: str = ""
    budget_advies: str = ""
    acsi_tip: str = ""


@marketing_router.post("/plan", response_model=MarketingPlan)
async def generate_marketing_plan(request: MarketingPlanRequest):
    from ai_services import get_chat, parse_json_response
    from emergentintegrations.llm.chat import UserMessage

    p = request.profile
    selected = [s for s in MARKETING_SERVICES if s["id"] in request.selected_service_ids]
    services_txt = "\n".join(
        f"- {s['name']} ({s['supplier']}): {s['description']} | eenmalig € {s['price_setup']}, jaarlijks € {s['price_annual']}"
        for s in selected
    ) or "- (nog geen diensten geselecteerd)"

    chat = get_chat("""Je bent senior recreatie-marketingstrateeg bij RECRA Solutions, gespecialiseerd in campings, vakantieparken en ACSI-marketingkanalen in Nederland.

Maak een concreet, uitvoerbaar marketingplan in het Nederlands. Wees specifiek voor de recreatiebranche (seizoenspatronen, ACSI/CampingCard laagseizoen, doelgroepen zoals 50-plussers, gezinnen, camperaars).

Antwoord als JSON:
{
  "positionering": "2-3 zinnen: hoe dit park zich moet positioneren",
  "kanaal_strategie": [{"kanaal": "bv. ACSI Eurocampings", "aanpak": "concrete aanpak", "prioriteit": "hoog|middel|laag"}],
  "quick_wins": ["3-5 acties die binnen 30 dagen resultaat geven"],
  "jaarplanning": [{"kwartaal": "Q1", "acties": ["..."]}, {"kwartaal": "Q2", "acties": ["..."]}, {"kwartaal": "Q3", "acties": ["..."]}, {"kwartaal": "Q4", "acties": ["..."]}],
  "verwachte_impact": "2-3 zinnen over verwachte bezettings-/omzetimpact met indicatieve percentages",
  "budget_advies": "hoe het budget te verdelen over de gekozen kanalen, met bedragen",
  "acsi_tip": "1 specifieke ACSI-insider tip voor dit park"
}""")

    prompt = f"""Parkprofiel:
- Naam: {p.park_name or 'Onbekend park'}
- Type: {p.park_type}
- Regio: {p.region or 'Nederland'}
- Aantal plaatsen/units: {p.num_pitches}
- Doelgroepen: {', '.join(p.target_groups) or 'niet opgegeven'}
- Huidige marketingkanalen: {', '.join(p.current_channels) or 'geen'}
- Marketingbudget: € {p.annual_budget:,} per jaar
- Ambitie: {p.ambition or 'meer boekingen en betere vindbaarheid'}

Geselecteerde diensten:
{services_txt}

Maak het marketingplan."""

    response = await chat.send_message(UserMessage(text=prompt))
    try:
        result = parse_json_response(response)
        return MarketingPlan(
            positionering=result.get("positionering", ""),
            kanaal_strategie=[ChannelStrategy(**c) for c in result.get("kanaal_strategie", [])],
            quick_wins=result.get("quick_wins", []),
            jaarplanning=[KwartaalPlan(**k) for k in result.get("jaarplanning", [])],
            verwachte_impact=result.get("verwachte_impact", ""),
            budget_advies=result.get("budget_advies", ""),
            acsi_tip=result.get("acsi_tip", ""),
        )
    except Exception as e:
        logger.error(f"Marketing plan parse error: {e}")
        raise HTTPException(status_code=500, detail="AI-marketingplan kon niet worden verwerkt, probeer opnieuw")
