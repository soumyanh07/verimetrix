
import os
from pathlib import Path

from dotenv import load_dotenv
from redis.asyncio import Redis


# --------------------------------------------------
# ENVIRONMENT CONFIGURATION
# --------------------------------------------------

ENV_FILE = Path(__file__).resolve().parents[1] / ".env"

load_dotenv(ENV_FILE)

REDIS_URL = os.getenv("REDIS_URL")


# --------------------------------------------------
# REDIS CLIENT
# --------------------------------------------------

redis_client = None

if REDIS_URL:
    redis_client = Redis.from_url(
        REDIS_URL,
        decode_responses=True,
        socket_connect_timeout=5,
        socket_timeout=5,
        health_check_interval=30,
    )


# --------------------------------------------------
# REDIS CONNECTION HEALTH CHECK
# --------------------------------------------------

async def check_redis_connection():
    if redis_client is None:
        raise RuntimeError(
            "REDIS_URL is not configured in backend/.env"
        )

    return await redis_client.ping()


# --------------------------------------------------
# REDIS SHUTDOWN
# --------------------------------------------------

async def close_redis_connection():
    if redis_client is not None:
        await redis_client.aclose()
