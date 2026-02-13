# Kubernetes Store Provisioning Platform

> **Production-Grade Multi-Tenant Store Orchestration System**
> Urumi AI — SDE Internship Round 1 Submission

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Component Breakdown](#3-component-breakdown)
4. [Provisioning Flow (End-to-End)](#4-provisioning-flow-end-to-end)
5. [Multi-Tenant Isolation Strategy](#5-multi-tenant-isolation-strategy)
6. [Concurrency & Idempotency](#6-concurrency--idempotency)
7. [Storage Strategy](#7-storage-strategy)
8. [Ingress & Routing](#8-ingress--routing)
9. [Security Posture](#9-security-posture)
10. [Abuse Prevention](#10-abuse-prevention)
11. [Horizontal Scaling Plan](#11-horizontal-scaling-plan)
12. [Failure Handling & Recovery](#12-failure-handling--recovery)
13. [Observability & Audit Trail](#13-observability--audit-trail)
14. [Local vs Production (Helm Values Strategy)](#14-local-vs-production-helm-values-strategy)
15. [Upgrade & Rollback Story](#15-upgrade--rollback-story)
16. [Tradeoffs & Decisions](#16-tradeoffs--decisions)
17. [Future Enhancements (Round 2 Ready)](#17-future-enhancements-round-2-ready)

---

## 1. Problem Statement

Build a **store provisioning platform** that:

- Dynamically provisions WooCommerce (and/or MedusaJS) stores on-demand
- Runs on **local Kubernetes** (k3d / Kind / Minikube)
- Is deployable to **production VPS (k3s)** via Helm values changes only — no code changes
- Enforces **multi-store isolation** (namespace-per-store)
- Supports the **full order placement lifecycle** (add to cart → checkout → confirm)
- Cleans up all resources completely on store deletion
- Is resilient to retries, partial failures, and provisioning crashes

---

## 2. High-Level Architecture

```
                    ┌─────────────────────────────┐
                    │     React Dashboard          │
                    │  (Vite + Tailwind + Nginx)   │
                    │  dashboard.localdev /        │
                    │  dashboard.yourdomain.com    │
                    └──────────────┬──────────────┘
                                   │ REST / WebSocket
                                   ▼
                    ┌─────────────────────────────┐
                    │     FastAPI Backend          │
                    │  (Provision Engine + API)    │
                    │  - Store CRUD                │
                    │  - State machine             │
                    │  - Helm orchestration        │
                    │  - Audit logging             │
                    └──────────────┬──────────────┘
                                   │ kubernetes-client (in-cluster)
                                   ▼
                    ┌─────────────────────────────┐
                    │     Kubernetes API Server    │
                    │      (k3d local / k3s VPS)   │
                    └──────────────┬──────────────┘
                                   │
         ┌──────────────────────────┼──────────────────────────┐
         ▼                          ▼                           ▼
  ┌─────────────┐          ┌─────────────┐           ┌─────────────┐
  │ store-alpha │          │  store-beta │           │ store-gamma │
  │ (Namespace) │          │ (Namespace) │           │ (Namespace) │
  │             │          │             │           │             │
  │ WordPress   │          │ WordPress   │           │  MedusaJS   │
  │ WooCommerce │          │ WooCommerce │           │  Storefront │
  │ MySQL       │          │ MySQL       │           │  Postgres   │
  │ PVC         │          │ PVC         │           │  PVC        │
  │ Ingress     │          │ Ingress     │           │  Ingress    │
  │ Secrets     │          │ Secrets     │           │  Secrets    │
  │ ResourceQ   │          │ ResourceQ   │           │  ResourceQ  │
  │ NetPolicy   │          │ NetPolicy   │           │  NetPolicy  │
  └─────────────┘          └─────────────┘           └─────────────┘

                    ┌─────────────────────────────┐
                    │     platform Namespace       │
                    │  - FastAPI backend pods      │
                    │  - PostgreSQL (platform DB)  │
                    │  - NGINX Ingress Controller  │
                    └─────────────────────────────┘
```

### Data Flow Summary

```
User → Dashboard → POST /api/stores → FastAPI
  → Acquire provisioning lock
  → Write DB (status=PROVISIONING)
  → Create k8s Namespace
  → Apply ResourceQuota + LimitRange + NetworkPolicy
  → helm install store-<name> ./charts/woocommerce -n store-<name>
  → Poll deployment readiness
  → Update DB (status=READY | FAILED)
  → Dashboard polls → shows live status
```

---

## 3. Component Breakdown

### 3.1 Dashboard (React + Vite + Tailwind)

**Responsibilities:**
- Create / Delete stores
- View store list with real-time status (`PROVISIONING → READY / FAILED`)
- Display store URL, engine type, created-at timestamp
- Show per-store activity log / events
- Show provisioning error details on failure

**Design Decisions:**
- Containerised and served via Nginx in production
- Polls `/api/stores` every 5 seconds for status updates (upgradeable to WebSocket)
- No state stored in the browser — all state comes from the backend

---

### 3.2 Backend API (FastAPI + SQLAlchemy + PostgreSQL)

**Responsibilities:**
- `POST /api/stores` — provision a new store
- `GET /api/stores` — list all stores with status
- `GET /api/stores/{id}` — single store detail + events
- `DELETE /api/stores/{id}` — tear down store + cleanup
- `GET /api/stores/{id}/events` — audit event feed
- `GET /metrics` — Prometheus-compatible metrics endpoint

**Design Decisions:**
- Async Helm execution via `asyncio.subprocess` — does not block API workers
- SQLAlchemy ORM with Alembic for migrations
- Pydantic models for request/response validation
- Per-request structured logging with `store_id`, `user_ip`, `action`

---

### 3.3 Kubernetes (k3d local / k3s prod)

Acts as:
- Infrastructure control plane
- Resource scheduler and enforcer (quotas, limits)
- Network isolation layer (NetworkPolicies)
- Storage manager (PVCs, StorageClasses)
- Secret store

---

### 3.4 Helm Charts

Three Helm charts:

```
charts/
├── platform/           # FastAPI + PostgreSQL + Dashboard
│   ├── Chart.yaml
│   ├── values.yaml
│   ├── values-local.yaml
│   └── values-prod.yaml
├── woocommerce/        # WordPress + WooCommerce + MySQL
│   ├── Chart.yaml
│   ├── values.yaml
│   └── templates/
│       ├── namespace.yaml
│       ├── mysql-statefulset.yaml
│       ├── wordpress-deployment.yaml
│       ├── service.yaml
│       ├── ingress.yaml
│       ├── pvc.yaml
│       ├── secret.yaml
│       ├── resourcequota.yaml
│       ├── limitrange.yaml
│       └── networkpolicy.yaml
└── medusa/             # MedusaJS + Postgres
    ├── Chart.yaml
    ├── values.yaml
    └── templates/
        └── ...
```

---

## 4. Provisioning Flow (End-to-End)

### 4.1 Store Creation

```
┌──────────────────────────────────────────────────────────────────┐
│ POST /api/stores { name: "alpha", engine: "woocommerce" }        │
└────────────────────────────────┬─────────────────────────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ Validate input           │
                    │ - name unique?           │
                    │ - user under max stores? │
                    │ - engine valid?          │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ Insert store in DB       │
                    │ status = PROVISIONING    │
                    │ Emit audit event         │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ Acquire provisioning     │
                    │ lock (asyncio.Lock)      │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ Create namespace         │
                    │ store-<name>             │
                    │ (idempotent — skip 409)  │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ Apply guardrails:        │
                    │ - ResourceQuota          │
                    │ - LimitRange             │
                    │ - NetworkPolicy          │
                    │ (idempotent — apply)     │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ helm install             │
                    │ store-<name>             │
                    │ ./charts/<engine>        │
                    │ -n store-<name>          │
                    │ --timeout 10m            │
                    └────────────┬────────────┘
                                 │
                    ┌────────────▼────────────┐
                    │ Poll readiness           │
                    │ (Deployment rollout      │
                    │  + HTTP healthcheck)     │
                    └────────────┬────────────┘
                                 │
                  ┌──────────────┴───────────────┐
                  │                               │
           ┌──────▼──────┐               ┌───────▼──────┐
           │  READY       │               │   FAILED      │
           │  Emit event  │               │  Store error  │
           │  Update DB   │               │  in DB        │
           └─────────────┘               └──────────────┘
```

**Provisioning timeout:** 10 minutes. After timeout → mark FAILED, emit event.

---

### 4.2 Store Deletion

```
DELETE /api/stores/{id}
         │
         ▼
Mark status = DELETING in DB
         │
         ▼
helm uninstall store-<name> -n store-<name>
         │
         ▼
kubectl delete namespace store-<name>
(Kubernetes cascades: Deployments, Services, PVCs, Secrets, Ingress)
         │
         ▼
Delete store row from DB
         │
         ▼
Emit audit event: DELETED
```

**PVC cleanup note:** By default, Kubernetes does not delete PVCs when a namespace is deleted on some storage classes. The deletion flow explicitly lists and deletes PVCs before namespace deletion to guarantee no orphan volumes.

---

### 4.3 Order Placement (WooCommerce)

```
User → Open store URL (store-alpha.localdev)
  → Add product to cart
  → Proceed to checkout
  → Select Cash on Delivery (COD) — no payment gateway needed
  → Place order
  → Order visible in WooCommerce Admin (/wp-admin)
```

WooCommerce is pre-configured via WP-CLI init job:
- Creates admin user from Helm secret values
- Enables WooCommerce plugin
- Enables COD gateway
- Creates a sample product

---

## 5. Multi-Tenant Isolation Strategy

Isolation is enforced at **four independent layers**:

### Layer 1 — Namespace Isolation

```yaml
# Each store gets its own namespace
apiVersion: v1
kind: Namespace
metadata:
  name: store-{{ .Values.storeName }}
  labels:
    managed-by: store-provisioner
    store: {{ .Values.storeName }}
```

Prevents: config collisions, secret overlap, pod cross-visibility.

---

### Layer 2 — ResourceQuota (Per Namespace)

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: store-quota
  namespace: store-{{ .Values.storeName }}
spec:
  hard:
    pods: "5"
    requests.cpu: "500m"
    limits.cpu: "2"
    requests.memory: "512Mi"
    limits.memory: "2Gi"
    persistentvolumeclaims: "2"
    requests.storage: "10Gi"
```

Prevents: noisy-neighbor resource exhaustion.

---

### Layer 3 — LimitRange (Per Container Defaults)

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: store-limits
  namespace: store-{{ .Values.storeName }}
spec:
  limits:
    - type: Container
      default:
        cpu: "200m"
        memory: "256Mi"
      defaultRequest:
        cpu: "100m"
        memory: "128Mi"
      max:
        cpu: "1"
        memory: "1Gi"
```

Prevents: unbounded container resource usage; ensures every container has limits even if the chart omits them.

---

### Layer 4 — NetworkPolicy (Default Deny)

```yaml
# Deny all ingress by default
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: store-{{ .Values.storeName }}
spec:
  podSelector: {}
  policyTypes:
    - Ingress

---
# Allow only from NGINX Ingress controller
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-ingress-controller
  namespace: store-{{ .Values.storeName }}
spec:
  podSelector:
    matchLabels:
      app: wordpress
  policyTypes:
    - Ingress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: ingress-nginx
```

Prevents: lateral movement between stores, cross-store traffic.

---

### Layer 5 — Secret Isolation

Every store gets its own Kubernetes Secret (generated by Helm with `randAlphaNum`):

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: store-credentials
  namespace: store-{{ .Values.storeName }}
type: Opaque
stringData:
  db-password: {{ randAlphaNum 24 | quote }}
  wp-admin-password: {{ randAlphaNum 16 | quote }}
```

No shared secrets, no hardcoded values in source code.

---

## 6. Concurrency & Idempotency

### Concurrency Control

```python
# provisioning_lock.py
import asyncio

_provisioning_lock = asyncio.Lock()

async def provision_store(store_id: str, ...):
    async with _provisioning_lock:
        # only one provisioning at a time
        await _do_provision(store_id, ...)
```

For scale-out (multiple API replicas): replace `asyncio.Lock()` with a **PostgreSQL advisory lock**:

```sql
SELECT pg_try_advisory_lock(hashtext('provisioning'));
```

This prevents race conditions and double namespace creation across multiple API pods.

---

### Idempotency Table

| Operation               | Idempotency Strategy                        |
|-------------------------|---------------------------------------------|
| Create namespace        | `kubectl create ns` — ignore `AlreadyExists` (409) |
| Apply ResourceQuota     | `kubectl apply` — server-side apply         |
| Apply NetworkPolicy     | `kubectl apply` — server-side apply         |
| `helm install`          | Check if release exists → use `helm upgrade --install` |
| Delete namespace        | Ignore `NotFound` (404)                     |
| Delete PVCs             | List and delete explicitly; ignore 404      |
| DB status update        | Idempotent upsert on conflict               |

**Result:** Safe to retry at any step. Crash mid-provisioning → restart API → idempotent reconcile picks up cleanly.

---

### Store State Machine

```
PENDING → PROVISIONING → READY
                       ↘ FAILED
READY → DELETING → (deleted from DB)
```

State transitions only move forward. No backward transitions.

---

## 7. Storage Strategy

### Local (k3d)

```yaml
# values-local.yaml
storageClass: local-path   # k3d built-in
pvcSize: 2Gi
```

### Production (k3s VPS)

```yaml
# values-prod.yaml
storageClass: longhorn      # or your VPS block storage class
pvcSize: 10Gi
```

### PVC per Store

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: mysql-data
  namespace: store-{{ .Values.storeName }}
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: {{ .Values.storageClass }}
  resources:
    requests:
      storage: {{ .Values.pvcSize }}
```

PVC lifecycle is tied to the namespace. On deletion, PVCs are explicitly listed and deleted before namespace removal to prevent orphaned volumes regardless of reclaim policy.

---

## 8. Ingress & Routing

### Host-Based Routing

```yaml
# Ingress for each store
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: store-ingress
  namespace: store-{{ .Values.storeName }}
  annotations:
    nginx.ingress.kubernetes.io/proxy-body-size: "64m"
spec:
  ingressClassName: nginx
  rules:
    - host: {{ .Values.storeHost }}   # store-alpha.localdev OR store-alpha.yourdomain.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: wordpress
                port:
                  number: 80
```

### Local DNS Setup

Add to `/etc/hosts`:

```
127.0.0.1   store-alpha.localdev
127.0.0.1   store-beta.localdev
127.0.0.1   dashboard.localdev
```

Or use `dnsmasq` with `*.localdev → 127.0.0.1` for automatic wildcard resolution.

### Production DNS

```
store-<name>.yourdomain.com  →  A record  →  VPS IP
```

TLS via `cert-manager` + Let's Encrypt ClusterIssuer:

```yaml
# values-prod.yaml
tls:
  enabled: true
  issuer: letsencrypt-prod
```

---

## 9. Security Posture

### 9.1 Secret Handling

- No hardcoded secrets in source code or chart defaults
- All secrets generated at Helm install time (`randAlphaNum`)
- Secrets stored as Kubernetes `Secret` objects — never in environment variables of other pods directly
- In production: integrate with **External Secrets Operator** or **Vault** for secret rotation

### 9.2 RBAC — Least Privilege

The FastAPI backend runs as a **ServiceAccount** with a minimal ClusterRole:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: store-provisioner
rules:
  - apiGroups: [""]
    resources: ["namespaces"]
    verbs: ["get", "list", "create", "delete"]
  - apiGroups: [""]
    resources: ["resourcequotas", "limitranges"]
    verbs: ["get", "create", "update", "delete"]
  - apiGroups: ["networking.k8s.io"]
    resources: ["networkpolicies"]
    verbs: ["get", "create", "update", "delete"]
  - apiGroups: [""]
    resources: ["persistentvolumeclaims"]
    verbs: ["list", "delete"]
```

The provisioner **cannot** read Secrets from store namespaces — they are sealed at creation time.

### 9.3 Container Hardening

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 1000
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop:
      - ALL
```

Applied to: FastAPI backend, Dashboard (Nginx), WordPress.

### 9.4 What Is Exposed vs Internal

| Component         | Exposed                              | Internal Only                     |
|-------------------|--------------------------------------|-----------------------------------|
| Store storefront  | Yes — via Ingress (HTTP/HTTPS)       |                                   |
| Store admin       | Yes — /wp-admin (password protected) |                                   |
| Platform API      | Yes — /api (behind Ingress)          |                                   |
| Platform DB       | No                                   | ClusterIP only                    |
| Store DB (MySQL)  | No                                   | ClusterIP only, same namespace    |
| Kubernetes API    | No                                   | Not exposed publicly              |
| Helm binary       | No                                   | Runs inside backend pod           |

---

## 10. Abuse Prevention

### 10.1 Rate Limiting

API-level rate limiting via `slowapi` (FastAPI middleware):

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@app.post("/api/stores")
@limiter.limit("5/minute")
async def create_store(request: Request, ...):
    ...
```

Nginx Ingress additionally enforces:

```yaml
nginx.ingress.kubernetes.io/limit-rps: "10"
nginx.ingress.kubernetes.io/limit-connections: "20"
```

### 10.2 Per-User Store Quotas

```python
MAX_STORES_PER_USER = 5   # configurable via env

active_count = db.query(Store).filter_by(user_ip=user_ip, status!="DELETED").count()
if active_count >= MAX_STORES_PER_USER:
    raise HTTPException(429, "Store limit reached")
```

### 10.3 Blast Radius Controls

- **Max stores total:** Configurable via `MAX_TOTAL_STORES` env var
- **Provisioning timeout:** 10 minutes per store (Helm `--timeout 10m`)
- **ResourceQuota per namespace:** Caps CPU, memory, pods, PVC size
- **Max PVC size:** Enforced via LimitRange and ResourceQuota

### 10.4 Audit Trail

Every action is logged to an `events` table:

```sql
CREATE TABLE store_events (
  id          UUID PRIMARY KEY,
  store_id    UUID REFERENCES stores(id),
  action      VARCHAR(50),   -- CREATED, PROVISIONED, FAILED, DELETED
  actor_ip    INET,
  message     TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);
```

Surfaced in Dashboard as a per-store activity feed. Also available via `GET /api/stores/{id}/events`.

---

## 11. Horizontal Scaling Plan

### What Scales Horizontally

| Component         | Horizontal Scale Strategy                                      |
|-------------------|----------------------------------------------------------------|
| Dashboard (React) | Stateless — scale replicas freely, behind Ingress load balance |
| FastAPI Backend   | Stateless API — scale with `replicas: N`, replace asyncio.Lock with pg advisory lock |
| PostgreSQL        | Vertical first; add read replicas for GET endpoints; PgBouncer for pooling |
| Helm/Provisioning | Worker pool pattern (Celery + Redis) for high throughput       |
| Store Workloads   | HPA per store namespace (CPU/memory-based autoscaling)        |

### Provisioning Throughput at Scale

Current: `asyncio.Lock()` → 1 concurrent provisioning operation.

Next step (Celery queue):

```
API → enqueue job (Celery/Redis) → worker picks up → provisions store
         ↑                              ↓
    DB status = QUEUED           DB status = PROVISIONING → READY/FAILED
```

This decouples API latency from provisioning duration and allows N parallel provisioning workers.

### Stateful Constraints

- **PostgreSQL** is the single source of truth. It is not horizontally scalable by default — use **Citus** or **Aurora** for large scale.
- **PVCs** are node-local in local-path storage — must migrate to shared block storage (Longhorn, EBS, GCE PD) for multi-node scaling.

---

## 12. Failure Handling & Recovery

### 12.1 Provisioning Failure

```
helm install fails / timeout
        │
        ▼
Catch exception
        │
        ▼
Update DB: status = FAILED, error_message = "<helm output>"
        │
        ▼
Emit store event: PROVISIONING_FAILED
        │
        ▼
Namespace left in place (safe — quotas prevent resource leak)
        │
        ▼
User can retry: DELETE store → recreate
```

### 12.2 Mid-Provisioning Crash (Backend Restart)

On startup, the backend runs a **reconcile sweep**:

```python
# On startup
async def reconcile_stuck_stores():
    stuck = db.query(Store).filter(
        Store.status == "PROVISIONING",
        Store.updated_at < datetime.utcnow() - timedelta(minutes=15)
    ).all()
    for store in stuck:
        store.status = "FAILED"
        store.error = "Provisioning timed out (backend restart)"
        db.commit()
        emit_event(store.id, "RECONCILED_AS_FAILED")
```

Stores stuck in `PROVISIONING` for >15 minutes are marked `FAILED`. Namespaces are not deleted — idempotent retry is possible.

### 12.3 Deletion Failure

Deletion is best-effort with explicit PVC cleanup:

```python
try:
    helm_uninstall(store_name)
except HelmError:
    pass  # Release may already be gone

try:
    delete_pvcs(namespace)
except K8sError:
    pass

try:
    delete_namespace(namespace)
except K8sError:
    pass

# Always mark as deleted in DB
store.status = "DELETED"
db.commit()
```

---

## 13. Observability & Audit Trail

### 13.1 Structured Logging

Every request logged with:

```json
{
  "timestamp": "2025-01-01T12:00:00Z",
  "level": "INFO",
  "action": "CREATE_STORE",
  "store_id": "abc-123",
  "store_name": "alpha",
  "engine": "woocommerce",
  "actor_ip": "192.168.1.1",
  "duration_ms": 243,
  "status": "PROVISIONING"
}
```

### 13.2 Metrics Endpoint

`GET /metrics` (Prometheus format):

```
# HELP stores_total Total stores created
# TYPE stores_total counter
stores_total 42

# HELP stores_active Active (READY) stores
# TYPE stores_active gauge
stores_active 7

# HELP provisioning_duration_seconds Time to provision a store
# TYPE provisioning_duration_seconds histogram
provisioning_duration_seconds_bucket{le="30"} 12
provisioning_duration_seconds_bucket{le="120"} 38
```

### 13.3 Dashboard Activity Feed

Each store card shows:
- Last 5 events (CREATED → PROVISIONING → READY / FAILED)
- Provisioning duration
- Error message (if FAILED)

### 13.4 Future: Prometheus + Grafana

```yaml
# values-prod.yaml
observability:
  prometheus: true
  grafana: true
  alertmanager: true
```

---

## 14. Local vs Production (Helm Values Strategy)

| Feature              | Local (k3d)             | Production (k3s VPS)              |
|----------------------|-------------------------|-----------------------------------|
| Cluster type         | k3d                     | k3s                               |
| Storage class        | `local-path`            | `longhorn` / cloud block storage  |
| Replicas (API)       | 1                       | 2+                                |
| Replicas (Dashboard) | 1                       | 2+                                |
| TLS                  | None                    | cert-manager + Let's Encrypt      |
| DNS                  | `/etc/hosts` or dnsmasq | Real DNS A records                |
| Ingress host         | `*.localdev`            | `*.yourdomain.com`                |
| DB (platform)        | Ephemeral PVC           | Managed DB or persistent PVC      |
| Secret management    | Helm `randAlphaNum`     | External Secrets Operator / Vault |
| Provisioning lock    | `asyncio.Lock()`        | PostgreSQL advisory lock          |
| Image pull           | Local registry          | Docker Hub / ECR / GCR            |

### Deployment Commands

**Local:**
```bash
helm install platform ./charts/platform -f charts/platform/values-local.yaml
```

**Production:**
```bash
helm install platform ./charts/platform \
  -f charts/platform/values-prod.yaml \
  --set secrets.dbPassword=$DB_PASSWORD \
  --set domain=yourdomain.com
```

No code changes between environments — configuration only.

---

## 15. Upgrade & Rollback Story

### Upgrading a Store Chart

```bash
# Upgrade all READY stores to new WordPress version
for store in $(kubectl get ns -l managed-by=store-provisioner -o name); do
  helm upgrade ${store} ./charts/woocommerce \
    -n ${store} \
    --reuse-values \
    --set image.tag=6.5.0 \
    --atomic            # rolls back automatically on failure
    --timeout 5m
done
```

`--atomic` flag: if the upgrade fails, Helm automatically rolls back to the previous release. Zero manual intervention required.

### Rollback a Specific Store

```bash
helm rollback store-alpha 0 -n store-alpha   # 0 = previous revision
```

### Platform Upgrade (API + Dashboard)

```bash
helm upgrade platform ./charts/platform -f values-prod.yaml
```

Rolling update strategy (zero downtime):

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1
    maxUnavailable: 0
```

---

## 16. Tradeoffs & Decisions

| Decision                           | Why Chosen                                              | What Was Rejected                    |
|------------------------------------|---------------------------------------------------------|--------------------------------------|
| Namespace-per-store                | Strong isolation; Kubernetes-native; clean teardown     | Single shared namespace (no isolation) |
| Helm for provisioning              | Mandatory per spec; declarative; easy local→prod switch | Raw manifests (no templating), Kustomize |
| FastAPI (Python)                   | Async, strong typing, fast iteration, k8s client mature | Go (longer dev time for internship)  |
| PostgreSQL for platform state      | ACID transactions; advisory locks; mature ORM support   | SQLite (not scalable), Redis (no ACID) |
| ResourceQuota + LimitRange         | Defence-in-depth; prevents noisy neighbor               | Nothing (unsafe multi-tenancy)       |
| NetworkPolicy default-deny         | Prevents lateral movement between stores                | Open network (security risk)         |
| asyncio.Lock (local) → PG lock (prod) | Simple local dev; production-safe multi-replica    | Single replica forever (not scalable) |
| COD gateway for WooCommerce demo   | No external payment API keys needed; works offline      | Stripe (requires credentials)        |
| WP-CLI init Job                    | Programmatic WooCommerce config on first boot           | Manual setup (not reproducible)      |

---

## 17. Future Enhancements (Round 2 Ready)

This architecture is designed to support **Gen AI orchestration** in Round 2:

- `POST /api/stores` accepts natural language intent → LLM parses → structured store config
- Store templates selectable by AI (industry: fashion, electronics, food)
- AI-driven WooCommerce product seeding via WP-CLI
- LangChain / LlamaIndex agent calling the provisioning API as a tool
- Conversational store management: "Scale up store-alpha" → API call

Other planned enhancements:
- Celery + Redis async provisioning worker queue
- Per-user billing hooks (usage metering)
- Store autoscaling via HPA per namespace
- Self-service provisioning tokens (API keys for programmatic access)
- Domain linking UI (user CNAME → store Ingress)
- Multi-region provisioning (multiple Kubernetes clusters)

---

## Architecture Decisions Summary

This platform demonstrates:

- **Kubernetes orchestration mastery** — namespaces, RBAC, network policies, resource quotas
- **True multi-tenant isolation** — 5-layer isolation strategy
- **Production guardrails** — quotas, limits, rate limiting, blast-radius controls
- **Idempotent provisioning** — safe retries, crash recovery, clean reconciliation
- **Security-first design** — least-privilege RBAC, non-root containers, no hardcoded secrets
- **Infrastructure as Code** — Helm charts, values-local/prod, upgrade/rollback story
- **Real SaaS platform thinking** — audit trail, abuse prevention, observability, scaling plan

---

*Submitted by: Gourav Kumar Ojha — Urumi AI SDE Internship Round 1*
