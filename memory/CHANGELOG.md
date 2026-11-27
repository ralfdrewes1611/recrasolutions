
## 2026-06 — Sensoren (Kilo & Wimood/Milesight)
- Nieuwe catalogus-categorie "sensoren" toegevoegd aan camping/chalet/fec (19 items).
- Wimood: 12 Milesight LoRaWAN-sensoren met MSRP vanaf-prijzen (EM300-TH, EM300-SLD, EM300-MCS, EM500-CO2, AM103, AM307, WS202, WS101, EM310-UDL, EM500-SMTC, VS321, UG65-gateway).
- Kilo Electronics: 7 concept-sensoren (temp/vocht, waterlek, PIR, luchtkwaliteit, people counter, tracker, gateway) — prijs op aanvraag (verifiëren bij leverancier).
- 4 concept-3D-modellen gebakken: sensor-dome, sensor-box, sensor-post, sensor-gateway.
- Palette-zoekveld maakt nu CROSS-category zoeken mogelijk (label + leverancier + categorie) i.p.v. alleen binnen actieve tab.
- Partnerprofielen toegevoegd: Kilo Electronics + Wimood (backend/partner_profiles.py), totaal nu 17 profielen.
- Geverifieerd: API palette (19/mode), 17 partners, zoeken "kilo" → 10 hits, plaatsing + 3D render OK.

## 2026-11 — Nieuwe module: Buitenverlichting & tuin i.s.m. in-lite (demo)
- Zelfstandige demo-module (flow 'inlite'), additief toegevoegd; bestaande modules/routes/styling/auth ongemoeid.
- Alle producten, prijzen, rekenregels en teksten in ÉÉN config: src/config/inlite.config.json (placeholders/indicatief).
- Verlichtingsplan-configurator (niveau Basis/Comfort/Smart, per-kavel tuin S/M/L + parkeerplek + pad, centraal terrein) met live indicatieprijs per accommodatie én totaal park.
- SVG-plattegrond van één kavel met lichtpunten (hover = product + prijs).
- Gesimuleerde in-lite-koppeling (InliteService: getHubStatus/setScene/setColor/setSchedule) + demo-paneel met 4 scenario's en live visualisatie; energiebesparing% uit config (multiplicatief, gecapt).
- Beplantingsplan-toggle (3 pakketten per tuinmaat), PDF-export (Blob + print) en CTA WhatsApp/e-mail uit config.
- Geverifieerd: live prijsupdate (€10.648→€26.620 bij 8→20), scenario's/plattegrond, 72% besparing-cap, beplanting.
