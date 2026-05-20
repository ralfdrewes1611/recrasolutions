# RECRA Solutions — PRD

## Original Problem Statement
SaaS platform: Recreation Project Configurator & Partner Matching Platform.
- 5 flows: Recreatie Infra, Chalet & Stay, FEC & Experience, Horeca & Bar, Acquisitie & Potentie
- FEC + Horeca Revenue Engines
- AI-driven Acquisitie / M&A analyser (× ACSI Broker, history per object)
- 2D site planner canvas
- Real product database with tiered suppliers
- Partner/Supplier matching + admin (Mongo-backed CRUD)
- Paywall: Free / Pro / Enterprise

## User Language
Dutch — always reply in Dutch.

## Login Credentials
`AdminRECRA` / `Welkom123$` — see `/app/memory/test_credentials.md`.

## Lease Formula (deterministic, SHARED via lease_utils.py)
`monthly = (investment + max(investment * 0.10, 500)) * 0.0219`
Used by: Recreatie products, FEC engine, Chalet engine, Horeca engine. UI shows only "Vanaf €XXX per maand".

## Architecture
- `/app/backend/server.py` — main FastAPI, recomputes lease on product endpoints
- `/app/backend/lease_utils.py` — shared calc_lease_monthly() ✅ NEW
- `/app/backend/auth_engine.py` — JWT auth
- `/app/backend/fec_engine.py` — FEC products + revenue
- `/app/backend/horeca_engine.py` — Horeca products + revenue
- `/app/backend/chalet_engine.py` — chalet config (Madino terras, deterministic lease)
- `/app/backend/acquisition_engine.py` — M&A analyser, AcquisitionPdfRequest validation, history endpoints (GET/DELETE /reports) ✅ EXTENDED
- `/app/backend/subsidy_engine.py`, `crm_engine.py`, `supplier_module.py`
- `/app/backend/partner_profiles.py` — rich profiles MongoDB + admin CRUD
- `/app/frontend/src/App.js` — router (>1000 lines)
- `/app/frontend/src/FlowSelector.jsx` — V3 Tech-Luxury + light/dark mode toggle ✅ NEW
- `/app/frontend/src/HorecaWizard.jsx`, `ChaletWizard.jsx`, `FecWizard.jsx`
- `/app/frontend/src/AcquisitionWizard.jsx` — 4-step + AI rapport + history-aware
- `/app/frontend/src/EijsinkPartnerPage.jsx` — full page
- `/app/frontend/src/SupplierProfile.jsx` — modal
- `/app/frontend/src/PartnerProfileAdmin.jsx` — admin CRUD
- `/app/frontend/src/SupplierAdmin.jsx`, `SubsidyModule.jsx`, `LoginScreen.jsx`

## Stack
React + FastAPI + MongoDB + Supabase. JWT auth. OpenAI GPT-5.2 via Emergent LLM Key.

## Partners (8, MongoDB-backed CRUD)
Ticra Outdoor · Kunert Group · Arcabo · CampSolutions · BBS Systeembouw · Eijsink (POS, full page) · Madino (terras-meubilair) · ACSI Broker Services (M&A)

## Implemented Modules
- Recreatie Infra wizard + 2D canvas + PDF
- Chalet & Stay (Ticra wellness + Madino terras)
- FEC & Experience (revenue engine)
- Horeca & Bar (revenue engine, 32 products, Eijsink page)
- Acquisitie & Potentie (AI rapport, valuation, subsidies, partners, PDF, history)
- Subsidie Check
- CRM lead + AI 3-scenario
- Supplier Admin + Partner Profile Admin
- JWT Login Gate
- **V3 Tech-Luxury FlowSelector + dark mode toggle** ✅ NEW

## Roadmap
### P1
- UX wireframe / pricing strategy — user provides
- Apply theme system to other wizards (currently only FlowSelector has dark mode)
- Add Acquisition History UI (list/preview/delete via PartnerProfileAdmin-style screen)

### P2
- Auth check on `/api/acquisition/reports` endpoints (currently open)
- Stricter Pydantic on PDF endpoint nested model
- Partner portal (supplier self-service)
- Resend/SendGrid for emails
- Refactor App.js + extract SEED_PRODUCTS from server.py to JSON
- Hero image upload in partner admin
- Public shareable acquisition report link (gated/public)
- Multi-camera AI scan for state assessment in Acquisition
- HTTPException 404 consistency in chalet endpoints

### P3
- 3D Canvas / AR
- Benchmark Mode public view
- Multi-tenant white-label

## Test Reports
`iteration_22.json` … `iteration_31.json` — all PASS.
