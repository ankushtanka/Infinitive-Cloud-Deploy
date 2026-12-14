# Proxmox Ubuntu VM, K3s, and self-hosted GitHub Actions runner

This setup runs a single-node K3s cluster and the GitHub Actions deployment runner on the same Ubuntu VM. GitHub-hosted Actions builds and publishes the container image; the self-hosted runner installs Envoy Gateway and deploys the Helm chart using the VM's local kubeconfig. The Kubernetes API does not need to be exposed publicly, and the workflow does not use a `KUBE_CONFIG` GitHub secret.

## 1. Create the Ubuntu VM

In Proxmox, create an Ubuntu Server 24.04 LTS VM with a stable IP address. Use at least 2 vCPUs, 4 GB RAM, and 40 GB disk; 4 vCPUs and 8 GB RAM gives more room for the app and Envoy Gateway. Make sure the VM can reach the internet for package, image, and runner downloads.

Allow inbound TCP `80` and `443` for website traffic. Allow SSH (`22`) only from your own trusted IP if possible. Do not expose Kubernetes API port `6443` to the internet. The self-hosted runner connects to K3s locally on the same VM.

## 2. Install K3s

SSH into the VM using a normal Ubuntu account (not `root`). Clone this repository, then run the installer from the project root:

```bash
git clone https://github.com/sumit-8125/Infinitive-Cloud-Deploy.git
cd Infinitive-Cloud-Deploy
sudo bash deploy/proxmox/install-k3s.sh
```

The installer disables K3s's bundled Traefik, installs K3s, and copies the local kubeconfig to the home directory of the account that ran `sudo`. Use this same Ubuntu account when configuring the GitHub runner.

Verify K3s is ready:

```bash
sudo k3s kubectl get nodes
kubectl get nodes
```

Both commands should show the VM node as `Ready`. The second command verifies that the deployment account can use its local kubeconfig.

## 3. Register the self-hosted GitHub runner

In the repository on GitHub, open **Settings → Actions → Runners → New self-hosted runner**, select **Linux** and **x64**, then follow GitHub's displayed download and configuration commands on the VM. Run them as the same non-root Ubuntu account used in step 2. GitHub generates a temporary registration token on that page; use it only in the VM's terminal and do not commit or send it to anyone.

Configure the runner with its default labels (`self-hosted`, `linux`, and `x64`), then install and start it as a service using the commands GitHub shows. Confirm it appears **Idle** under the repository's Runners page. Keep this runner limited to this trusted repository because deployment jobs can access the local Kubernetes cluster.

## 4. Set repository variables and optional registry secrets

Under **Settings → Secrets and variables → Actions**, add repository variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; these are required by the frontend. Add `SITE_HOST` when a domain points to the VM. Other settings such as `API_PROXY_URL`, `TLS_SECRET_NAME`, `RAZORPAY_KEY_ID`, `TAWK_CHAT_URL`, `TAWK_EMBED_ID`, `TAWK_WIDGET_ID`, `ADMIN_PATH`, and `MIDDLEWARE_URL` are optional.

If the GHCR image package is private, add secrets `GHCR_USERNAME` and `GHCR_PULL_TOKEN` (a GitHub token with `read:packages`) so K3s can pull the image. If the package is public, those secrets are not needed. `KUBE_CONFIG` is not needed for this self-hosted setup.

## 5. Deploy and check the site

Push a change to `main`, or start **Build and deploy** from the repository's **Actions** tab with **Run workflow**. The build job publishes the image, then the self-hosted job installs Envoy Gateway and deploys the app through Helm. The first run may take several minutes while Gateway components and application pods start.

Check the deployment from the VM:

```bash
kubectl -n infinitive get pods,svc,gateway,httproute
kubectl -n envoy-gateway-system get pods,svc
```

Point the domain's DNS A/AAAA record to the VM's public address and set `SITE_HOST` to that hostname. The chart supports a TLS secret if you provide an existing certificate secret with `TLS_SECRET_NAME`; certificate issuance is not configured automatically here.

## Scope

This repository deploys the frontend only. It does not contain or deploy an API backend or a Supabase server. Backend-dependent `/api/` features require a separate backend and a suitable `API_PROXY_URL`; Supabase-backed features require a reachable Supabase project. `.env` files are excluded from Docker builds and must stay out of Git.
