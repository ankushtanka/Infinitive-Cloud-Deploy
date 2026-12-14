# Proxmox Ubuntu VM and K3s

This guide prepares one Ubuntu VM in Proxmox for the frontend Helm chart. K3s installs a single-node Kubernetes cluster. Its bundled Traefik controller is disabled because the GitHub Actions Helm workflow installs Envoy Gateway and Gateway API. K3s writes its admin kubeconfig to `/etc/rancher/k3s/k3s.yaml` and includes `kubectl`.

## 1. Create the VM

Create an Ubuntu Server VM in Proxmox and give it a stable network address. Connect to the VM over SSH. Allow inbound TCP ports `80` and `443` for website traffic. The Kubernetes API uses TCP `6443`; GitHub Actions must be able to reach it for the current hosted-runner workflow. Do not expose that API without restricting access appropriately. If you keep it private, the workflow will need a self-hosted GitHub runner on a network that can reach the VM.

## 2. Install K3s

From the project root on your own computer, copy `deploy/proxmox/install-k3s.sh` to the VM, or clone this repository on the VM. Use the IP address or DNS name that the GitHub runner will connect to as `<api-host>`:

```bash
sudo bash deploy/proxmox/install-k3s.sh <api-host>
```

The script is for a fresh Ubuntu VM. It adds that API host to the K3s TLS certificate and disables bundled Traefik so it does not compete with Envoy for ports 80/443. Check that the node is ready:

```bash
sudo k3s kubectl get nodes
```

## 3. Add the kubeconfig to GitHub

On the VM, print a kubeconfig with the runner-reachable host substituted:

```bash
sudo bash deploy/proxmox/export-kubeconfig.sh <api-host>
```

Copy the full output into the GitHub Actions secret named `KUBE_CONFIG`. The output contains cluster-admin credentials. Keep it private and never commit it. The GitHub-hosted runner must be able to connect to `<api-host>:6443`; otherwise use a self-hosted runner inside the reachable network.

After adding the secret, rerun **Build and deploy** from the repository's Actions tab. The workflow installs Envoy Gateway through Helm, creates the `eg` GatewayClass, then installs the frontend chart with a Gateway and HTTPRoute. Set `SITE_HOST` if you have a domain pointed at the VM. A TLS secret must already exist in the `infinitive` namespace if you set `TLS_SECRET_NAME`.

## Scope

This VM setup deploys Kubernetes and the frontend chart only. This repository has no API backend or Supabase server. Backend-dependent `/api/` features need a backend deployed separately; Supabase-backed features need a reachable Supabase project.
