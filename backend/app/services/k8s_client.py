from kubernetes import client, config
import os


def get_k8s_client():
    """
    Loads Kubernetes config depending on environment.
    - In-cluster → ServiceAccount
    - Local dev → kubeconfig
    """
    try:
        config.load_incluster_config()
    except config.ConfigException:
        config.load_kube_config()

    return client.CoreV1Api()
