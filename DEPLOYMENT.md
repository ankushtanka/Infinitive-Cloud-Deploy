# Docker and Kubernetes deployment

This repository builds a static React frontend and serves it with unprivileged Nginx. The Helm chart is in `helm/infinitive-nexus`. It deploys only the frontend. The API backend source and a Supabase server are not included in this repository.

## Build and publish the image

From the project root, use a Docker host and replace the example registry and tag with values reachable by your Kubernetes nodes:

```bash
docker build -t registry.example.com/infinitive-nexus:1.0.0 .
docker push registry.example.com/infinitive-nexus:1.0.0
```

For a local preview, run `docker compose up --build` and open `http://localhost:8080`.

## Configure and install the Helm chart

Copy `helm/infinitive-nexus/values-production.yaml.example` to `helm/infinitive-nexus/values-production.yaml`. Set the image repository and tag, your Gateway hostname/TLS settings, and the public Supabase and Razorpay values the frontend requires. `apiProxyUrl` defaults to `http://127.0.0.1:3001`; this frontend-only chart does not start an API server. Set it to a self-hosted backend only after that backend is available.

For the Ubuntu VM, use the included K3s setup guide in `deploy/proxmox/README.md`. The GitHub Actions workflow installs Envoy Gateway with Helm and uses Gateway API `Gateway` and `HTTPRoute` resources. K3s's bundled Traefik is disabled. DNS for the host must point to the VM's public IP, and the Proxmox VPS firewall must allow web traffic.

Install or upgrade with:

```bash
helm upgrade --install infinitive-nexus ./helm/infinitive-nexus \
  --namespace infinitive --create-namespace \
  --values ./helm/infinitive-nexus/values-production.yaml
```

For an initial smoke check without a public Gateway hostname, run:

```bash
kubectl -n infinitive port-forward svc/infinitive-nexus-infinitive-nexus 8080:80
```

Then visit `http://localhost:8080`. Check the rollout with:

```bash
kubectl -n infinitive rollout status deployment/infinitive-nexus-infinitive-nexus
```

If your registry is private, create an image pull secret in the `infinitive` namespace and configure it for the deployment, or use a registry accessible to the Kubernetes nodes.

## Frontend configuration and secrets

The chart injects frontend settings when pods start, so public frontend settings can be changed without rebuilding the image. Anything under `appConfig` is visible to website visitors. Supabase publishable keys and Razorpay key IDs are intended for browser use, but must not contain private credentials. Do not use `VITE_RAZORPAY_KEY_SECRET`: Vite exposes `VITE_` variables to client code. Keep backend credentials on the backend service. `.dockerignore` excludes local `.env` files from image builds.

Proxmox provides the virtual machine host; Envoy Gateway, DNS, firewall access, and TLS certificate management still need to be configured for the VPS.

## GitHub Actions pipeline

`.github/workflows/deploy.yml` builds and pushes a GHCR image on every push to `main`, then deploys that immutable commit image with Helm. The build runs on a GitHub-hosted runner. The deploy job runs on the self-hosted Ubuntu runner installed beside K3s; this keeps the Kubernetes API private and avoids a `KUBE_CONFIG` secret. You can also start it from the repository's **Actions** tab using **Run workflow**. Set up the VM and runner using [deploy/proxmox/README.md](deploy/proxmox/README.md) before expecting a push to deploy successfully.

Configure these repository settings before the first run:

| Type | Name | Purpose |
| --- | --- | --- |
| Variable | `SUPABASE_URL` | Supabase project URL used by the frontend. |
| Variable | `SUPABASE_PUBLISHABLE_KEY` | Browser publishable key for Supabase. |
| Variable | `SITE_HOST` | Optional public DNS hostname. Leave empty to use the Gateway without a hostname match. |
| Variable | `TLS_SECRET_NAME` | Optional TLS secret already present in the namespace. |
| Variable | `API_PROXY_URL` | Optional self-hosted API backend origin. Defaults to `http://127.0.0.1:3001`; no API server is included here. |
| Variable | `RAZORPAY_KEY_ID` | Optional browser-facing Razorpay key ID. |
| Variable | `TAWK_CHAT_URL`, `TAWK_EMBED_ID`, `TAWK_WIDGET_ID` | Optional Tawk settings. |
| Variable | `ADMIN_PATH` | Optional admin route path. |
| Variable | `MIDDLEWARE_URL` | Optional WHMCS middleware endpoint. |

The frontend will serve without an API backend, but routes under `/api/` and features that depend on those API calls will not work until you deploy a backend and set `API_PROXY_URL`. Supabase settings still point the frontend at a Supabase project; this repo does not run the Supabase server. Envoy Gateway is installed by the workflow with the pinned official Helm chart; the app chart creates a Gateway API `Gateway` and `HTTPRoute`. The self-hosted runner uses the local K3s kubeconfig installed for its Ubuntu account, so no `KUBE_CONFIG` secret or public Kubernetes API access is needed. If the GHCR package is private, set `GHCR_USERNAME` and `GHCR_PULL_TOKEN` secrets; the token needs `read:packages`. For a public GHCR package, those two secrets are unnecessary. Limit access to the self-hosted runner to trusted maintainers because deployment code can use the cluster credentials available to that runner.
