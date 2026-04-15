import os
import io
import json
import base64
import tempfile
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from garminconnect import Garmin
from supabase import create_client

app = FastAPI(title="TibuAI Garmin Service", version="0.1.0")

SERVICE_SECRET = os.environ.get("GARMIN_SERVICE_SECRET", "")


def verify_key(x_service_key: str = Header(...)):
    if not SERVICE_SECRET or x_service_key != SERVICE_SECRET:
        raise HTTPException(status_code=403, detail="Invalid service key")


# --- Models ---

class LoginRequest(BaseModel):
    email: str
    password: str
    mfa_code: str | None = None


class LoginResponse(BaseModel):
    tokens: str
    athlete_name: str


class MfaResponse(BaseModel):
    mfa_required: bool = True


class SyncRequest(BaseModel):
    tokens: str
    since_date: str | None = None
    known_ids: list[str] = []
    supabase_url: str
    supabase_key: str
    athlete_id: str


class SyncActivity(BaseModel):
    garmin_id: str
    sport: str
    start_time: str
    storage_path: str


class SyncResponse(BaseModel):
    activities: list[SyncActivity]
    new_tokens: str | None = None
    has_more: bool = False


class ErrorResponse(BaseModel):
    error: str
    code: str


# --- Helpers ---

def load_garmin_from_tokens(tokens_json: str) -> Garmin:
    """Create a Garmin instance and restore session from serialized tokens."""
    tokens = json.loads(tokens_json)
    garmin = Garmin()
    garmin.garth.loads(tokens)
    return garmin


def serialize_tokens(garmin: Garmin) -> str:
    """Serialize current session tokens to JSON string."""
    return garmin.garth.dumps()


def map_sport(garmin_type: str) -> str:
    """Map Garmin activity type to TibuAI sport enum."""
    t = (garmin_type or "").lower()
    if "cycling" in t or "biking" in t:
        return "bike"
    if "running" in t or "trail" in t:
        return "run"
    if "swimming" in t or "pool" in t or "open_water" in t:
        return "swim"
    if "triathlon" in t or "multisport" in t:
        return "multisport"
    return "other"


# --- Endpoints ---

@app.get("/server/health")
def health():
    return {"ok": True, "version": "0.1.0"}


@app.post(
    "/server/garmin/login",
    response_model=LoginResponse | MfaResponse,
    responses={401: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
)
def login(req: LoginRequest, x_service_key: str = Header(...)):
    verify_key(x_service_key)

    try:
        garmin = Garmin(req.email, req.password)

        if req.mfa_code:
            garmin.login(prompt_mfa=lambda: req.mfa_code)
        else:
            try:
                garmin.login()
            except Exception as e:
                if "MFA" in str(e).upper():
                    return MfaResponse()
                raise

        display_name = garmin.get_full_name() or req.email.split("@")[0]
        tokens = serialize_tokens(garmin)

        return LoginResponse(tokens=tokens, athlete_name=display_name)

    except Exception as e:
        msg = str(e).lower()
        if "credentials" in msg or "password" in msg or "authentication" in msg:
            raise HTTPException(
                status_code=401,
                detail=json.dumps({"error": "Credenciales incorrectas", "code": "invalid_credentials"}),
            )
        if "rate" in msg or "429" in msg or "too many" in msg:
            raise HTTPException(
                status_code=429,
                detail=json.dumps({"error": "Garmin esta limitando solicitudes", "code": "rate_limited"}),
            )
        raise HTTPException(
            status_code=502,
            detail=json.dumps({"error": "Error al conectar con Garmin", "code": "service_unavailable"}),
        )


@app.post(
    "/server/garmin/sync",
    response_model=SyncResponse,
    responses={401: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
)
def sync(req: SyncRequest, x_service_key: str = Header(...)):
    verify_key(x_service_key)

    MAX_PER_SYNC = 10

    try:
        garmin = load_garmin_from_tokens(req.tokens)
    except Exception:
        raise HTTPException(
            status_code=401,
            detail=json.dumps({"error": "Token expirado", "code": "token_expired"}),
        )

    # Determine date range
    if req.since_date:
        since = req.since_date
    else:
        since = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    try:
        all_activities = garmin.get_activities_by_date(since, today)
    except Exception as e:
        if "429" in str(e) or "rate" in str(e).lower():
            raise HTTPException(
                status_code=429,
                detail=json.dumps({"error": "Rate limited por Garmin", "code": "rate_limited"}),
            )
        raise HTTPException(
            status_code=502,
            detail=json.dumps({"error": "Error al obtener actividades", "code": "service_unavailable"}),
        )

    known_set = set(req.known_ids)
    new_activities = [
        a for a in all_activities
        if str(a.get("activityId")) not in known_set
    ]

    has_more = len(new_activities) > MAX_PER_SYNC
    to_process = new_activities[:MAX_PER_SYNC]

    # Init Supabase client for Storage uploads
    sb = create_client(req.supabase_url, req.supabase_key)

    results: list[SyncActivity] = []

    for act in to_process:
        garmin_id = str(act["activityId"])
        sport = map_sport(act.get("activityType", {}).get("typeKey", ""))
        start_time = act.get("startTimeLocal", act.get("startTimeGMT", ""))

        try:
            fit_zip = garmin.download_activity(
                garmin_id, dl_fmt=Garmin.ActivityDownloadFormat.ORIGINAL
            )
            storage_path = f"{req.athlete_id}/{garmin_id}.zip"
            sb.storage.from_("garmin-fit").upload(
                path=storage_path,
                file=fit_zip,
                file_options={"content-type": "application/zip", "upsert": "true"},
            )
            results.append(SyncActivity(
                garmin_id=garmin_id,
                sport=sport,
                start_time=start_time,
                storage_path=storage_path,
            ))
        except Exception as e:
            # Skip this activity but continue with others
            print(f"Failed to download/upload activity {garmin_id}: {e}")
            continue

    # Check if tokens were refreshed
    new_tokens_str = serialize_tokens(garmin)
    tokens_changed = new_tokens_str != req.tokens

    return SyncResponse(
        activities=results,
        new_tokens=new_tokens_str if tokens_changed else None,
        has_more=has_more,
    )
