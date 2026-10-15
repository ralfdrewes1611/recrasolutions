# RECRA Connect — PRD (oorspronkelijk RECRA Solutions)

## Original Problem Statement
SaaS platform: Recreation Project Configurator & Partner Matching Platform met **Lerende AI** loop.
- 5 flows + Acquisition + Platform Dashboard met Lerende AI tab
- FEC + Horeca Revenue Engines
- AI-driven Acquisitie / M&A analyser (history)
- Subsidie Engine met 22 NL/EU subsidies + AI aanvraag-generator + tracking
- Real product database + partner CRUD admin
- Usage tracking → AI feedback loop
- Paywall: Free / Pro / Enterprise

## User Language
Dutch — always reply in Dutch.

## Login Credentials
`AdminRECRA` / `Welkom123$`

## Lease Formula
`monthly = (investment + max(investment * 0.10, 500)) * 0.0219` (shared lease_utils.py)

## Architecture
### Backend
- `/app/backend/server.py` — main FastAPI
- `/app/backend/lease_utils.py` — shared formula
- `/app/backend/auth_engine.py` — JWT auth
- `/app/backend/fec_engine.py`, `horeca_engine.py`, `chalet_engine.py`, `subsidy_engine.py`, `crm_engine.py`, `supplier_module.py`, `partner_profiles.py`
- `/app/backend/acquisition_engine.py` — M&A analyser (+history, +regional learning context)
- `/app/backend/usage_engine.py` — event tracking + insights endpoints ✅ NEW
- `/app/backend/subsidy_catalog.py` — 22 subsidies + matching + AI app generator + tracking ✅ NEW

### Frontend
- `/app/frontend/src/App.js`
- `/app/frontend/src/FlowSelector.jsx` — V3 Tech-Luxury + light/dark
- `/app/frontend/src/HorecaWizard.jsx`, `ChaletWizard.jsx`, `FecWizard.jsx`, `AcquisitionWizard.jsx`
- `/app/frontend/src/EijsinkPartnerPage.jsx`, `SupplierProfile.jsx`, `PartnerProfileAdmin.jsx`, `SupplierAdmin.jsx`, `SubsidyModule.jsx`, `LoginScreen.jsx`
- `/app/frontend/src/PlatformDashboard.jsx` — 4 tabs incl. **Lerende AI** ✅ NEW TAB
- `/app/frontend/src/usage.js` — trackEvent helpers ✅ NEW

## Stack
React + FastAPI + MongoDB + Supabase. JWT auth. OpenAI GPT-5.2 via Emergent LLM Key.

## Partners (8, MongoDB-backed)
Ticra Outdoor · Kunert Group · Arcabo · CampSolutions · BBS Systeembouw · Eijsink · Madino · ACSI Broker Services

## Implemented
- All 5 wizards + AI advisor + revenue engines
- Acquisitie history + Subsidie Check
- Supplier Admin + Partner Admin
- V3 Tech-Luxury FlowSelector with light/dark mode
- **Lerende RECRA**: usage tracking → insights dashboard → AI prompt enrichment → 22 subsidies + AI aanvraag-generator + applications tracking
- **Campings te koop (Feb 2026)**: 10 ACSI-stijl campings backend + FlowSelector tile + filter-grid + detail modal + 2 CTAs (prefill Recreatie / prefill Acquisitie) ✅ NEW
- **Concept-aanvraag per subsidie (Feb 2026)**: SubsidyModule fetcht `/subsidy-catalog/match` na check en toont per gematchte subsidie een 'Concept-aanvraag met AI' knop die een nieuw tabblad opent met LLM-gegenereerde aanvraagtekst ✅ NEW
- **PDF Blob-fix (Jun 2026)**: alle PDF/HTML downloads via Blob URL i.p.v. document.write (white-screen bug opgelost)
- **Juni 2026 sessie** ✅:
  - Google Maps kaarten in Chalet (Plaatsingslocatie in pricing sidebar), FEC (stap 1 + rapport) en Acquisitie (stap 1 + satellietkaart in rapport) via herbruikbare `LocationMap.jsx` (800ms debounce)
  - **Multi-camera AI Scan** module: nieuwe home-tegel `flow-ai-scan` → upload 2-8 foto's → `POST /api/ai/multi-photo-scan` (GPT vision) → staat-beoordeling, observaties, aanbevelingen met prioriteit + kosten, RECRA-module suggesties
  - RECRA Solutions logo op homepage header (licht/donker variant, `/recra-logo.png` + `/recra-logo-white.png`)
  - 10 AI-gegenereerde park plattegrond-illustraties (`floorplan_image` in campings_catalog.py) + satellietweergave (t=k) in Campings te koop detail modal
  - Admin tier fix: role=admin krijgt automatisch 'enterprise' tier (login + session-restore) → Recreatie PDF export niet meer achter paywall
- **Marketing & Vindbaarheid module (Jun 2026)** ✅: eigen homepage-tegel `flow-marketing` → 3-staps wizard (parkprofiel → 16 marketingdiensten in 5 categorieën incl. ACSI Eurocampings/CampingCard/advertentiepakketten met eenmalige + jaarlijkse kosten en budgetcheck → AI-marketingplan met positionering, kanaalstrategie, quick wins, jaarplanning per kwartaal, budget-advies en ACSI insider tip). Backend: `marketing_catalog.py` — GET /api/marketing/catalog + POST /api/marketing/plan

- **Login tijdelijk uitgeschakeld (Jun 2026, op verzoek gebruiker)**: App.js zet automatisch user AdminRECRA (role admin, enterprise tier); LoginScreen wordt niet meer getoond. Backend auth-endpoints bestaan nog. Weer activeren: herstel de auth-check useEffect in App.js (zie git history).
- **Rekreation partnership (Jun 2026)** ✅: (a) eigen tegel `flow-rekreation` "Totaalconcept & Revitalisering" — 3-staps wizard (parksituatie → 6 Rekreation-diensten in 4 categorieën → AI totaalconcept met 2-3 conceptrichtingen, 4-fasen fasering, urgentie-badge en impact), (b) `rekreation_engine.py` GET /api/rekreation/catalog + POST /api/rekreation/concept, (c) cross-sell CTA's in AI Terrein Scan (scan-rekreation-cta) en Acquisitie-rapport (acq-rekreation-cta) bij staat matig/slecht met prefill-navigatie naar Rekreation wizard, (d) Rekreation Nederland als 9e partner in partner_profiles.py (auto-seed), (e) lead-formulier → POST /api/crm/leads met bron='rekreation' (CRM-tagging).

- **CCTV Design in Recreatie-planner (Jun 2026)** ✅ (naar voorbeeld cctvdesigntool.com): camera-producten (5 UniFi modellen) krijgen op het 2D-canvas een draaibare FOV-zichtkegel met echte specs (CAMERA_FOV_SPECS in App.js, 15°-rotatiestap), nachtzicht-toggle (IR-bereik, donker canvas, indigo kegels), dekkingspaneel linksonder (aantal camera's, m² gedekt, %-dekking via 12px grid-sampling, schaal 10px/m) en AI dekking-advies knop → POST /api/ai/camera-coverage-advice (score/gaten/aanbevelingen). Niet-camera producten behouden ronde coverage-cirkel. Offerte ongewijzigd (bewuste keuze gebruiker).

- **CCTV bugfixes (Jun 2026)** ✅: (1) camera-rotatie: sleepbare richting-handle op de FOV-kegel (camera-rotate-handle, snap 5°), gradenweergave + rotate-knop in popup, popup gebruikt live positie, stopPropagation op popup voorkomt deselectie; (2) schaal: hele planner (productgroottes, FOV, cirkels, dekking, ghost) gebruikt nu dynamisch `project.scale_meters_per_pixel` via `pxPerM` i.p.v. hardcoded 10px/m + schaal-input in canvas-toolbar ('1 blok = X m' met terrein-afmetingen, gedeeld met stap 2). Getest: iteraties 40+41 (100%).

## Roadmap
### P1
- UX/pricing strategy (Basic/Pro/Premium) — user provides
- Acquisitie history UI

### P2
- Dark mode in wizards
- Auth op /reports + /usage/* endpoints
- Public shareable rapport-link
- Partner portal (supplier login)
- Resend / SendGrid for emails (needs API key from user)
- App.js refactor
- Hero image upload in admin
- Streaming response for AI generate-application (avoid 60s ingress)
- Weasyprint backend voor echte .pdf bestanden

### P3
- 3D Canvas / AR
- Multi-tenant white-label

## Known Issues
- /api/subsidy-catalog/generate-application can hit 502 via public URL on slow days (works on localhost). Prompt now shortened to mitigate.

## Test Reports
`iteration_22.json` … `iteration_39.json` — 94-100% PASS. Iteration 39 (Jun 2026): 100% CCTV design feature (FOV, nachtzicht, dekking, AI-advies). Let op: EMERGENT_LLM_KEY budget kan opraken — alle AI-endpoints geven dan 500 (gebruiker: Profile → Universal Key → Add Balance). LES: altijd nieuwe lucide-react iconen aan de import toevoegen (Moon/Video incident iter 39).

## 2026-06 Branding & tekst opschoning (RECRA Connect)
- Logo vervangen: RECRA Solutions -> RECRA Connect (day + night mode, transparant bijgesneden) in /app/frontend/public/recra-logo.png, recra-logo-white.png, recra-logo-dark.png. Alt-teksten bijgewerkt.
- Nummer-badges (01/02..) van homepage-tegels verwijderd (FlowSelector.jsx).
- Hero-badge tekst: "AI Partner Recreatie Platform".
- Alle lange gedachtestreepjes en losse scheidingsstreepjes uit ZICHTBARE tekst verwijderd (frontend + backend static strings), vervangen door komma/middot/herformulering. Rekenkundige minus-operatoren bewust intact gelaten en geverifieerd.

## 2026-06 Module Sanitair (v1)
- Nieuwe hoofdcategorie "Sanitair" (tegel id: sanitair, kleur #0891b2, icoon ShowerHead), tussen Recreatie Infra en Chalet.
- Backend: /app/backend/sanitair_catalog.py -> GET /api/sanitair/catalog (statisch, geen AI). Router in server.py.
- Frontend: /app/frontend/src/SanitairWizard.jsx. Routing + deeplink-whitelist (?flow=sanitair) in App.js.
- 2-staps flow: filtervraag prijs vs kwaliteit -> bijpassend partnerprofiel.
- Keuzes gebruiker: (1b) indicatieve prijs "vanaf EUR"; (2a) beide profielen, Instap = "Binnenkort beschikbaar" (geen prijs); (3b) Smart-optiepakket als vaste bundel maar data per optie los (5 opties) klaar voor latere split; (4a) PMS-toegang als badge (EUR10/mnd tier, geen nieuwe integratie); (5a) Maatwerk-showcase met 3 voorbeelden + approval-veld (alleen approved==true getoond).
- Toekomstige modules benoemd: Sauna, Ligbad/bubbelbad.
- CTA "Vraag aan" -> bestaande /api/crm/leads met bron="sanitair", flow_type="sanitair". Getest e2e (lead opgeslagen, score 55).
- Open punt: Instap-partner nog te kiezen; leads staan in-memory (_leads_store, bestaand ontwerp).

## 2026-06 Module Pleisureworld (kennisevents & groepsreizen)
- Nieuwe homepage-tegel "Pleisureworld" (id: pleisureworld, kleur #e4572e, icoon CalendarHeart), boven Rekreation.
- Backend: /app/backend/pleisureworld_catalog.py -> GET /api/pleisureworld/catalog (statisch). Router in server.py.
- Frontend: /app/frontend/src/PleisureworldWizard.jsx. Routing + deeplink (?flow=pleisureworld) in App.js.
- 3 echte events van pleisureworld.nl: Inspiratietour Puy du Fou (groepsreis, 6-10 okt 2026), Kennistafel #7 XL Mini-resorts (17 nov 2026, Hardenberg), Nationale Netwerklunch (8 dec 2026, Fun Village Rotterdam).
- Per event: type-filter, datum/duur/locatie/vertrek, highlights, ingesloten Google Maps (output=embed, geen key), externe "Boek ticket" + "Meer info" links, en interesse-lead -> /api/crm/leads bron="pleisureworld" (getest e2e).
- Foto: pw-puydufou.webp + pw-netwerklunch.jpeg lokaal in public; mini-resorts = stockfoto (origineel was 300x200). Word-lid CTA -> pleisureworld.nl/partner-worden.
- Fix: bare except (E722) in server.py regel 1227 -> except Exception.

## 2026-06 Pleisureworld v2: beheer + deelnemers + capaciteit
- Pleisureworld nu MongoDB-backed (collection pleisureworld_events, deelnemers embedded). Seed van 3 events bij lege collectie. Data PERSISTENT (overleeft herstart).
- Backend endpoints (pleisureworld_catalog.py): GET /catalog (enriched met counts), POST /events, PUT /events/{id}, DELETE /events/{id}, POST /events/{id}/participants (capaciteit per type gecheckt -> 409 bij vol), DELETE /events/{id}/participants/{pid}.
- Capaciteit per event: max_leveranciers + max_eigenaren; response geeft leveranciers_count/eigenaren_count/beschikbaar per type + bezet/plekken_totaal.
- Frontend PleisureworldWizard.jsx: plekken-badge op kaart + avatar-stack; detail toont 2 capaciteitsbalken (Leveranciers / Camping-resort eigenaren), deelnemerslijst "Wie gaan er mee" met klikbare profielkaart -> LinkedIn + Community links; publieke aanmelding per type (POST participant + CRM-lead bron pleisureworld), disabled als vol.
- Beheer: PleisureworldAdmin.jsx (zij-paneel via "Beheer"-knop in header): event CRUD + per event deelnemers toevoegen/verwijderen.
- Getest: alle CRUD + 409-capaciteitslimiet via curl; detail/capaciteit/deelnemers/profiel/aanmelden/beheer via screenshots, geen JS-fouten.

## 2026-06 Pleisureworld v3: reisprogramma + eigen logo
- Eigen Pleisureworld-logo in header (public/pleisureworld-logo.png + -white.png van hun site); AI-sterretje (Sparkles) verwijderd, import opgeschoond.
- Reisprogramma/itinerary: ItineraryStop model + itinerary-veld op events. 22-stops programma voor de Puy du Fou-groepsreis geseed. Types: verzamelen/reis/eten/bezoek/overnachting/vrij. _ensure_itinerary() patcht bestaand Mongo-event; update_event bewaart itinerary bij lege payload (beheer-edits wissen het niet).
- Frontend: Itinerary timeline component in detail-modal (dag-headers, tijd, type-icoon, klikbare Google Maps-locatie, beschrijving). Getest: 22 stops renderen, logo zichtbaar, geen JS-fouten.

## 2026-06 Madino 3D-renders (3D Warehouse)
- 8 echte Madino studio-renders (910x512) opgehaald via 3D Warehouse binaries (bot_lt_wp_ao studioviewstyle) -> /app/frontend/public/madino/*.jpg.
- Backend partner_profiles.py: MADINO_RENDERS (8) + MADINO_TOP_PRODUCTEN (3 echte modellen) + _ensure_madino_renders() migratie die Madino Mongo-doc patcht (renders_3d, top_producten, hero) als renders_3d ontbreekt; hook in GET /partners/profiles/{id}.
- Frontend SupplierProfile.jsx: generieke "3D-renders & modellen" galerij (alleen als profile.renders_3d bestaat) met categorie-badge, lightbox (Maximize2) en "Bekijk 3D-model" link-out naar 3dwarehouse.sketchup.com/model/{id}. Top-3 producten kregen model_url.
- Getest: API (8 renders, images 200) + visueel via Partner-beheer > Madino > Bekijk. Geen JS-fouten.
- Vervolg: hi-res eigen renders van Madino kunnen de 3DW-thumbs vervangen; evt. GLB/USDZ (beschikbaar op 3DW) voor interactieve <model-viewer> 3D.

## 2026-06 Madino interactief 3D + AR (model-viewer)
- GLB-modellen (6-17MB) opgehaald van 3D Warehouse -> /app/frontend/public/madino/*.glb (boavista-lounge, colma-dining-6p, mexico-daybed, move-pergola-sand).
- model-viewer 3.5.0 via CDN in public/index.html.
- Backend partner_profiles.py: model_glb toegevoegd aan 4 renders + 3 top_producten; migratie versie-gestuurd (renders_v=2) zodat GLB-paden re-applied worden.
- SupplierProfile.jsx: "3D & AR"-knop op top-producten en renders -> fullscreen <model-viewer> (camera-controls, auto-rotate, ar webxr/scene-viewer/quick-look, poster=render). GLB laadt on-demand (klik), niet bij page load.
- Getest: dining GLB laadt en rendert (loaded=true, modelIsVisible=true), geen JS-fouten. Bereikbaar via Partnerprofiel (opent ook vanuit Chalet-configurator terras-stap).
- Vervolg optie: volledige multi-object 3D-scene composer (chalet + meerdere Madino-items slepen) vergt asset-optimalisatie (Draco/meshopt) ivm 17MB modellen.

## 2026-06 Park Builder (Fase 1)
- Nieuwe module "Park Builder" (tegel id: park-builder, kleur #0f766e, icoon Box).
- Backend park_builder.py: GET /palette (7 gebouwen, 8 techniek, 5 leveranciers), CRUD /projects (MongoDB collection park_projects, persistent). Router in server.py.
- Frontend ParkBuilder.jsx: 2D-editor met plattegrond/luchtfoto upload (client-side downscaled naar 1600px jpeg data-url), schaal (m/px), elementen uit palet plaatsen, verslepen, roteren (15deg), afmetingen/hoogte/kleur, verwijderen, eigenschappenpaneel. 2D/3D-toggle. 3D-preview via three.js (0.160) + OrbitControls: ondergrond (getextuurd met plattegrond), grid, opgetrokken footprints per element met hoogte. Opslaan/openen/nieuw projecten.
- Getest: palette + project CRUD via curl; 2D plaatsing (3 elementen), eigenschappenpaneel en 3D-render via screenshots. Geen JS-fouten. yarn add three@0.160.
- Fase 2 (later): DXF-import, muren/deuren tekenen, meerdere verdiepingen, echte techniek-/sensorlaag met live status (Kilo-twin). Positionering: vooral waardevol na verkoop park.

## 2026-06 Park Builder geïntegreerd in builders (losse tegel verwijderd)
- Gebruikerswens: geen losse module, maar terrein-/plaatsingsfunctie mét echte leveranciersproducten IN de Recreatie Infra builder én de Chalet & Stay configurator.
- ParkBuilder.jsx omgebouwd tot herbruikbaar embeddable component: props {onBack, embedded, seedElements, bron, contextLabel}.
  - Eigenschappenpaneel: naam (pb-prop-label) en leverancier (pb-prop-supplier) nu bewerkbaar per element.
  - "In aanvraag"-knop (pb-request-quote) -> modal (pb-quote-modal) -> POST /api/crm/leads met bron + samenvatting van geplaatste producten (incl. 'Leverancier gezocht'-items).
- Backend park_builder.py palette uitgebreid: leveranciers nu 7 items incl. 'Speeltoestel' en 'Eigen product' (custom, leverancier gezocht).
- ChaletWizard.jsx: nieuwe tab 'Terrein & 3D' (tab-terrein) rendert embedded ParkBuilder; het geselecteerde chalet wordt automatisch als seed-element op het terrein geplaatst (afmetingen afgeleid van oppervlakte_m2). bron='chalet'.
- App.js (Recreatie Infra): canvas-toolbar knop 'Park Builder 3D' (open-park-builder) opent overlay (park-builder-overlay) met embedded ParkBuilder, bron='recreatie'. Losse route + deep-link ?flow=park-builder verwijderd.
- FlowSelector.jsx: park-builder tegel verwijderd.
- Getest (iteration_42.json): 100% backend + frontend. Tab-switch, seed-element, palette, 3D-toggle, custom product, eigenschappen bewerken, en CRM-lead-aanmaak (bron chalet + recreatie) allemaal groen. Geen bugs.
- Bekend/backlog: CRM-leads nog in-memory (verdwijnen bij backendrestart) -> migreren naar MongoDB; three.js dubbele-import console warning (non-blocking).

## 2026-06 Park Builder uitbreidingen: leverancier-matching, 3D slepen/draaien, GLB-producten, DXF
- Leverancier-matching (regel-gebaseerd): backend GET /api/park-builder/supplier-suggestions?type_key=&categorie= met SUPPLIER_MATCH_TYPE/CAT. Frontend property-panel toont 'Passende leveranciers'-chips (pb-supplier-suggestions/pb-suggest-i) bij elementen zonder/gezochte leverancier; klik vult leverancier -> meegenomen in aanvraag.
- Echte 3D-producten: 4 Madino GLB-modellen (boavista-lounge, colma-dining-6p, mexico-daybed, move-pergola-sand) in palet met model_glb; '3D'-badge. Element-model kreeg model_glb veld. Extra techniek: LED lichtmast + Sfeerverlichting.
- 3D slepen & draaien: ParkBuilder 3D herschreven naar imperatieve scene (deps [view, elemSig, base_image, scale, canvas]). GLTFLoader + module-cache (gltfCache/loadGLB), placeholder-box tot GLB geladen. Raycasting-drag op grondvlak (OrbitControls uit tijdens drag), selectie-highlight (emissive), rotate3d() via overlay 'pb-3d-controls' (rot-left/right/delete). Commit naar state op pointerup zonder scene-rebuild.
- DXF-upload (fix op gebruikersklacht 'ik kan een dxf niet uploaden'): yarn add dxf. uploadFile() routeert .dxf -> uploadDxf(): DxfHelper(text).toSVG() -> viewBox -> raster naar PNG data-url (canvas) -> base_image + canvas_w/h + scale_m_per_px (1/disp, aanname DXF-eenheid = meter, gebruiker kan schaal bijstellen). Input accept='.dxf,image/*'. Sample: /app/backend/tests/fixtures/test_rect.dxf.
- Getest: iteration_43 (matching/3D/GLB, 100%) en iteration_44 (DXF-upload Chalet+Recreatie, 100%). Geen JS-errors.

## 2026-06 FEC-module: koplopers, partnervitrine, onboarding-pijplijn, X-Wall & Shuffly
- Branche-onderzoek koplopers FEC vastgelegd in /app/memory/fec_target_suppliers.md (interactief/VR/arcade/karting/trampoline/bowling/cashless/turnkey).
- Backend fec_engine.py: get_db() (mongo). FEC_SUPPLIERS verrijkt tot 23 partners (correcte X-Wall=Hengelo, Shuffly=Eindhoven + koplopers Valo Motion, Lagotronics, Hologate, Triotech, Alterface, Sodikart, RiMO, Walltopia, Sega, LAI, Bandai Namco, QubicaAMF, QX Innovations, Embed, Semnox, ...) met velden country/city/website/categories/specialization/logo_color/image/featured/has_products/default_status. PARTNER_STATUSES = prospect/benaderd/in_gesprek/partner.
- Nieuwe endpoints: GET /api/fec/partners (merge met Mongo collectie fec_partner_status), PUT /api/fec/partners/{id} (status/notes, persistent in Mongo). GET /api/fec/products: 5 nieuwe koploper-producten bovenaan (X-Wall Interactive Wall/Battle Square/Ball Pit, Shuffly Interactive Shuffleboard/Shuffle Showdown) met image/website/brand/specs + echte prijzen.
- Frontend FecPartners.jsx (overlay): tab Etalage (uitgelichte koplopers + categorie-vitrine, website-link, 'Interesse'→CRM-lead bron 'fec') en tab Onboarding-pijplijn (status-knoppen per partner, persistent). FecWizard.jsx: header-knop 'Leveranciers & Partners', productkaarten tonen nu afbeelding-thumbnail voor koploper-producten.
- Keuzes gebruiker: marktplaats/betalingen (auto-maandabonnement) geparkeerd; betaalprovider nog open (Stripe vs Viva/QX); internationaal later (NL/EUR nu).
- Getest iteration_46: backend 5/5, frontend 100%. Geen blokkades.
- Backlog FEC: marktplaats met betaalde maand-listings (Stripe of Viva/QX) later; CRM-leads naar Mongo.

## 2026-06 FEC v2: realistische businesscase + productdetail + lokale merkfoto's
- **Lokale merkfoto's**: X-Wall (3) & Shuffly (2) productfoto's gedownload van hun sites naar `/app/frontend/public/fec/` (xwall-interactive-wall.jpg, xwall-battle-square.jpg, xwall-ball-pit.jpg, shuffly-interactive-shuffleboard.png, shuffly-shuffle-showdown.png). fec_engine.py image-velden (partners + producten) wijzen nu naar /fec/... i.p.v. externe URLs. GET /products geeft nu ook contact_email (afgeleid info@<domein> uit website).
- **Realistische businesscase** (fec_engine.py): calculate_fec_revenue() krijgt occupancy + opex + total_area. _blended_occupancy() mengt 4 buckets (laag/hoog x doordeweeks/weekend) via weekend_share + hoogseizoen_share. _compute_opex() schat personeel (% omzet), huisvesting (€/m² totale ruimte), energie (€/m² footprint), onderhoud (%/jaar invest.), overig (% omzet). FecRevenueReport uitgebreid: occupancy_pct, theoretical_monthly_revenue, opex_breakdown, total_opex_monthly, net_operating_monthly, net_margin_pct, payback_months. total_monthly_revenue nu bezetting-gecorrigeerd. Nieuwe endpoint GET /api/fec/businesscase-defaults. PDF toont nu operationele businesscase + OPEX + netto/jaar.
- **Frontend FecWizard.jsx**: stap 4 'Businesscase' met metric-kaarten (investering, omzet/maand bij X% bezetting, netto resultaat/mnd + marge, terugverdientijd), OPEX-breakdown-paneel, en inklapbare aannames-editor ('Pas aannames aan', fec-bc-settings) voor bezetting + OPEX met live herberekening. Hint-banner (fec-negative-hint) bij negatief netto. Standaarden uit /businesscase-defaults (aanpasbaar, keuze gebruiker 1b+2a).
- **Productdetail-modal** (fec-product-detail-modal): klik productkaart -> modal met grote lokale foto, specs (footprint/hoogte/capaciteit/spelers/sessieduur/omzet-uur), ROI, investering/lease, 'Toevoegen aan configuratie' en offerte-formulier. submitQuote() -> POST /api/crm/leads bron='fec' met product+leverancier + opent mailto naar leverancier (contact_email, fallback RECRA). Keuze gebruiker 3a+4a+4b.
- Getest iteration_47: backend 11/11 pytest groen, frontend 100% acceptatiecriteria. Lokale images 200, businesscase-berekening correct (gross<theoretical, net=gross-opex, live update), offerte->CRM werkt, regressie partners OK.
- Keuze gebruiker lokale foto's: "kijk even wat je krijgt, als we klanten binnenhalen kunnen we echt goede bronfoto's gebruiken" -> huidige foto's zijn gedownloade officiële site-beelden, later te vervangen door hi-res bronmateriaal.

## 2026-06 FEC v3: tycoon-stijl visuele compose + realistische ROI
- **Visuele plaatsing (RollerCoaster Tycoon-gevoel, 2D)**: FecWizard.jsx nieuw placedItems-model. Elke attractie wordt als foto-tegel op schaal van zijn echte footprint op de plattegrond geplaatst (pxPerM = sqrt(PX_PER_M2)). Slepen (handlePlacedMouseDown + drag-effect), roteren 0/90° (rotatePlaced, fec-placed-rotate-*), verwijderen (fec-placed-delete-*), overlap-detectie (overlapUids AABB -> rode rand + header-badge fec-overlap-warning). Canvas-header toont fec-placed-count, bezette m² en fec-free-m2.
- **Geplaatste tegels = de configuratie**: selectedProducts is nu afgeleid (useMemo) van placedItems (aantal tegels per product = quantity). addProduct() plaatst een tegel, removeProduct() verwijdert de laatste tegel van dat product. Voedt businesscase + CRM-aanvraag. Plaatsen via 'Plaats op plattegrond' (fec-product-place-*) en vanuit detail-modal (fec-detail-add).
- **Realistische ROI**: blendedOcc (gemengde bezettingsgraad uit de aannames) + realisticRoi() berekenen ROI/terugverdientijd op basis van ingestelde bezetting i.p.v. 100%. Productkaart toont realistische ROI; detail-modal toont realistisch + 'bij Y% · 100%: Z mnd' referentie.
- Getest iteration_48: frontend 100% (plaatsen, qty-controls, roteren, verwijderen, overlap, realistische ROI, businesscase live gevoed door tegels, BC-settings). Geen bugs. Minor polish: dubbele qty-teller op kaart opgeschoond.
- **Backlog / vervolg (door gebruiker gewenst)**: 3D-weergave van de ingerichte hal (geplaatste attracties als geëxtrudeerde objecten, vergelijkbaar met Park Builder three.js) - volgende stap. Overweeg FecWizard.jsx op te splitsen (1270+ regels).

## 2026-06 FEC v4: 3D Hal-weergave + zone-magnetisme
- **3D Hal-weergave**: nieuwe component FecHall3D.jsx (three.js 0.160 + OrbitControls). 2D/3D-toggle in canvas-header (fec-view-toggle / fec-view-2d / fec-view-3d). In 3D: vloer + grid + dunne wanden (plafondhoogte), zones als gekleurde vloervlakken, geplaatste attracties als blokken (hoogte uit product.min_height_m) met de productfoto als textuur op de bovenzijde. px->meter conversie via pxPerM, hal gecentreerd op origin. Nette dispose (traverse+dispose, ResizeObserver, cancelAnimationFrame). Leeg-state als er niets geplaatst is.
- **Zone-magnetisme**: addProduct() plaatst een attractie direct in de zone van zijn categorie indien aanwezig (toast 'geplaatst in zone X'). snapToZone() op drag-drop: als het midden van de tegel binnen de bijpassende zone valt, wordt de tegel volledig binnen de zonegrenzen geklikt. zoneWarnUids memo markeert attracties die buiten hun bijpassende zone staan: amber rand + 'buiten zone' tegelbadge (fec-placed-warn-*) + header-teller (fec-zone-warning). Zone-types en product-categorieen delen dezelfde ids.
- Getest iteration_49: frontend 100% (3D mount zonder JS-errors, 2D<->3D toggle, magnetisme bij plaatsen, snap bij loslaten, buiten-zone waarschuwing, regressie businesscase + detail-modal). Alleen benigne three.js WebGL perf-warnings.

## 2026-06 FEC v5: 3D verwijderd, strakke 2D top-down tegels
- Gebruiker vond de foto's op de blokken niets. Op verzoek: 3D-weergave VERWIJDERD (FecHall3D.jsx verwijderd, 2D/3D-toggle weg, view3d-state weg).
- Geplaatste attracties zijn nu strakke top-down tegels: gekleurd vlak (categorie-kleur) + top-view icoon per attractietype op schaal van de footprint, GEEN foto meer. Productnaam + afmetingen verschijnen bij hover (group-hover overlay, fec-placed-label-*).
- Botsingvrij plaatsen: addProduct() zoekt de eerste vrije plek (grid-scan) binnen de bijpassende zone of het hele canvas, zodat nieuwe tegels niet meer op elkaar spawnen.
- Getest iteration_50: frontend 100% (geen <img> in tegels, icoon + hover-label, 3D-toggle afwezig, counters/rotate/delete/zone-magnetisme/businesscase regressie OK). Spawn-overlap daarna opgelost met vrije-plek-zoeker.

## 2026-10-02 FEC v6: ontwerpstudio & klantpresentatie
### Gebruikersvraag en akkoord
- Gebruiker: “ik vind het nog niet echt dat je denk wauw dit wil ik wel overbrengen aan de mensen”. Akkoord: “graag maak dit dan maar”.
- Goedgekeurd: herkenbare attracties van bovenaf, verzorgde 2D-plattegrond, klantpresentatiestand; bestaande plaatsing, leveranciers en businesscase behouden. Geen 3D of fotoblokken op de plattegrond. Betalingen blijven geparkeerd.
- Vormgeving geïmplementeerd en getest, **visuele acceptatie door gebruiker nog open**.

### Geïmplementeerd
- Nieuwe FEC-ontwerpstudio met eigen afgeschermde styling, Outfit/Manrope, lichte tekenvloer, RECRA-groene header, gedempte categorieaccenten en amber presentatieknop. Start direct in Attracties; Locatie, Zones, Businesscase blijven bereikbaar.
- Product-specifieke schematische bovenaanzichten voor shuffleboard, airhockey, kartbaan, ballenbak, trampoline, softplay, arena, interactieve wand, VR, escape, restaurant/snackbar/drinks, kiosk en arcade. Geen generieke categorie-iconen als kaartobject, geen foto's/3D op de plattegrond. Productdetail houdt bestaande bronfoto's (contain i.p.v. crop).
- Catalogus met zoeken op product/leverancier, categoriefilter inclusief entree, plaatsingsknop, aantallen en detail/offerteflow.
- Expliciet gemarkeerd, niet-actief voorbeeldconcept **Family Social Club** (500 m², 11 attracties, 4 zones, 282 m² attractiefootprint). Geen voorbeeldcijfers alsof het de eigen configuratie is. “Gebruik voorbeeld” maakt echte bewerkbare plaatsingen uit de huidige catalogus en gebruikt de bestaande revenue-API. Geen MOCKED APIs.
- Schaalbare vloer met maatlijn, rustige zonevloeren, objectnummering, legenda, zones/raster toggles en geselecteerd-productpaneel. Hover/focus/tap toont naam, leverancier, m² en indicatieve indelingsmaten; tooltip buiten geschaald vlak blijft leesbaar en binnen viewport.
- Pointer-events voor muis/touch; drag/resize corrigeert voor responsieve schaal. Rotatie past positie aan binnen hal, nieuwe plaatsingen zoeken vrije plekken en melden gebrek aan ruimte in plaats van overlappend te spawnen.
- Conceptnaam bewerkbaar bij Locatie. Nieuwe rechter samenvatting: echte investering inclusief installatie, omzet, operationeel resultaat, terugverdientijd op netto resultaat, bezetting/OPEX, ruimtegebruik en selecteerbare lijst.
- Presentatiestand in schermvullend toegankelijk dialoogvenster: dezelfde huidige plattegrond, conceptnaam/locatie/doelgroep, 11 actuele objecten of eigen selectie, leverancierslegenda, indicatieve financiële gegevens. Zones/businesscase afzonderlijk verbergen, terug/Escape zonder verlies van huidige staat, browser-afdrukken/opslaan als PDF met eigen printstijl.
- Indicaties expliciet: indelingsmaten zijn uit productfootprints afgeleid, geen fabrikantmaten/bouwtekening. Veiligheidsafstanden, techniek en routes vergen afstemming. Businesscase is geen rendementsbelofte, exclusief financiering en belasting.
- Bestaande businesscase-rapportdownload gebruikt nu Blob URL i.p.v. document.write, met direct zichtbare laadmelding. “Omzet min lease” wordt niet meer als nettowinst benoemd (ook in backend rapportlabel). Productdetail investering/omzet geeft nu aan dat OPEX niet inbegrepen is.

### Architectuur
- `/app/frontend/src/FecWizard.jsx`: bestaande state, plaatsing/zone-logica, backendrequests, instellingen en detail/offerteflow; importeert nieuwe componenten.
- `/app/frontend/src/components/fec/AttractionArt.jsx`: 15 schematische artwork-varianten.
- `fecPlan.js`: productmaten, kleuren/labels, euroformattering en opt-in voorbeeldindeling.
- `FecFloorplan.jsx`: herbruikbare responsieve plattegrond met ResizeObserver, geschaalde scene, objectbediening en portal-tooltip.
- `FecCatalog.jsx`, `FecStudioStage.jsx`, `FecConceptSummary.jsx`: collectie, werkvlak en actuele financiële/configuratiesamenvatting.
- `FecPresentation.jsx`: klantpresentatie via bestaande Shadcn/Radix Dialog + print; `fec-studio.css`: geïsoleerde responsive/print-styling.
- Backend: bestaande `/api/fec/products`, `/calculate-revenue`, `/pdf`, `/businesscase-defaults`; alleen onjuist nettowinst-label gecorrigeerd in `fec_engine.py`. Geen nieuwe integraties/dependencies of authwijzigingen.

### Verificatie
- `/app/test_reports/iteration_51.json`: backend 4/4 pytest, frontend 98% rapportage, geen gevonden functionele bugs. Testbestanden `/app/backend/tests/test_iteration51_fec_studio_api.py` en `/app/test_reports/pytest/pytest_results_iter51.xml`.
- Getest: voorbeeld niet automatisch in configuratie, import zonder overlap/zonewaarschuwing, actueel revenue-report, verschillende tekeningen, hover/focus, schaalcorrect slepen (muis/touch), zone slepen/resize, rotate/delete, zoek/filter/detail/aantallen, partners, aannames, negatief resultaat en payback, presentatie/Escape, printmedia en gegenereerde browser-PDF, Blob rapport.
- Responsive gecontroleerd op 320/768/1024/1440/1920: geen horizontale documentoverflow, geen dubbele testids in gecontroleerde DOM, geen JS-fouten. Preview screenshot bij 1920×800 gecontroleerd. Frontend compileert zonder waarschuwingen na hook-correcties.
- Optioneel testpunt (korte lege rapporttab) daarna opgelost met DOM-laadmelding. Zelf nagecontroleerd in browser: melding zichtbaar, daarna echte `FEC Business Case` HTML op blob URL; presentatie opent en Escape behoudt concept. Zie `iteration_51_followup.md`.

### Prioriteiten / vervolg
- **P0:** gebruiker laten beoordelen of deze 2D-stijl en klantpresentatie nu overtuigend genoeg zijn; geen open blocker in geteste scope.
- **P1:** FEC-concepten opslaan/heropenen (nu alleen huidige sessie), optioneel deelbare klantlink; leveranciers laten bevestigen productdata, prijzen, afmetingen en beeldrechten.
- **P1 technische bestaande risico's:** CRM-leads nog in-memory; auth/rollen nog bewust overgeslagen. Geen onderdeel van deze visuele opdracht; vóór bredere zakelijke inzet oppakken na akkoord.
- **P2:** FecWizard verder splitsen in stappen/hooks (>1000 regels), echte bezoekersroutes/wachtrijen, leverancier-e-mailmeldingen, klantlogo in presentatie.
- **Geparkeerd:** marktplaatsabonnementen/betalingen (QX/Viva/Stripe niet geïntegreerd). Geen 3D opnieuw introduceren zonder verzoek.

## 2026-10-08 Hoofdmodules, infra-voorbereiding en herstel oorspronkelijke startpaginastijl
### Expliciete keuzes van gebruiker
- Drie hoofdmodules in deze volgorde: **Parkontwerp & Inrichting**, **Verblijf & Wellness**, **Fun & Beleving**.
- Ondertitels goedgekeurd: “Ontwerp je terrein, voorzieningen en infrastructuur.” / “Stel je verblijven en buitenruimte samen.” / “Ontwerp je entertainmentcentrum en bereken de businesscase.”
- Sanitair onder de drie hoofdmodules; losse ‘Open module’-labels/knopjes, pijlcirkel en icoonchips in tegels verwijderen. Hele tegel blijft klikbaar.
- Beelden: campingplattegrond in ontwikkeling; recreatiepark met jacuzzi; actiefoto Experience Factory Antwerp (alternatief Grand Shuffle Utrecht).
- Aanvullend gevraagd: voorbereiden infrastructuurprijzen en vuistregels voor grondwerk/waterleiding/elektra/riolering op een camping.

### BELANGRIJK: gebruiker verwierp ongevraagde redesign
- Agent wijzigde ongevraagd achtergrond, fonts, hero-uitlijning, hoekradius, raster en hovergedrag. Gebruiker: “maar waarom is nu de hele achter pagina ook anders dit heb ik toch niet gevraagd die vond ik juist super en de tegels reageren nu anders ik ben hier niet blij mee”.
- Gerichte correctie expliciet goedgekeurd met “graag”: uitsluitend oorspronkelijke homepage-stijl en interacties herstellen, goedgekeurde inhoud behouden. **Geen verdere restyling zonder expliciet verzoek.**
- Hersteld in `FlowSelector.jsx`: oorspronkelijke lichte/donkere achtergrond, gecentreerde tweeregelige kop en oorspronkelijke intro, afgeronde/glazige 24px tegels, 16:9 afbeeldingen, 3 kolommen desktop / 2 tablet / 1 mobiel, hoverlift 6px, beeldzoom 1.1 en gekleurde onderste hoverlijn. Originele source alleen als referentie gelezen; geen git reset/checkout of repo-rollback.
- Nieuwe `components/home/module-selector.css` verwijderd; geen nieuw font of restyling meer op homepage. Geen ‘Meer voor je park’-tussenkop of vierkoloms-ondersectie. De drie hoofdmodules staan samen boven Sanitair/overige modules.
- Nieuwe namen/media, lokale bronvermeldingen en verwijderde tegelknopjes behouden. Andere schermen/infra-raming ongemoeid in herstelpatch.
- Nieuwe namen ook doorgevoerd in moduleheaders App/ChaletWizard/FecWizard en recreatie-PDF-badge. Interne flow-IDs en routes blijven `recreatie`, `chalet`, `fec`.

### Media en rechten
- Lokale assets onder `/app/frontend/public/modules/`: `parkontwerp-concept.webp`, `verblijf-wellness-concept.webp`, `experience-antwerp-action.webp`.
- Eerste twee zijn AI-conceptvisualisaties, geen fotografie van een bestaand park. Zichtbare credits en footeruitleg zijn op expliciet verzoek verwijderd (zie aanvulling hieronder); interne herkomst blijft gedocumenteerd.
- Derde is echte Magma Mayhem/Time Mission actiefoto, rechtstreeks van officiële Experience Factory Antwerp website. Bron: https://www.experience-factory.com/antwerp/nl/ . Toestemming/licentie voor gebruik is **nog niet bevestigd**; bronvermelding alleen verleent geen rechten.
- Twee extra lokale Antwerpse kandidaatfoto's (arcade/karting) gedownload maar niet gebruikt.
- Gebruiker vroeg eerst of ‘AI-conceptbeeld’ en de locatievermelding verplicht waren; koos daarna expliciet: “haal dat gewoon er uit” en bevestigde “klopt alleen de vermelding”. Alleen zichtbare vermeldingen verwijderd, afbeeldingen niet vervangen.
- Pexelslicentie gecontroleerd via https://www.pexels.com/license/ : website/commercieel gebruik toegestaan, naamsvermelding niet verplicht; geen impliciete endorsement door afgebeelde personen/merken. Gebruiker kan Pexelslink aanleveren voor uitsluitend beeldvervanging. AI-disclosure kan subtiel in beeldverantwoording blijven i.p.v. prominent op tegel.

### Infra-werkraming (bewust voorbereidend, niet automatisch een offerte)
- Nieuwe knop bij stap 2 Terrein: `components/infra/InfraBudgetLauncher.jsx` -> `InfraBudgetDialog.jsx`, `InfraBenchmarks.jsx`, `infraEstimate.js`, `infra-budget.css`.
- Gedeelde sleufvolume lengte×breedte×diepte in m³. Water, elektra en riolering in strekkende meter. Alle eigen tarieven excl. btw, initieel leeg (geen verzonnen campingtarieven). Breedte0,6m/diepte0,8m zijn expliciete aanpasbare rekenaannames, geen aanlegvoorschrift.
- Berekening per post, eigen reserve, subtotaal en per-plaatsindicatie; onbekende hoeveelheden/tarieven blijven ‘Nog open’. Nul is alleen expliciete invoer. Leiding/kabeltariefscope exclusief grondwerk om gedeelde sleuf niet dubbel te begroten. Ontbrekende posten en relevante projectexclusies expliciet zichtbaar.
- Geen betrouwbare algemene campingnorm voor water/elektra gevonden. Publieke referenties uitsluitend als context, niet automatisch toegepast: Van Dorresteijn grondverzet €8–25/m³ (btw-basis niet vermeld, https://vandorresteijnbv.nl/kennisbank/wat-zijn-de-kosten-van-grondverzet-per-kubieke-meter/); Werkspot riool €150–200/m bij >10m incl.btw/materiaal, woningbouwreferentie/scope kan graafwerk omvatten (https://www.werkspot.nl/loodgieterswerk/prijzen-kosten/riolering-aanleggen).
- Campingpraktijkbron zonder prijzen: Seijsener Siblu Meerwijck,33 all-electric chalets, https://www.seijsener.com/projecten/siblu-meerwijck . Offerte vereist o.a. diameters, kabeldoorsneden/vermogen, aansluitingen en bodemcondities.
- `backend/infra_models.py`: gevalideerd Pydantic `InfraEstimateDraft` (geen negatieve/nonfinite/buitenbereik/extra velden). `server.py` ProjectBase/ProjectUpdate bewaren `infra_estimate` en `num_large_spots` via bestaande MongoDB-projectendpoints. Projectopslaan nodig; geen aparte opslag-API.
- Infra wordt NIET aan bestaande productofferte/lease/PDF-totalen toegevoegd; voorbereiding blijft zichtbaar gescheiden.

### Tests
- Iteration52: `/app/test_reports/iteration_52.json`, `/app/backend/tests/test_iteration52_projects_infra.py`: 11/11 backend; frontend97%, geen functionele bugs. Raming48m³, posten960/3000/4000/7500, reserve1546, totaal17006,486 per35plaatsen; null/zero-validatie, save/reopen, projectCRUD/422-guards, quote/PDF-exclusie en routes getest. Enige bronlinkcaveat: Werkspot retourneert403 voor sommige automatische bots, bron was via crawl beschikbaar.
- Iteration53: `/app/test_reports/iteration_53.json` frontend100% zonder gevonden bugs. Herstelde homepage-look, volgorde, hover, klik/Enter/Space, themaopslag, viewport320/768/1024/1440 zonder horizontale overflow, unieke testids en module/infra-bereikbaarheid gecontroleerd.
- Zelfcontrole1920×800: computed radius24px, intro center, transformhover-6px, afbeeldingszoom1.1 en beide thema's bevestigd; screenshot oorspronkelijke stijl bekeken.
- Geen nieuwe dependencies/authwijzigingen; geen MOCKED APIs. Bestaande niet-blokkerende hookwaarschuwingen en externe Three.js dubbelimportwaarschuwing niet uitgebreid aangepakt (buiten scope).

### Volgende acties
- **P0:** visuele bevestiging van gerichte herstelpatch; geen verdere ongevraagde UI-wijzigingen.
- **P1:** Antwerpse beeldrechten blijven onbevestigd. Geen nieuwe beeldvervanging uitvoeren zonder verzoek; gebruiker koos behoud van afbeeldingen en verwijdering van uitsluitend de vermeldingen.
- **P1:** campinginfra-richtprijzen laten valideren door installateur/aannemer vóór toepassing als standaardtarief; water/elektra daarom nog leeg.
- **P2:** bestaande backlog (FEC opslaan/delen, CRM-persistentie, authrollen) blijft; betalingen geparkeerd.

### 2026-10-08 Aanvulling: alleen zichtbare beeldvermeldingen verwijderd
- Expliciet akkoord: “klopt alleen de vermelding”. In `FlowSelector.jsx` uitsluitend de credit-span op de afbeeldingen en de bron-/AI-regel onderaan verwijderd (twee JSX-regels).
- Afbeeldingsbestanden/URLs, labels, volgorde, achtergrond, layout, thema's, altteksten en interacties niet gewijzigd. Interne creditmetadata bewaard; het verwijderen van vermeldingen verandert geen gebruiksrechten.
- Zelftest via externe preview: geen zichtbare AI-conceptbeeld/Experience Factory Antwerp/AI-conceptvisualisatie-regels; alle drie oorspronkelijke image src's identiek en geladen; radius24px, hoverlift6px en zoom1.1 behouden. Screenshot1920×800 gecontroleerd; alle assertions geslaagd.
- Geen verdere UI-aanpassingen gepland; nieuwe wensen alleen op expliciet verzoek.

## 2026-10-08 ParkBuilder v2 — vijf goedgekeurde verbeteringen
### Gebruikersvraag en scope
- Gebruiker: “oke nu wil ik bij park ontwerp de 3d builder completer maken zoals het nu is vind ik het niks het moet wel even 5 stappen beter”.
- Expliciet bevestigd: herkenbaar recreatiepark/voorbeeld **of eigen plan**, minder Paint-achtige objecten en betere 3D-units, direct 3D plaatsen/selecteren/verplaatsen/draaien/dupliceren, maatvoering/uitlijning/2D-sync, camerastandpunten en presentatiestand zonder bewerkpanelen.
- **Alleen ParkBuilder en zijn backend/assets aangepast. Startpagina, tegels, FEC, infra-raming en overige wizardvormgeving niet gewijzigd.** Dezelfde ParkBuilder-component is ook ingebed bij Chalet & Stay; die component profiteert mee zonder omliggende Chalet-flow te verbouwen.
- Geïmplementeerd en getest; **visuele acceptatie door gebruiker nog open**. Geen nieuwe generieke restyling buiten deze module beginnen.

### Geïmplementeerd
- Nieuwe volwaardige 3D-werkruimte met grote ongekaderde scène, inklapbare bibliotheek, zoekfunctie, categorieën, lijst van geplaatste objecten, contextuele inspector en schermvullende klantpresentatie.
- **17 nieuwe lokale echte GLB-bestanden** met samengestelde architectuur/geometrie: lodge met terras, zadeldakchalet, sanitairunit, receptie, hottub, sauna, caravan/kampeerplaats, glamping, loofboom/den/haag, picknicktafel, speeltoestel, servicezuil, lichtmast, slagboom en camera. Slatende gevels, kozijnen/glas, daknaden/zonnepanelen, terrassen en meubels zijn geometrie, geen foto op een blok.
- **Modellen zijn zelf opgebouwde gedetailleerde conceptmodellen, geen exact merkgebonden BIM/scans.** Dit staat in inspector/manifest/README; leverancierskeuze verandert model niet automatisch. Bestaande acht Madino-GLB's blijven beschikbaar; onbekende legacy-vrije objecten kunnen een generiek volume blijven.
- Modelgenerator `frontend/scripts/build-park-models.mjs` gebruikt geïnstalleerde Three.js0.160.1 GLTFExporter, groepeert geometrie per materiaal. Geen extra dependencies geïnstalleerd. Reproduceerbaar via `node scripts/build-park-models.mjs` vanuit frontend. Assets/manifest/README: `frontend/public/park/models/`.
- Materialen: eigen deterministische hout/gras/grind/straat/watertexturen, PBR-materialen, ACES tone mapping, omgeving/licht, zachte slagschaduwen. Bibliotheekthumbs worden vanuit de echte GLB-geometrie gerenderd, niet fictieve productfoto's.
- Landschapspalet: asfaltweg, halfverhard pad, terras, vijver, grasveld, groen; wellness/picknick apart van gebouw/techniek/bestaande leverancierscollectie.
- Expliciete **voorbeeldpreview Bosrand**,64×44m,48 objecten; aanvankelijk niet eigen/opgeslagen configuratie. ‘Gebruik dit voorbeeld’ neemt deze over. ‘Eigen plan’ of ‘Leeg beginnen’ blijven gelijkwaardige opties. Geen automatisch overschrijven: nieuw/openen/voorbeeld/import over huidig werk krijgt bevestiging; annuleren behoudt data.
- Plaatsingsmodus met echt3D-ghostmodel; klik op terrein plaatst. Annuleren/Escape voegt niets toe. Direct objectselectie/grondvlakdrag, Three TransformControls assen/ring,0,5m/1m of vrij raster, fysieke maat-/positie-invoer,15° rotatie, dupliceren, lock, verwijderen, undo/redo en toetsencombinaties. Tekstvelden worden niet door shortcuts overgenomen.
- Inspector werkt in zowel2D als3D: naam/leverancier, X/Y in meters, breedte/diepte/hoogte, rotatie, houtafwerking, focus, suggesties en modeldisclaimer. Mutaties reconciliëren scene-objecten zonder hele WebGL-scène/camera opnieuw te maken.
- Schaalbare2D-plattegrond, dezelfde objectdata en drag/snap; behoud eigenPNG/JPG/WebP enDXF, calibratie op2punten, laagkeuze en optionele3D-muren. Importhelpers behouden `dxf` denormalise/entityToPolyline/applyTransforms i.p.v. nieuwe parser die lagen verliest. Afbeeldingsverhouding blijft intact.
- Importmax8MB; beeld wordt aanclientkant tot1600px lange zijde teruggebracht, fouten niet-destructief. DXF-geometriebudget50000vertices; ondersteunde2D-geometrie blijft basis, geen native3D-CAD/BIMimport.
- Camera's overzicht/bovenaanzicht/ooghoogte/objectfocus; daglicht/avondzon; presentatiemodus zonder editpanelen/gizmo; optionele rustige rondgang, echtePNGexport van huidigeWebGL-scène, Escape terug zonder indelingsverlies.
- BestaandeMongoDB-projecten opslaan/openen/verwijderen en leverancierssuggesties/CRM-aanvraag behouden. Nieuwe optionele velden: element`finish`,`locked`; project`terrain_style`,`show_base_plan`,`snap_m`. Backwardscompatible defaults. Validatie positievefinite maten/schaal, projectmax2000objecten, BSONbudget14MiB met413 vóór databasewijziging; `_id` uitgesloten, opgeslagenobjectresponses viaPydantic.

### Architectuur en referenties
- `frontend/src/ParkBuilder.jsx`: coordinator/state, UI, imports, CRUD, aanvraag, bevestigingen; `components/park/useParkHistory.js` undo/redo.
- `components/park/parkData.js`: defaults, palette→element, metrischsnappen/grenzen, voorbeeldpark.
- `ParkScene.jsx` + `parkSceneEngine.js`: éénrenderer per gemonteerdeview, objectreconciliatie, raycasting, TransformControls, OrbitControls, laden/errorstatus en camerafit.
- `parkGround.js`, `parkMaterials.js`, `parkModels.js`: landschap/DXF, procedurale textures, cachedGLTF/templates/clonedmaterials en cleanup.
- `ModelThumbnail.jsx`: gedeelde thumbnailrenderer/cache; `ParkPlan2D.jsx`: responsive2D/projectcoördinaten; `ParkInspector.jsx`: properties; `parkImport.js`: bestaande importarchitectuur gerefactord; `park-studio.css`: uitsluitendParkBuilder-styling.
- `backend/park_builder.py`: nieuwepaletcategorieën/models, modelvelden/validatie, budgetguard en opgeslagenresponsemodellen. Bestaande `/api/park-builder/*`routes enMongoDBconfig behouden.
- Designblueprint: `/app/park_builder_design.md`; designagent heeft ook `/app/design_guidelines.json` bijgewerkt voorParkBuilder. Dit is géén opdracht anderemodules conform deze richtlijn opnieuw te ontwerpen.
- Integratieplaybook geraadpleegd voor behoud van bestaandeimage/DXF→MongoDBopslag. Geen externehosting/provider/credentials, geen nieuweauth ofscheduledjobs door deze implementatie.

### Tests en fixes
- `/app/test_reports/iteration_54.json`: backend7/7; frontendkernflows getest incl.eigenDXF/layers,8MB-reject, lock/duplicate/shortcuts, plaatsingscancel,2D/3D-sync, presentatie, bevestigingen/responsiveness. Geen API/integratie-uitval. Geen MOCKED APIs.
- Agent vond3issues: cameraoverzicht sneed terrein af, caravanmodel was geplet doorlegacy0,1mhoogte, Delete op lockedobject wiste selectie. **Alle drie gecorrigeerd en zelf opnieuw geverifieerd**.
- Camerafit nu via hoekpunten van3D-boundingbox, verticaleFOV, aspectratio enUI-marge i.p.v. vasteafstand. Nieuwekampeerplaats/caravan heeft2,6mhoogte; bestaandedocumenten nietmassaal gewijzigd. Lockeddelete is no-op vóór mutatie/history/selection.
- `/app/test_reports/iteration_54_followup.json`: actualcanvaspixels bij320/768/1024/1440/1920 tonen niet-lege3D-scène met alleterreinpixels binnenframe; geen horizontaledocumentoverflow. Caravaninspector2,6m,48objecten en selectie behouden bijDelete énBackspace, presentatieEscape behoudtwerk.
- Backend herhaald: `/app/backend/tests/test_iteration54_park_builder_scope.py`, **7 passed in3.95s**. LegacyCRUD/newfields/validation/14MiBguard/suppliers/CRM getest. Finaldesktopbeeld gecontroleerd.
- Niet-blokkerende bestaande multiple-Three.jswaarschuwing vanuitplatformscript en oudehookswaarschuwingen buitenParkBuilder niet aangepakt. Testagentwijzigingen beperkt tot nieuwpytestbestand/testreport en nagelezen. Geen nieuweauthcredentials.

### Prioriteiten / vervolg
- **P0:** gebruiker laten beoordelen of de nieuwe3D-units/bediening voldoende overtuigen; geen openbevindingen uit iteration54 nafollow-up.
- **P1:** echte leveranciersspecifiekeGLB/BIMbestanden verkrijgen en hun maten/rechten valideren voor productgetrouwevarianten. Huidige modellen blijven herkenbarearchitectuurconcepten.
- **P2:** route-/terreingrenzen alsvrije polylijnen, hoogteprofielen/hellingen, bulkselectie, automatischevrijeruimtechecks en deelbareklantpresentatie alleen na nieuwakkoord.
- Bestaandeplatformrisico's (CRM in-memory, authbypass) onveranderd; betalingen geparkeerd. Geen wijzigingen aanstartpaginastijl of andere modules voorstellen/uitvoeren zonder verzoek.

## 2026-10-08 Gedeelde Camping / Chalet / FEC builders
### Gebruikersvraag en akkoord
- Oorspronkelijke vervolgvraag: “top kun je dit opsplitsen naar Camping builder, FEC builder en de inrichter voor chalets zodat we deze builder in alle 3 de modules kunnen gebruiken ... Camperplaatsen ... Camping plaatsen ... Basis Prive sanitair Luxe Sanitair gebouw ... Duounit ... verschillende chalets, glamping tenten Pods ... battle square in 3d ... Shuffly ... F1 simulatie ... Time mission ... kartbaan in diverse grotes”.
- Verduidelijkingen: centraal sanitair, privéunit, duounit voor twee plaatsen en vierunit voor twee/vier plaatsen; Chalet uitsluitend terrein/buiteninrichting met Madino en Ticra, binneninrichting later. Geen officiële FEC-3D-bestanden beschikbaar; gedetailleerde conceptgeometrie en onbevestigde maten duidelijk markeren. Uitbreidbare basis voor leveranciers.
- In deze vervolgsessie expliciet plan bevestigd: “graag alles uitvoeren”. P0 drie gespecialiseerde builders, P1 gedeelde catalogus/opslag en testen; leveranciersportaal met accounts en chalet-binneninrichting waren in het plan **P2/later** en zijn niet gebouwd.
- Homepage/FlowSelector, achtergronden, afbeeldingen, tegelinteracties en overige modulevormgeving zijn niet gewijzigd. Geen auth-, betalings- of e-mailintegraties toegevoegd.

### Geïmplementeerd
- Eén gedeelde `ParkBuilder` met `mode=camping|chalet|fec`, eigen titel/bibliotheek/voorbeeld en gefilterde projectlijst. Bestaande objectbediening, eigen afbeelding/DXF, ijken/lagen, 2D/3D, undo/redo, lock, presentatie/rondgang/PNG-export en aanvraag behouden.
- Camping: zes varianten (camper/kampeer × basis/privé/luxe); enkel-, duo-, vierunit, algemeen en luxe sanitairgebouw. Vierunit instelbaar voor twee of vier plaatsen. Relaties in inspector, lijnen in 2D/3D, geen dubbel toegewezen standplaats; dupliceren wist relaties, plaats verwijderen ruimt verwijzingen op, undo herstelt. Voorbeeld Camping Bosrand heeft 20 objecten en 6 relaties.
- Chalet: lodges, zadeldakchalet, glamping, compact/familypod, bestaande Madino GLBs, Ticra hottub/sauna/buitendouche-concepten en landschap. Algemeen toegankelijke knop ‘Buiteninrichter 3D’ plus bestaande geselecteerd-modeltab. Drafts blijven behouden bij tab/terug-wissel; voorbeeld 19 objecten. **Geen chalet-binneninrichting.**
- FEC: eigen 3D-werkruimte naast bestaande 2D-studio; voetbalarena Battle Square met interactieve muur/veld/netten/kiosk, shuffleboard met pucks/scherm, formulecockpit met schermen, lichtvloer-/laser-missieruimtes, kartconcept S30×20/M50×30/XL70×45 m en modellen voor overige catalogusgroepen. Indoorvloer en opengewerkte halwanden; instelbare terreinafmetingen en plafondhoogte.
- **24 extra lokaal gegenereerde GLBs**, samen met bestaande 17 conceptmodellen (41 in manifest; bestaande Madino-bestanden apart). Geometrie wordt gegenereerd door `scripts/builder-models.mjs` via `build-park-models.mjs`. Geen fotoblokken, geen officiële fabrikant-BIM. Vierunit heeft twee buiteningangen aan elke zijde.
- FEC-brug: huidige 2D-plaatsingen naar 3D, bewerken in stappen van 90°, terug met dezelfde IDs/maten/rotaties; 2D ondersteunt nu ook 180/270°. Projectnaam, halmaat, zones, bezetting en OPEX in `fec_context`, opslaan/heropenen via bestaande MongoDB-projecten. Nieuwe FEC-product-IDs expliciet/stabiel; bestaande `fec-<index>` behouden.
- Onbekende F1/mission/kart-prijzen en exploitatiegegevens: zichtbaar ‘Op aanvraag’; report `financials_complete=false`/`unpriced_products`; geen leasebedrag voor onbekende producten, geen totale nettoresultaat-/terugverdienclaim. Onvolledig PDF/HTML-rapport vermeldt ontbrekende producten en bekende investeringssubtotaal. Ook eigen 3D-producten markeren businesscase onvolledig. Numerieke interne subtotalen sluiten onbekende bijdragen uit; dat is geen gratis product.
- Projectgebonden leveranciersproducten: formulier met naam/leverancier/maten, GLB-/renderlink, toelichting en gebruiksrechtbevestiging. Backendvalidatie positieve maten/openbare HTTPS- of toegestane lokale bestanden, bewerken verhoogt catalog_version. Eigen bibliotheek wordt met project opgeslagen; geplaatste snapshots blijven bij bibliotheekwijziging/verwijdering bestaan. Geen globaal publiek leveranciersbeheer of uploadhosting; leverancier moet openbare CORS-geschikte bestanden hosten.
- Projecten zijn per mode gescheiden, mode wijzigen op bestaand nieuw project geeft409. Legacyplannen zichtbaar in Camping/Chalet en openen als kopie zodat oude bron behouden blijft. Projectlijst geeft alleen lichte metadata via Pydantic; `_id` uitgesloten. Linkvalidatie geeft422 bij capaciteitoverschrijding/dubbele/niet-bestaande of onjuist getypeerde plaats. 14MiB-documentguard behouden.
- Alleen een eigen productbibliotheek zonder geplaatste objecten kan ook worden opgeslagen; nieuw/openen vraagt bevestiging en wordt niet als voorbeeldpreview behandeld.
- Ingangen: Recreatie-terreinstap ‘Camping builder 3D’, Chalet-header/tab, FEC-header ‘FEC builder 3D’. Extra deeplinks `?flow=camping-builder`, `?flow=chalet-builder`, `?flow=fec-builder`; geen nieuwe homepage-tegels.

### Bronnen, integraties en modelstatus
- X-Wall officiële pagina opnieuw gecontroleerd: https://interactivexwall.nl/producten/battle-square/ bevestigt **4×5m basisopstelling incl. techniek/kiosk**, interactieve voetbalmuur/arena. Alleen footprint bevestigd; overige geometrie/hoogte conceptueel.
- Shuffly https://shuffly.com/nl/shuffleboards/interactief-shuffleboard bevestigt 9ft-tafel2,74×0,80×0,90m en speellengte4,74m. Gereserveerde breedte/3D-vorm indicatief. Showdown specifiek **indicatief**, niet onterecht bronbevestigd op basis van andere variant.
- https://www.ticraoutdoor.com bevestigt hottubs, sauna's, buitendouches en campingpods als assortiment. Ticra-modellen hier eigen conceptgeometrie, geen officiële fabrikantbestanden of bevestigde maatvoering. Madino eerder bestaande assets behouden, rechten nog te bevestigen.
- Integratieplaybook geraadpleegd voor projectgebonden URL-metadata/MongoDB; geen nieuwe provider/credentials/dependencies. Backend downloadt/proxyt geen leveranciers-URLs. Geen MOCKED APIs.

### Architectuur / referenties
- Backend `builder_catalog.py` + `builder_product_schema.py`: gecategoriseerde/versieerbare productdefinities, bron/status/modelmaten, URL-validatie. `park_builder.py`: modefilter, productvalidatie, elementmetadata/sanitairrelaties, CRUD; `fec_engine.py`: uitgebreide catalogus, stabiele lookup, onvolledige financiële scenario's/PDF.
- Frontend `components/park/builderModes.js`, `SanitaryLinks.jsx`, `parkLinks.js`, `BuilderProductsDialog.jsx`, `BuilderTerrainSettings.jsx`; bestaande scene/plan/inspector uitgebreid. `components/fec/FecBuilderPanel.jsx` coördineert 2D↔3D-projectoverdracht.
- Handleiding leveranciersuitbreiding: `/app/memory/builder_catalog.md`. Authcredentials niet gewijzigd; bestaande `test_credentials.md` nog correct.

### Verificatie en resterend werk
- `/app/test_reports/iteration_55.json`: backend **5/5 tests**, frontend96% gerapporteerd zonder gevonden bugs; scoped catalogi/modelURLs, modeCRUD/409, metadata/opslag, links/422, eigen producten, FEC-overdracht/rotatie/onbekende prijzen, Chalet-tabbehoud, responsive320/768/1024/1440 gecontroleerd. Testagent wijzigde alleen eigen pytestbestand/report, nagelezen.
- Na afronding nogmaals `test_iteration55_builder_modes.py`: **5 passed in49.94s**. Browserzelfcontrole1920×800 bevestigt echte canvaspixels voor FEC8/Chalet19/Camping20 modellen; Camping6lijnen, alle presentaties/rondgang/Escape/bovenaanzicht werken. Eigen bibliotheek zonder plaatsing: opslaan actief, nieuw-bevestiging/annuleren behoudt product.
- `yarn build` slaagt; alleen bestaande hookwaarschuwingen buiten de nieuwe buildercomponenten. Losse ESLint9-cli mist flatconfig; projectbuild gebruikt bestaande CRA-lint. Niet-blokkerende platform-Three.js-dubbelimport/GPU-readbackwaarschuwingen. Geen JS-/API-uitval in tests. Alleen eigen `TEST_iter55_*` projectfixtures opgeruimd.
- **P0:** geen gevonden blokkades in geteste scope; visuele acceptatie van drie catalogi/detailniveau bij gebruiker nog afwachten.
- **P1:** leveranciers laten bevestigen maten/prijzen/vrije ruimte en mediarechten; echte modellen per productvariant toevoegen. Grote FecWizard/ChaletWizard verder modulariseren bij vervolgaanpassingen.
- **P2:** beveiligd leveranciersportaal met accounts/rollen/publicatiegoedkeuring en bestandenopslag; chalet-binneninrichting; deelbare klantpresentatie; uitgebreidere ruimtelijke veiligheid/looproutes/terreinprofielen. Niet als bestaande functionaliteit presenteren.
- Bestaande risico's ongewijzigd: auth bewust omzeild (geen gebruikersisolatie), algemene CRM-leads in-memory. Eerst veiligstellen vóór openbaar leveranciersbeheer. Betalingen blijven geparkeerd.

## 2026-10-08 Partner TVR · drie zwembadpakketten met landkeuze
- Gebruikersvraag: “Maak alvast voor Partner TVR 3 baden deze zijn dan compleet incl techniek 4x2 m 6x3 m en 8x4 meter”. Daarna: “dieptes heeft met veiligheid te maken ik dacht 150cm diep en een zonneplatform van zoveel cm water maar check dit even voor openbaar zwembad zonder toezicht wat de regels zijn”. Laatste keuze: “ja we moeten nu even nederland vermelden en alschet evtentueel al anders is voor duitsland of belgie evt de techniek toevoegings prijs”.
- Toegevoegd in Camping > Faciliteiten en Chalet > Wellness: TVR4×2,6×3,8×4m bassin, **compleet inclusief techniek** als gevraagd pakketconcept. Geen nieuwe Homepage/FEC-wijzigingen. Leverancierlabel Partner TVR; geen officieel leveranciersprofiel/contactgegevens/merkenassets verzonnen.
- Drie lokale 3D-conceptmodellen met herkenbare waterzone, zonneplatform, instap, tegelrand en opengewerkte techniekopstelling. Bassinafmetingen onderscheiden van conceptreservering incl. rand/techniek (6,2×2,6 /8,2×3,6 /10,2×4,6m). Geen bouwkundige doorsnede, voorgeschreven veiligheidsafstand of officiële TVR-BIM. Afzonderlijke waterdiepte staat los van modelhoogte; vaste pakketafmetingen niet generiek vervormbaar in inspector.
- Nederland standaard als **uitgangspunt, niet als goedgekeurde uitvoering**. Pool-inspector heeft landNL/DE/BE en provincie/Bundesland/gewest. België afzonderlijk Vlaanderen, Wallonië, Brussel. Wisselen van land reset regio. Bronnen uit officiële websites; korte aandachtspunten, geen automatische juridische compliancechecker.
- Nederlandse IPLO-Bal15.63/15.5 gecontroleerd: diepte, gebruikers en toezicht in risicoanalyse/beheersplan; 1,50m geeft geen vrijstelling van toezicht. Oude1,40m-regel niet hardcoderen als huidige NL-vrijstelling. DuitslandIfSG37/desinfectie/Gesundheitsamt en DIN19643 als technische beoordelingsbasis. Brussel heeft eigen eisen voor waterbehandeling/alarmen/toezicht; Vlaanderen VLAREM en gebruiksafhankelijke uitzonderingen, niet automatisch voor gemeenschappelijke campingbaden. Waalse specifieke actuele eisen nog lokaal te bepalen; gevonden oudeWallex2007-versie expliciet als vervallen herkend en NIET als huidige regel gebruikt.
- Voorlopige hoofdbaddiepte150cm blijft `depth_status=concept`; water boven zonneplatform is standaard **onbekend/null**. Beide in cm bewerkbaar als ontwerpinvoer. Platform moet numeriek ondieper zijn dan hoofdbad; ongeldige invoer geeft fout/herstelt oude waarde. Dit is geometrische validatie, **geen veiligverklaring**; safety_status blijft uitsluitend not_assessed. Lock schakelt de poolbediening uit.
- Basisprijs en eventuele buitenlandse techniektoeslag blijven **op aanvraag/null**, niet€0. Nederland is referentie; DE/BE geen automatische forfaitaire toeslag. Geen bedrag/totaal berekend zolang offerte ontbreekt. Techniekcomponenten/capaciteit, aanleg/aansluitingen en uitvoeringsdetails nog door TVR te bevestigen. Technische aanpassing vervangt geen noodzakelijke veiligheids-/toezichtmaatregelen.
- Land/regio/dieptes/techniekstatus/prijs-onbekend worden opgeslagen in het bestaande MongoDB-project en opgenomen in `project_beschrijving` bij CRM-aanvraag. Toast verduidelijkt ‘Aanvraag geregistreerd’; **geen automatische verzending/e-mail naar TVR** toegevoegd. Bestaande CRM-in-memorybeperking blijft bestaan.
- Backend `pool_catalog.py` bevat drie pakketten, strikte `PoolConfiguration` en landprofielen; `Element` inpark_builder valideert formaat/vaste reservering. Nieuwe endpoint`GET /api/park-builder/pool-country-profiles`. Onjuiste regio, platformdiepte, packageformaat, verzonnen prijs of goedgekeurdstatus geeft422.
- Frontend `PoolInspector.jsx`, `ParkPaletteItem.jsx`; bestaande inspector en aanvraag uitgebreid zonder ander moduleontwerp te wijzigen. Generator`scripts/tvr-pool-models.mjs` via bestaande`build-park-models.mjs`; GLBs205–225kB per bestand,9 materiaalbatches. Productmetadata Pydantic/geenObjectId-lekkage; geen dependencies/auth/externe service-integraties/credentials gewijzigd.
- **Tests:** `test_reports/iteration_56.json` zonder bevindingen.9/9TVR-backendtests plus5/5builderregressietests. Browser: alle maten inbeidebuilders, land/regio, bron-/retryflow, nullprijzen, ontwerpdieptes, lock/duplicate/rotate, save/load, CRM-context en responsive390/768/1024/1440. Desktop-smoke1920×800 toonde6×3bad met geladen3D. Eigen nacontrole: alle3GLBs enlandprofielenHTTP200, Pythoncompile slaagt. `yarn build` slaagt met alleen reedsbestaande waarschuwingen buiten nieuwe componenten; platformdubbelThree.js-waarschuwing blijft niet-blokkerend.
- **P0:** geen gevonden fouten in opgeleverde TVR-scope; visuele gebruikersacceptatie nog afwachten.
- **P1:** TVR definitieve pakketprijzen, techniek-BOM/capaciteit, aanleg-/aansluitscope, platformmaten/-diepte en officiële modellen laten aanleveren. Gebruik (gemeenschappelijk/alleen verblijf), exacte locatie, bezoekersbelasting en toezichtplan met deskundige/bevoegde instantie vaststellen. Daarna pas eventuele DE/BE-techniektoeslagen offreren.
- **P2:** bevestigde leveranciersprijzen veilig beheren; vergelijkingsblad per land/pakket en offertebijlage; beveiligd leveranciersportaal. Bestaande overige backlog ongewijzigd.

## 2026-10-08 TVR-techniek onafhankelijk plaatsen
- Gebruikersvraag: “de techniek staat goed afebeeld , bij een Chalet of woning is het ook mogelijk de zwembad techniek in of naast de woning te doen deze komt dus niet zo pal naast het zwembad te staan”. Akkoord “graag” op losse/verplaatsbare/draaibare techniek, drie locatiekeuzes, zichtbare koppeling, binnenmarker zonder interieuruitwerking, behoud bestaande plannen en alle drie maten in beide builders.
- Nieuwe TVR-plaatsing maakt atomair één bad plus één losse inbegrepen techniekunit. Locaties: bij bad, naast chalet/woning, in chalet/woning. Beide onafhankelijk verplaatsbaar/draaibaar; bedieningsknoppen selecteren techniek of bijbehorend bad. Techniek is geen tweede betaalproduct.
- Bij naast/in kan een bestaand gebouw worden gekoppeld. Naast: vrije plek zoeken. In: marker op/boven het gebouw, geen kast buiten tegen het bad en geen uitgewerkt interieur. Gebouw verplaatsen/draaien neemt gekoppelde unit mee; rechtstreeks unit verplaatsen ontkoppelt het gebouw. Binnenplaatsing zonder gebouw toont expliciet vrije/onbevestigde locatie.
- Koppeling zichtbaar als indicatieve stippellijn in2D/3D; geen technisch leidingtracé of leidinglengteberekening. Binnenmarker heeft eigen label/hoogte en blijft boven het gebouw zichtbaar. Ventilatie, geluid, toegankelijkheid, leidingen en onderhoudsruimte blijven door TVR te beoordelen; geen extra kosten of veiligheidsvrijstelling verzonnen.
- Nieuwe losse bassins:4,6×2,6 /6,6×3,6 /8,6×4,6m conceptreservering, modelhoogte0,865m (niet waterdiepte). Techniek:1,6×1,4×1,35m schematisch. Vier extra GLBs: drie`tvr-basin-*` plus`tvr-technology`; originele`tvr-pool-*` gecombineerde bestanden/afmetingen blijven behouden.
- **Backward compatibility:** `technology_placement` ontbreekt→`integrated`; oude projecten blijven één gecombineerde unit op dezelfde positie/rotatie/met hetzelfde model tot expliciete opstellingswijziging. Omzetten houdt de geometrische bassinkernpositie ook bij gedraaide oude modellen constant. De catalogus blijft het gecombineerde pakket als blueprint/thumbnail aanbieden; nieuwe UI-plaatsing splitst het in twee objecten.
- Opslag: poolconfig`technology_placement=integrated|poolside|beside_home|inside_home`; element`pool_parent_id` en`anchor_home_id`. Projectvalidator eist exact één unit per los bad, geldige TVR-parent en gebouw, vaste unitmaten, geen dubbel gekoppelde/orphan unit of gebouwkoppeling bijpoolside.
- Dupliceren bad kloont pakket met nieuwe parent/unitIDs; unit apart dupliceren/verwijderen geblokkeerd. Bad verwijderen verwijdert eigen unit mee, behalve als unit vergrendeld is. Undo/redo herstelt hele wijziging. Gebouw verwijderen behoudt unitlocatie maar verwijdert gebouwlink. Opstelling wijzigen geblokkeerd als bad of unit vergrendeld is.
- CRM-aanvraag bevat techniekopstelling, gekozen gebouw en unitpositie/rotatie in de badregel; techunit niet als tweede product opgesomd. Geen e-mail naarTVR toegevoegd. Land-/diepte-/prijs-nullveiligheidsinformatie uitvorigeiteratie blijft behouden.
- Nieuwe bestanden`poolTechnology.js`, `PoolTechnologyControls.jsx`, `poolLocationMarker.js`; aangepasteParkBuilder/Inspector/PoolInspector/2D/3D-links/scène en bestaandeTVRgenerator. Niet-poolmetadatawijzigingen zoals land/naam veroorzaken geen onbedoelde rasterverplaatsing meer. Markertextures/geometrie worden vrijgegeven bij vervangen/verwijderen.
- Tests`iteration_57.json`:9/9nieuwebackendtests; frontendfunctioneel geslaagd behalve een Reactwaarschuwing door geïnstrumenteerde`span` binnen`option`. **Gerepareerd** met enkelvoudig labelstring; eigen browserhertest van alle3standen inCamping énChalet bevestigt nul geneste option-elementen/nulhydrationfouten. Zelftest320px-iframe:geen horizontaleoverflow,3Dnonblank(61unieke pixelkleuren). Testagent390/768/1024/1440, koppelingen, unit/homeverplaatsen, lock, deletecascade, undo/redo, parentselectie,2Dmarker enhomepage/FECregressie gecontroleerd. Build enPythoncompile geslaagd; alleen eerderbestaande waarschuwingen buiten deze uitbreiding.
- Auth/credentials/ongewijzigde diensten enhomepage behouden. **P0:** geen resterende gevonden fouten na hertest. **P1:** TVR-installatievoorwaarden/leidingaanleg bevestigen, gebruikersacceptatie locatiebediening. **P2:** eventueel leidingroute met indicatieve afstand, interieurtechniekruimte pas als aparte uitbreiding.
- Eindcontrole: gezamenlijke backendregressie iterations55/56/57 **23 passed in103.47s**. Browserfix apart hertest; geen resterende option-waarschuwing. Metadatawijzigingen (o.a. land/naam) verschuiven objecten niet meer onbedoeld naar het raster; alleen ruimtelijke wijzigingen passen de plaatsing aan.

## 2026-10-08 TVR vanafprijzen en locatie-/ondergrondinformatie
- Vraag: “we kunnen we er vanaf prijzen bij zetten en dan afhankelijk van locatie en ondergrond”. Prijskeuze: “zou de kleinste 65.750 doen zonder graafwerkzaamheden en frond afvoer en middel 78750 en grootste 92.000”.
- **Bevestigde vanafprijzen vanuit gebruiker:**4×2m€65.750,6×3m€78.750,8×4m€92.000. Techniek inbegrepen volgens eerdere pakketafspraak. Alle3exclusief graafwerkzaamheden en grondafvoer. Geen bevestiging ontvangen over btw, overige plaatsings-/aansluitscope of locatietarieven: zichtbaar`btw-status nog te bevestigen`, overige uitvoering nog afstemmen.
- Vanafprijzen prominent in Camping/Chalet-catalogus en geselecteerd-badheader; detailuitsplitsing onderscheidt inbegrepen techniek, uitgesloten graafwerk/grondafvoer, onzekere btw, eventuele landen-/locatietoeslag en nog onbekende definitieve projectprijs. Geen fictief totaal, automatische meerprijs of btw-percentage.
- Locatiekenmerken: ondergrond(onbekend/zand/klei-leem/veen-slappegrond/rots/gemengd), grondwater(onbekend/laag/hoog), bereikbaarheid(onbekend/vrij/beperkt). Keuzes worden inproject opgeslagen en inCRM-aanvraag opgenomen. Contextnotities bij hoog grondwater/beperkte toegang wijzen op nog te beoordelen uitvoering. **Keuzes veranderen de vanafprijs niet zolang toeslagtarieven ontbreken.** DE/BE-techniektoeslag ensite_surcharge blijvennull/opaanvraag, geen€0.
- Backend`pool_catalog.py` centrale`TVR_STARTING_PRICES`, poolconfig`starting_price`, `owner_supplied`, uitsluitingen, onbekendebtw en locatievelden. Valideert exacte prijs permaat; weigert onjuiste/nulprijzen, eigen toeslagen, onjuiste btwclaims of inbegrepen graafwerk/grondafvoer. Oudeprojecten metnull/ontbrekende basisprijs krijgen actuele vanafprijs bij lezen/schrijven, zonder geometriewijziging. Oude opstellingen/losse techniek blijven behouden.
- Nieuwefrontendmodules`poolPricing.js` en`PoolPriceDetails.jsx`; bestaandePoolInspector/ParkPaletteItem/aanvraag gebruikenzelfdeprijsbron. Nog openvoorprijsdraft wordt vanuitdeechtecatalogus aangevuld zonder terrein/objecten te verplaatsen. CRM telt techniek niet als extra betaald product; beschrijving noemt prijs, uitsluitingen, onbekendebtw, land/regio en allelocatiekeuzes. Aanvraag blijft interneCRMregistratie, geen automatischeTVR-mail.
- Test56verwachtingen voor eerdereunknownbaseprijs bewust aangepast aan nieuwegebruikersafspraak; onbekendetoeslagen blijvennull. `iteration_58.json`:8nieuwepricingtests plus55/56/57regressie, **31/31geslaagd**. Browser beidebuilders,3catalogusprijzen, opslag/heropenen, sitekeuzes, BEgewest, lock,FECgeenTVR, echteCRMtekst enresponsive320/768/1024/1440 geslaagd. Eigen desktopsmoke4×2toonde€65.750incltechniek/exclusies/btwstatus en2/2modellen; laatsteAPIzelfcontrolecamping bevestigt alle3prijzen. Build/Pythoncompile groen met alleenbekendeanderecomponentwaarschuwingen.
- Testagent signaleerde ontbrekend`/app/auth_testing.md`; korte verwijzingsdocumentatie toegevoegd zonderauthlogica/credentials te wijzigen. Homepage/visuals enoverigemodules ongewijzigd; geen MOCKED APIs.
- **P0:** geen gevonden resterendefouten. **P1:** btw-behandeling enplaatsingsscope bevestigen; land-, ondergrond-, bereikbaarheid- enuitvoeringstarieven verzamelen. **P2:** daarna pas automatische toeslagberekening/definitievere prijsindicatie envergelijkingsblad.

## 2026-06 FEC multi-level kartbaan upgrade
- Vraag: kartbaan in FEC Builder upgraden naar mooiere, grotere kwaliteit met multi-level banen (demo voor Evelien, Experience Center Antwerpen / Pro Karting / Leisure Pioneers).
- `frontend/scripts/builder-models.mjs` `kart()` herschreven: figure-eight (lemniscate van Gerono) met een verhoogde flyover-brug die over de onderliggende baan kruist. Echte asfalt-ribbon (BufferGeometry langs 3D-curve), rode/witte kerbs, armco + bandenstapels op grondniveau, glow-parapet + betonnen steunpilaren op het verhoogde dek, 9 georiënteerde karts op beide niveaus, start/finish-portaal met grid, tribune, pitstraat-gebouw met geparkeerde karts en 4 lichtmasten.
- `backend/builder_catalog.py`: kartlabels -> "Multi-level kartbaan S/M/XL", min_height_m 4->6, beschrijving noemt flyover/hellingbanen/pitstraat/tribune; blijft expliciet concept (geen gecertificeerd baanontwerp). Pro Karting supplier-karts (zonder eigen builder_model) erven hetzelfde model.
- GLB's herbouwd (`public/park/models/fec-kart-{s,m,xl}.glb`, 16 material batches, ~1.27MB elk). Visueel geverifieerd in FEC Builder 3D: figure-eight, verhoogd dek met railings/pilaren leesbaar als multi-level, alle elementen renderen. Geen backend-logica buiten catalogustekst gewijzigd.

## 2026-06 FEC kartbaan render-kwaliteit (Pro Karting Experience Factory Antwerp stijl)
- Feedback: vorige upgrade nog "heel kinderlijk" en niet in verhouding; X-Wall/Shuffly-renders ogen veel hoger. Referentie: Evelien (Experience Center Antwerpen / Pro Karting / Leisure Pioneers). Research: Pro Karting bouwde Experience Factory Antwerp (Europa's grootste multi-level e-karting, 3 racelagen, double banked corners, flyover, dynamische LED-perimeter + programmeerbare lichtbogen, donkere race-resin, staalstructuur).
- `builder-models.mjs` `kart()` volledig herschreven naar die stijl: donkere hal + zeer donkere race-resin baan (eigen BufferGeometry-ribbon), **gebankte bochten** (ribbon rolt op basis van curvature), **doorlopende impact-barriers met glow LED-strip (neon cyaan/magenta per zone)** = signature perimeter lighting, **verlichte lichtbogen** over de baan op 5 punten, staalkolommen onder de flyover, **sleek elektrische karts met coureur + helm** in gedempte livery-kleuren (geen felle emissive speelgoedkleuren meer), start/finish-grid, pitstraat-gebouw met neonstrip + oplaad-karts, spectator-deck met glazen balustrade.
- Felle emissive teal/red/yellow/blue vervangen door donker palet + gerichte neon-accenten. Baanbreedte verhoogd naar 5–7,4 m (realistische kartverhouding t.o.v. ~1,9 m karts). Blijft expliciet concept (catalogustekst ongewijzigd: geen gecertificeerd baanontwerp).
- GLB's herbouwd (`public/park/models/fec-kart-{s,m,xl}.glb`, 20 material batches, ~1.9MB). Visueel geverifieerd in FEC Builder 3D vanuit meerdere hoeken: donkere baan, neon LED-perimeter, bogen, karts met livery, pitstraat en flyover lezen correct. Ook Pro Karting supplier-karts (zonder eigen builder_model) erven dit model. Geen backend-logica gewijzigd.

## 2026-06 FEC kartbaan: 4 demo-features (baanvarianten, LED-animatie, tour, export)
- Vervolg op render-upgrade. Alle vier gevraagde next-actions geleverd voor demo aan Evelien (Experience Center Antwerpen / Pro Karting / Leisure Pioneers).
- **Baanvarianten**: `builder-models.mjs` `kart()` parametrisch gemaakt met 3 layouts — `acht` (Flyover Acht, lemniscaat), `lagune` (Lange Flyover, bredere plateaubrug), `spiraal` (Spiraal · 3 lagen, twee verhoogde kruisingen + zwaardere banking). 9 GLB's gebakken (`fec-kart-{s,m,xl}[-lagune|-spiraal].glb`, elk ~1.9MB, 20 batches). `builder_catalog.py` genereert 9 catalogus-entries (3 formaten × 3 layouts); originele IDs `fec-kart-{s,m,xl}` behouden (backward compat). Palette-API `/api/park-builder/palette?mode=fec` geeft 11 karting-items (9 + 2 Pro Karting supplier). Gebankte bochten toegevoegd aan de ribbon (curvature-gebaseerd).
- **Kleuranimatie (LED)**: `parkSceneEngine.js` animeert in de render-loop alle materialen met naam `LED_*` (strips + bogen): emissive hue-cyclus met per-materiaal faseverschuiving. Toggle `setLedAnimation`. Nieuwe knop in presentatie-header (Sparkles, testid `pb-led-toggle`).
- **Cinematische tour**: `buildTour()` bouwt een keyframe-camerapad uit de bounding box van het kartmodel (overzicht → laag onder de bogen → zijsweep → over de flyover → terug), loopt continu; `tour()` methode, orbit uit tijdens tour. Knop in presentatie-header (Film, testid `pb-tour-toggle`). Tour en auto-rondgang sluiten elkaar uit.
- **Presentatie-export**: bestaande `exportImage` verbeterd naar 2× pixelratio render voor een scherpe PNG-download (knop `pb-export-image` in presentatie-header).
- `ParkScene.jsx` imperative handle uitgebreid met `ledAnimation`/`tour`. `ParkBuilder.jsx` state `ledAnim`/`tourOn` + effecten, reset bij verlaten presentatie. Geverifieerd: compile groen, palette 11 items, Spiraal geplaatst/gerenderd, presentatie-knoppen werken (tour scheert laag onder bogen, LED actief), alle GLB's aanwezig. Geen backend-logica buiten catalogustekst gewijzigd.

## 2026-06 FEC kartbaan: organische circuitvorm (niet meer de simpele 8)
- Feedback: de symmetrische figure-eight oogde te simpel/wiskundig.
- `builder-models.mjs`: centreline nu een vervormde lemniscaat — basis-8 + perpendiculaire harmonische offsets (3 sinussen met per-layout frequenties/fases/amplitudes, geschaald met minD) → onregelmatige bochten, esses en rechte stukken zoals een echt circuit. `protect`-venster dempt de wobble rond de twee kruispunten zodat de flyover-kruising schoon blijft (Suzuka-principe: 8-topologie met brug, maar organische vorm). Tangent nu numeriek uit de vervormde centreline; banking uit curvature. ax/bz verkleind + amplitudes begrensd zodat alle maten binnen de footprint + barriers/tribune passen.
- 3 layouts blijven distinct: `acht`/Grand (esses, f=3/5/8), `lagune`/Lange Flyover (breder/vloeiend, f=2/6/9), `spiraal`/3-lagen (strakker + dubbele verhoogde kruising, f=4/7/11). 9 GLB's herbakken (~1.93MB, 20 batches).
- Geverifieerd via top-view: Grand en Lange Flyover tonen duidelijk onregelmatige circuits met centrale flyover; Spiraal eerder geverifieerd. Geen zelf-doorsnijdingsfouten, past binnen footprint. Alleen curve-generatie gewijzigd; runtime-features (LED-animatie/tour/export) en catalogus ongewijzigd.

## 2026-06 FEC kartbaan: vaste baanbreedte/kartmaat, alleen lengte schaalt
- Feedback: bij groter oppervlak werd de hele baan uniform groter (bredere baan + grotere karts) i.p.v. alleen langer. Oorzaak: `parkModels.js` schaalt het GLB naar de footprint (scale≈1 want hal-vloerbox = w×d), en in de generator was `roadW = minD*0.17` → bredere baan bij grotere maat.
- Fix in `builder-models.mjs`: `roadW` nu **constant 6,5 m** voor alle maten (S/M/XL). Karts waren al absolute maat (~1,9 m) → blijven identiek. Alleen A/B (circuitomvang) en wobble schalen met de footprint → langer circuit bij meer m². Aantal karts schaalt nu met circuitlengte (`nK=max(6,round((w+d)/12))`).
- Geverifieerd via top-view S (600 m²) vs XL (3150 m²): identieke absolute baanbreedte en kartgrootte; XL is een veel langer/dunner circuit met meer karts. 9 GLB's herbakken. Let op: handmatig een geplaatste baan resizen rekt het model nog wel uit (generieke engine-schaling) — de catalogus-maatvarianten kloppen nu wel qua verhouding.

## 2026-06 FEC kartbaan: resize = langer (runtime procedurele baan)
- Vraag: handmatig vergroten moet de baan VERLENGEN i.p.v. het model uit te rekken (karts/baanbreedte mogen niet meeschalen).
- Oorzaak: `parkModels.js` schaalt elk GLB naar de footprint → resize rekte alles uit. Oplossing: kartbaan nu **runtime procedureel** opgebouwd op de werkelijke footprint, met vaste baanbreedte (6,5 m) en vaste karts.
- Architectuur: generator `scripts/builder-models.mjs` verplaatst naar `src/components/park/builderModels.mjs` (zodat CRA hem kan importeren) + nieuwe export-key `_kartTrack:(w,d,layout)=>kart(...)` (bake slaat `_`-keys over). `scripts/build-park-models.mjs` import-pad aangepast. Nieuw `src/components/park/kartTrackRuntime.js`: spiegelt de bake-helpers (M-materialen, box/cyl/mesh/beam/glazing, `optimize` met merge-per-materiaal + material-clone per baan) en exporteert `buildKartTrack(w,d,layout)`, `KART_TRACK_RE`, `kartLayoutFromUrl`.
- `parkModels.js` `makeParkModel`: als de model-URL een `fec-kart…glb` is, bouw procedureel op `item.w_m × item.h_m` (geen GLB-stretch). `requestModel`-signature bevat al `w_m/h_m`, dus resize via inspector (`pb-prop-w/h`) regenereert automatisch. Hal-grens (regel 63 ParkBuilder) weigert maten > hal.
- Geverifieerd in 3D top-view: baan vergroot van 50×30 (1500 m²) → 90×60 (5400 m²) wordt een langer circuit met identieke baanbreedte en kartgrootte (karts relatief kleiner op groter circuit). LED/barriers/pit/tribune schalen correct mee in aantal/lengte. Frontend compileert (alleen bestaande lint-warnings); bake draait zonder `_kartTrack.glb`. Baked GLB-varianten blijven voor palette-thumbnails + layout-detectie uit URL.

## 2026-06 Leveranciers toegevoegd: E-RS (laadinfra) + QIOX & Interact Kiosk (kiosken)
- Bron: geüploade QIOX Q2 pricelist (.numbers, uitgelezen met numbers-parser), e-RS One Pager Biobased + Floor Double fiche, IK-Product Overview. Keuzes gebruiker: in Park (camping/chalet) + FEC waar logisch; QIOX gecureerd 1 per model met vanaf-prijs; alle 8 IK met "prijs op aanvraag"; E-RS biobased vanaf €4.950 excl btw, rest op aanvraag; eenvoudige conceptmodellen (echte CAD later per leverancier).
- Backend `builder_catalog.py`: nieuwe `_supplier()` helper + lijsten `EV_CHARGERS` (7 e-RS), `QIOX_KIOSKS` (5), `IK_KIOSKS` (8), `KIOSKS=QIOX+IK`. Toegevoegd aan `scoped_palette`: camping/chalet → categorieën `laadinfra`+`kiosken`; fec → `kiosken`. Velden: `from_price_eur`, `price_note`, `pricing_status` ('from_price'|'on_request'), `leverancier`, `spec_note`, `source_urls`, `asset_origin='supplier_unverified'`.
- QIOX vanaf-prijzen (Platinum channelpartner, EXW Helmond): Amigo 21,5" €2.236, Friend 21,5" €2.346, Buddy Sr 21,5" €3.431, Ally 27" €3.849, Mate 32" €4.379. E-RS Biobased 2×22kW totaaloplossing €4.950 excl btw.
- Frontend: `builderModes.js` nieuwe tabs Laadinfra (Zap) + Kiosken (MonitorSmartphone) in camping/chalet, Kiosken in fec. `ParkPaletteItem.jsx`: generieke "Vanaf € X" + price_note, anders "Prijs op aanvraag". `builderModels.mjs`: parametrische generators `chargerUnit(kind)` (biobased/floor-double/parking-ac/parking-dc/mobile/home/bike) en `kioskUnit(pw,ph,standH,led,body)`; 19 nieuwe model-keys (`ers-*`, `qiox-*`, `ik-*`) gebakken naar GLB + manifest.
- Geverifieerd: palette-API 7 laadinfra + 13 kiosken (camping/chalet), 13 kiosken (fec); camping-builder screenshot toont beide tabs, vanaf-prijzen/op-aanvraag, geplaatste conceptmodellen renderen, inspector toont leverancier/specs/bron. Frontend compileert. Prijzen/specs zijn leverancier-indicatief; echte CAD-assets volgen later.

## 2026-06 Bugfix: leveranciers ontbraken in partnerportal + Charging Master
- Bug: TVR, QIOX, Interact Kiosk, E-RS, Shuffly en X-Wall stonden niet in de leveranciersportal/partnerprofielen.
- Fix: 6 partnerprofielen toegevoegd aan `backend/partner_profiles.py` PARTNER_PROFILES (ids: tvr, qiox, interact_kiosk, e_rs, shuffly, xwall) met description, hero_image, categorieen, pleisureworld-velden, stats, usps, top_producten (TVR €65.750/78.750/92.000; QIOX €2.236/2.346/4.379; e-RS €4.950; overige prijs=None → UI verbergt bedrag). Shuffly/X-Wall gebruiken lokale /fec/*-beelden. `_ensure_seeded()` voegt ze idempotent toe aan Mongo. Testing_agent voegde `admin-partners` toe aan flow-whitelist in App.js (route bereikbaar).
- Geverifieerd door testing_agent (iteration_59): backend 11/11, /api/partners/profiles → 15 profielen incl. de 6; admin-partners portal toont alle kaarten; TVR-detail laadt met prijzen. BEVESTIGD opgelost.
- GEDEELTELIJK / OPEN (onderbroken): "Laadplan-laag" (kabelroutes + benodigd vermogen tussen laadpalen en Charging Master). Wel al gedaan: e-RS Charging Master toegevoegd als catalogusproduct (`ers-master`, categorie laadinfra) + 3D conceptmodel (`chargerUnit('master')`, GLB gebakken). NOG TE DOEN: kabellijnen + kW-labels in parkLinks.js, laadplan-samenvatting/toggle in ParkBuilder.
