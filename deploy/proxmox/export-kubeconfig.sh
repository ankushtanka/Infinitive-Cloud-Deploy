#!/usr/bin/env bash
set -euo pipefail

API_HOST="${1:-}"
if [[ -z "$API_HOST" || ! "$API_HOST" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "Usage: sudo bash deploy/proxmox/export-kubeconfig.sh <api-host>" >&2
  exit 1
fi

KUBECONFIG_PATH="/etc/rancher/k3s/k3s.yaml"
if [[ ! -r "$KUBECONFIG_PATH" ]]; then
  echo "Cannot read $KUBECONFIG_PATH. Run this script with sudo on the K3s VM." >&2
  exit 1
fi

if ! grep -q 'server: https://127.0.0.1:6443' "$KUBECONFIG_PATH"; then
  echo "Expected the default local K3s API address in $KUBECONFIG_PATH; no output was written." >&2
  exit 1
fi

# This prints cluster-admin credentials. Copy the output directly into the
# GitHub Actions KUBE_CONFIG secret; do not commit or share it.
sed "s#server: https://127.0.0.1:6443#server: https://${API_HOST}:6443#" "$KUBECONFIG_PATH"
