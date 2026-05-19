# RECRA Solutions — PRD

## Original Problem Statement
SaaS platform: Recreation Project Configurator & Partner Matching Platform.
- 5 flows: Recreatie Infra, Chalet & Stay, FEC & Experience, Horeca & Bar, Acquisitie & Potentie
- FEC + Horeca Revenue Engines
- AI-driven Acquisitie / M&A analyser (× ACSI Broker)
- 2D site planner canvas
- Real product database with tiered suppliers
- Partner/Supplier matching + admin
- Paywall: Free / Pro / Enterprise

## User Language
Dutch — always reply in Dutch.

## Login Credentials
`AdminRECRA` / `Welkom123$` — see `/app/memory/test_credentials.md`.

## Lease Formula (deterministic)
`monthly = (investment + max(investment * 0.10, 500)) * 0.0219` — UI shows only "Vanaf €XXX per maand".

## Architecture
- `/app/backend/server.py` — main FastAPI app
- `/app/backend/auth_engine.py` — JWT auth
- `/app/backend/fec_engine.py` — FEC products + revenue
- `/app/backend/horeca_engine.py` — Horeca products + revenue
- `/app/backend/chalet_engine.py` — chalet config (Madino terras)
- `/app/backend/acquisition_engine.py` — M&A analyser (GPT-5.2 + multipliers) ✅ NEW
- `/app/backend/subsidy_engine.py` — funding check
- `/app/backend/crm_engine.py` — leads + AI 3-scenario
- `/app/backend/supplier_module.py` — supplier CRUD
- `/app/backend/partner_profiles.py` — rich profiles (MongoDB) + CRUD admin
- `/app/frontend/src/App.js` — router (>1000 lines)
- `/app/frontend/src/FlowSelector.jsx` — 10 tiles (premium look)
- `/app/frontend/src/HorecaWizard.jsx`
- `/app/frontend/src/ChaletWizard.jsx`
- `/app/frontend/src/AcquisitionWizard.jsx` — NEW (4-step + AI rapport + PDF)
- `/app/frontend/src/EijsinkPartnerPage.jsx` — full page
- `/app/frontend/src/SupplierProfile.jsx` — modal
- `/app/frontend/src/PartnerProfileAdmin.jsx` — admin CRUD
- `/app/frontend/src/SupplierAdmin.jsx`
- `/app/frontend/src/SubsidyModule.jsx`
- `/app/frontend/src/LoginScreen.jsx`

## Stack
React + FastAPI + MongoDB + Supabase. JWT auth. OpenAI GPT-5.2 via Emergent LLM Key.

## Partners (8)
Ticra Outdoor, Kunert Group, Arcabo, CampSolutions, BBS Systeembouw, Eijsink (POS, full page), Madino (terras), ACSI Broker Services (M&A).

## Implemented Modules
- Recreatie Infra wizard + 2D canvas + PDF
- Chalet & Stay (Ticra wellness + Madino terras)
- FEC & Experience (revenue engine)
- Horeca & Bar (revenue engine, 32 products, Eijsink page)
- Acquisitie & Potentie (AI rapport, valuation, subsidies, partners, PDF) ✅ NEW
- Subsidie Check
- CRM lead + AI 3-scenario
- Supplier Admin + Partner Profile Admin
- JWT Login Gate

## Roadmap
### P1
- UX wireframe / pricing strategy — user provides
- Apply lease formula across Recreatie + Chalet
- Pydantic validation on `/api/acquisition/pdf` payload
- Save acquisition reports to MongoDB (history per object)

### P2
- Partner portal (supplier self-service)
- Resend/SendGrid for emails
- Refactor App.js (>1000 lines)
- Lease utils shared module
- Hero image upload in partner admin
- Multi-camera AI scan (upload photos for state-assessment in Acquisition)

### P3
- 3D Canvas / AR
- Benchmark Mode public view
- Multi-tenant white-label for ACSI Broker

## Known Issues
- ESC key doesn't close SupplierProfile modal (a11y)

## Test Reports
`iteration_22.json` … `iteration_30.json` — all PASS.
