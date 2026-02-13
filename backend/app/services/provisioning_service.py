from kubernetes.client.exceptions import ApiException
from kubernetes import client
from app.services.k8s_client import get_k8s_client
from sqlalchemy.orm import Session
from app.models.store import Store, StoreStatus
import threading
import subprocess

provision_lock = threading.Lock()

def ensure_namespace(store: Store):
    v1 = get_k8s_client()
    namespace = store.namespace

    try:
        v1.read_namespace(name=namespace)
    except ApiException as e:
        if e.status != 404:
            raise
        
        body = client.V1Namespace(
            metadata=client.V1ObjectMeta(
                name=namespace,
                labels={"store": store.name}
            )
        )
        v1.create_namespace(body=body)

    apply_guardrails(namespace)

def apply_guardrails(namespace: str):
    v1 = get_k8s_client()

    # ---------------- ResourceQuota ----------------
    quota = client.V1ResourceQuota(
        metadata=client.V1ObjectMeta(name="store-quota", namespace=namespace),
        spec=client.V1ResourceQuotaSpec(
            hard={
                "pods": "10",
                "requests.cpu": "1",
                "requests.memory": "1Gi",
                "limits.cpu": "2",
                "limits.memory": "2Gi",
                "persistentvolumeclaims": "4",
            }
        ),
    )
    try:
        v1.create_namespaced_resource_quota(namespace, quota)
    except ApiException as e:
        if e.status != 409: raise

    # ---------------- LimitRange ----------------
    limit_range = client.V1LimitRange(
        metadata=client.V1ObjectMeta(name="store-limits", namespace=namespace),
        spec=client.V1LimitRangeSpec(
            limits=[
                client.V1LimitRangeItem(
                    type="Container",
                    default={"cpu": "500m", "memory": "512Mi"},
                    default_request={"cpu": "100m", "memory": "256Mi"},
                    max={"cpu": "1", "memory": "1Gi"},
                )
            ]
        ),
    )
    try:
        v1.create_namespaced_limit_range(namespace, limit_range)
    except ApiException as e:
        if e.status != 409: raise

    # ---------------- NetworkPolicy ----------------
    networking_v1 = client.NetworkingV1Api()
    net_policy = client.V1NetworkPolicy(
        metadata=client.V1ObjectMeta(name="store-isolation", namespace=namespace),
        spec=client.V1NetworkPolicySpec(
            pod_selector=client.V1LabelSelector(match_labels={}),
            policy_types=["Ingress"],
            ingress=[
                client.V1NetworkPolicyIngressRule(
                    _from=[
                        client.V1NetworkPolicyPeer(
                            pod_selector=client.V1LabelSelector(match_labels={})
                        ),
                        client.V1NetworkPolicyPeer(
                            namespace_selector=client.V1LabelSelector(
                                match_labels={"kubernetes.io/metadata.name": "ingress-nginx"}
                            )
                        )
                    ]
                )
            ]
        )
    )
    try:
        networking_v1.create_namespaced_network_policy(namespace, net_policy)
    except ApiException as e:
        if e.status != 409: raise

def deploy_woocommerce(store: Store):
    """Executes the Helm chart to deploy WordPress and MySQL"""
    chart_path = "/app/helm-charts/woocommerce"
    
    cmd = [
        "helm", "upgrade", "--install",
        store.name,
        chart_path,
        "--namespace", store.namespace,
        "--set", f"store.domain={store.domain}"
    ]
    
    try:
        result = subprocess.run(cmd, check=True, capture_output=True, text=True)
        print(f"HELM DEPLOY SUCCESS: {result.stdout}", flush=True)
    except subprocess.CalledProcessError as e:
        print(f"HELM DEPLOY FAILED: {e.stderr}", flush=True)
        raise Exception(f"Helm deployment failed: {e.stderr}")

def mark_store_ready(store: Store, db: Session):
    store.status = StoreStatus.READY
    db.commit()
    db.refresh(store)

def delete_namespace(namespace: str):
    v1 = get_k8s_client()
    try:
        v1.delete_namespace(name=namespace)
    except ApiException as e:
        if e.status == 404:
            return
        raise