"""
Acquisition & Potentie Engine — M&A analyse voor campings en recreatieparken.
Gericht op ACSI Broker Services en kopers/verkopers in de recreatiebranche.

Functionaliteit:
- Object-data invoer (camping/park)
- Indicatieve waardering via revenue-multipliers
- AI-gedreven regio-analyse (kansen, risico's, concurrentie)
- Subsidie-scan specifiek voor aankoop / verduurzaming / uitbreiding
- Compleet analyse-rapport (PDF / HTML)
- History per object opgeslagen in MongoDB
"""
import os
import json
import uuid
import logging
from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient

from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger("acquisition")
acquisition_router = APIRouter(prefix="/acquisition", tags=["Acquisition & Potentie"])

_db = None


def _get_db():
    global _db
    if _db is None:
        _db = AsyncIOMotorClient(os.environ['MONGO_URL'])[os.environ['DB_NAME']]
    return _db


# ==================== MODELS ====================

class AcquisitionObject(BaseModel):
    name: str
    address: str = ""
    province: str = ""
    type: str = "camping"  # camping | vakantiepark | glamping | mixed
    total_area_ha: float = 5.0
    num_units: int = 80         # plots/chalets/lodges
    pct_unit_rental: float = 60.0   # % verhuur (rest = jaarplaatsen / verkoop)
    year_last_renovation: int = 2010
    current_state: str = "matig"   # slecht | matig | goed | uitstekend
    asking_price: float = 1500000
    yearly_revenue: float = 450000
    yearly_costs: float = 280000
    occupancy_pct: float = 55.0
    seasonality: str = "voorjaar-najaar"  # heel jaar | voorjaar-najaar | zomerseizoen
    has_horeca: bool = False
    has_pool: bool = False
    has_wellness: bool = False
    usps: List[str] = []
    issues: List[str] = []
    nearby_attractions: str = ""

class AcquisitionAnalysisRequest(BaseModel):
    obj: AcquisitionObject
    perspective: str = "buyer"  # buyer | seller — beïnvloedt toon van rapport

class ValuationRange(BaseModel):
    low: float
    mid: float
    high: float
    multiplier_used: str
    rationale: str

class RegionInsight(BaseModel):
    drukte_index: str           # laag | gemiddeld | hoog | extreem
    seizoenslengte_maanden: int
    grote_attracties: List[str]
    concurrentie_dichtheid: str
    demografie: str
    trends: List[str]
    samenvatting: str

class SubsidyOpportunity(BaseModel):
    naam: str
    bron: str            # LEADER, RVO, MIA/Vamil, provincie X, etc.
    geschikt_voor: str   # aankoop | verduurzaming | uitbreiding | algemeen
    indicatief_bedrag: str
    waarom_relevant: str

class OpportunityRisk(BaseModel):
    type: str            # opportunity | risk
    titel: str
    beschrijving: str
    impact: str          # hoog | midden | laag

class AcquisitionAnalysis(BaseModel):
    object_summary: Dict[str, Any]
    valuation: ValuationRange
    region: RegionInsight
    opportunities: List[OpportunityRisk]
    risks: List[OpportunityRisk]
    upgrade_scenarios: List[Dict[str, Any]]
    subsidies: List[SubsidyOpportunity]
    recommended_partners: List[Dict[str, str]]
    investment_thesis: str
    roi_indicatief: Dict[str, Any]
    generated_at: str
    report_id: Optional[str] = None


# ==================== VALUATION HELPERS ====================

def _multiplier_for(obj: AcquisitionObject) -> tuple:
    """Bepaal een omzet-multiplier op basis van type, staat, voorzieningen.
    Returns (low, mid, high, rationale)
    """
    base_mid = {"camping": 3.2, "vakantiepark": 4.5, "glamping": 5.2, "mixed": 4.0}.get(obj.type, 3.5)

    state_adj = {"slecht": -0.8, "matig": -0.3, "goed": 0.2, "uitstekend": 0.7}.get(obj.current_state, 0)
    extras = 0
    if obj.has_horeca:
        extras += 0.3
    if obj.has_pool:
        extras += 0.4
    if obj.has_wellness:
        extras += 0.5
    occ_adj = (obj.occupancy_pct - 55) / 100  # +1pp = +0.01x

    mid = max(1.5, base_mid + state_adj + extras + occ_adj)
    low = round(mid - 0.7, 1)
    high = round(mid + 0.9, 1)
    rationale = (
        f"Basis-multiplier voor type '{obj.type}': {base_mid:.1f}x omzet. "
        f"Aanpassing staat ({obj.current_state}): {state_adj:+.1f}. "
        f"Voorzieningen-bonus: +{extras:.1f}. "
        f"Bezetting-aanpassing: {occ_adj:+.2f}."
    )
    return (round(low, 1), round(mid, 1), round(high, 1), rationale)


def calculate_valuation(obj: AcquisitionObject) -> ValuationRange:
    low_m, mid_m, high_m, rationale = _multiplier_for(obj)
    rev = max(0, obj.yearly_revenue)
    return ValuationRange(
        low=round(rev * low_m, -3),
        mid=round(rev * mid_m, -3),
        high=round(rev * high_m, -3),
        multiplier_used=f"{low_m}x – {mid_m}x – {high_m}x omzet",
        rationale=rationale,
    )


# ==================== SUBSIDY MAPPING ====================

ACQUISITION_SUBSIDIES = [
    {
        "naam": "LEADER Plattelandsontwikkeling",
        "bron": "Europese Unie / provincie",
        "geschikt_voor": "uitbreiding",
        "indicatief_bedrag": "€ 25.000 – € 200.000",
        "waarom_relevant": "LEADER ondersteunt plattelands-recreatie-initiatieven, denk aan natuurinclusieve camping-uitbreiding of toeristische routes.",
    },
    {
        "naam": "MIA / Vamil (groene investeringen)",
        "bron": "RVO Nederland",
        "geschikt_voor": "verduurzaming",
        "indicatief_bedrag": "tot 36% fiscaal voordeel",
        "waarom_relevant": "Investeringen in zonnepanelen, warmtepompen, natuurinclusief bouwen en waterbesparing zijn aftrekbaar.",
    },
    {
        "naam": "SDE++ subsidie",
        "bron": "RVO Nederland",
        "geschikt_voor": "verduurzaming",
        "indicatief_bedrag": "afhankelijk van techniek",
        "waarom_relevant": "Voor grootschalige zonnepanelen of warmtepomp-installaties op campings.",
    },
    {
        "naam": "Provinciale Recreatie & Toerisme fondsen",
        "bron": "provincies (Gelderland, Drenthe, Friesland, Zeeland, etc.)",
        "geschikt_voor": "aankoop",
        "indicatief_bedrag": "€ 10.000 – € 100.000",
        "waarom_relevant": "Diverse provincies hebben fondsen die recreatieondernemers helpen bij overname of vernieuwing van bestaande locaties.",
    },
    {
        "naam": "BMKB Borgstellingskrediet",
        "bron": "RVO / banken",
        "geschikt_voor": "aankoop",
        "indicatief_bedrag": "tot € 1.500.000 borgstelling",
        "waarom_relevant": "De overheid staat borg voor een deel van de aankoopfinanciering, waardoor banken makkelijker krediet verstrekken aan MKB-recreatieondernemers.",
    },
    {
        "naam": "WBSO innovatie-aftrek",
        "bron": "RVO Nederland",
        "geschikt_voor": "uitbreiding",
        "indicatief_bedrag": "32% loonkosten aftrek",
        "waarom_relevant": "Bij innovatieve recreatieconcepten (apps, slimme energie-systemen, AR-tours) is WBSO mogelijk.",
    },
]


def _select_subsidies(obj: AcquisitionObject) -> List[SubsidyOpportunity]:
    """Selecteer relevante subsidies op basis van objectprofiel."""
    selected = []
    # Aankoop-subsidies altijd
    for s in ACQUISITION_SUBSIDIES:
        if s["geschikt_voor"] == "aankoop":
            selected.append(SubsidyOpportunity(**s))
    # Verduurzaming als renovatie > 10 jaar oud of staat is matig/slecht
    age = max(0, datetime.now().year - obj.year_last_renovation)
    if age > 10 or obj.current_state in ("slecht", "matig"):
        for s in ACQUISITION_SUBSIDIES:
            if s["geschikt_voor"] == "verduurzaming":
                selected.append(SubsidyOpportunity(**s))
    # Uitbreiding altijd
    for s in ACQUISITION_SUBSIDIES:
        if s["geschikt_voor"] == "uitbreiding":
            selected.append(SubsidyOpportunity(**s))
    return selected


# ==================== PARTNER RECOMMENDATIONS ====================

def _recommend_partners(obj: AcquisitionObject) -> List[Dict[str, str]]:
    """Aanbevolen partners uit eigen netwerk gebaseerd op upgrade-potentieel."""
    recs = []
    if obj.current_state in ("slecht", "matig"):
        recs.append({"partner_id": "kunert-group", "naam": "Kunert Group", "reden": "Vervanging verouderde chalets met moderne, jaarrond bewoonbare units"})
        recs.append({"partner_id": "arcabo", "naam": "Arcabo", "reden": "Premium chalets voor segment-upgrade naar nachtprijzen €180+"})
    if not obj.has_wellness:
        recs.append({"partner_id": "ticra-outdoor", "naam": "Ticra Outdoor", "reden": "Hottubs & sauna's verhogen review-score en nachtprijs significant"})
    recs.append({"partner_id": "madino", "naam": "Madino", "reden": "Premium terras-meubilair — directe impact op gast-ervaring en Instagrammable content"})
    if obj.has_horeca or obj.num_units > 100:
        recs.append({"partner_id": "eijsink", "naam": "Eijsink", "reden": "POS-systeem + bestelzuilen voor horeca/receptie — verhoogt gemiddelde besteding met 25-30%"})
    if obj.type == "glamping" or obj.type == "mixed":
        recs.append({"partner_id": "campsolutions", "naam": "CampSolutions", "reden": "Glamping-uitbreiding kan bezetting & nachtprijs flink omhoog brengen"})
    return recs[:5]


# ==================== AI ANALYSIS ====================

async def _ai_region_analysis(obj: AcquisitionObject) -> Dict[str, Any]:
    """Gebruik GPT-5.2 voor regio-context. Fallback bij AI-fout."""
    llm_key = os.environ.get("EMERGENT_LLM_KEY", "")
    if not llm_key:
        return _fallback_region(obj)

    # Verrijk met data uit usage_engine (LAAG 2)
    learning_context = ""
    try:
        from usage_engine import get_regional_context
        if obj.province:
            ctx = await get_regional_context(obj.province)
            if ctx.get("top_products"):
                learning_context = f"\n\nLEERDATA — Wat parken in {obj.province} vaak kiezen:\n"
                for p in ctx["top_products"][:5]:
                    learning_context += f"- {p['name']} ({p['count']} keer gekozen)\n"
    except Exception:
        pass

    prompt = f"""Analyseer onderstaande Nederlandse recreatie-locatie als investeringsobject.
Object:
- Naam: {obj.name}
- Adres: {obj.address or 'n.v.t.'}
- Provincie: {obj.province or 'onbekend'}
- Type: {obj.type}
- Oppervlakte: {obj.total_area_ha} ha
- Aantal units/plekken: {obj.num_units}
- Vraagprijs: € {obj.asking_price:,.0f}
- Jaaromzet: € {obj.yearly_revenue:,.0f}
- Bezetting: {obj.occupancy_pct}%
- Staat: {obj.current_state}
- Seizoen: {obj.seasonality}
- Heeft horeca: {obj.has_horeca}, zwembad: {obj.has_pool}, wellness: {obj.has_wellness}
- Nabije attracties: {obj.nearby_attractions or 'onbekend'}
- USPs: {', '.join(obj.usps) if obj.usps else 'geen opgegeven'}
- Issues: {', '.join(obj.issues) if obj.issues else 'geen opgegeven'}
{learning_context}
Geef terug als VALIDE JSON (geen markdown, geen ```):
{{
  "region": {{
    "drukte_index": "laag|gemiddeld|hoog|extreem",
    "seizoenslengte_maanden": <integer 4-12>,
    "grote_attracties": ["..." (3-5 echte attracties in straal 30km)],
    "concurrentie_dichtheid": "laag|gemiddeld|hoog",
    "demografie": "<1 zin over demografie van regio en doelgroepen>",
    "trends": ["..." (3-4 huidige trends voor deze regio)],
    "samenvatting": "<2-3 zinnen samenvatting regio-potentie>"
  }},
  "opportunities": [
    {{"titel": "...", "beschrijving": "...", "impact": "hoog|midden|laag"}},
    ... (3-5 items)
  ],
  "risks": [
    {{"titel": "...", "beschrijving": "...", "impact": "hoog|midden|laag"}},
    ... (3-5 items)
  ],
  "upgrade_scenarios": [
    {{"naam": "Conservatief", "investering": <euro>, "uitleg": "...", "verwachte_omzet_uplift_pct": <int>}},
    {{"naam": "Gemiddeld", "investering": <euro>, "uitleg": "...", "verwachte_omzet_uplift_pct": <int>}},
    {{"naam": "Premium", "investering": <euro>, "uitleg": "...", "verwachte_omzet_uplift_pct": <int>}}
  ],
  "investment_thesis": "<3-4 zinnen, zakelijk, concrete onderbouwing waarom (of waarom niet) dit een interessant object is>"
}}

Wees concreet en realistisch. Gebruik kennis van Nederlandse recreatiemarkt 2026. Geen mock-data."""

    try:
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"acquisition-{uuid.uuid4()}",
            system_message="Je bent een senior M&A-adviseur gespecialiseerd in Nederlandse recreatie en hospitality (campings, vakantieparken, glamping). Je werkt voor RECRA Solutions × ACSI Broker Services."
        ).with_model("openai", "gpt-5.2")
        response = await chat.send_message(UserMessage(text=prompt))
        text = response.strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
        return json.loads(text)
    except Exception as e:
        logger.warning(f"AI analyse fallback: {e}")
        return _fallback_region(obj)


def _fallback_region(obj: AcquisitionObject) -> Dict[str, Any]:
    """Statische fallback als AI niet beschikbaar is."""
    return {
        "region": {
            "drukte_index": "gemiddeld",
            "seizoenslengte_maanden": 7 if obj.seasonality == "voorjaar-najaar" else 10 if obj.seasonality == "heel jaar" else 4,
            "grote_attracties": ["Lokale natuurgebieden", "Cultuurhistorische sites", "Watersport-locaties"],
            "concurrentie_dichtheid": "gemiddeld",
            "demografie": "Mix van families, senioren en jongere stellen — afhankelijk van regio.",
            "trends": ["Toename van glamping-vraag", "Premiumisatie verhuur", "Duurzaamheid als eis", "Korte verblijven (3-4 dagen)"],
            "samenvatting": "Object heeft potentie afhankelijk van investeringen in voorzieningen en marketing.",
        },
        "opportunities": [
            {"titel": "Premiumisatie", "beschrijving": "Upgrade naar premium accommodaties (lodges, chalets met wellness) verhoogt nachtprijs significant.", "impact": "hoog"},
            {"titel": "Seizoens-verlenging", "beschrijving": "Investering in jaarrond bewoonbare units verlengt het seizoen.", "impact": "midden"},
            {"titel": "Direct boeken", "beschrijving": "Eigen booking-engine + bestelzuilen op het park verhogen marge en gast-ervaring.", "impact": "midden"},
        ],
        "risks": [
            {"titel": "Verouderde infrastructuur", "beschrijving": "Verouderde sanitair, electra of waterleidingen kunnen verborgen kosten zijn.", "impact": "hoog"},
            {"titel": "Vergunningen", "beschrijving": "Bestemmingsplan-beperkingen kunnen uitbreiding tegenhouden.", "impact": "midden"},
            {"titel": "Concurrentie", "beschrijving": "Nabije parken die wel hebben geïnvesteerd, kunnen bezetting drukken.", "impact": "midden"},
        ],
        "upgrade_scenarios": [
            {"naam": "Conservatief", "investering": 250000, "uitleg": "Basis-renovatie sanitair + cosmetische updates", "verwachte_omzet_uplift_pct": 12},
            {"naam": "Gemiddeld", "investering": 850000, "uitleg": "Renovatie + 8 nieuwe chalets + wellness-toevoeging", "verwachte_omzet_uplift_pct": 35},
            {"naam": "Premium", "investering": 2500000, "uitleg": "Volledige make-over: premium chalets, wellness center, horeca-upgrade, branding", "verwachte_omzet_uplift_pct": 80},
        ],
        "investment_thesis": "Het object biedt een fundament voor groei in een markt met aanhoudende vraag naar Nederlandse recreatie. De huidige staat vraagt om gerichte investeringen — bij een goed uitgevoerde upgrade-strategie is een rendement-uplift van 30-80% realistisch.",
    }


# ==================== MAIN ANALYZE ====================

@acquisition_router.post("/analyze", response_model=AcquisitionAnalysis)
async def analyze_object(req: AcquisitionAnalysisRequest):
    obj = req.obj
    valuation = calculate_valuation(obj)
    ai_data = await _ai_region_analysis(obj)
    subsidies = _select_subsidies(obj)
    partners = _recommend_partners(obj)

    # Cap & cast AI lists
    opportunities = [OpportunityRisk(type="opportunity", **o) for o in ai_data.get("opportunities", [])][:5]
    risks = [OpportunityRisk(type="risk", **r) for r in ai_data.get("risks", [])][:5]
    region = RegionInsight(**ai_data.get("region", {}))

    # ROI indicatief: gebruik gemiddelde upgrade scenario
    scenarios = ai_data.get("upgrade_scenarios", [])
    gemiddeld = next((s for s in scenarios if s.get("naam", "").lower() == "gemiddeld"), scenarios[1] if len(scenarios) > 1 else None)
    roi = {}
    if gemiddeld:
        invest = gemiddeld.get("investering", 0)
        uplift_pct = gemiddeld.get("verwachte_omzet_uplift_pct", 0)
        uplift_eur = obj.yearly_revenue * uplift_pct / 100
        margin = obj.yearly_revenue - obj.yearly_costs
        new_margin = margin + uplift_eur
        terugverdien = round(invest / uplift_eur, 1) if uplift_eur > 0 else None
        roi = {
            "scenario": "Gemiddeld",
            "investering": invest,
            "omzet_uplift_eur": round(uplift_eur, 0),
            "nieuwe_marge_eur": round(new_margin, 0),
            "terugverdientijd_jaren": terugverdien,
        }

    analysis = AcquisitionAnalysis(
        object_summary={
            "name": obj.name, "address": obj.address, "type": obj.type,
            "asking_price": obj.asking_price, "yearly_revenue": obj.yearly_revenue,
            "num_units": obj.num_units, "occupancy_pct": obj.occupancy_pct,
            "current_state": obj.current_state,
        },
        valuation=valuation,
        region=region,
        opportunities=opportunities,
        risks=risks,
        upgrade_scenarios=scenarios[:3],
        subsidies=subsidies,
        recommended_partners=partners,
        investment_thesis=ai_data.get("investment_thesis", ""),
        roi_indicatief=roi,
        generated_at=datetime.now().isoformat(),
    )

    # Save to MongoDB history (best-effort)
    try:
        db = _get_db()
        report_id = str(uuid.uuid4())
        doc = {
            "id": report_id,
            "name": obj.name,
            "address": obj.address,
            "type": obj.type,
            "perspective": req.perspective,
            "asking_price": obj.asking_price,
            "yearly_revenue": obj.yearly_revenue,
            "valuation_mid": valuation.mid,
            "generated_at": analysis.generated_at,
            "analysis": analysis.model_dump(),
        }
        await db.acquisition_reports.insert_one(doc)
        analysis.report_id = report_id
        return analysis
    except Exception as e:
        logger.warning(f"Could not persist acquisition report: {e}")
        return analysis


class AcquisitionPdfRequest(BaseModel):
    analysis: Dict[str, Any]


@acquisition_router.post("/pdf")
async def generate_pdf(req: AcquisitionPdfRequest):
    """Genereer een PDF-rapport (HTML output, frontend kan printen naar PDF)."""
    analysis = req.analysis or {}
    if not analysis.get("object_summary"):
        raise HTTPException(status_code=400, detail="Analysis ontbreekt of incompleet")
    obj = analysis.get("object_summary", {})
    val = analysis.get("valuation", {})
    region = analysis.get("region", {})
    subsidies = analysis.get("subsidies", [])
    partners = analysis.get("recommended_partners", [])
    scenarios = analysis.get("upgrade_scenarios", [])
    opps = analysis.get("opportunities", [])
    risks = analysis.get("risks", [])
    roi = analysis.get("roi_indicatief", {})

    subsidies_html = "".join([
        f"<div class='subsidy-card'><strong>{s['naam']}</strong><div class='small'>{s['bron']} · {s['geschikt_voor']}</div><p>{s['waarom_relevant']}</p><div class='bedrag'>{s['indicatief_bedrag']}</div></div>"
        for s in subsidies
    ])
    scenarios_html = "".join([
        f"<tr><td><strong>{s.get('naam','')}</strong></td><td>€ {s.get('investering',0):,.0f}</td><td>+{s.get('verwachte_omzet_uplift_pct',0)}%</td><td>{s.get('uitleg','')}</td></tr>"
        for s in scenarios
    ])
    opps_html = "".join([f"<li><strong>{o['titel']}</strong> ({o['impact']}) — {o['beschrijving']}</li>" for o in opps])
    risks_html = "".join([f"<li><strong>{r['titel']}</strong> ({r['impact']}) — {r['beschrijving']}</li>" for r in risks])
    partners_html = "".join([f"<div class='partner'><strong>{p['naam']}</strong><p>{p['reden']}</p></div>" for p in partners])

    html = f"""<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Acquisitie-rapport {obj.get('name','')}</title>
<style>
body {{ font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #244628; max-width: 900px; margin: 0 auto; }}
.header {{ text-align: center; padding-bottom: 20px; border-bottom: 3px solid #70C26C; margin-bottom: 30px; }}
.logo {{ font-size: 28px; font-weight: bold; }}
.subtitle {{ color: #70C26C; font-size: 14px; }}
h1 {{ font-size: 24px; margin: 25px 0 10px; }}
h2 {{ font-size: 16px; color: #244628; border-bottom: 1px solid #e5e2d9; padding-bottom: 6px; margin-top: 25px; }}
.hero {{ background: #f0f9ed; border: 1px solid #70C26C; border-radius: 12px; padding: 16px; margin: 16px 0; }}
.valuation {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }}
.val-card {{ background: #fafaf7; border: 1px solid #e5e2d9; border-radius: 8px; padding: 12px; text-align: center; }}
.val-card .label {{ font-size: 10px; color: #777; text-transform: uppercase; }}
.val-card .value {{ font-size: 18px; font-weight: bold; }}
.val-card.mid {{ background: #244628; color: white; border-color: #244628; }}
.val-card.mid .value {{ color: #70C26C; font-size: 22px; }}
table {{ width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 12px; }}
th {{ background: #244628; color: white; padding: 8px; text-align: left; }}
td {{ padding: 8px; border-bottom: 1px solid #e5e2d9; }}
.subsidy-card {{ background: #fff; border: 1px solid #e5e2d9; border-radius: 8px; padding: 12px; margin: 6px 0; }}
.subsidy-card .small {{ font-size: 10px; color: #777; }}
.bedrag {{ color: #70C26C; font-weight: bold; font-size: 12px; }}
ul {{ font-size: 12px; }}
.partner {{ background: #f9f7ee; border-left: 3px solid #70C26C; padding: 10px; margin: 6px 0; }}
.partner p {{ font-size: 11px; color: #555; margin: 4px 0 0; }}
.thesis {{ background: #fffbeb; border: 1px solid #fbbf24; border-radius: 8px; padding: 14px; font-style: italic; }}
.footer {{ margin-top: 40px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #e5e2d9; padding-top: 16px; }}
</style></head><body>
<div class="header">
  <div class="logo">RECRA Solutions × ACSI Broker Services</div>
  <div class="subtitle">Acquisitie- &amp; Potentie-Analyse</div>
</div>

<div class="hero">
  <h1 style="margin:0">{obj.get('name','')}</h1>
  <p style="margin:4px 0 0; color:#555">{obj.get('address','')} · {obj.get('type','').title()} · {obj.get('num_units',0)} units · {obj.get('occupancy_pct',0)}% bezetting</p>
</div>

<h2>Indicatieve Waardering</h2>
<div class="valuation">
  <div class="val-card"><div class="label">Conservatief</div><div class="value">€ {val.get('low',0):,.0f}</div></div>
  <div class="val-card mid"><div class="label">Indicatie</div><div class="value">€ {val.get('mid',0):,.0f}</div></div>
  <div class="val-card"><div class="label">Optimistisch</div><div class="value">€ {val.get('high',0):,.0f}</div></div>
</div>
<p style="font-size:11px; color:#777"><strong>Multiplier:</strong> {val.get('multiplier_used','')} · <strong>Vraagprijs:</strong> € {obj.get('asking_price',0):,.0f}</p>
<p style="font-size:11px; color:#777">{val.get('rationale','')}</p>

<h2>Investment Thesis</h2>
<div class="thesis">{analysis.get('investment_thesis','')}</div>

<h2>Regio-analyse</h2>
<table>
  <tr><th>Drukte</th><td>{region.get('drukte_index','-')}</td></tr>
  <tr><th>Seizoen</th><td>{region.get('seizoenslengte_maanden',0)} mnd</td></tr>
  <tr><th>Concurrentie</th><td>{region.get('concurrentie_dichtheid','-')}</td></tr>
  <tr><th>Demografie</th><td>{region.get('demografie','-')}</td></tr>
  <tr><th>Attracties</th><td>{', '.join(region.get('grote_attracties',[]))}</td></tr>
</table>
<p>{region.get('samenvatting','')}</p>

<h2>Upgrade-scenario's</h2>
<table>
  <thead><tr><th>Scenario</th><th>Investering</th><th>Omzet uplift</th><th>Toelichting</th></tr></thead>
  <tbody>{scenarios_html}</tbody>
</table>

<h2>ROI Indicatief (scenario Gemiddeld)</h2>
<p>Investering: € {roi.get('investering',0):,.0f} · Omzet-uplift: € {roi.get('omzet_uplift_eur',0):,.0f} · Terugverdientijd: {roi.get('terugverdientijd_jaren','-')} jaar</p>

<h2>Kansen</h2>
<ul>{opps_html}</ul>

<h2>Risico's</h2>
<ul>{risks_html}</ul>

<h2>Subsidie-mogelijkheden</h2>
{subsidies_html}

<h2>Aanbevolen partners (uit netwerk)</h2>
{partners_html}

<div class="footer">
  RECRA Solutions × ACSI Broker Services — Indicatief rapport, geen bindende waardering. Gegenereerd op {datetime.now().strftime('%d-%m-%Y %H:%M')}.
</div>
</body></html>"""

    return {
        "html": html,
        "project_name": f"Acquisitie {obj.get('name','rapport')}",
    }


# ==================== HISTORY ENDPOINTS ====================

@acquisition_router.get("/reports")
async def list_reports(limit: int = 50, q: str = ""):
    """Lijst van eerdere acquisitie-rapporten (summary)."""
    db = _get_db()
    query = {}
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    cursor = db.acquisition_reports.find(
        query,
        {"_id": 0, "id": 1, "name": 1, "address": 1, "type": 1, "perspective": 1, "asking_price": 1, "yearly_revenue": 1, "valuation_mid": 1, "generated_at": 1},
    ).sort("generated_at", -1).limit(limit)
    out = []
    async for d in cursor:
        out.append(d)
    return out


@acquisition_router.get("/reports/{report_id}")
async def get_report(report_id: str):
    """Volledig rapport ophalen uit history."""
    db = _get_db()
    doc = await db.acquisition_reports.find_one({"id": report_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Rapport niet gevonden")
    return doc


@acquisition_router.delete("/reports/{report_id}")
async def delete_report(report_id: str):
    db = _get_db()
    res = await db.acquisition_reports.delete_one({"id": report_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Rapport niet gevonden")
    return {"success": True, "id": report_id}
