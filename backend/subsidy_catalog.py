"""
Subsidy Catalog — Laag 3
Uitgebreide Nederlandse subsidie-database, matching-score per project,
en AI-gedreven aanvraag-template generator.

Bronnen: RVO, provincies (12), LEADER, MIA/Vamil, SDE++, KIA, BMKB, WBSO,
TVL, EIA, en branche-specifieke recreatie-fondsen.
"""
import os
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger("subsidy_catalog")
catalog_router = APIRouter(prefix="/subsidy-catalog", tags=["Subsidie Catalog"])

_db = None


def _get_db():
    global _db
    if _db is None:
        _db = AsyncIOMotorClient(os.environ['MONGO_URL'])[os.environ['DB_NAME']]
    return _db


# ==================== KNOWLEDGE BASE ====================
# Lijst is curated voor de recreatie/hospitality-sector.
# Velden:
#   id, naam, bron, niveau (NL|EU|provincie:naam), thema (verduurzaming|aankoop|
#   uitbreiding|digitalisering|innovatie|circulair|toerisme),
#   max_bedrag, type ("subsidie"|"fiscaal"|"borg"|"krediet"),
#   doelgroep, criteria (lijst), deadline_indicatie, link

SUBSIDIES: List[Dict[str, Any]] = [
    # === RVO / Nationaal ===
    {"id": "mia-vamil", "naam": "MIA / Vamil", "bron": "RVO", "niveau": "NL", "thema": "verduurzaming",
     "max_bedrag": "Tot 36% fiscaal voordeel", "type": "fiscaal",
     "doelgroep": "MKB / horeca / recreatie", "criteria": ["groene investering", "milieucode op MIA-lijst", "minimaal € 2.500 per object"],
     "deadline_indicatie": "doorlopend (jaarlijks aanmelden)",
     "link": "https://www.rvo.nl/subsidie-en-financieringswijzer/mia-vamil"},
    {"id": "sde-plus-plus", "naam": "SDE++ subsidie", "bron": "RVO", "niveau": "NL", "thema": "verduurzaming",
     "max_bedrag": "Afhankelijk van techniek (kWh/CO2)", "type": "subsidie",
     "doelgroep": "Bedrijven met grootschalige duurzame energie/CO2", "criteria": ["zonnepanelen >15 kWp", "warmtepomp", "groene waterstof"],
     "deadline_indicatie": "openstelling 2x per jaar (maart/sept)",
     "link": "https://www.rvo.nl/subsidies-financiering/sde"},
    {"id": "eia", "naam": "EIA — Energie-investeringsaftrek", "bron": "RVO", "niveau": "NL", "thema": "verduurzaming",
     "max_bedrag": "45.5% extra aftrek", "type": "fiscaal",
     "doelgroep": "Ondernemers (Vpb/IB)", "criteria": ["energiebesparende investering op EIA-lijst", "min. €2.500"],
     "deadline_indicatie": "binnen 3 maanden na opdracht",
     "link": "https://www.rvo.nl/subsidie-en-financieringswijzer/energie-investeringsaftrek-eia"},
    {"id": "kia", "naam": "KIA — Kleinschaligheidsinvesteringsaftrek", "bron": "Belastingdienst", "niveau": "NL", "thema": "uitbreiding",
     "max_bedrag": "Tot 28% van investering", "type": "fiscaal",
     "doelgroep": "MKB met investering €2.500 - €361.000/jaar", "criteria": ["investeringsgoederen >€450", "minimaal €2.500/jr"],
     "deadline_indicatie": "via belastingaangifte",
     "link": "https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/zakelijk/winst/kia"},
    {"id": "wbso", "naam": "WBSO — innovatie-aftrek", "bron": "RVO", "niveau": "NL", "thema": "innovatie",
     "max_bedrag": "32% loonkosten aftrek (40% starters)", "type": "fiscaal",
     "doelgroep": "Bedrijven met R&D-werk", "criteria": ["technologische ontwikkeling", "eigen R&D-personeel"],
     "deadline_indicatie": "minimaal 1 maand voor start project",
     "link": "https://www.rvo.nl/subsidies-financiering/wbso"},
    {"id": "bmkb", "naam": "BMKB Borgstellingskrediet", "bron": "RVO / banken", "niveau": "NL", "thema": "aankoop",
     "max_bedrag": "Borg tot € 1.500.000", "type": "borg",
     "doelgroep": "MKB <250 werknemers", "criteria": ["te weinig eigen onderpand", "via deelnemende bank"],
     "deadline_indicatie": "doorlopend via bank",
     "link": "https://www.rvo.nl/subsidies-financiering/bmkb"},
    {"id": "qredits", "naam": "Qredits Microkrediet", "bron": "Qredits", "niveau": "NL", "thema": "aankoop",
     "max_bedrag": "Tot € 50.000 (micro) / € 250.000 (MKB)", "type": "krediet",
     "doelgroep": "Startende ondernemers, ZZP, MKB", "criteria": ["geweigerd bij bank", "haalbaar businessplan"],
     "deadline_indicatie": "doorlopend",
     "link": "https://www.qredits.nl"},
    {"id": "subsidie-verduurzaming-mkb", "naam": "Subsidie Verduurzaming MKB", "bron": "RVO", "niveau": "NL", "thema": "verduurzaming",
     "max_bedrag": "50% van advies + uitvoering tot € 2.500", "type": "subsidie",
     "doelgroep": "MKB-ondernemers (incl. recreatie)", "criteria": ["energie-advies", "uitvoering >2 maatregelen"],
     "deadline_indicatie": "doorlopend (subsidieplafond)",
     "link": "https://www.rvo.nl/subsidie-en-financieringswijzer/subsidie-verduurzaming-mkb-svm"},

    # === LEADER / EU ===
    {"id": "leader", "naam": "LEADER Plattelandsontwikkeling", "bron": "Provincie + EU", "niveau": "EU", "thema": "toerisme",
     "max_bedrag": "€ 25.000 – € 200.000 (50% cofinanciering)", "type": "subsidie",
     "doelgroep": "Plattelandsgebieden, recreatieondernemers", "criteria": ["lokale meerwaarde", "samenwerking", "innovatie"],
     "deadline_indicatie": "per LAG (Lokale Actie Groep) verschillend",
     "link": "https://www.netwerkplatteland.nl/leader"},
    {"id": "horizon-europe-tourism", "naam": "Horizon Europe — Sustainable Tourism", "bron": "Europese Unie", "niveau": "EU", "thema": "toerisme",
     "max_bedrag": "tot € 5 mln per consortium", "type": "subsidie",
     "doelgroep": "Innovatieve toerisme-projecten", "criteria": ["EU-consortium ≥3 landen", "circulariteit/digitalisering"],
     "deadline_indicatie": "calls 1-2x per jaar",
     "link": "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/programmes/horizon"},

    # === PROVINCIAAL ===
    {"id": "prov-gelderland-vitaal-platteland", "naam": "Gelderland — Vitaal Platteland", "bron": "Provincie Gelderland", "niveau": "provincie:gelderland", "thema": "toerisme",
     "max_bedrag": "€ 50.000 – € 250.000", "type": "subsidie",
     "doelgroep": "Recreatiebedrijven in Gelderland", "criteria": ["vitalisering", "duurzaam", "regio-impact"],
     "deadline_indicatie": "openstellingsrondes per jaar",
     "link": "https://www.gelderland.nl/subsidies"},
    {"id": "prov-drenthe-recreatie", "naam": "Drenthe — Recreatie & Toerisme", "bron": "Provincie Drenthe", "niveau": "provincie:drenthe", "thema": "toerisme",
     "max_bedrag": "Tot € 100.000", "type": "subsidie",
     "doelgroep": "Recreatiebedrijven in Drenthe", "criteria": ["product-innovatie", "samenwerking marketing-organisaties"],
     "deadline_indicatie": "jaarlijks",
     "link": "https://www.provincie.drenthe.nl/subsidies"},
    {"id": "prov-zeeland-recreatie", "naam": "Zeeland — Vitale Verblijfsrecreatie", "bron": "Provincie Zeeland", "niveau": "provincie:zeeland", "thema": "toerisme",
     "max_bedrag": "Tot € 75.000", "type": "subsidie",
     "doelgroep": "Verblijfsrecreatie-ondernemers Zeeland", "criteria": ["vitalisering verouderde locaties", "kwaliteitsverhoging"],
     "deadline_indicatie": "tweemaal per jaar",
     "link": "https://www.zeeland.nl/loket/subsidies"},
    {"id": "prov-friesland-recreatie", "naam": "Friesland — Toeristische Vitalisering", "bron": "Provincie Fryslân", "niveau": "provincie:friesland", "thema": "toerisme",
     "max_bedrag": "Tot € 100.000", "type": "subsidie",
     "doelgroep": "Friese recreatieondernemers", "criteria": ["unieke Friese identiteit", "duurzaamheid"],
     "deadline_indicatie": "rondes per jaar",
     "link": "https://www.fryslan.frl/subsidies"},
    {"id": "prov-overijssel-recreatie", "naam": "Overijssel — Vitale Vakantieparken", "bron": "Provincie Overijssel", "niveau": "provincie:overijssel", "thema": "toerisme",
     "max_bedrag": "Tot € 200.000", "type": "subsidie",
     "doelgroep": "Vakantieparken Overijssel", "criteria": ["vitalisering verouderde parken", "veiligheid"],
     "deadline_indicatie": "jaarlijks",
     "link": "https://www.overijssel.nl/loket/subsidie"},
    {"id": "prov-noord-brabant-vrijetijd", "naam": "Noord-Brabant — Vrijetijdseconomie", "bron": "Provincie Noord-Brabant", "niveau": "provincie:noord-brabant", "thema": "toerisme",
     "max_bedrag": "Tot € 125.000", "type": "subsidie",
     "doelgroep": "Vrijetijdsondernemers Brabant", "criteria": ["regionale samenwerking", "duurzame innovatie"],
     "deadline_indicatie": "kalenderjaar-rondes",
     "link": "https://www.brabant.nl/subsidies"},
    {"id": "prov-noord-holland-recreatie", "naam": "Noord-Holland — Recreatie en Toerisme", "bron": "Provincie Noord-Holland", "niveau": "provincie:noord-holland", "thema": "toerisme",
     "max_bedrag": "Tot € 100.000", "type": "subsidie",
     "doelgroep": "Recreatieondernemers Noord-Holland", "criteria": ["kwaliteitsimpuls", "circulair"],
     "deadline_indicatie": "jaarlijks",
     "link": "https://www.noord-holland.nl/Loket/Subsidies"},
    {"id": "prov-limburg-vitaal", "naam": "Limburg — Vitale Toeristische Sector", "bron": "Provincie Limburg", "niveau": "provincie:limburg", "thema": "toerisme",
     "max_bedrag": "Tot € 150.000", "type": "subsidie",
     "doelgroep": "Limburgse recreatiebedrijven", "criteria": ["heuvellandschap", "duurzaamheid", "samenwerking"],
     "deadline_indicatie": "openstellingen per jaar",
     "link": "https://www.limburg.nl/subsidies"},
    {"id": "prov-utrecht-recreatie", "naam": "Utrecht — Toerisme & Vrije Tijd", "bron": "Provincie Utrecht", "niveau": "provincie:utrecht", "thema": "toerisme",
     "max_bedrag": "Tot € 50.000", "type": "subsidie",
     "doelgroep": "Recreatieondernemers Utrecht", "criteria": ["natuurinclusief", "kwaliteitsverhoging"],
     "deadline_indicatie": "jaarlijks",
     "link": "https://www.provincie-utrecht.nl/subsidies"},
    {"id": "prov-zuid-holland-recreatie", "naam": "Zuid-Holland — Vitale Vakantieparken", "bron": "Provincie Zuid-Holland", "niveau": "provincie:zuid-holland", "thema": "toerisme",
     "max_bedrag": "Tot € 100.000", "type": "subsidie",
     "doelgroep": "Vakantieparken Zuid-Holland", "criteria": ["vitalisering", "veiligheid", "anti-criminaliteit"],
     "deadline_indicatie": "rondes per jaar",
     "link": "https://www.zuid-holland.nl/loket/subsidies"},
    {"id": "prov-flevoland-recreatie", "naam": "Flevoland — Vrijetijdseconomie", "bron": "Provincie Flevoland", "niveau": "provincie:flevoland", "thema": "toerisme",
     "max_bedrag": "Tot € 75.000", "type": "subsidie",
     "doelgroep": "Recreatiebedrijven Flevoland", "criteria": ["jonge polder-identiteit", "watergebonden"],
     "deadline_indicatie": "jaarlijks",
     "link": "https://www.flevoland.nl/loket/subsidies"},
    {"id": "prov-groningen-recreatie", "naam": "Groningen — Toerisme & Recreatie", "bron": "Provincie Groningen", "niveau": "provincie:groningen", "thema": "toerisme",
     "max_bedrag": "Tot € 80.000", "type": "subsidie",
     "doelgroep": "Groningse recreatieondernemers", "criteria": ["streek-identiteit", "samenwerking lokaal"],
     "deadline_indicatie": "rondes per jaar",
     "link": "https://www.provinciegroningen.nl/loket/subsidies"},
]

THEMA_CHOICES = sorted(set(s["thema"] for s in SUBSIDIES))
NIVEAU_CHOICES = sorted(set(s["niveau"] for s in SUBSIDIES))


# ==================== MODELS ====================

class MatchInput(BaseModel):
    sector: str = "recreatie"
    rechtsvorm: str = "BV"
    investering_eur: float = 250000
    eigen_investering_eur: float = 100000
    thema: List[str] = []          # bv ["verduurzaming","uitbreiding"]
    provincie: Optional[str] = None
    samenwerking: bool = False
    duurzaamheid: bool = False
    innovatie: bool = False
    projectomschrijving: str = ""
    doel: str = ""


class MatchResult(BaseModel):
    subsidy_id: str
    naam: str
    bron: str
    niveau: str
    thema: str
    max_bedrag: str
    type: str
    deadline_indicatie: str
    link: str
    match_score: int   # 0-100
    reasons: List[str]


class ApplicationTracking(BaseModel):
    subsidy_id: str
    project_name: str = ""
    status: str = "voorbereiding"  # voorbereiding | ingediend | toegekend | afgewezen
    bedrag_aangevraagd: float = 0
    bedrag_toegekend: float = 0
    notitie: str = ""


# ==================== MATCH SCORING ====================

def _match_score(sub: Dict[str, Any], inp: MatchInput) -> tuple:
    """Bereken match-score (0-100) + redenen waarom."""
    score = 0
    reasons = []

    # Thema match (40 punten)
    if not inp.thema or sub["thema"] in inp.thema:
        if inp.thema:
            score += 40
            reasons.append(f"Thema '{sub['thema']}' past bij project")
        else:
            score += 20
    else:
        reasons.append(f"Thema '{sub['thema']}' niet expliciet gevraagd — bonus mogelijk")
        score += 10

    # Provincie match (20 punten)
    if sub["niveau"].startswith("provincie:"):
        prov = sub["niveau"].split(":")[1]
        if inp.provincie and prov.lower() == inp.provincie.lower():
            score += 20
            reasons.append(f"Provinciale subsidie van {prov.title()} — exact match")
        else:
            score -= 20
            reasons.append(f"Specifiek voor provincie {prov.title()}, niet voor jouw locatie")
    elif sub["niveau"] in ("NL", "EU"):
        score += 15
        reasons.append("Landelijk/EU-niveau — geen provincie-eis")

    # Sector fit (10 punten)
    if "recreatie" in sub.get("doelgroep", "").lower() or "horeca" in sub.get("doelgroep", "").lower():
        score += 10
        reasons.append("Doelgroep sluit aan op recreatie/horeca")
    elif "MKB" in sub.get("doelgroep", ""):
        score += 7
        reasons.append("Doelgroep MKB — past bij ondernemers")

    # Investering size (15 punten)
    if "tot" in sub.get("max_bedrag", "").lower() or "€" in sub.get("max_bedrag", ""):
        if inp.investering_eur > 50000:
            score += 15
            reasons.append("Investering groot genoeg voor zinvolle aanvraag")
        elif inp.investering_eur > 10000:
            score += 8
            reasons.append("Investering middel — kleinere subsidie mogelijk")
        else:
            score += 3

    # Duurzaamheid / innovatie / samenwerking bonus (15 punten max)
    bonus = 0
    if inp.duurzaamheid and sub["thema"] in ("verduurzaming", "circulair"):
        bonus += 8
        reasons.append("Duurzaamheid in project — sterke match")
    if inp.innovatie and sub["thema"] == "innovatie":
        bonus += 8
        reasons.append("Innovatie in project — sterke match")
    if inp.samenwerking and "samenwerking" in str(sub.get("criteria", "")).lower():
        bonus += 5
        reasons.append("Samenwerking gevraagd én aanwezig")
    score += min(15, bonus)

    return max(0, min(100, score)), reasons


# ==================== ENDPOINTS ====================

@catalog_router.get("/list")
async def list_subsidies(thema: Optional[str] = None, niveau: Optional[str] = None):
    """Volledige catalog — gefilterd op thema/niveau."""
    out = SUBSIDIES
    if thema:
        out = [s for s in out if s["thema"] == thema]
    if niveau:
        out = [s for s in out if s["niveau"] == niveau]
    return {"subsidies": out, "themas": THEMA_CHOICES, "niveaus": NIVEAU_CHOICES, "count": len(out)}


@catalog_router.get("/{subsidy_id}")
async def get_subsidy(subsidy_id: str):
    sub = next((s for s in SUBSIDIES if s["id"] == subsidy_id), None)
    if not sub:
        raise HTTPException(status_code=404, detail="Subsidie niet gevonden")
    return sub


@catalog_router.post("/match")
async def match_subsidies(inp: MatchInput, limit: int = 10):
    """Geef gerangschikte subsidies + match-score per stuk."""
    results = []
    for s in SUBSIDIES:
        score, reasons = _match_score(s, inp)
        if score < 30:
            continue
        results.append(MatchResult(
            subsidy_id=s["id"],
            naam=s["naam"],
            bron=s["bron"],
            niveau=s["niveau"],
            thema=s["thema"],
            max_bedrag=s["max_bedrag"],
            type=s["type"],
            deadline_indicatie=s["deadline_indicatie"],
            link=s["link"],
            match_score=score,
            reasons=reasons[:3],
        ))
    results.sort(key=lambda r: -r.match_score)
    return {"matches": results[:limit], "total_evaluated": len(SUBSIDIES)}


@catalog_router.post("/generate-application/{subsidy_id}")
async def generate_application(subsidy_id: str, inp: MatchInput):
    """AI-gegenereerd concept-aanvraagdocument voor specifieke subsidie."""
    sub = next((s for s in SUBSIDIES if s["id"] == subsidy_id), None)
    if not sub:
        raise HTTPException(status_code=404, detail="Subsidie niet gevonden")

    llm_key = os.environ.get("EMERGENT_LLM_KEY")
    if not llm_key:
        raise HTTPException(status_code=500, detail="AI niet geconfigureerd")

    prompt = f"""Schrijf een concept-aanvraag voor de subsidie '{sub['naam']}' ({sub['bron']}).

SUBSIDIE-CRITERIA:
- Thema: {sub['thema']}
- Doelgroep: {sub['doelgroep']}
- Criteria: {', '.join(sub.get('criteria', []))}
- Max bedrag: {sub['max_bedrag']}
- Type: {sub['type']}

PROJECT INPUT:
- Sector: {inp.sector}
- Rechtsvorm: {inp.rechtsvorm}
- Provincie: {inp.provincie or 'n.v.t.'}
- Investering totaal: € {inp.investering_eur:,.0f}
- Eigen inbreng: € {inp.eigen_investering_eur:,.0f}
- Projectomschrijving: {inp.projectomschrijving}
- Doel: {inp.doel}
- Duurzaamheid: {inp.duurzaamheid}
- Innovatie: {inp.innovatie}
- Samenwerking: {inp.samenwerking}

Schrijf een formeel concept (1000-1500 woorden) met deze secties:
1. Projectomschrijving
2. Probleemstelling en context
3. Oplossing en aanpak
4. Doelgroep en verwachte impact
5. Financieel overzicht (investering en eigen inbreng)
6. Waarom past dit project bij '{sub['naam']}' — match op criteria
7. Tijdlijn (indicatief)
8. Vervolgstappen

Schrijf in het Nederlands, beleidsgericht, formeel, en overtuigend. Geen markdown."""

    chat = LlmChat(
        api_key=llm_key,
        session_id=f"subsidy-app-{uuid.uuid4()}",
        system_message="Je bent een ervaren subsidie-aanvraagschrijver gespecialiseerd in Nederlandse recreatie en hospitality."
    ).with_model("openai", "gpt-5.2")

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        return {
            "subsidy": sub,
            "draft": response,
            "input": inp.model_dump(),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        logger.error(f"AI generatie fout: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== TRACKING ====================

@catalog_router.post("/track-application")
async def track_application(track: ApplicationTracking):
    """Houdt bij welke subsidies aangevraagd / toegekend zijn (voor learning loop)."""
    db = _get_db()
    doc = track.model_dump()
    doc["id"] = str(uuid.uuid4())
    doc["timestamp"] = datetime.now(timezone.utc).isoformat()
    await db.subsidy_applications.insert_one(doc)
    return {"success": True, "id": doc["id"]}


@catalog_router.get("/tracking/list")
async def list_applications(status: Optional[str] = None):
    db = _get_db()
    q = {}
    if status:
        q["status"] = status
    cursor = db.subsidy_applications.find(q, {"_id": 0}).sort("timestamp", -1).limit(100)
    out = []
    async for d in cursor:
        out.append(d)
    return out


@catalog_router.get("/tracking/stats")
async def application_stats():
    """Goedkeuringsratio en bedragen geaggregeerd."""
    db = _get_db()
    total = await db.subsidy_applications.count_documents({})
    toegekend = await db.subsidy_applications.count_documents({"status": "toegekend"})
    afgewezen = await db.subsidy_applications.count_documents({"status": "afgewezen"})
    in_proces = await db.subsidy_applications.count_documents({"status": {"$in": ["voorbereiding", "ingediend"]}})

    pipeline = [
        {"$match": {"status": "toegekend"}},
        {"$group": {"_id": None, "total_eur": {"$sum": "$bedrag_toegekend"}}},
    ]
    total_toegekend_eur = 0
    async for d in db.subsidy_applications.aggregate(pipeline):
        total_toegekend_eur = d.get("total_eur", 0) or 0

    return {
        "total_applications": total,
        "toegekend": toegekend,
        "afgewezen": afgewezen,
        "in_proces": in_proces,
        "approval_rate_pct": round(toegekend / (toegekend + afgewezen) * 100, 1) if (toegekend + afgewezen) > 0 else 0,
        "total_toegekend_eur": total_toegekend_eur,
    }
