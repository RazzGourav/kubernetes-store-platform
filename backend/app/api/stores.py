from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.db.session import get_db
from app.models.store import Store, StoreResponse, StoreStatus
from app.services.store_service import create_store
from app.services.provisioning_service import delete_namespace

router = APIRouter(prefix="/api/stores", tags=["stores"])


# ---------- REQUEST SCHEMA ----------
class StoreCreateRequest(BaseModel):
    name: str
    type: str


# ---------- LIST STORES ----------
@router.get("", response_model=list[StoreResponse])
def list_stores(db: Session = Depends(get_db)):
    return db.query(Store).all()


# ---------- CREATE STORE ----------
@router.post("", response_model=StoreResponse)
def create_store_api(
    payload: StoreCreateRequest,
    db: Session = Depends(get_db),
):
    return create_store(
        db=db,
        name=payload.name,
        store_type=payload.type,
    )


# ---------- DELETE STORE ----------
@router.delete("/{store_id}")
def delete_store(store_id: str, db: Session = Depends(get_db)):
    store = db.query(Store).filter(Store.id == store_id).first()
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")

    store.status = StoreStatus.DELETING
    db.commit()

    delete_namespace(store.namespace)

    db.delete(store)
    db.commit()

    return {"message": "Store deleted"}
