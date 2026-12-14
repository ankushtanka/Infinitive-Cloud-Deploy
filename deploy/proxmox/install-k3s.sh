#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script with sudo from the Ubuntu account that will run the GitHub runner." >&2
  exit 1
fi

API_HOST="${1:-}"
if [[ -n "$API_HOST" && ! "$API_HOST" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "Optional API host must be an IP address or DNS name, without a scheme or port." >&2
  exit 1
fi

RUNNER_USER="${SUDO_USER:-}"
if [[ -z "$RUNNER_USER" || "$RUNNER_USER" == "root" ]]; then
  echo "Run this script with sudo from the non-root account that will run the GitHub runner." >&2
  exit 1
fi

RUNNER_HOME="$(getent passwd "$RUNNER_USER" | cut -d: -f6)"
RUNNER_GROUP="$(id -gn "$RUNNER_USER")"
if [[ -z "$RUNNER_HOME" ]]; then
  echo "Could not find the home directory for $RUNNER_USER." >&2
  exit 1
fi

if [[ ! -r /etc/os-release ]] || ! . /etc/os-release || [[ "${ID:-}" != "ubuntu" ]]; then
  echo "This setup script is for an Ubuntu VM." >&2
  exit 1
fi

if systemctl list-unit-files k3s.service --no-legend 2>/dev/null | grep -q '^k3s\.service'; then
  echo "K3s already appears to be installed. This script will not overwrite its configuration." >&2
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  apt-get update
  apt-get install -y curl
fi

install -d -m 0755 /etc/rancher/k3s
cat > /etc/rancher/k3s/config.yaml <<EOF
write-kubeconfig-mode: "0600"
disable:
  - traefik
EOF
if [[ -n "$API_HOST" ]]; then
  cat >> /etc/rancher/k3s/config.yaml <<EOF
tls-san:
  - "${API_HOST}"
EOF
fi
chmod 0600 /etc/rancher/k3s/config.yaml

curl -sfL https://get.k3s.io | sh -
systemctl enable --now k3s

for attempt in $(seq 1 60); do
  if k3s kubectl get nodes >/dev/null 2>&1; then
    install -d -m 0700 -o "$RUNNER_USER" -g "$RUNNER_GROUP" "$RUNNER_HOME/.kube"
    install -m 0600 -o "$RUNNER_USER" -g "$RUNNER_GROUP" \
      /etc/rancher/k3s/k3s.yaml "$RUNNER_HOME/.kube/config"
    echo "K3s is ready. Verify with: sudo k3s kubectl get nodes"
    echo "Local kubeconfig copied to $RUNNER_HOME/.kube/config for $RUNNER_USER."
    echo "Traefik is disabled; Envoy Gateway will be installed by the GitHub Actions Helm workflow."
    exit 0
  fi
  sleep 5
done

echo "K3s did not become ready in 5 minutes. Check: sudo journalctl -u k3s -n 100" >&2
exit 1
