from typing import Literal, List
from urllib.parse import urlparse
import ipaddress
from pydantic import BaseModel, Field, ConfigDict, field_validator


class BuilderCatalogProduct(BaseModel):
    model_config = ConfigDict(extra="ignore", allow_inf_nan=False)
    key: str = Field(min_length=1, max_length=100)
    catalog_id: str = Field(min_length=1, max_length=150)
    catalog_version: int = Field(default=1, ge=1)
    label: str = Field(min_length=1, max_length=150)
    categorie: str = "custom"
    leverancier: str = Field(default="", max_length=150)
    w_m: float = Field(gt=0, le=1000)
    h_m: float = Field(gt=0, le=1000)
    height_m: float = Field(gt=0, le=1000)
    model_glb: str = Field(default="", max_length=2048)
    render_url: str = Field(default="", max_length=2048)
    color: str = "#8b9f91"
    pricing_status: Literal["on_request"] = "on_request"
    asset_origin: Literal["concept", "supplier_unverified"] = "concept"
    dimension_status: Literal["indicative", "partly_verified"] = "indicative"
    source_urls: List[str] = Field(default_factory=list, max_length=10)
    spec_note: str = Field(default="Eigen product; maten en gebruiksrechten nog te bevestigen.", max_length=1000)

    @field_validator("model_glb", "render_url")
    @classmethod
    def glb_path(cls, value, info):
        if not value:
            return value
        url = urlparse(value)
        valid_local = value.startswith(("/park/models/", "/madino/")) and not url.netloc and ".." not in url.path
        host = (url.hostname or "").lower()
        try:
            private_host = not ipaddress.ip_address(host).is_global
        except ValueError:
            private_host = host == "localhost" or host.endswith((".local", ".localhost", ".internal")) or "." not in host
        valid_remote = url.scheme == "https" and bool(url.netloc) and not url.username and not private_host and not url.fragment
        valid_extension = url.path.lower().endswith(".glb") if info.field_name == "model_glb" else url.path.lower().endswith((".png", ".jpg", ".jpeg", ".webp"))
        if not (valid_local or valid_remote) or not valid_extension:
            raise ValueError("Gebruik een openbaar HTTPS-bestand: GLB voor het model, PNG/JPG/WebP voor de render; geen privé-adres.")
        return value