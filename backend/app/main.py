from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.stores import router as stores_router
from app.db.session import Base, engine

app = FastAPI(title="Store Provisioning Platform")

# ---------- CORS ----------
origins = [
    "http://localhost:5173",      # Local Vite dev server
    "http://dashboard.localdev",  # <--- THIS IS THE FIX (Your Kubernetes Ingress URL)
    "http://localhost:8000",      # Direct access
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- DB ----------
Base.metadata.create_all(bind=engine)

# ---------- ROUTES ----------
app.include_router(stores_router)


@app.get("/health")
def health():
    return {"status": "ok"}