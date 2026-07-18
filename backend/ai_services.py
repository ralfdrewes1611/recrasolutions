"""
RECRA AI Services — Excel import, Website scraper, Floor plan analysis, Quote text generation
"""
import os
import json
import uuid
import logging
import io
import csv
import httpx
from bs4 import BeautifulSoup
from openpyxl import load_workbook
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger("ai_services")
ai_router = APIRouter(prefix="/api/ai")


def get_chat(system_message: str) -> LlmChat:
    llm_key = os.environ.get('EMERGENT_LLM_KEY')
    if not llm_key:
        raise HTTPException(status_code=500, detail="AI niet geconfigureerd (EMERGENT_LLM_KEY ontbreekt)")
    return LlmChat(
        api_key=llm_key,
        session_id=f"recra-ai-{uuid.uuid4()}",
        system_message=system_message
    ).with_model("openai", "gpt-5.2")


def parse_json_response(response: str) -> Any:
    """Extract JSON from AI response, handles markdown code blocks."""
    text = response.strip()
    if '```json' in text:
        text = text.split('```json')[1].split('```')[0].strip()
    elif '```' in text:
        text = text.split('```')[1].split('```')[0].strip()
    
    # Try array first, then object
    for start_char, end_char in [('[', ']'), ('{', '}')]:
        start = text.find(start_char)
        end = text.rfind(end_char)
        if start >= 0 and end > start:
            try:
                return json.loads(text[start:end + 1])
            except json.JSONDecodeError:
                continue
    raise ValueError(f"Could not parse JSON from: {text[:200]}")


# ─── 1. EXCEL / CSV IMPORT ─────────────────────────────────────

class ImportedProduct(BaseModel):
    name: str
    category: str = "overig"
    description: str = ""
    price_purchase: float = 0
    price_lease_monthly: float = 0
    installation_cost: float = 0
    maintenance_yearly: float = 0
    dimensions_width: float = 1
    dimensions_height: float = 1
    confidence: float = 1.0


class ImportPreview(BaseModel):
    products: List[ImportedProduct]
    column_mapping: Dict[str, str]
    raw_headers: List[str]
    total_rows: int


@ai_router.post("/import-products", response_model=ImportPreview)
async def import_products_file(file: UploadFile = File(...)):
    """Upload Excel/CSV → AI herkent kolommen → geeft preview van producten."""
    
    content = await file.read()
    filename = file.filename.lower()
    
    # Read file into rows
    headers = []
    rows = []
    
    if filename.endswith(('.xlsx', '.xls')):
        wb = load_workbook(io.BytesIO(content), read_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        if not all_rows:
            raise HTTPException(status_code=400, detail="Leeg bestand")
        headers = [str(h or '').strip() for h in all_rows[0]]
        rows = [[str(c or '') for c in row] for row in all_rows[1:] if any(c for c in row)]
        wb.close()
    elif filename.endswith('.csv'):
        text = content.decode('utf-8-sig')
        reader = csv.reader(io.StringIO(text), delimiter=';')
        all_rows = list(reader)
        if not all_rows:
            # Try comma delimiter
            reader = csv.reader(io.StringIO(text), delimiter=',')
            all_rows = list(reader)
        if not all_rows:
            raise HTTPException(status_code=400, detail="Leeg bestand")
        headers = [h.strip() for h in all_rows[0]]
        rows = [row for row in all_rows[1:] if any(c.strip() for c in row)]
    else:
        raise HTTPException(status_code=400, detail="Alleen .xlsx, .xls of .csv bestanden worden ondersteund")
    
    if not rows:
        raise HTTPException(status_code=400, detail="Geen data gevonden in het bestand")
    
    # Send headers + sample data to AI for column mapping
    sample_data = rows[:5]
    sample_text = f"Headers: {headers}\n\nVoorbeeld data (eerste {len(sample_data)} rijen):\n"
    for i, row in enumerate(sample_data):
        sample_text += f"Rij {i+1}: {dict(zip(headers, row))}\n"
    
    chat = get_chat("""Je bent een expert in data-import voor recreatieparken. 
    Analyseer de kolomnamen en data, en map ze naar het RECRA productschema.
    
    Mogelijke velden: name, category, description, price_purchase, price_lease_monthly, 
    installation_cost, maintenance_yearly, dimensions_width, dimensions_height
    
    Mogelijke categorieën: sanitair, slagboom, camera, wifi, verlichting, betaalsysteem, 
    toegangscontrole, douchelezer, energie, overig
    
    Geef je antwoord als JSON:
    {
        "column_mapping": {"originele_kolomnaam": "recra_veld", ...},
        "category_guess": "meest waarschijnlijke categorie voor deze producten"
    }
    
    Map alleen kolommen die je zeker herkent. Onbekende kolommen negeer je.""")
    
    response = await chat.send_message(UserMessage(text=sample_text))
    mapping_result = parse_json_response(response)
    column_mapping = mapping_result.get("column_mapping", {})
    default_category = mapping_result.get("category_guess", "overig")
    
    # Apply mapping to all rows
    products = []
    for row in rows:
        row_dict = dict(zip(headers, row))
        product_data = {"category": default_category}
        
        for orig_col, target_field in column_mapping.items():
            value = row_dict.get(orig_col, "")
            if not value:
                continue
            
            if target_field in ('price_purchase', 'price_lease_monthly', 'installation_cost', 
                                'maintenance_yearly', 'dimensions_width', 'dimensions_height'):
                # Parse number (handles €, comma, etc.)
                cleaned = value.replace('€', '').replace('.', '').replace(',', '.').strip()
                try:
                    product_data[target_field] = float(cleaned)
                except ValueError:
                    pass
            else:
                product_data[target_field] = value.strip()
        
        if product_data.get('name'):
            products.append(ImportedProduct(**{
                **{"name": "", "category": default_category},
                **product_data,
                "confidence": 0.9 if 'name' in column_mapping.values() else 0.5,
            }))
    
    return ImportPreview(
        products=products,
        column_mapping=column_mapping,
        raw_headers=headers,
        total_rows=len(rows),
    )


class ConfirmImportRequest(BaseModel):
    products: List[ImportedProduct]


@ai_router.post("/import-products/confirm")
async def confirm_import_products(request: ConfirmImportRequest):
    """Bevestig en sla geïmporteerde producten op in de database."""
    from motor.motor_asyncio import AsyncIOMotorClient
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db_local = client[os.environ['DB_NAME']]
    
    saved = 0
    for product in request.products:
        doc = {
            "id": str(uuid.uuid4()),
            "name": product.name,
            "category": product.category,
            "description": product.description,
            "price_purchase": product.price_purchase,
            "price_lease_monthly": product.price_lease_monthly,
            "installation_cost": product.installation_cost,
            "maintenance_yearly": product.maintenance_yearly,
            "dimensions": {"width": product.dimensions_width, "height": product.dimensions_height},
            "icon": "package",
            "color": "#70C26C",
            "created_at": __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),
        }
        await db_local.products.insert_one(doc)
        saved += 1
    
    client.close()
    return {"saved": saved, "message": f"{saved} producten geïmporteerd"}


# ─── 2. WEBSITE SCRAPER ────────────────────────────────────────

class ScrapeRequest(BaseModel):
    url: str


class ScrapedProduct(BaseModel):
    name: str = ""
    description: str = ""
    price: float = 0
    dimensions_width: float = 1
    dimensions_height: float = 1
    category: str = "overig"
    source_url: str = ""
    image_url: str = ""


class ScrapeResult(BaseModel):
    products: List[ScrapedProduct]
    page_title: str = ""
    source_url: str = ""


@ai_router.post("/scrape-products", response_model=ScrapeResult)
async def scrape_products(request: ScrapeRequest):
    """Scrape een product-pagina en gebruik AI om productinfo te extraheren."""
    
    url = request.url
    if not url.startswith('http'):
        url = 'https://' + url
    
    # Fetch the page
    async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as client:
        try:
            resp = await client.get(url, headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            })
            resp.raise_for_status()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Kon pagina niet laden: {str(e)}")
    
    # Parse HTML
    soup = BeautifulSoup(resp.text, 'html.parser')
    
    # Remove scripts, styles
    for tag in soup(['script', 'style', 'nav', 'footer', 'header']):
        tag.decompose()
    
    page_title = soup.title.string if soup.title else ""
    
    # Get text content (limit to avoid token overflow)
    text_content = soup.get_text(separator='\n', strip=True)[:6000]
    
    # Get images
    images = []
    for img in soup.find_all('img', src=True)[:10]:
        src = img['src']
        if src.startswith('//'):
            src = 'https:' + src
        elif src.startswith('/'):
            from urllib.parse import urlparse
            parsed = urlparse(url)
            src = f"{parsed.scheme}://{parsed.netloc}{src}"
        alt = img.get('alt', '')
        images.append(f"{alt}: {src}")
    
    # Send to AI for extraction
    chat = get_chat("""Je bent een expert in het extraheren van productinformatie uit webpagina's voor recreatieparken.
    
    Analyseer de tekst en afbeeldingen van de pagina en extraheer alle producten die je vindt.
    
    Voor elk product, geef:
    - name: productnaam
    - description: korte beschrijving
    - price: aankoopprijs in euro (0 als niet gevonden)
    - dimensions_width: breedte in meters (schat als niet gevonden)
    - dimensions_height: diepte/lengte in meters (schat als niet gevonden)
    - category: kies uit sanitair, slagboom, camera, wifi, verlichting, betaalsysteem, toegangscontrole, douchelezer, energie, overig
    - image_url: URL van productafbeelding (als gevonden)
    
    Geef je antwoord als JSON array:
    [{"name": "...", "description": "...", "price": 0, "dimensions_width": 1, "dimensions_height": 1, "category": "overig", "image_url": ""}]
    
    Geef alleen echte producten terug, geen navigatie-items of categorieën.""")
    
    prompt = f"Pagina URL: {url}\nTitel: {page_title}\n\nTekst:\n{text_content}\n\nAfbeeldingen:\n" + "\n".join(images)
    
    response = await chat.send_message(UserMessage(text=prompt))
    
    try:
        products_data = parse_json_response(response)
        if not isinstance(products_data, list):
            products_data = [products_data]
        
        products = [ScrapedProduct(
            **{k: v for k, v in p.items() if k in ScrapedProduct.model_fields},
            source_url=url
        ) for p in products_data]
    except Exception as e:
        logger.error(f"Scrape parse error: {e}")
        products = []
    
    return ScrapeResult(
        products=products,
        page_title=page_title,
        source_url=url,
    )


# ─── 3. AI QUOTE TEXT GENERATION ───────────────────────────────

class QuoteTextRequest(BaseModel):
    project_name: str
    project_type: str
    num_spots: int
    products: List[Dict[str, Any]]
    total_investment: float
    lease_monthly: float


class QuoteTextResponse(BaseModel):
    intro: str
    body: str
    closing: str


@ai_router.post("/generate-quote-text", response_model=QuoteTextResponse)
async def generate_quote_text(request: QuoteTextRequest):
    """Genereer een professionele offertetekst in het Nederlands."""
    
    product_summary = "\n".join([
        f"- {p.get('name', '')}: {p.get('quantity', 1)}x (€{p.get('price', 0):,.0f})"
        for p in request.products
    ])
    
    chat = get_chat("""Je bent een professionele offerteschrijver voor RECRA Solutions, 
    specialist in recreatieparken en campings.
    
    Schrijf een overtuigende maar zakelijke offertetekst in het Nederlands.
    Gebruik een professionele toon, benoem de voordelen voor de klant.
    
    Geef je antwoord als JSON:
    {
        "intro": "Inleidende alinea (2-3 zinnen, persoonlijke aanspraak, verwijs naar het project)",
        "body": "Hoofdtekst (3-4 alinea's: samenvatting oplossing, technische highlights, service/SLA)",
        "closing": "Afsluiting (2 zinnen, call to action, contactinfo RECRA Solutions)"
    }""")
    
    prompt = f"""Schrijf een offerte voor:
Projectnaam: {request.project_name}
Type: {request.project_type}
Standplaatsen: {request.num_spots}

Producten:
{product_summary}

Totaal investering: €{request.total_investment:,.0f}
Operational Lease: €{request.lease_monthly:,.0f}/maand (60 maanden incl. SLA)"""
    
    response = await chat.send_message(UserMessage(text=prompt))
    
    try:
        result = parse_json_response(response)
        return QuoteTextResponse(**result)
    except Exception as e:
        logger.error(f"Quote text error: {e}")
        return QuoteTextResponse(
            intro=f"Geachte klant, graag presenteren wij u onze offerte voor {request.project_name}.",
            body=f"Op basis van uw wensen hebben wij een complete configuratie samengesteld voor {request.num_spots} standplaatsen. De totale investering bedraagt €{request.total_investment:,.0f}, of €{request.lease_monthly:,.0f} per maand via Operational Lease (60 maanden incl. SLA).",
            closing="Wij gaan graag met u in gesprek om deze offerte verder te bespreken. Neem contact op met RECRA Solutions."
        )


# ─── 3b. MULTI-PHOTO AI SCAN ──────────────────────────────────

class MultiPhotoScanRequest(BaseModel):
    images_base64: List[str]
    context: str = ""
    flow_type: str = "camping"


class ScanObservation(BaseModel):
    area: str
    staat: str = "matig"
    bevinding: str = ""


class ScanRecommendation(BaseModel):
    titel: str
    prioriteit: str = "middel"
    beschrijving: str = ""
    indicatieve_kosten: str = ""


class MultiPhotoScanResult(BaseModel):
    overall_condition: str = "matig"
    summary: str = ""
    observations: List[ScanObservation] = []
    recommendations: List[ScanRecommendation] = []
    investment_range: str = ""
    recra_modules: List[str] = []
    photos_analyzed: int = 0


@ai_router.post("/multi-photo-scan", response_model=MultiPhotoScanResult)
async def multi_photo_scan(request: MultiPhotoScanRequest):
    """Analyseer meerdere foto's van een terrein/gebouw samen en geef gecombineerd AI-advies."""
    if len(request.images_base64) < 2:
        raise HTTPException(status_code=400, detail="Upload minimaal 2 foto's voor een multi-camera scan")
    if len(request.images_base64) > 8:
        raise HTTPException(status_code=400, detail="Maximaal 8 foto's per scan")

    chat = get_chat(f"""Je bent een expert-inspecteur voor recreatiebedrijven (campings, vakantieparken, FEC's, horeca) namens RECRA Solutions.

Je krijgt MEERDERE foto's van hetzelfde object ({request.flow_type}). Analyseer ALLE foto's SAMEN als één inspectie:
1. Beoordeel per zichtbaar gebied/onderdeel de staat (uitstekend/goed/matig/slecht)
2. Combineer bevindingen over de foto's heen tot één totaalbeeld
3. Geef concrete verbeter-aanbevelingen met prioriteit (hoog/middel/laag) en indicatieve kosten in euro's
4. Verwijs waar logisch naar RECRA-modules: "Recreatie Infra" (sanitair, slagbomen, camera's, WiFi), "Chalet & Stay" (units), "FEC & Experience" (attracties), "Horeca & Bar" (kassa's, bar), "Subsidie Check", "Acquisitie & Potentie"

Geef je antwoord als JSON:
{{
  "overall_condition": "uitstekend|goed|matig|slecht",
  "summary": "3-4 zinnen totaalbeeld over alle foto's samen, in het Nederlands",
  "observations": [{{"area": "bv. Sanitairgebouw", "staat": "matig", "bevinding": "wat je ziet op de foto's"}}],
  "recommendations": [{{"titel": "...", "prioriteit": "hoog|middel|laag", "beschrijving": "...", "indicatieve_kosten": "€ 10.000 - € 25.000"}}],
  "investment_range": "€ 50.000 - € 150.000",
  "recra_modules": ["Recreatie Infra", "Subsidie Check"]
}}""")

    contents = []
    for img in request.images_base64:
        b64 = img.split(',')[1] if ',' in img else img
        contents.append(ImageContent(image_base64=b64))

    prompt = f"Analyseer deze {len(contents)} foto's van een {request.flow_type} als één gecombineerde inspectie."
    if request.context.strip():
        prompt += f"\n\nExtra context van de eigenaar: {request.context.strip()}"

    response = await chat.send_message(UserMessage(text=prompt, file_contents=contents))

    try:
        result = parse_json_response(response)
        return MultiPhotoScanResult(
            overall_condition=result.get("overall_condition", "matig"),
            summary=result.get("summary", ""),
            observations=[ScanObservation(**o) for o in result.get("observations", [])],
            recommendations=[ScanRecommendation(**r) for r in result.get("recommendations", [])],
            investment_range=result.get("investment_range", ""),
            recra_modules=result.get("recra_modules", []),
            photos_analyzed=len(contents),
        )
    except Exception as e:
        logger.error(f"Multi-photo scan parse error: {e}")
        raise HTTPException(status_code=500, detail="AI-analyse kon niet worden verwerkt, probeer opnieuw")


# ─── 3c. CAMERA COVERAGE ADVIES ───────────────────────────────

class CameraCoverageRequest(BaseModel):
    terrain_width_m: float
    terrain_height_m: float
    coverage_pct: float
    covered_m2: float
    night_mode: bool = False
    cameras: List[dict]
    zones: List[dict] = []


class CameraCoverageAdvice(BaseModel):
    score: str = "voldoende"
    samenvatting: str = ""
    gaten: List[str] = []
    aanbevelingen: List[str] = []


@ai_router.post("/camera-coverage-advice", response_model=CameraCoverageAdvice)
async def camera_coverage_advice(request: CameraCoverageRequest):
    """AI-analyse van camera-dekking op het 2D-terreinplan (CCTV design advies)."""
    if not request.cameras:
        raise HTTPException(status_code=400, detail="Plaats minimaal 1 camera op het plan")

    chat = get_chat("""Je bent CCTV-ontwerpexpert voor recreatieparken en campings (specialist in UniFi Protect camera's).

Beoordeel het cameraplan op een terrein. Coördinaten: (0,0) = linksboven, x naar rechts, y naar beneden. Richting in graden: 0° = naar boven (noord), 90° = rechts (oost), 180° = onder (zuid), 270° = links (west).

Belangrijke principes voor recreatieparken: entree/slagboom altijd gedekt (bij voorkeur met LPR-kentekencamera), terreinranden en achteringangen, sanitairgebouwen en horeca-omgeving, overlap tussen camera's vermijden, privacy van standplaatsen respecteren (geen camera's gericht op verblijfsplekken).

Beschikbare UniFi camera's om aan te bevelen: G5 Bullet (85°/30m, €139), G5 Dome Ultra (120°/20m vandaalbestendig, €139), G5 Pro (90°/40m 4K zoom, €399), G5 Turret Ultra (102°/25m, €159), AI LPR kenteken (25°/30m, €549).

Antwoord als JSON in het Nederlands:
{
  "score": "goed|voldoende|onvoldoende",
  "samenvatting": "2-3 zinnen totaalbeeld van de dekking",
  "gaten": ["concrete dekkingsgaten met locatie-aanduiding, bv 'Noordwest-hoek (0-30m) ongedekt'"],
  "aanbevelingen": ["concrete acties: welke camera bijplaatsen/draaien, waar en waarom, max 4"]
}""")

    cams_txt = "\n".join(
        f"- {c.get('name')}: positie ({c.get('x_m')}m, {c.get('y_m')}m), richting {c.get('richting_graden')}°, beeldhoek {c.get('fov_graden')}°, bereik {c.get('bereik_m')}m"
        for c in request.cameras
    )
    zones_txt = ", ".join(z.get("type", "zone") for z in request.zones) or "geen zones getekend"

    prompt = f"""Terrein: {request.terrain_width_m:.0f}m breed x {request.terrain_height_m:.0f}m diep ({request.terrain_width_m * request.terrain_height_m:.0f} m²).
Modus: {'NACHT (IR-bereik telt)' if request.night_mode else 'dag'}.
Dekking: {request.coverage_pct:.0f}% ({request.covered_m2:.0f} m² gedekt).
Zones op het plan: {zones_txt}.

Geplaatste camera's:
{cams_txt}

Beoordeel dit cameraplan."""

    response = await chat.send_message(UserMessage(text=prompt))
    try:
        result = parse_json_response(response)
        return CameraCoverageAdvice(
            score=result.get("score", "voldoende"),
            samenvatting=result.get("samenvatting", ""),
            gaten=result.get("gaten", []),
            aanbevelingen=result.get("aanbevelingen", []),
        )
    except Exception as e:
        logger.error(f"Camera coverage advice parse error: {e}")
        raise HTTPException(status_code=500, detail="AI-advies kon niet worden verwerkt, probeer opnieuw")


# ─── 4. ENHANCED FLOOR PLAN ANALYSIS ──────────────────────────

class FloorPlanAnalysisRequest(BaseModel):
    image_base64: str
    project_type: str = "camping"
    canvas_width: int = 1000
    canvas_height: int = 700


class DetectedZone(BaseModel):
    name: str
    type: str
    color: str
    points: List[Dict[str, float]]


class FloorPlanResult(BaseModel):
    zones: List[DetectedZone]
    estimated_spots: int = 0
    suggested_scale: float = 0.1
    suggestions: List[str] = []


@ai_router.post("/analyze-floorplan-smart", response_model=FloorPlanResult)
async def analyze_floorplan_smart(request: FloorPlanAnalysisRequest):
    """Analyseer plattegrond met Vision AI en genereer zones op het canvas."""
    
    chat = get_chat(f"""Je bent een expert in het analyseren van plattegronden voor recreatieparken.
    
    Analyseer de afbeelding en identificeer:
    1. Wegen/paden (type: toegangsweg, kleur: #9ca3af)
    2. Standplaatsen/kavels (type: standplaats, kleur: #70C26C)
    3. Sanitairgebouwen (type: sanitair, kleur: #0ea5e9)
    4. Speeltuinen/faciliteiten (type: faciliteit, kleur: #f59e0b)
    5. Water/vijvers (type: water, kleur: #3b82f6)
    6. Bomen/groen (type: groen, kleur: #166534)
    
    Het canvas is {request.canvas_width}x{request.canvas_height} pixels.
    Geef per zone de hoekpunten als pixels binnen het canvas.
    
    Geef je antwoord als JSON:
    {{
        "zones": [
            {{"name": "Naam", "type": "type", "color": "#kleur", "points": [{{"x": 0, "y": 0}}, ...]}}
        ],
        "estimated_spots": getal,
        "suggested_scale": meter_per_pixel (bijv 0.1 = 10m per 100px),
        "suggestions": ["tip 1", "tip 2"]
    }}
    
    Maak realistische zones die het terrein representeren.""")
    
    image_b64 = request.image_base64
    if ',' in image_b64:
        image_b64 = image_b64.split(',')[1]
    
    response = await chat.send_message(UserMessage(
        text=f"Analyseer deze plattegrond voor een {request.project_type}. Canvas: {request.canvas_width}x{request.canvas_height}px.",
        file_contents=[ImageContent(image_base64=image_b64)]
    ))
    
    try:
        result = parse_json_response(response)
        zones = [DetectedZone(**z) for z in result.get("zones", [])]
        return FloorPlanResult(
            zones=zones,
            estimated_spots=result.get("estimated_spots", 0),
            suggested_scale=result.get("suggested_scale", 0.1),
            suggestions=result.get("suggestions", []),
        )
    except Exception as e:
        logger.error(f"Floor plan analysis error: {e}")
        return FloorPlanResult(
            zones=[],
            estimated_spots=0,
            suggested_scale=0.1,
            suggestions=["Kon de plattegrond niet automatisch analyseren. Teken zones handmatig."],
        )
