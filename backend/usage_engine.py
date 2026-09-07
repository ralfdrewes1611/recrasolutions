"""
Usage / Learning Engine - Laag 1 (event tracking) + Laag 2 (AI feedback loop).

Slaat elke significante gebruikersinteractie op in MongoDB (collection: usage_events).
Stelt aggregaties beschikbaar voor:
- Admin-dashboard (welke flows zijn populair, waar haakt men af)
- AI-systeem (context-rijke prompts: "parken zoals deze kiezen vaak X")
"""
import os
import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger("usage")
usage_router = APIRouter(prefix="/usage", tags=["Usage & Insights"])

_db = None


def _get_db():
    global _db
    if _db is None:
        _db = AsyncIOMotorClient(os.environ['MONGO_URL'])[os.environ['DB_NAME']]
    return _db


# ==================== MODELS ====================

class UsageEvent(BaseModel):
    """Een gebruikersactie of staat-mutatie die we willen analyseren."""
    event_type: str             # bv "wizard_step_view", "product_selected", "product_dropped",
                                # "wizard_abandoned", "ai_tip_accepted", "ai_tip_dismissed",
                                # "partner_click", "subsidy_applied", "lead_created"
    flow: str = ""              # recreatie | chalet | fec | horeca | acquisition | subsidy
    step: Optional[str] = None  # bv "step-3-products"
    payload: Dict[str, Any] = {}     # vrije context (bv. {"product_id":"x","supplier":"y"})
    session_id: Optional[str] = None
    user_id: Optional[str] = None     # ingelogde user (AdminRECRA, supplier, etc.)
    region: Optional[str] = None      # provincie indien bekend


# ==================== TRACK ====================

@usage_router.post("/track")
async def track_event(event: UsageEvent):
    """Log een gebruikersactie. Best-effort, mag geen flow blokkeren."""
    try:
        db = _get_db()
        doc = event.model_dump()
        doc["id"] = str(uuid.uuid4())
        doc["timestamp"] = datetime.now(timezone.utc).isoformat()
        await db.usage_events.insert_one(doc)
        return {"success": True, "id": doc["id"]}
    except Exception as e:
        logger.warning(f"Event log faalde: {e}")
        return {"success": False, "error": str(e)}


@usage_router.get("/recent")
async def recent_events(limit: int = 50, flow: Optional[str] = None):
    """Laatste N events - voor admin live-feed."""
    db = _get_db()
    query = {}
    if flow:
        query["flow"] = flow
    cursor = db.usage_events.find(query, {"_id": 0}).sort("timestamp", -1).limit(limit)
    out = []
    async for d in cursor:
        out.append(d)
    return out


# ==================== INSIGHTS / AGGREGATIONS ====================

@usage_router.get("/insights/overview")
async def insights_overview():
    """Dashboard-stats - totalen per flow, top events, recent activity."""
    db = _get_db()
    total = await db.usage_events.count_documents({})

    # Per-flow counts
    pipeline = [
        {"$group": {"_id": "$flow", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    per_flow = []
    async for d in db.usage_events.aggregate(pipeline):
        per_flow.append({"flow": d["_id"] or "(geen)", "count": d["count"]})

    # Per-event counts
    pipeline = [
        {"$group": {"_id": "$event_type", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10},
    ]
    per_event = []
    async for d in db.usage_events.aggregate(pipeline):
        per_event.append({"event_type": d["_id"], "count": d["count"]})

    # Last 30 days activity by day
    pipeline = [
        {"$group": {
            "_id": {"$substr": ["$timestamp", 0, 10]},
            "count": {"$sum": 1},
        }},
        {"$sort": {"_id": -1}},
        {"$limit": 30},
    ]
    per_day = []
    async for d in db.usage_events.aggregate(pipeline):
        per_day.append({"date": d["_id"], "count": d["count"]})
    per_day.reverse()

    return {
        "total_events": total,
        "per_flow": per_flow,
        "top_events": per_event,
        "per_day": per_day,
    }


@usage_router.get("/insights/popular-products")
async def popular_products(flow: Optional[str] = None, limit: int = 10):
    """Top producten op basis van product_selected events."""
    db = _get_db()
    match = {"event_type": "product_selected"}
    if flow:
        match["flow"] = flow
    pipeline = [
        {"$match": match},
        {"$group": {
            "_id": {"name": "$payload.name", "supplier": "$payload.supplier"},
            "count": {"$sum": 1},
        }},
        {"$sort": {"count": -1}},
        {"$limit": limit},
    ]
    out = []
    async for d in db.usage_events.aggregate(pipeline):
        out.append({
            "name": d["_id"].get("name") if isinstance(d["_id"], dict) else d["_id"],
            "supplier": d["_id"].get("supplier") if isinstance(d["_id"], dict) else None,
            "count": d["count"],
        })
    return out


@usage_router.get("/insights/popular-partners")
async def popular_partners(limit: int = 10):
    """Partner-clicks geaggregeerd."""
    db = _get_db()
    pipeline = [
        {"$match": {"event_type": "partner_click"}},
        {"$group": {"_id": "$payload.partner_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": limit},
    ]
    out = []
    async for d in db.usage_events.aggregate(pipeline):
        out.append({"partner_id": d["_id"], "count": d["count"]})
    return out


@usage_router.get("/insights/funnel/{flow}")
async def funnel(flow: str):
    """Funnel-analyse: wie kwam tot welke stap?"""
    db = _get_db()
    pipeline = [
        {"$match": {"flow": flow, "event_type": "wizard_step_view"}},
        {"$group": {"_id": "$step", "count": {"$sum": 1}}},
        {"$sort": {"_id": 1}},
    ]
    out = []
    async for d in db.usage_events.aggregate(pipeline):
        out.append({"step": d["_id"], "count": d["count"]})

    # Dropoff (% van vorige)
    for i in range(1, len(out)):
        prev = out[i - 1]["count"] or 1
        out[i]["dropoff_pct"] = round(100 - (out[i]["count"] / prev * 100), 1)
    return out


@usage_router.get("/insights/ai-acceptance")
async def ai_acceptance():
    """Welke AI-tips werden geaccepteerd/dismissed?"""
    db = _get_db()
    pipeline = [
        {"$match": {"event_type": {"$in": ["ai_tip_accepted", "ai_tip_dismissed"]}}},
        {"$group": {
            "_id": {"event": "$event_type", "tip_type": "$payload.tip_type"},
            "count": {"$sum": 1},
        }},
    ]
    accepted = {}
    dismissed = {}
    async for d in db.usage_events.aggregate(pipeline):
        ev = d["_id"].get("event")
        tip = d["_id"].get("tip_type") or "(geen)"
        if ev == "ai_tip_accepted":
            accepted[tip] = d["count"]
        else:
            dismissed[tip] = d["count"]
    keys = sorted(set(accepted) | set(dismissed))
    out = []
    for k in keys:
        a = accepted.get(k, 0)
        d = dismissed.get(k, 0)
        total = a + d
        out.append({
            "tip_type": k,
            "accepted": a,
            "dismissed": d,
            "acceptance_pct": round(a / total * 100, 1) if total > 0 else 0,
        })
    return out


# ==================== AI CONTEXT HELPERS ====================
# Deze functies worden geïmporteerd door andere engines (subsidy_engine,
# acquisition_engine) om "lerende AI" te voeden met realtime data.

async def get_top_products_context(flow: str, limit: int = 5) -> List[Dict[str, Any]]:
    """Geeft top-N populairste producten in een flow - voor AI prompts."""
    db = _get_db()
    pipeline = [
        {"$match": {"event_type": "product_selected", "flow": flow}},
        {"$group": {"_id": "$payload.name", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": limit},
    ]
    out = []
    async for d in db.usage_events.aggregate(pipeline):
        out.append({"name": d["_id"], "selections": d["count"]})
    return out


async def get_regional_context(region: str) -> Dict[str, Any]:
    """Geeft regio-specifieke aggregaties - voor AI prompts."""
    db = _get_db()
    total = await db.usage_events.count_documents({"region": region})
    pipeline = [
        {"$match": {"region": region, "event_type": "product_selected"}},
        {"$group": {"_id": "$payload.name", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5},
    ]
    top_products = []
    async for d in db.usage_events.aggregate(pipeline):
        top_products.append({"name": d["_id"], "count": d["count"]})
    return {"region": region, "total_events": total, "top_products": top_products}
