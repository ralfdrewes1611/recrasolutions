"""TVR concept packages and jurisdiction guidance, not compliance certification."""
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

# Starting package prices explicitly supplied by the application owner.
# Excavation/soil removal excluded; VAT and site-specific supplements not supplied.
TVR_STARTING_PRICES = {4: 65750, 6: 78750, 8: 92000}

NL_SOURCE = "https://iplo.nl/regelgeving/regels-voor-activiteiten/gelegenheid-bieden-zwemmen-baden/rijksregels/afdeling-15-3-bal-module-risicoanalyse-beheersplan/artikel-15-63-risicoanalyse/"
POOL_COUNTRIES = {
    "NL": {"label": "Nederland", "region_label": "Provincie", "summary": "Uitgangspunt: Nederland. Bal hoofdstuk 15: risicoanalyse, beheersplan en beoordeling van techniek, waterkwaliteit en toezicht. 1,50 m is een ontwerpkeuze, geen vrijstelling van toezicht.", "authority": "Provincie / omgevingsdienst", "sources": [{"label": "IPLO · risicoanalyse", "url": NL_SOURCE}], "regions": []},
    "DE": {"label": "Duitsland", "region_label": "Bundesland", "summary": "Waterbehandeling voor niet-uitsluitend privégebruik valt onder §37 IfSG. Desinfectie is verplicht; DIN 19643 is een belangrijke technische beoordelingsbasis. Laat capaciteit, meting en waterbehandeling door TVR en het lokale Gesundheitsamt beoordelen. Dit bepaalt niet of zwemmen zonder toezicht is toegestaan.", "authority": "Lokaal Gesundheitsamt / bevoegde instantie", "sources": [{"label": "IfSG · §37", "url": "https://www.gesetze-im-internet.de/ifsg/__37.html"}, {"label": "Umweltbundesamt · zwemwater", "url": "https://www.umweltbundesamt.de/themen/wasser/schwimmen-baden/schwimm-badebecken"}], "regions": []},
    "BE": {"label": "België", "region_label": "Gewest", "summary": "België heeft geen uniforme regeling voor alle gewesten. Selecteer Vlaanderen, Wallonië of Brussel; gebruik, toegang en locatie bepalen de toepasselijke voorwaarden. Een Nederlands techniekpakket is niet automatisch toereikend.", "authority": "Bevoegde gewestelijke overheid / vergunningverlener", "sources": [], "regions": [
        {"value": "vlaanderen", "label": "Vlaanderen", "summary": "Toets VLAREM II afdeling 5.32.8: onder meer waterbehandeling, waterkwaliteit, chemicaliënopslag en de toepasselijke toezichtvoorwaarden. Uitzonderingen voor specifieke verblijfsbaden gelden niet automatisch voor een gezamenlijk campingbad.", "url": "https://omgeving.vlaanderen.be/nl/decreten-en-uitvoeringsbesluiten/wetwijzer/hot-whirlpool-bij-een-vakantiewoning-vlarem-art-532811"},
        {"value": "wallonie", "label": "Wallonië", "summary": "Actuele Waalse exploitatie-, waterbehandelings- en toezichtvoorwaarden laten bepalen met SPW en de vergunningverlener. Geen automatische overname van Vlaamse, Brusselse of Nederlandse regels.", "url": "https://wallex.wallonie.be/"},
        {"value": "brussel", "label": "Brussel", "summary": "Brussel kent eigen exploitatievoorwaarden voor collectieve baden, waaronder waterbehandeling, chloor/pH-alarmen en toezicht. Afwijkingen vereisen een beoordeling; uitsluitend een techniektoeslag maakt gebruik zonder toezicht niet toegestaan.", "url": "https://leefmilieu.brussels/pro/regelgeving-en-inspectie/verplichtingen-en-vergunningen/zwembaden-en-andere-baden"},
    ]},
}


class PoolConfiguration(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    basin_length_m: Literal[4, 6, 8]
    basin_width_m: Literal[2, 3, 4]
    country: Literal["NL", "DE", "BE"] = "NL"
    region: str = Field(default="", max_length=80)
    water_depth_m: float = Field(default=1.5, gt=0, le=3)
    sun_platform_depth_m: Optional[float] = Field(default=None, gt=0, le=3)
    depth_status: Literal["concept"] = "concept"
    safety_status: Literal["not_assessed"] = "not_assessed"
    technology_included: Literal[True] = True
    technology_specification_status: Literal["to_confirm"] = "to_confirm"
    technology_placement: Literal["integrated", "poolside", "beside_home", "inside_home"] = "integrated"
    base_price_eur: Optional[int] = Field(default=None, gt=0)
    country_technology_surcharge_eur: None = None
    price_source: Literal["owner_supplied"] = "owner_supplied"
    price_type: Literal["starting_price"] = "starting_price"
    vat_status: Literal["to_confirm"] = "to_confirm"
    excavation_included: Literal[False] = False
    soil_removal_included: Literal[False] = False
    ground_type: Literal["unknown", "sand", "clay", "peat", "rock", "mixed"] = "unknown"
    groundwater: Literal["unknown", "low", "high"] = "unknown"
    site_access: Literal["unknown", "standard", "restricted"] = "unknown"
    site_surcharge_eur: None = None

    @model_validator(mode="after")
    def validate_configuration(self):
        if self.basin_length_m != 2 * self.basin_width_m:
            raise ValueError("Kies een TVR-bassin van 4×2, 6×3 of 8×4 meter.")
        price = TVR_STARTING_PRICES[self.basin_length_m]
        if self.base_price_eur is not None and self.base_price_eur != price:
            raise ValueError("De vanafprijs moet overeenkomen met het gekozen TVR-pakket.")
        self.base_price_eur = price
        if self.sun_platform_depth_m is not None and self.sun_platform_depth_m >= self.water_depth_m:
            raise ValueError("Het zonneplatform moet ondieper zijn dan het hoofdbad.")
        if self.country == "BE" and self.region not in ["", "vlaanderen", "wallonie", "brussel"]:
            raise ValueError("Selecteer een Belgisch gewest.")
        return self


TVR_POOLS = [
    {"key": f"tvr_pool_{length}x{width}", "catalog_id": f"tvr:pool-{length}x{width}", "catalog_version": 1,
     "label": f"TVR zwembad {length} × {width} m", "categorie": "zwembad", "role": "pool", "leverancier": "Partner TVR",
     "w_m": round(length + 2.2, 1), "h_m": round(width + .6, 1), "height_m": 1.35, "color": "#56a7b1",
     "model_glb": f"/park/models/tvr-pool-{length}x{width}.glb", "asset_origin": "concept", "dimension_status": "indicative",
     "pricing_status": "starting_price", "source_urls": [],
     "spec_note": "TVR-pakket vanafprijs inclusief techniek; exclusief graafwerkzaamheden en grondafvoer. Btw-status en overige aanleg/aansluitingen nog te bevestigen. Rand, zonneplatform en techniekopstelling zijn schematisch; reservering is geen verplichte veiligheidsafstand. Geen bouwtekening of goedkeuring voor gebruik zonder toezicht.",
     "pool": PoolConfiguration(basin_length_m=length, basin_width_m=width).model_dump()}
    for length, width in [(4, 2), (6, 3), (8, 4)]
]