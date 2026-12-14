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

For manual Helm installation into the existing cluster, copy `helm/infinitive-nexus/values-production.yaml.example` to `helm/infinitive-nexus/values-production.yaml` and set the image repository and tag, `SITE_HOST`, and the public Supabase/Razorpay settings. The example attaches an HTTPRoute to the shared Gateway without creating another Gateway. `apiProxyUrl` defaults to `http://127.0.0.1:3001`; this frontend-only chart does not start an API server. Set it to a self-hosted backend only after that backend is available.

For the existing K3s cluster, use the setup guide in `deploy/proxmox/README.md`. The workflow deploys app resources to the separate `infinitive` namespace. When `SITE_HOST` is set, it attaches an `HTTPRoute` to the existing Envoy Gateway `main-gateway`; without it, the app deploys without a public route. The workflow does not install or modify the shared Gateway.

Install or upgrade manually with:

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

The existing cluster already provides Envoy Gateway and public ports `80/443`. DNS for `SITE_HOST` must point to that Gateway, and its HTTPS certificate must cover the hostname.

## GitHub Actions pipeline

`.github/workflows/deploy.yml` builds and pushes a GHCR image on every push to `main`, then deploys that immutable commit image with Helm. The build runs on a GitHub-hosted runner. The deploy job runs on the self-hosted Ubuntu runner on the existing K3s server; this keeps the Kubernetes API private and avoids a `KUBE_CONFIG` secret. You can also start it from the repository's **Actions** tab using **Run workflow**. Set up the runner and local kubeconfig using [deploy/proxmox/README.md](deploy/proxmox/README.md) before expecting a push to deploy successfully.

Configure these repository settings before the first run:

| Type | Name | Purpose |
| --- | --- | --- |
| Variable | `SUPABASE_URL` | Supabase project URL used by the frontend. |
| Variable | `SUPABASE_PUBLISHABLE_KEY` | Browser publishable key for Supabase. |
| Variable | `SITE_HOST` | Optional until public access is ready; then use a unique hostname whose DNS points to the Gateway and whose TLS certificate is installed there. |
| Variable | `API_PROXY_URL` | Optional self-hosted API backend origin. Defaults to `http://127.0.0.1:3001`; no API server is included here. |
| Variable | `RAZORPAY_KEY_ID` | Optional browser-facing Razorpay key ID. |
| Variable | `TAWK_CHAT_URL`, `TAWK_EMBED_ID`, `TAWK_WIDGET_ID` | Optional Tawk settings. |
| Variable | `ADMIN_PATH` | Optional admin route path. |
| Variable | `MIDDLEWARE_URL` | Optional WHMCS middleware endpoint. |

The frontend will serve without an API backend, but routes under `/api/` and features that depend on those API calls will not work until you deploy a backend and set `API_PROXY_URL`. Supabase settings still point the frontend at a Supabase project; this repo does not run the Supabase server. The app chart creates only its namespaced Deployment, Service, and ConfigMap until `SITE_HOST` is set. With a hostname, it also creates HTTPRoutes attached to the existing `gateway/main-gateway`. That Gateway allows routes from all namespaces and already serves HTTP/HTTPS. Choose a hostname that does not overlap existing routes and make sure the certificate referenced by `main-gateway` covers it. After adding or changing `SITE_HOST`, manually run the workflow again. The self-hosted runner uses the local K3s kubeconfig installed for its Ubuntu account, so no `KUBE_CONFIG` secret or public Kubernetes API access is needed. If the GHCR package is private, set `GHCR_USERNAME` and `GHCR_PULL_TOKEN` secrets; the token needs `read:packages`. For a public GHCR package, those two secrets are unnecessary. Limit access to the self-hosted runner to trusted maintainers because deployment code can use the cluster credentials available to that runner.
