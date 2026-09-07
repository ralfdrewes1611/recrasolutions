"""Rekreation Nederland - Totaalconcept & Revitalisering module.
Conceptontwikkeling, revitalisering, visie & strategie en projectregie."""
import logging
from typing import List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

logger = logging.getLogger("rekreation")

rekreation_router = APIRouter(prefix="/rekreation", tags=["Rekreation Totaalconcepten"])

REKREATION_SERVICES = [
    {
        "id": "revitaliseringsscan", "category": "analyse",
        "name": "Revitaliseringsscan",
        "description": "Quickscan van park, systemen en maatschappelijke behoefte: waar staat het park en waar zit het verlies aan vitaliteit? Inclusief rapport met prioriteiten.",
        "price_setup": 4500, "price_annual": 0, "popular": True,
        "duur": "3-4 weken",
    },
    {
        "id": "visie-strategie", "category": "strategie",
        "name": "Visie & Strategie traject",
        "description": "Heldere lange-termijnvisie en onderbouwde koers voor het park: marktpositie, doelgroepkeuze en samenhang tussen alle onderdelen.",
        "price_setup": 12500, "price_annual": 0, "popular": True,
        "duur": "6-8 weken",
    },
    {
        "id": "conceptontwikkeling", "category": "concept",
        "name": "Conceptontwikkeling & Masterplan",
        "description": "Volledig nieuw, commercieel kloppend recreatieconcept op 'blanco canvas' of bestaand terrein - inclusief masterplan, programma en beeldkwaliteit.",
        "price_setup": 35000, "price_annual": 0, "popular": True,
        "duur": "3-5 maanden",
    },
    {
        "id": "herpositionering", "category": "concept",
        "name": "Herpositionering & Branding",
        "description": "Nieuw merk en verhaal voor een bestaand park: naam, identiteit, gastbeleving en marketingfundament dat klopt bij het concept.",
        "price_setup": 15000, "price_annual": 0, "popular": False,
        "duur": "8-10 weken",
    },
    {
        "id": "projectregie", "category": "uitvoering",
        "name": "Projectregie (per kwartaal)",
        "description": "Begeleiding van visie tot uitvoering: overzicht in de complexiteit, aansturing van partijen en bewaking van budget, planning en kwaliteit.",
        "price_setup": 0, "price_annual": 30000, "popular": False,
        "duur": "doorlopend",
    },
    {
        "id": "asset-strategie", "category": "strategie",
        "name": "Asset- & Exploitatiestrategie",
        "description": "Vastgoed- en exploitatieadvies: verhuurmix, leaseconstructies, fasering van investeringen en rendementsmodel per unit-type.",
        "price_setup": 9500, "price_annual": 0, "popular": False,
        "duur": "4-6 weken",
    },
]

CATEGORIES = [
    {"id": "analyse", "label": "Analyse & Scan"},
    {"id": "strategie", "label": "Visie & Strategie"},
    {"id": "concept", "label": "Concept & Branding"},
    {"id": "uitvoering", "label": "Regie & Uitvoering"},
]


@rekreation_router.get("/catalog")
async def get_rekreation_catalog():
    return {"categories": CATEGORIES, "services": REKREATION_SERVICES, "total": len(REKREATION_SERVICES)}


class RekreationProfile(BaseModel):
    park_name: str = ""
    park_type: str = "camping"
    region: str = ""
    size_ha: float = 5
    num_units: int = 100
    current_state: str = "matig"
    ambition: str = ""
    budget: int = 500000
    scan_summary: str = ""


class ConceptRequest(BaseModel):
    profile: RekreationProfile
    selected_service_ids: List[str] = []


class ConceptRichting(BaseModel):
    naam: str
    thema: str = ""
    doelgroep: str = ""
    beschrijving: str = ""
    usps: List[str] = []
    investering_indicatie: str = ""


class Fase(BaseModel):
    fase: str
    duur: str = ""
    activiteiten: List[str] = []


class TotaalConcept(BaseModel):
    concepten: List[ConceptRichting] = []
    fasering: List[Fase] = []
    rekreation_rol: str = ""
    verwachte_impact: str = ""
    revitalisering_urgentie: str = "middel"


@rekreation_router.post("/concept", response_model=TotaalConcept)
async def generate_concept(request: ConceptRequest):
    from ai_services import get_chat, parse_json_response
    from emergentintegrations.llm.chat import UserMessage

    p = request.profile
    selected = [s for s in REKREATION_SERVICES if s["id"] in request.selected_service_ids]
    services_txt = "\n".join(f"- {s['name']}: {s['description']}" for s in selected) or "- (nog geen diensten geselecteerd)"

    chat = get_chat("""Je bent senior conceptontwikkelaar bij Rekreation Nederland, partner van RECRA Solutions. Rekreation ontwikkelt onderscheidende recreatieconcepten, revitaliseert bestaande vakantieparken en begeleidt van visie tot uitvoering.

Ontwikkel voor dit park 2-3 onderscheidende conceptrichtingen. Wees creatief maar commercieel realistisch voor de Nederlandse recreatiemarkt. Geen generieke concepten - elk concept moet een duidelijk thema, doelgroep en verdienmodel hebben.

Antwoord als JSON:
{
  "concepten": [
    {"naam": "pakkende conceptnaam", "thema": "kernthema", "doelgroep": "primaire doelgroep", "beschrijving": "3-4 zinnen wat dit concept inhoudt en waarom het klopt voor dit park", "usps": ["3-4 onderscheidende punten"], "investering_indicatie": "€ 500.000 - € 1.200.000"}
  ],
  "fasering": [
    {"fase": "Fase 1 - Visie & Analyse", "duur": "2-3 maanden", "activiteiten": ["..."]},
    {"fase": "Fase 2 - Concept & Ontwerp", "duur": "3-4 maanden", "activiteiten": ["..."]},
    {"fase": "Fase 3 - Realisatie", "duur": "6-12 maanden", "activiteiten": ["..."]},
    {"fase": "Fase 4 - Exploitatie & Doorontwikkeling", "duur": "doorlopend", "activiteiten": ["..."]}
  ],
  "rekreation_rol": "2-3 zinnen: welke rol Rekreation speelt in dit traject",
  "verwachte_impact": "2-3 zinnen over verwachte impact op bezetting, ADR en parkwaarde met indicatieve percentages",
  "revitalisering_urgentie": "hoog|middel|laag"
}""")

    prompt = f"""Park:
- Naam: {p.park_name or 'Onbekend park'}
- Type: {p.park_type}
- Regio: {p.region or 'Nederland'}
- Omvang: {p.size_ha} ha, {p.num_units} plaatsen/units
- Huidige staat: {p.current_state}
- Investeringsbudget: € {p.budget:,}
- Ambitie eigenaar: {p.ambition or 'toekomstbestendig maken en rendement verhogen'}
{f'- AI Terrein Scan bevindingen: {p.scan_summary}' if p.scan_summary else ''}

Geselecteerde Rekreation-diensten:
{services_txt}

Ontwikkel het totaalconcept."""

    response = await chat.send_message(UserMessage(text=prompt))
    try:
        result = parse_json_response(response)
        return TotaalConcept(
            concepten=[ConceptRichting(**c) for c in result.get("concepten", [])][:3],
            fasering=[Fase(**f) for f in result.get("fasering", [])],
            rekreation_rol=result.get("rekreation_rol", ""),
            verwachte_impact=result.get("verwachte_impact", ""),
            revitalisering_urgentie=result.get("revitalisering_urgentie", "middel"),
        )
    except Exception as e:
        logger.error(f"Rekreation concept parse error: {e}")
        raise HTTPException(status_code=500, detail="AI-totaalconcept kon niet worden verwerkt, probeer opnieuw")
