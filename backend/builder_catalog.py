"""Versioned product definitions shared by the three builders. No scene-specific hardcoding."""
from copy import deepcopy
from pool_catalog import TVR_POOLS

SOURCES = {
    "battle": "https://interactivexwall.nl/producten/battle-square/",
    "shuffle": "https://shuffly.com/nl/shuffleboards/interactief-shuffleboard",
    "mission": "https://www.timemission.com/licensing",
    "simulator": "https://simulatorracing.co.uk/faqs.html",
    "karting": "https://360karting.com/project/big-time-entertainment/",
}


def product(key, label, category, model, size, **extra):
    w, d, h = size
    return {"key": key, "catalog_id": f"recra:{key}", "catalog_version": 1, "label": label,
            "categorie": category, "model_glb": f"/park/models/{model}.glb" if model else "",
            "w_m": w, "h_m": d, "height_m": h, "color": "#8c9b7d", "leverancier": "",
            "asset_origin": "concept", "dimension_status": "indicative", "source_urls": [],
            "spec_note": "Conceptmaat; leverancier en benodigde vrije ruimte nog te bevestigen.", **extra}


CAMPING_PITCHES = [
    product(f"{kind}_{tier}", f"{label} · {tier_label}", "plaats", model, (10, 10, height),
            role="pitch", pitch_kind=kind, pitch_tier=tier, color=color)
    for kind, label, model, height in [("camper", "Camperplaats", "pitch-motorhome", 3.1), ("camping", "Kampeerplaats", "pitch-camping", 2.65)]
    for tier, tier_label, color in [("basic", "Basis", "#8d9e76"), ("private", "Privésanitair", "#93a787"), ("luxury", "Luxe", "#b3a17a")]
]
SANITARY_PRODUCTS = [
    product("sanitary_single", "Privésanitair · enkele unit", "sanitair", "sanitary-single", (3, 2.5, 3), role="sanitary", sanitary_capacity=1),
    product("sanitary_duo", "Privésanitair · duounit", "sanitair", "sanitary-duo", (4, 3, 3), role="sanitary", sanitary_capacity=2),
    product("sanitary_quad", "Privésanitair · 4-unit", "sanitair", "sanitary-quad", (6, 5, 3), role="sanitary", sanitary_capacity=4),
    product("sanitary_common", "Algemeen sanitairgebouw", "sanitair", "sanitair-unit", (8, 5, 3.5), role="communal_sanitary"),
    product("sanitary_luxe", "Luxe sanitairgebouw", "sanitair", "sanitary-quad", (10, 8, 3.2), role="communal_sanitary"),
]
PODS = [
    product("pod_compact", "Pod Compact · 2 personen", "gebouw", "pod-compact", (3.4, 5.8, 3.2)),
    product("pod_family", "Pod Family · 4 personen", "gebouw", "pod-family", (4.5, 8, 3.6)),
]

# Stable FEC IDs, independent of array position. These products have no invented financials.
FEC_EXPANSIONS = [
    {"id": "fec-f1-simulator", "name": "F1-stijl racingsimulator", "category": "interactive", "supplier": "Leverancier nog te kiezen", "footprint_m2": 12, "min_height_m": 2.5, "builder_model": "fec-formula", "builder_size": [4, 3, 1.8], "source_urls": [SOURCES["simulator"]], "description": "Formule-cockpit met drie schermen. Conceptopstelling 4 × 3 m inclusief plaatsingsruimte; geen officieel F1-product."},
    {"id": "fec-time-floor", "name": "Time Mission · vloerchallengeconcept", "category": "interactive", "supplier": "Time Mission · conceptreferentie", "footprint_m2": 25, "min_height_m": 3, "builder_model": "fec-mission-floor", "builder_size": [5, 5, 2.8], "source_urls": [SOURCES["mission"]], "description": "Opengewerkt kamerconcept met interactieve lichtvloer. Individuele kamermaten en inrichting zijn niet door Time Mission bevestigd."},
    {"id": "fec-time-laser", "name": "Time Mission · laserchallengeconcept", "category": "interactive", "supplier": "Time Mission · conceptreferentie", "footprint_m2": 30, "min_height_m": 3, "builder_model": "fec-mission-laser", "builder_size": [5, 6, 2.8], "source_urls": [SOURCES["mission"]], "description": "Opengewerkt kamerconcept met laserhindernissen. Geen officiële Time Mission-bouwtekening; ruimte, techniek en licentie op aanvraag."},
    *[{"id": f"fec-kart-{key}{lsuf}", "name": f"Multi-level kartbaan {label} · {lname} · {w*d} m²", "category": "karting", "supplier": "Kartbaanontwerper nog te kiezen", "footprint_m2": w*d, "min_height_m": 6, "builder_model": f"fec-kart-{key}{lsuf}", "builder_size": [w, d, 1.8], "source_urls": [SOURCES["karting"]], "description": f"Multi-level conceptbaan ({lname}) met verhoogde flyover-brug, hellingbanen, gebankte bochten, LED-perimeter, lichtbogen, pitstraat en tribune. Geen gecertificeerd baanontwerp; baanbreedte, hoogteverschillen, voertuigen, routing en veiligheidszones laten ontwerpen."} for key,label,w,d in [("s","S / compact",30,20),("m","M",50,30),("xl","XL",70,45)] for lsuf,lname in [("","Flyover Acht"),("-lagune","Lange Flyover"),("-spiraal","Spiraal · 3 lagen")]]
]
for _p in FEC_EXPANSIONS:
    _p.update(price_purchase=0, installation_cost=0, price_lease_monthly=0, revenue_per_hour=0, capacity_per_hour=0, tier="premium", pricing_status="on_request", dimension_status="indicative")


ERS_SRC, QIOX_SRC, IK_SRC = ["https://www.e-rs.be"], ["https://www.qiox.nl"], ["https://www.interactkiosk.com"]


def _supplier(key, label, category, model, size, leverancier, note, src, from_price=None, price_note="", pricing="on_request", color="#3a4654"):
    extra = dict(leverancier=leverancier, spec_note=note, source_urls=src, asset_origin="supplier_unverified",
                 dimension_status="indicative", pricing_status=pricing, price_note=price_note, color=color)
    if from_price is not None:
        extra["from_price_eur"] = from_price
    return product(key, label, category, model, size, **extra)


EV_CHARGERS = [
    _supplier("ers_master", "e-RS Charging Master · laadverdeler", "laadinfra", "ers-master", (0.5, 0.35, 1.6), "e-RS",
              "Centrale Charging Master met geïntegreerd energiemanagement (EMS) dat het beschikbare netvermogen dynamisch over de aangesloten laadpunten verdeelt. Netaansluiting en capaciteit per project. Plaats één master per cluster laadpunten. Prijs op aanvraag.", ERS_SRC, color="#2f3a33"),
    _supplier("ers_biobased", "e-RS Biobased laadoplossing · 2×22 kW", "laadinfra", "ers-biobased", (0.4, 0.35, 1.5), "e-RS",
              "Biobased totaaloplossing (NABASCO-cover): laadmodule met 2×22 kW, Charging Master en geïntegreerd EMS. All-in installatie incl. 20 m kabel, test & configuratie (excl. grondwerk). Made in Belgium. Vanafprijs excl. btw; meer laadpunten mogelijk.",
              ERS_SRC, from_price=4950, price_note="vanaf, excl. btw · incl. 2 laadpunten & installatie, excl. grondwerk", pricing="from_price", color="#8a7f55"),
    _supplier("ers_floor_double", "e-RS Floor Double · staande lader 1–2×22 kW", "laadinfra", "ers-floor-double", (0.26, 0.18, 1.01), "e-RS",
              "Staande AC-lader, 1 of 2 laadpunten tot 22 kW, Type 2, IP54/IK10, OCPP 1.6J, MID-metering, RFID. Staal met poedercoating (RAL naar keuze). Prijs op aanvraag.", ERS_SRC),
    _supplier("ers_parking_ac", "e-RS Parking AC · laadzuil", "laadinfra", "ers-parking-ac", (0.3, 0.3, 1.4), "e-RS",
              "AC-parkeerlaadzuil met biobased cover, tot 2×22 kW, Type 2. White-label mogelijk. Prijs op aanvraag.", ERS_SRC),
    _supplier("ers_parking_dc", "e-RS Parking DC · snellader", "laadinfra", "ers-parking-dc", (0.7, 0.5, 1.7), "e-RS",
              "DC-snellader voor parkeerterreinen; vermogen en connectoren per project. Prijs op aanvraag.", ERS_SRC),
    _supplier("ers_mobile", "e-RS Mobile · mobiele lader", "laadinfra", "ers-mobile", (1.0, 0.8, 1.5), "e-RS",
              "Verplaatsbare laadoplossing op ballastvoet, flexibel inzetbaar tijdens events. Prijs op aanvraag.", ERS_SRC),
    _supplier("ers_home", "e-RS Home · wallbox", "laadinfra", "ers-home", (0.35, 0.2, 0.45), "e-RS",
              "Compacte wallbox voor verblijven/chalets, tot 22 kW, Type 2. Prijs op aanvraag.", ERS_SRC),
    _supplier("ers_bike", "e-RS Bike · fietslaadboog", "laadinfra", "ers-bike", (1.2, 0.5, 1.4), "e-RS",
              "Laadboog voor e-bikes met afsluitbare laadpunten. Prijs op aanvraag.", ERS_SRC),
]

QIOX_KIOSKS = [
    _supplier("qiox_amigo", "QIOX Amigo 21,5\" · instapkiosk", "kiosken", "qiox-amigo", (0.45, 0.45, 1.4), "QIOX",
              "Compacte self-service kiosk (21,5\"), wand/balie/vrijstaand, Windows of Android, optioneel pinplaat & printer. Platinum channelpartner-vanafprijs, EXW Helmond.", QIOX_SRC, from_price=2236, price_note="vanaf, excl. btw & opties · EXW Helmond", pricing="from_price"),
    _supplier("qiox_friend", "QIOX Friend 21,5\" · LED-kiosk", "kiosken", "qiox-friend", (0.5, 0.5, 1.5), "QIOX",
              "Self-service kiosk (21,5\") met LED-omranding, vrijstaand. Windows/Android, pin & printer optioneel. Platinum channelpartner-vanafprijs.", QIOX_SRC, from_price=2346, price_note="vanaf, excl. btw & opties · EXW Helmond", pricing="from_price"),
    _supplier("qiox_buddy", "QIOX Buddy Sr 21,5\" · kiosk", "kiosken", "qiox-buddy", (0.55, 0.55, 1.55), "QIOX",
              "Robuuste self-service kiosk (21,5\") met LED-omranding, vrijstaand. Platinum channelpartner-vanafprijs.", QIOX_SRC, from_price=3431, price_note="vanaf, excl. btw & opties · EXW Helmond", pricing="from_price"),
    _supplier("qiox_ally", "QIOX Ally 27\" · kiosk", "kiosken", "qiox-ally", (0.6, 0.6, 1.7), "QIOX",
              "Grote self-service kiosk (27\") met LED-omranding, vrijstaand. Platinum channelpartner-vanafprijs.", QIOX_SRC, from_price=3849, price_note="vanaf, excl. btw & opties · EXW Helmond", pricing="from_price"),
    _supplier("qiox_mate", "QIOX Mate 32\" · premium kiosk", "kiosken", "qiox-mate", (0.7, 0.65, 1.9), "QIOX",
              "Premium self-service kiosk (32\") incl. LED, vrijstaand; cash- en outdoorvarianten mogelijk. Platinum channelpartner-vanafprijs.", QIOX_SRC, from_price=4379, price_note="vanaf, excl. btw & opties · EXW Helmond", pricing="from_price"),
]

IK_KIOSKS = [
    _supplier("ik_out_21p", "Interact Kiosk · Outdoor 21,5\" portret (KIO-005)", "kiosken", "ik-portrait-sm", (0.5, 0.45, 1.75), "Interact Kiosk",
              "Outdoor self-service kiosk 21,5\", Full HD, 1500 nits, capacitive touch, IP55, -20…50 °C. Kaartlezer, QR-scanner, camera, speakers. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_out_21w", "Interact Kiosk · Outdoor 21,5\" wand (AIO-009)", "kiosken", "ik-wall", (0.6, 0.15, 0.95), "Interact Kiosk",
              "Outdoor wand-displayunit 21,5\", 1500 nits, capacitive touch, IP55. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_out_55l", "Interact Kiosk · Outdoor 55\" landschap (KIO-015)", "kiosken", "ik-landscape-lg", (1.4, 0.5, 1.8), "Interact Kiosk",
              "Outdoor kiosk 55\" landschap, 2500 nits, IP55. QR-scanner, speakers. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_out_55p", "Interact Kiosk · Outdoor 55\" portret (KIO-017)", "kiosken", "ik-portrait-lg", (0.95, 0.5, 2.1), "Interact Kiosk",
              "Outdoor kiosk 55\" portret, 2500 nits, IP55, camera & speakers. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_out_55d", "Interact Kiosk · Outdoor 55\" displayzuil (AIO-008)", "kiosken", "ik-display-lg", (0.95, 0.5, 2.2), "Interact Kiosk",
              "Outdoor displayzuil 55\" (non-touch), 2500 nits, IP65. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_in_21t", "Interact Kiosk · Indoor 21,5\" portret gekanteld (KIO-002)", "kiosken", "ik-tilt-sm", (0.5, 0.5, 1.4), "Interact Kiosk",
              "Indoor self-service kiosk 21,5\" met gekanteld scherm, 350 nits, IP21. Camera, microfoon, speakers. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_in_43t", "Interact Kiosk · Indoor 43\" landschap gekanteld (KIO-013)", "kiosken", "ik-tilt-lg", (0.85, 0.6, 1.3), "Interact Kiosk",
              "Indoor kiosk 43\" landschap met gekanteld scherm, 350 nits, IP21, speakers. Prijs op aanvraag.", IK_SRC),
    _supplier("ik_in_55p", "Interact Kiosk · Indoor 55\" portret (KIO-014)", "kiosken", "ik-portrait-lg", (0.95, 0.5, 2.1), "Interact Kiosk",
              "Indoor kiosk 55\" portret, 350 nits, IP21, speakers. Prijs op aanvraag.", IK_SRC),
]

KIOSKS = QIOX_KIOSKS + IK_KIOSKS

SENSORS = [
    _supplier("ms_em300_th", "Milesight EM300-TH · temperatuur & luchtvochtigheid", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Wimood", "LoRaWAN temperatuur- en luchtvochtigheidssensor (merk Milesight, via Wimood). Draadloos, lange batterijduur. Ideaal voor verblijven, technische ruimtes en opslag.", ["https://wimood.com"], from_price=48, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_em300_sld", "Milesight EM300-SLD · waterleksensor", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Wimood", "LoRaWAN waterlek-/vochtsensor (Milesight) met sonde. Detecteert lekkages bij sanitair, technische ruimtes en pompen. Via Wimood.", ["https://wimood.com"], from_price=66, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_em300_mcs", "Milesight EM300-MCS · deur-/magneetcontact", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Wimood", "LoRaWAN magneetcontact (Milesight) voor deuren/poorten/slagbomen. Open/dicht-status op afstand. Via Wimood.", ["https://wimood.com"], from_price=65, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_ws202", "Milesight WS202 · licht- & bewegingssensor (PIR)", "sensoren", "sensor-dome", (0.08, 0.08, 0.05), "Wimood", "LoRaWAN PIR-bewegings- en lichtsensor (Milesight). Aanwezigheidsdetectie voor sanitair, paden en gebouwen. Via Wimood.", ["https://wimood.com"], from_price=41, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_ws101", "Milesight WS101 · noodknop (SOS)", "sensoren", "sensor-box", (0.07, 0.03, 0.07), "Wimood", "LoRaWAN drukknop (Milesight) als noodknop of scèneknop. Voor sanitair en mindervalide-voorzieningen. Via Wimood.", ["https://wimood.com"], from_price=44, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_em500_co2", "Milesight EM500-CO2 · CO₂-sensor", "sensoren", "sensor-box", (0.11, 0.06, 0.2), "Wimood", "LoRaWAN CO₂-sensor (Milesight) voor binnenruimtes en horeca/FEC. Via Wimood.", ["https://wimood.com"], from_price=221, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_am103", "Milesight AM103 · omgevingssensor (CO₂/temp/vocht)", "sensoren", "sensor-dome", (0.09, 0.09, 0.04), "Wimood", "LoRaWAN ambience-monitor (Milesight): CO₂, temperatuur, luchtvochtigheid. Voor binnenruimtes. Via Wimood.", ["https://wimood.com"], from_price=175, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_am307", "Milesight AM307 · omgevingssensor met display", "sensoren", "sensor-dome", (0.1, 0.1, 0.04), "Wimood", "LoRaWAN ambience-monitor (Milesight) met e-ink display, 7-in-1 metingen. Via Wimood.", ["https://wimood.com"], from_price=276, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_em310_udl", "Milesight EM310-UDL · afstand-/niveausensor", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Wimood", "LoRaWAN ultrasone afstand-/niveausensor (Milesight). Voor afvalbakken, tanks en niveaumeting. Via Wimood.", ["https://wimood.com"], from_price=101, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_em500_smtc", "Milesight EM500-SMTC · bodemsensor", "sensoren", "sensor-post", (0.12, 0.12, 0.9), "Wimood", "LoRaWAN bodemvocht-, temperatuur- en EC-sensor (Milesight) voor groenbeheer en beplanting. Via Wimood.", ["https://wimood.com"], from_price=457, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_vs321", "Milesight VS321 · aanwezigheids-/people-sensor", "sensoren", "sensor-dome", (0.1, 0.1, 0.04), "Wimood", "LoRaWAN AI occupancy-sensor (Milesight), privacyvriendelijke personentelling. Via Wimood.", ["https://wimood.com"], from_price=153, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("ms_ug65", "Milesight UG65 · LoRaWAN gateway", "sensoren", "sensor-gateway", (0.18, 0.18, 1.6), "Wimood", "LoRaWAN indoor gateway (Milesight) die de parksensoren verbindt met het netwerk/cloud. Via Wimood.", ["https://wimood.com"], from_price=333, price_note="vanaf, excl. btw · merk Milesight", pricing="from_price", color="#2d3a44"),
    _supplier("kilo_temp", "Kilo · LoRaWAN temperatuur-/vochtsensor", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Kilo Electronics", "LoRaWAN temperatuur- en luchtvochtigheidssensor van Kilo Electronics. Draadloos, voor verblijven en technische ruimtes. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
    _supplier("kilo_leak", "Kilo · LoRaWAN waterleksensor", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Kilo Electronics", "LoRaWAN waterlek-/vochtsensor van Kilo Electronics voor sanitair en technische ruimtes. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
    _supplier("kilo_motion", "Kilo · LoRaWAN bewegingssensor (PIR)", "sensoren", "sensor-dome", (0.08, 0.08, 0.05), "Kilo Electronics", "LoRaWAN PIR-bewegingssensor van Kilo Electronics voor aanwezigheidsdetectie. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
    _supplier("kilo_air", "Kilo · LoRaWAN luchtkwaliteit-/CO₂-sensor", "sensoren", "sensor-dome", (0.09, 0.09, 0.04), "Kilo Electronics", "LoRaWAN luchtkwaliteit-/CO₂-sensor van Kilo Electronics voor binnenruimtes. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
    _supplier("kilo_people", "Kilo · LoRaWAN people counter", "sensoren", "sensor-dome", (0.1, 0.1, 0.04), "Kilo Electronics", "LoRaWAN personentelling van Kilo Electronics voor bezoekersstromen. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
    _supplier("kilo_tracker", "Kilo · LoRaWAN GPS asset-tracker", "sensoren", "sensor-box", (0.09, 0.05, 0.13), "Kilo Electronics", "LoRaWAN GPS-tracker van Kilo Electronics voor materieel, fietsen en boten. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
    _supplier("kilo_gateway", "Kilo · LoRaWAN gateway", "sensoren", "sensor-gateway", (0.18, 0.18, 1.6), "Kilo Electronics", "LoRaWAN gateway van Kilo Electronics die de parksensoren met het netwerk verbindt. Prijs op aanvraag.", ["https://kiloelectronics.com/en/all-products-en/"], color="#2d3a44"),
]

# in-lite 12V plug-and-play buitenverlichting. Indicatieve adviesprijzen o.b.v. openbare in-lite/dealerprijzen (nov 2026), incl. btw.
INLITE_LIGHTING = [
    _supplier("il_hyve", "in-lite HYVE 12V · grondspot", "verlichting", "il-grondspot", (0.11, 0.11, 0.05), "in-lite", "Overrijdbare 12V grondspot voor borders, bomen, gevels en opritten. Plug-and-play, zelf te plaatsen.", ["https://in-lite.com/nl/buitenverlichting/grondspots-buiten"], from_price=105, price_note="vanaf, incl. btw · indicatieve adviesprijs", pricing="from_price", color="#2b2f36"),
    _supplier("il_lieke", "in-lite LIEKE 40 · staande padlamp", "verlichting", "il-padlamp", (0.1, 0.1, 0.5), "in-lite", "Staande 12V tuinlamp die paden, opritten en tuinroutes sfeervol markeert. Plug-and-play.", ["https://in-lite.com/nl/buitenverlichting/staande-buitenlampen"], from_price=149, price_note="vanaf, incl. btw · indicatieve adviesprijs", pricing="from_price", color="#2b2f36"),
    _supplier("il_ace", "in-lite ACE DOWN 12V · wandlamp", "verlichting", "il-wandlamp", (0.12, 0.07, 0.16), "in-lite", "12V gevel-/wandlamp bij voordeur, terras of overkapping. Warm, gericht licht.", ["https://in-lite.com/nl/buitenverlichting/wandlampen-buiten"], from_price=169, price_note="vanaf, incl. btw · indicatieve adviesprijs", pricing="from_price", color="#2b2f36"),
    _supplier("il_hub", "in-lite SMART HUB-150 · trafo + app-besturing", "verlichting", "il-hub", (0.2, 0.14, 0.26), "in-lite", "12V-transformator met slimme besturing (app, schema's, scènes, astro-schemering). Eén hub per accommodatie verlicht tuin en parkeerplek.", ["https://in-lite.com/nl/systeem/accessoires"], from_price=399, price_note="vanaf, incl. btw · indicatieve adviesprijs", pricing="from_price", color="#23262b"),
    _supplier("il_move", "in-lite MOVE · bewegingssensor", "verlichting", "il-sensor", (0.08, 0.05, 0.08), "in-lite", "Draadloze bewegingsmelder: pad gaat naar 100% bij beweging en staat anders gedimd. Koppelt aan de Smart Hub.", ["https://in-lite.com/nl/systeem/accessoires"], from_price=99, price_note="vanaf, incl. btw · indicatieve adviesprijs", pricing="from_price", color="#23262b"),
    _supplier("il_bridge", "in-lite SMART BRIDGE · wifi-koppeling", "verlichting", "il-hub", (0.14, 0.1, 0.1), "in-lite", "Koppelt de in-lite Smart Hub aan wifi voor Google Home / Apple HomeKit en bediening op afstand.", ["https://in-lite.com/nl/systeem/accessoires"], from_price=209, price_note="vanaf, incl. btw · indicatieve adviesprijs", pricing="from_price", color="#23262b"),
]




def fec_builder_product(p):
    name = p["name"].lower()
    w, d, height = p.get("builder_size", [max(1, p["footprint_m2"] ** .5 * 1.3), max(1, p["footprint_m2"] ** .5 / 1.3), 2.2])
    model = p.get("builder_model", "fec-arcade")
    source, status, note = p.get("source_urls", []), "indicative", "Indelingsmaat is indicatief; geen fabrikantmodel."
    if "battle square" in name:
        model, w, d, height = "fec-battle-square", 4, 5, 2.8
        source, status, note = [SOURCES["battle"]], "partly_verified", "4 × 5 m basisopstelling bevestigd door X-Wall. Modelvorm en hoogte zijn conceptueel."
    elif "shuffle" in name:
        model, w, d, height = "fec-shuffle", 4.74, max(1.7, p["footprint_m2"] / 4.74), 1.7
        source, status, note = [SOURCES["shuffle"]], "partly_verified", "Shuffly 9ft: tafel 2,74 × 0,80 × 0,90 m; speellengte 4,74 m bevestigd. Gereserveerde breedte en schermopstelling zijn indicatief."
        if "showdown" in name:
            status, note = "indicative", "Concept op basis van de Shuffly 9ft-referentie. Exacte Showdown-variant, maten en schermopstelling nog te bevestigen."
    elif "hockey" in name: model, w, d, height = "fec-hockey", 2.5, 1.6, 1
    elif "vr " in name: model, height = "fec-vr", 2.5
    elif "trampoline" in name: model, height = "fec-trampoline", 1.8
    elif "ball pit" in name: model, height = "fec-ballpit", 1.7
    elif p["category"] == "indoor_play": model, height = "fec-softplay", 3
    elif "wall" in name: model, height = "fec-wall", 2.8
    elif p["category"] == "horeca": model, height = "fec-cafe", 1.8
    elif p["category"] == "entree": model, height = "servicezuil", 1.5
    elif p["category"] == "karting" and not p.get("builder_model"): model, height = "fec-kart-s", 1.8
    elif "escape" in name: model, height = "fec-mission-laser", 2.8
    return product(p["id"], p["name"], p["category"], model, (w, d, height),
                   fec_product_id=p["id"], leverancier=p.get("supplier", ""), role="attraction", color="#749d9c",
                   dimension_status=status, source_urls=source, spec_note=note if not p.get("builder_model") else p["description"],
                   pricing_status=p.get("pricing_status", "indicative"))


def scoped_palette(mode, base):
    base = deepcopy(base)
    if mode == "camping":
        facilities = [p for p in base["gebouwen"] if p["key"] in ["receptie", "horeca", "techniek_ruimte"]]
        return {"plaatsen": CAMPING_PITCHES, "sanitair": SANITARY_PRODUCTS, "landschap": base["landschap"], "techniek": base["techniek"], "laadinfra": deepcopy(EV_CHARGERS), "kiosken": deepcopy(KIOSKS), "sensoren": deepcopy(SENSORS), "verlichting": deepcopy(INLITE_LIGHTING), "voorzieningen": TVR_POOLS + facilities + base["wellness"]}
    if mode == "chalet":
        stays = [p for p in base["gebouwen"] if p["key"] in ["chalet", "lodge_kap", "glamping"]]
        stays += [product("lodge_premium", "Lodge Premium met terras", "gebouw", "lodge-terras", (11, 8, 3.6)), *PODS]
        furniture = [p for p in base["leveranciers"] if p.get("leverancier") in ["Madino", "Ticra Outdoor"]]
        for p in furniture:
            p.update(catalog_id=f'supplier:{p["key"]}', catalog_version=1, asset_origin="supplier_unverified" if p.get("leverancier") == "Madino" else "concept", dimension_status="indicative", spec_note="Bestaand leveranciersmodel; plaatsingsmaten en gebruiksrechten nog te bevestigen." if p.get("leverancier") == "Madino" else "Ticra assortimentreferentie; geen officieel productmodel. Maten indicatief.")
        furniture += [product("ticra_sauna", "Ticra · buitensauna concept", "wellness", "barrel-sauna", (3.7,4.2,3.8), leverancier="Ticra Outdoor", source_urls=["https://www.ticraoutdoor.com"], spec_note="Assortimentreferentie; conceptmodel, geen officieel Ticra-model."), product("ticra_shower", "Ticra · buitendouche concept", "wellness", "outdoor-shower", (1.5,1.5,2.4), leverancier="Ticra Outdoor", source_urls=["https://www.ticraoutdoor.com"], spec_note="Assortimentreferentie; model en maten indicatief.")]
        return {"verblijven": stays, "buiteninrichting": furniture, "wellness": TVR_POOLS + base["wellness"], "landschap": base["landschap"], "techniek": base["techniek"], "laadinfra": deepcopy(EV_CHARGERS), "kiosken": deepcopy(KIOSKS), "sensoren": deepcopy(SENSORS), "verlichting": deepcopy(INLITE_LIGHTING)}
    if mode == "fec":
        from fec_engine import get_product_catalog
        products = [fec_builder_product(p) for p in get_product_catalog()]
        return {"interactief": [p for p in products if p["categorie"] in ["interactive", "indoor_play"]],
                "socialgaming": [p for p in products if p["categorie"] == "arcade"],
                "karting": [p for p in products if p["categorie"] == "karting"],
                "kiosken": deepcopy(KIOSKS),
                "sensoren": deepcopy(SENSORS),
                "verlichting": deepcopy(INLITE_LIGHTING),
                "horeca": [p for p in products if p["categorie"] in ["horeca", "entree"]]}
    return base