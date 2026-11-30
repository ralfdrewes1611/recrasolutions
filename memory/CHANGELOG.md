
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

## 2026-11 — in-lite: echte prijzen + builder-integratie + gast-animatie
- Echte in-lite adviesprijzen (openbare dealerprijzen nov 2026, incl. btw) in src/config/inlite.config.json: HYVE €105, LIEKE 40 €149, ACE DOWN €169, SMART HUB-150 €399, MOVE €99, SMART BRIDGE €209; schemerschakeling via Smart Hub = inbegrepen. Bronregel + 'inbegrepen'-weergave toegevoegd.
- Gast-aankomst-scenario: pulserende lichtpunten (CSS keyframes, gestaggerd) in boekingskleur op de plattegrond.
- Builder-integratie: nieuwe categorie 'verlichting' (6 in-lite producten) + 'Verlichting'-tab in camping-, chalet- en fec-builder; 5 nieuwe 3D-conceptmodellen (il-grondspot/padlamp/wandlamp/hub/sensor) gebakken. Backend builder_catalog.py INLITE_LIGHTING, builderModes.js tab, builderModels.mjs generator.
- Geverifieerd: builder Verlichting-tab met prijzen + plaatsing/3D; module met echte prijzen (€17.344 park) + gast-glow.
- Plattegrond vervangen: schematische SVG → realistische AI top-down render (public/inlite/kavel-topdown.jpg) met lichtgloed-overlay (screen-blend), avond-/schemertint die met 'Schemering' donkerder wordt, pulserende amber gloed bij Gast-aankomst. InlitePlan.jsx herschreven.
- Aankomst-animatie: auto rijdt de oprit op (nocar-achtergrond + SVG-auto), verlichting gaat sequentieel van onder naar boven aan (il-arrive, delay o.b.v. y), 2 gasten lopen naar het chalet. Dag→nacht-schuif (nightLevel) vervangt schemer-toggle en stuurt tint + gloedsterkte. 6 AI-productfoto's in public/inlite/products/ + nocar-render; per-accommodatie toont klikbare productfoto met vergroot-lightbox.
- Aankomst-auto vervangen: SVG-blok → echte top-down auto-afbeelding (public/inlite/car-topdown.png, transparante cutout via flood/color-key) die recht over het centrale pad omhoog rijdt (ilCarIn verticaal) met schaduw. Ziet er realistisch uit i.p.v. goedkoop.
- Auto-aankomst gecorrigeerd: rijdt nu recht over het rechter grind-rijpad (x~765) naar de parkeerplek i.p.v. het looppad; gasten lopen diagonaal vanaf de auto naar de deur.
- Eigen plattegrond-modus: schakelaar Voorbeeldkavel/Eigen. Eigen = upload eigen bovenaanzicht (object URL) + versleepbare lichtpunten (geen scènes/animatie; scenario-paneel gedimd). Scènes+animatie alleen op voorbeeldkavel. InlitePlan drag-handlers + mode/bgImage props; InliteModule mode-toggle + upload.
- in-lite extra's: koplampbundels op rijdende auto (screen-blend cones), "Opnieuw afspelen"-knop (replay arrivalKey), sleep-posities persistent via localStorage (customPos gelift naar InliteModule), upload als dataURL (FileReader) + plan-snapshot (achtergrond + lichtpunten als dots) in PDF-export. buildPoints/VB geëxporteerd uit InlitePlan. Fix: useEffect-import in InliteModule.
