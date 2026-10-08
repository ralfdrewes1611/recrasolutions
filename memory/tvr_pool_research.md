# TVR-baden · bronnen en gegevensstatus

Onderzocht2026-10-08. Dit zijn productontwerp-aandachtspunten, geen locatiegebonden juridisch advies of veiligheidsbeoordeling.

## Gebruiker bevestigde
- Partner TVR, drie complete pakketten inclusief techniek:4×2m,6×3m,8×4m.
- Nederland als basis; eventuele afwijkende techniek en meerprijs Duitsland/België voorbereiden.
- Hoofdbad1,50m genoemd als vermoeden/idee, niet definitief vastgesteld.
- Geen platformwaterdiepte, prijslijst, officiële3D-files, exacte locatie of techniek-BOM geleverd.

## Nederlandse primaire bronnen
- IPLO risicobeoordelingBal15.63:
  https://iplo.nl/regelgeving/regels-voor-activiteiten/gelegenheid-bieden-zwemmen-baden/rijksregels/afdeling-15-3-bal-module-risicoanalyse-beheersplan/artikel-15-63-risicoanalyse/
- IPLO specifiekezorgplicht15.5:
  https://iplo.nl/regelgeving/regels-voor-activiteiten/gelegenheid-bieden-zwemmen-baden/rijksregels/afdeling-15-1-bal-algemene-regels/artikel-15-5-1-specifieke-zorgplicht/
- ProvincieOverijssel beheersplan/toezicht:
  https://www.overijssel.nl/onderwerpen/water/zwemmen-in-overijssel/zwembaden/
- OmgevingsdienstUtrecht nieuwbad/gebruik/controle:
  https://www.odu.nl/informatie-over/bodem-en-ondergrond/zwembad-beginnen-of-uitbreiden/

Bevestigd: diepte én toezicht zijn onderdelen van risicobeoordeling; exploitant heeft zorgplicht. Geen afgeleide algemene toestemming voor gebruik zonder toezicht bij1,50m of1,40m. Voor ondiep zonneplatform geen algemeen voorgeschreven ‘veilige waterdiepte’ gevonden; kinderen kunnen ook in ondiep water verdrinken. Geen platformcentimeters verzonnen als norm.

## Duitsland
- Actuele wettelijke tekst §37IfSG:
  https://www.gesetze-im-internet.de/ifsg/__37.html
- UBA uitleg/hygiëne/technische beoordeling, pagina laatst bijgewerkt2019 (niet gebruiken als claim over specifieke nieuwsteDINeditie):
  https://www.umweltbundesamt.de/themen/wasser/schwimmen-baden/schwimm-badebecken

Bevestigd: water in niet uitsluitend privégebruikte baden moet gezondheid beschermen; desinfectie bij bassins; Gesundheitsamt houdt toezicht op waterkwaliteit/installaties. DIN19643 is technische referentie, niet gelijkstellen aan algemene toezichtvrijstelling voor badgasten. Lokale beoordeling nodig; geen bedrag beschikbaar voor verschillen met TVR-NL-pakket.

## België
- Vlaanderen officiële interpretatie vanVLAREM5.32.8.1.1 bij specifiek gehuurd vakantiehuis/whirlpool:
  https://omgeving.vlaanderen.be/nl/decreten-en-uitvoeringsbesluiten/wetwijzer/hot-whirlpool-bij-een-vakantiewoning-vlarem-art-532811
  Uitzondering geldt onder beschreven gebruiksvoorwaarden, geen algemene uitzondering voor campings of alle baden. Techniek/waterkwaliteit/chemievereisten kunnen blijven gelden; burgerrechtelijke aansprakelijkheid blijft.
- Brussel officiële gids bijgewerkt4juli2025:
  https://leefmilieu.brussels/pro/regelgeving-en-inspectie/verplichtingen-en-vergunningen/zwembaden-en-andere-baden
  Eigen voorwaarden, waaronder filtratie/desinfectie/pH/verswater, monitoring/alarmen, veiligheids-/toezichtvoorwaarden en specifieke procedures voor afwijking.1,50m categorisering is geen vrijstelling van toezicht. App geeft alleen samenvatting/bron en verwijst naar toetsing.
- Wallonië: https://wallex.wallonie.be/ is actuele officiële wetgevingsingang. Specifiek gevonden URL`.../2003/03/13/2003027272/2007/02/09` meldt **versie niet meer toepasselijk**; geen oude bewaartermijnen/turnover/toezichtuitzonderingen in app overgenomen. Huidige toepasselijke regels nog metSPW/vergunningverlener vaststellen.

## Implementatieafbakening
- `pool_catalog.py`: NL/DE/BE enBE-gewesten; tarieven bewustnull, veiligheidnot_assessed; pakketcatalogus.
-1,50m standaardconcept; platformwaterdiepteNULL. Bewerken is ontwerpinvoer, geen veiligheidsadvies.
- 3D toont schematische zonnezone en technische kast; geen werkelijke verticale dieptedoorsnede, leidingontwerp of bevestigdeBOM.
- Aanvraag registreert context inbestaandeCRM, verzendt geen mail naarTVR. AlgemeneCRM-opslag kan nogin-memory zijn. Geen nieuweauthcredentials.
-9/9TVRtests+5/5regressie; verslag`/app/test_reports/iteration_56.json`.

## Losse techniek (aanvulling)
- Gebruiker heeft plaatsing naast/in woning expliciet toegestaan als concept. Dat bevestigt niet de technische geschiktheid van een specifieke woningruimte.
- TVR moet onder meer leidingverliezen, pompselectie, ventilatie, geluid, vocht, toegang en onderhoudsruimte beoordelen; geen automatische installatie-/leidingprijs toegevoegd.
- Nieuwe plaatsingen bestaan uit bassin plus gekoppelde techniekunit; binnenplaatsing alleen locatiemarkering, geen volledig interieur.
- Oude gecombineerde ontwerpen behouden hun geometrie tot expliciete wijziging. Bronregels/veiligheid en onbekende prijzen blijven ongewijzigd.
- Zie`iteration_57.json` plus`iteration_57_followup.md` voor testen en verholpen option-labelwaarschuwing.

## Vanafprijzen bevestigd door gebruiker
- Aanvulling2026-10-08:4×2€65.750,6×3€78.750,8×4€92.000, inclusief techniek, exclusief graafwerk en grondafvoer. Dit vervangt de eerdere status ‘basisprijs niet aangeleverd’ hierboven.
- Btw-status, aanleg-/plaatsingsscope en land-/locatietarieven nog onbevestigd; geen prijsaanname of automatische toeslag.
- Ondergrond/grondwater/bereikbaarheid nu invoer voor de aanvraag, nog geen prijsrekenregels. De vanafprijs is geen definitieve all-inprijs.
-31/31regressietests incloudeTVR/lossetechniek ennieuweprijzen; zie`iteration_58.json`.