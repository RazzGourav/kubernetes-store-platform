import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://platform:platform@postgres:/platform"
)

