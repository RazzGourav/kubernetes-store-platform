# Kubernetes Store Provisioning Platform

> **Production-Grade Multi-Tenant Store Orchestration System**

[`Demo Video`](https://drive.google.com/file/d/1jugLu6OLq3odX_LdjqvOS_T1chXqXiry/view?usp=drivesdk)
---

## What This Is

A platform that lets users **provision fully-functional WooCommerce ecommerce stores on-demand**, running on Kubernetes — with each store isolated, quota-enforced, and deletable with complete cleanup.

Built to run locally on **k3d** and deployable to a **production VPS (k3s)** using the same Helm charts with zero code changes — only configuration differences.

---

## Demo

| Action | Result |
|--------|--------|
| Create store | Namespace + WordPress + MySQL + Ingress provisioned automatically |
| Status tracking | `PROVISIONING → READY / FAILED` shown live on dashboard |
| Place order | Add to cart → COD checkout → order in WooCommerce admin |
| Delete store | Namespace deleted, all resources cascade (PVCs explicitly cleaned) |
| Multiple stores | Each fully isolated — namespace, secrets, DB, network |

---

## Architecture at a Glance

```
React Dashboard (Vite + Tailwind + Nginx)
        │
        │ REST API
        ▼
FastAPI Backend (Provision Engine)
        │
        │ kubernetes-client (in-cluster)
        ▼
Kubernetes API (k3d local / k3s prod)
        │
 ┌──────┴──────┬──────────────┐
 ▼             ▼              ▼
store-alpha  store-beta   store-gamma
(Namespace)  (Namespace)  (Namespace)
WordPress    WordPress    WordPress
MySQL        MySQL        MySQL
PVC          PVC          PVC
Ingress      Ingress      Ingress
Secrets      Secrets      Secrets
Quota        Quota        Quota
NetPolicy    NetPolicy    NetPolicy
```

Full architecture + tradeoffs → [`SYSTEM_DESIGN.md`](./SYSTEM_DESIGN.md)

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Repository Structure](#repository-structure)
3. [Local Setup (k3d)](#local-setup-k3d)
4. [VPS / Production Setup (k3s)](#vps--production-setup-k3s)
5. [Creating a Store](#creating-a-store)
6. [Placing an Order (WooCommerce End-to-End)](#placing-an-order-woocommerce-end-to-end)
7. [Deleting a Store](#deleting-a-store)
8. [Multi-Tenant Isolation](#multi-tenant-isolation)
9. [Security Posture](#security-posture)
10. [Helm Values: Local vs Production](#helm-values-local-vs-production)
11. [Upgrade & Rollback](#upgrade--rollback)
12. [What's Implemented](#whats-implemented)
13. [Troubleshooting](#troubleshooting)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Dashboard | React 18, Vite, Tailwind CSS, Nginx |
| Backend | FastAPI, SQLAlchemy, Alembic, Python 3.11 |
| Database | PostgreSQL 15 |
| Orchestration | Kubernetes (k3d / k3s), Helm 3 |
| Store Engine | WordPress 6.5 + WooCommerce 8.x + MySQL 8 |
| Ingress | NGINX Ingress Controller |
| Container Runtime | Docker |

---

## Repository Structure

```
.
├── backend/                    # FastAPI provision engine
│   ├── main.py
│   ├── routers/
│   │   ├── stores.py           # CRUD + provisioning endpoints
│   │   └── metrics.py          # /metrics Prometheus endpoint
│   ├── services/
│   │   ├── provisioner.py      # Helm + k8s orchestration
│   │   ├── reconciler.py       # Startup crash recovery
│   │   └── audit.py            # Event logging
│   ├── models.py               # SQLAlchemy models
│   ├── schemas.py              # Pydantic request/response
│   ├── Dockerfile
│   └── requirements.txt
│
├── dashboard/                  # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── StoreCard.jsx
│   │   │   ├── CreateStoreModal.jsx
│   │   │   └── EventFeed.jsx
│   │   └── App.jsx
│   ├── Dockerfile
│   └── package.json
│
├── helm-charts/
│   ├── platform/               # Backend + Dashboard + PostgreSQL
│   │   ├── Chart.yaml
│   │   ├── values.yaml
│   │   ├── values-local.yaml
│   │   ├── values-prod.yaml
│   │   └── templates/
│   │       ├── backend-deployment.yaml
│   │       ├── dashboard-deployment.yaml
│   │       ├── postgres-statefulset.yaml
│   │       ├── ingress.yaml
│   │       ├── rbac.yaml
│   │       └── serviceaccount.yaml
│   │
│   └── woocommerce/            # Per-store WordPress + MySQL
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
│           ├── wordpress-deployment.yaml
│           ├── mysql-statefulset.yaml
│           ├── service.yaml
│           ├── ingress.yaml
│           ├── pvc.yaml
│           ├── secret.yaml
│           ├── resourcequota.yaml
│           ├── limitrange.yaml
│           ├── networkpolicy.yaml
│           └── wpcli-init-job.yaml
│
├── SYSTEM_DESIGN.md
└── README.md
```

---

## Local Setup (k3d)

### Prerequisites

Make sure these are installed before you begin:

```bash
# Check versions
docker --version        # 24+
kubectl version         # 1.28+
helm version            # 3.14+
k3d version             # 5.6+
node --version          # 18+ (for dashboard build)
```

Install k3d if needed:
```bash
curl -s https://raw.githubusercontent.com/k3d-io/k3d/main/install.sh | bash
```

---

### Step 1 — Create Local Cluster

```bash
k3d cluster create store-platform \
  --agents 2 \
  --port "80:80@loadbalancer" \
  --port "443:443@loadbalancer"
```

Verify:
```bash
kubectl cluster-info
kubectl get nodes
```

---

### Step 2 — Install NGINX Ingress Controller

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.10.0/deploy/static/provider/cloud/deploy.yaml

# Wait for it to be ready
kubectl wait --namespace ingress-nginx \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/component=controller \
  --timeout=120s
```

---

### Step 3 — Build & Import Backend

```bash
cd backend
docker build -t platform-backend:5.0 .
k3d image import platform-backend:5.0 -c store-platform
```

---

### Step 4 — Build & Import Dashboard

```bash
cd dashboard
npm install
npm run build
docker build -t platform-dashboard:3.0 .
k3d image import platform-dashboard:3.0 -c store-platform
```

---

### Step 5 — Deploy Platform via Helm

```bash
cd helm-charts/platform
helm install platform . -f values-local.yaml
```

Wait for all pods to be running:
```bash
kubectl get pods -n platform -w
```

Expected output:
```
NAME                                READY   STATUS    RESTARTS   AGE
platform-backend-xxxx               1/1     Running   0          30s
platform-dashboard-xxxx             1/1     Running   0          30s
platform-postgres-0                 1/1     Running   0          30s
```

---

### Step 6 — Configure Local DNS

Add to `/etc/hosts`:
```
127.0.0.1   dashboard.localdev
127.0.0.1   store-alpha.localdev
127.0.0.1   store-beta.localdev
127.0.0.1   store-gamma.localdev
```

> **Tip:** For wildcard DNS (no manual entries needed), use dnsmasq:
> ```bash
> echo "address=/.localdev/127.0.0.1" | sudo tee /etc/dnsmasq.d/localdev.conf
> sudo systemctl restart dnsmasq
> ```

---

### Step 7 — Open Dashboard

```
http://dashboard.localdev
```

---

## VPS / Production Setup (k3s)

### Step 1 — Provision VPS

Recommended: any Ubuntu 22.04 VPS (2 vCPU / 4 GB RAM minimum).

Point your domain's DNS:
```
A record:  *.yourdomain.com  →  <VPS_IP>
A record:  dashboard.yourdomain.com  →  <VPS_IP>
```

---

### Step 2 — Install k3s

```bash
curl -sfL https://get.k3s.io | sh -

# Export kubeconfig
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
kubectl get nodes
```

---

### Step 3 — Install Helm

```bash
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

---

### Step 4 — (Optional) Install cert-manager for TLS

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.14.0/cert-manager.yaml

kubectl wait --namespace cert-manager \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/instance=cert-manager \
  --timeout=120s
```

Create a ClusterIssuer:
```bash
cat <<EOF | kubectl apply -f -
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: you@yourdomain.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
      - http01:
          ingress:
            class: traefik
EOF
```

---

### Step 5 — Deploy Platform

```bash
cd helm-charts/platform

helm install platform . \
  -f values-prod.yaml \
  --set global.domain=yourdomain.com \
  --set backend.dbPassword=$(openssl rand -base64 24) \
  --set backend.secretKey=$(openssl rand -base64 32)
```

Verify:
```bash
kubectl get pods -n platform
kubectl get ingress -n platform
```

---

### Step 6 — Access Dashboard

```
https://dashboard.yourdomain.com
```

---

## Creating a Store

### Via Dashboard

1. Open `http://dashboard.localdev` (local) or `https://dashboard.yourdomain.com` (prod)
2. Click **Create New Store**
3. Enter a store name (e.g., `alpha`) and select engine (`WooCommerce`)
4. Watch status change: `PROVISIONING → READY`
5. Click the store URL to open the storefront

### Via API

```bash
curl -X POST http://dashboard.localdev/api/stores \
  -H "Content-Type: application/json" \
  -d '{"name": "alpha", "engine": "woocommerce"}'
```

Response:
```json
{
  "id": "abc-123",
  "name": "alpha",
  "engine": "woocommerce",
  "status": "PROVISIONING",
  "store_url": "http://alpha.localdev",
  "admin_url": "http://alpha.localdev/wp-admin",
  "created_at": "2025-01-01T12:00:00Z"
}
```

Poll status:
```bash
curl http://dashboard.localdev/api/stores/abc-123
```

### What Happens Behind the Scenes

```
1. DB entry created (status=PROVISIONING)
2. Provisioning lock acquired
3. Namespace created: store-alpha
4. ResourceQuota applied
5. LimitRange applied
6. NetworkPolicy applied (default-deny)
7. helm install store-alpha ./charts/woocommerce -n store-alpha
8. WP-CLI init Job runs:
   - Installs WordPress
   - Activates WooCommerce plugin
   - Enables COD payment gateway
   - Creates sample product
9. Deployment readiness check
10. DB updated (status=READY)
11. Dashboard shows store as READY
```

Provisioning typically completes in **2–5 minutes** on local k3d.

---

## Placing an Order (WooCommerce End-to-End)

This satisfies the **Definition of Done** from the task specification.

### Step 1 — Open the Storefront

```
http://alpha.localdev        (local)
https://alpha.yourdomain.com  (production)
```

### Step 2 — Browse and Add to Cart

- A sample product ("Test Product — ₹999") is pre-created by the WP-CLI init job
- Click **Add to Cart**

### Step 3 — Checkout

- Click **Proceed to Checkout**
- Fill in any name/address (test data is fine)
- Select **Cash on Delivery (COD)** as payment method
- Click **Place Order**

### Step 4 — Confirm Order

- Order confirmation screen appears with order number
- Verify in WooCommerce Admin:
  ```
  http://alpha.localdev/wp-admin
  Username: admin
  Password: (visible in store details on dashboard)
  ```
- Navigate to **WooCommerce → Orders** — your order appears ✅

---

## Deleting a Store

### Via Dashboard

1. Find the store on the dashboard
2. Click **Delete**
3. Confirm deletion

### Via API

```bash
curl -X DELETE http://dashboard.localdev/api/stores/abc-123
```

### What Gets Cleaned Up

```
helm uninstall store-alpha -n store-alpha
  → Deletes: Deployment, StatefulSet, Services, Ingress, ConfigMaps, Secrets

PVCs explicitly listed and deleted (prevents orphan volumes):
  → kubectl delete pvc --all -n store-alpha

kubectl delete namespace store-alpha
  → Cascades: all remaining resources

DB entry updated: status = DELETED
Audit event emitted: STORE_DELETED
```

Verify cleanup:
```bash
kubectl get ns | grep store-alpha   # should return nothing
kubectl get pvc -A | grep alpha     # should return nothing
```

---

## Multi-Tenant Isolation

Every store is isolated at **five independent layers**:

### 1. Namespace Isolation
```bash
kubectl get ns
# store-alpha, store-beta, store-gamma each fully separate
```
No pod can see another store's pods, services, or secrets.

### 2. ResourceQuota (per namespace)

| Resource | Limit |
|----------|-------|
| Pods | 5 max |
| CPU request | 500m |
| CPU limit | 2 cores |
| Memory request | 512Mi |
| Memory limit | 2Gi |
| PVCs | 2 max |
| Storage | 10Gi max |

### 3. LimitRange (per container default)

| Resource | Default Request | Default Limit | Max |
|----------|----------------|---------------|-----|
| CPU | 100m | 200m | 1 core |
| Memory | 128Mi | 256Mi | 1Gi |

Ensures containers without explicit limits still get caps applied.

### 4. NetworkPolicy (default-deny)

```
store-alpha pods ──X──▶ store-beta pods   (blocked)
NGINX Ingress ──────▶ store-alpha:80      (allowed)
store-alpha MySQL ◀── store-alpha WordPress (allowed, same ns)
```

### 5. Secrets (per store)

All credentials (DB password, WP admin password) are generated uniquely per store at install time using `randAlphaNum`. No shared secrets between stores.

---

## Security Posture

### RBAC — Least Privilege

The backend runs as a dedicated `ServiceAccount: store-provisioner` with a minimal `ClusterRole`:

```yaml
# Only what the provisioner needs — nothing more
rules:
  - apiGroups: [""]
    resources: ["namespaces"]
    verbs: ["get", "list", "create", "delete"]
  - apiGroups: [""]
    resources: ["resourcequotas", "limitranges", "persistentvolumeclaims"]
    verbs: ["get", "create", "update", "delete", "list"]
  - apiGroups: ["networking.k8s.io"]
    resources: ["networkpolicies"]
    verbs: ["get", "create", "update", "delete"]
```

The provisioner **cannot** read store secrets — they are sealed at creation.

### Container Hardening

All containers (backend, dashboard, WordPress) run with:
```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 1000
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop: [ALL]
```

### No Hardcoded Secrets

- All credentials generated at Helm install via `randAlphaNum`
- Platform DB password passed via `--set` flag or external secret manager
- No secrets in source code, Dockerfiles, or default chart values

### Exposure Matrix

| Component | Publicly Exposed | Method |
|-----------|-----------------|--------|
| Store storefront | ✅ Yes | Ingress (HTTP/HTTPS) |
| WP Admin | ✅ Yes (password-protected) | Ingress → `/wp-admin` |
| Platform Dashboard | ✅ Yes | Ingress |
| Platform API | ✅ Yes | Ingress → `/api` |
| Platform PostgreSQL | ❌ No | ClusterIP only |
| Store MySQL | ❌ No | ClusterIP, store namespace only |
| Kubernetes API | ❌ No | Internal cluster only |

---

## Helm Values: Local vs Production

| Setting | `values-local.yaml` | `values-prod.yaml` |
|---------|--------------------|--------------------|
| `global.domain` | `localdev` | `yourdomain.com` |
| `storageClass` | `local-path` | `longhorn` |
| `pvcSize` | `2Gi` | `10Gi` |
| `backend.replicas` | `1` | `2` |
| `dashboard.replicas` | `1` | `2` |
| `tls.enabled` | `false` | `true` |
| `tls.issuer` | — | `letsencrypt-prod` |
| `ingress.annotations` | none | rate-limit annotations |
| `image.pullPolicy` | `Never` (local import) | `Always` |

**Local:**
```bash
helm install platform . -f values-local.yaml
```

**Production:**
```bash
helm install platform . \
  -f values-prod.yaml \
  --set global.domain=yourdomain.com \
  --set backend.dbPassword=$(openssl rand -base64 24)
```

Same charts. Same templates. Zero code changes.

---

## Upgrade & Rollback

### Upgrade Platform

```bash
helm upgrade platform ./helm-charts/platform -f values-prod.yaml
```

Uses rolling update (`maxUnavailable: 0`) — zero downtime.

### Rollback Platform

```bash
helm history platform              # list revisions
helm rollback platform 2           # roll back to revision 2
```

### Upgrade a Store

```bash
helm upgrade store-alpha ./helm-charts/woocommerce \
  -n store-alpha \
  --reuse-values \
  --set image.tag=6.5.2 \
  --atomic \       # auto-rollback if upgrade fails
  --timeout 5m
```

`--atomic` guarantees the store is either fully upgraded or fully rolled back — no half-upgraded state.

### Rollback a Store

```bash
helm rollback store-alpha 0 -n store-alpha   # 0 = previous revision
```

---

## What's Implemented

### Round 1 Checklist

- [x] React dashboard (create / view / delete stores)
- [x] Real-time status display (`PROVISIONING → READY / FAILED`)
- [x] FastAPI backend with full store CRUD
- [x] WooCommerce full end-to-end (storefront + cart + COD checkout + order confirmation)
- [x] WP-CLI init job (programmatic WooCommerce setup, sample product, COD gateway)
- [x] Namespace-per-store isolation
- [x] ResourceQuota + LimitRange per namespace
- [x] NetworkPolicy default-deny per namespace
- [x] Dedicated Secrets per store (generated, not hardcoded)
- [x] Persistent storage (MySQL PVC)
- [x] Ingress routing (host-based)
- [x] Readiness + liveness probes
- [x] Clean teardown (PVCs explicitly deleted, no orphans)
- [x] Idempotent provisioning (safe retries, 409/404 handled)
- [x] Concurrency lock (single provisioning at a time)
- [x] Startup reconcile (marks stuck PROVISIONING as FAILED on restart)
- [x] RBAC least-privilege ServiceAccount
- [x] Non-root containers
- [x] No hardcoded secrets
- [x] Helm charts with `values-local.yaml` + `values-prod.yaml`
- [x] Local k3d setup
- [x] VPS k3s deployment story
- [x] Audit event trail per store
- [x] `/metrics` endpoint (Prometheus-compatible)
- [x] Abuse prevention (store quotas, resource caps)
- [x] `SYSTEM_DESIGN.md` with full architecture + tradeoffs

### Standout Features Implemented

- [x] Namespace-level ResourceQuota + LimitRange
- [x] NetworkPolicy deny-by-default with ingress-controller allow
- [x] Idempotency + crash recovery (reconcile on restart)
- [x] Audit log surfaced in dashboard
- [x] Prometheus metrics endpoint
- [x] RBAC with minimal ClusterRole
- [x] Upgrade + rollback story with `--atomic`
- [x] Per-user store cap enforcement

---

## Troubleshooting

**Pods not starting:**
```bash
kubectl describe pod <pod-name> -n platform
kubectl logs <pod-name> -n platform
```

**Store stuck in PROVISIONING:**
```bash
kubectl get pods -n store-alpha
helm status store-alpha -n store-alpha
```

**Ingress not routing:**
```bash
kubectl get ingress -A
kubectl describe ingress -n store-alpha
# Check /etc/hosts has correct entries
```

**PVCs not deleting:**
```bash
kubectl get pvc -n store-alpha
kubectl delete pvc --all -n store-alpha --force
```

**Reset everything:**
```bash
helm uninstall platform
k3d cluster delete store-platform
```

---



For architecture decisions, tradeoffs, failure handling, and scaling strategy → see [`SYSTEM_DESIGN.md`](./SYSTEM_DESIGN.md)


