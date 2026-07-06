# RECRA Solutions — PRD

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
- Multi-camera AI scan
- Hero image upload in admin
- Streaming response for AI generate-application (avoid 60s ingress)

### P3
- 3D Canvas / AR
- Multi-tenant white-label

## Known Issues
- /api/subsidy-catalog/generate-application can hit 502 via public URL on slow days (works on localhost). Prompt now shortened to mitigate.

## Test Reports
`iteration_22.json` … `iteration_32.json` — 94-100% PASS.
