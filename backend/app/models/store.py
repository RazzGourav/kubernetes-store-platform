import enum
from sqlalchemy import Column, String, DateTime, Enum
from sqlalchemy.sql import func
from app.db.session import Base
from pydantic import BaseModel
import uuid


class StoreStatus(str, enum.Enum):
    PROVISIONING = "PROVISIONING"
    READY = "READY"
    FAILED = "FAILED"
    DELETING = "DELETING"


class Store(Base):
    __tablename__ = "stores"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, unique=True, nullable=False)
    type = Column(String, nullable=False)  # woocommerce | medusa
    namespace = Column(String, unique=True, nullable=False)
    domain = Column(String, unique=True, nullable=False)
    status = Column(Enum(StoreStatus), nullable=False)
    error_message = Column(String, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ---------- Pydantic Schemas ----------

class StoreCreate(BaseModel):
    name: str
    type: str


class StoreResponse(BaseModel):
    id: str
    name: str
    type: str
    namespace: str
    domain: str
    status: StoreStatus

    class Config:
        from_attributes = True
