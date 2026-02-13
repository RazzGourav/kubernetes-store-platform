from sqlalchemy.orm import Session
from app.models.store import Store, StoreStatus
from app.services.provisioning_service import (
    ensure_namespace,
    deploy_woocommerce,
    mark_store_ready,
    provision_lock
)
import re

def sanitize_name(name: str) -> str:
    clean = name.lower().strip().replace(" ", "-")
    clean = re.sub(r"[^a-z0-9-]", "", clean)
    if clean.startswith("store-"):
        clean = clean[6:]
    return clean

def create_store(db: Session, name: str, store_type: str) -> Store:
    clean_name = sanitize_name(name)
    namespace = f"store-{clean_name}"
    domain = f"{clean_name}.localdev"

    store = Store(
        name=clean_name,
        type=store_type,
        namespace=namespace,
        domain=domain,
        status=StoreStatus.PROVISIONING,
    )

    db.add(store)
    db.commit()
    db.refresh(store)

    try:
        with provision_lock:
            ensure_namespace(store)
            deploy_woocommerce(store)
            mark_store_ready(store, db)

    except Exception as e:
        print(f"CRITICAL PROVISIONING ERROR: {str(e)}", flush=True)
        store.status = StoreStatus.FAILED
        store.error_message = str(e)
        db.commit()

    return store