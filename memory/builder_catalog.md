# Buildercatalogus / leveranciersuitbreiding

## Gedeelde basis
- Eén `frontend/src/ParkBuilder.jsx`, mode `camping`, `chalet` of `fec`.
- `GET /api/park-builder/palette?mode=...` levert modecategorieën; zonder mode blijft legacycatalogus beschikbaar.
- `backend/builder_catalog.py` maakt gecategoriseerde producten; `builder_product_schema.py` valideert projectgebonden invoer.
- `park_projects` in MongoDB bewaart ontwerp plus snapshots/productdefinities; geen nieuwe globale collectie met publiek schrijfbare producten.

## Productcontract
`key`, `catalog_id`, `catalog_version`, `label`, `categorie`, `leverancier`, `w_m`, `h_m` (diepte), `height_m`, `color`, `model_glb`, optioneel `render_url`, `asset_origin`, `dimension_status`, `source_urls`, `spec_note`, `pricing_status`.

- Maten zijn meters; projectpositie x/y is pixels × `scale_m_per_px`.
- GLB y-as omhoog; model wordt gecentreerd, op grond gezet en naar opgegeven boundingbox geschaald. Footprint kan vrije plaatsingsruimte bevatten (bv. Shuffly). Modelbestand moet daarom dezelfde verhouding/ruimteopzet hebben.
- `asset_origin=concept|supplier_unverified`; geen fabrikantverificatie suggereren op basis van een ingevulde leveranciersnaam.
- `dimension_status=indicative|partly_verified`; vrije maatwijziging maakt dit weer `indicative`.
- Nieuwe FEC-producten hebben stabiele string-ID's; bestaande geïndexeerde producten niet herschikken.
- `fec_product_id` verbindt scene-object aan FEC-businesscase. Eigen producten zonder dit ID blijven 3D-objecten, worden niet automatisch 2D-attracties, en markeren de businesscase als onvolledig.

## Eigen producten (nu beschikbaar)
1. Open ‘Eigen leveranciersproducten’ in de builderbibliotheek.
2. Vul metadata/maten in; optioneel GLB-link en renderlink. Bevestig gebruiksrecht.
3. Validatie via `POST /api/park-builder/validate-product`; dit slaat niets globaal op en haalt geen bestanden op.
4. Product komt in tab ‘Eigen’. Plaats in 2D/3D; sla het project op om bibliotheek en plaatsingen te bewaren.
5. Bewerken verhoogt de productversie. Geplaatste elementen zijn historische snapshots en wijzigen niet automatisch mee.

URL-regels: publiek HTTPS, geen credentials of privé-IP/localhost, GLB-extensie of PNG/JPEG/WebP voor renders; bestaande lokale `/park/models/` en `/madino/` paden toegestaan. Leveranciershosting moet stabiel, browser-toegankelijk en CORS-geschikt zijn. Geen serverproxy, uploadbucket of hostingaccount toegevoegd.

## Modellen genereren
Vanuit `/app/frontend`: `node scripts/build-park-models.mjs`.
De script importeert `scripts/builder-models.mjs`, schrijft GLBs en `public/park/models/manifest.json`.
Alle nieuw gegenereerde geometrie is een RECRA-concept, niet officieel BIM of gecertificeerd veiligheidsontwerp.

## Sanitairrelaties
- Plaats: `role=pitch`, `pitch_kind=camper|camping`, `pitch_tier=basic|private|luxury`.
- Privéunit: `role=sanitary`, capaciteit1/2/4 en `linked_pitch_ids`.
- Vierunit kan capaciteit2 hebben (2 fysieke ruimtes per plaats) of4 (1 per plaats); geometrie blijft vier ruimtes.
- Algemeen sanitair: `role=communal_sanitary`, geen private relaties.
- Projectvalidatie controleert unieke objectIDs, bestaande pitch-doelen, capaciteit en één private unit per plaats.
- Dupliceerunit krijgt geen relaties; verwijderen van pitch ruimt links op. Relaties zijn dezelfde data in2D/3D.

## Nog nodig voor echt leverancierszelfbeheer
- Herstel authenticatie en project-/supplier-eigenaarschap; bestaande app heeft bewust authbypass.
- Rollen, goedkeuring/publicatie, tenantisolatie, auditspoor en gecontroleerde assethosting/uploads.
- Gegevens/rechten laten bevestigen; inspecteer geometrie/schaal en exploitatiedata vóór ‘geverifieerd’.
- Huidige projecteditor is nadrukkelijk geen beveiligd leveranciersportaal.

## Testreferenties
`backend/tests/test_iteration55_builder_modes.py`, `test_reports/iteration_55.json`.
Geen authcredentials gewijzigd. Bestaande in-memory CRM-opslag is buiten deze uitbreiding gebleven.