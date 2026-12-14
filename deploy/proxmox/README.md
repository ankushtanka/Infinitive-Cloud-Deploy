# Deploying to the existing K3s server

This setup reuses the existing single-node K3s cluster and Envoy Gateway on `ozabay-server`. The app resources go into the separate `infinitive` namespace. The existing `gateway/main-gateway` accepts routes from all namespaces, so the workflow attaches the app's HTTPRoutes to it without installing another Gateway controller or changing Ozabay's routes.

Do **not** run `install-k3s.sh` on this server; K3s is already installed. The script is only for a fresh, dedicated Ubuntu VM.

## 1. Give the deployment account a local kubeconfig

Run these commands on `ozabay-server` while logged in as the normal Ubuntu account that will run the GitHub Actions runner (currently `ozabay-user`):

```bash
mkdir -p "$HOME/.kube"
sudo install -m 0600 -o "$(id -u)" -g "$(id -g)" \
  /etc/rancher/k3s/k3s.yaml "$HOME/.kube/config"
KUBECONFIG="$HOME/.kube/config" kubectl get nodes
```

The last command should show `ozabay-server` as `Ready`. This gives the runner account cluster-admin access; keep the runner restricted to trusted maintainers and this repository. Do not print or commit the kubeconfig.

## 2. Register the self-hosted runner

In the GitHub repository, open **Settings → Actions → Runners → New self-hosted runner**, select **Linux** and **x64**, then follow the displayed download and configuration commands on `ozabay-server`. Run them as the same non-root account used in step 1. Use GitHub's temporary registration token only in that terminal. Install and start the runner as a service using the commands GitHub shows, then confirm it appears **Idle** in the Runners page.

The workflow uses the runner's `$HOME/.kube/config`; it does not need a `KUBE_CONFIG` secret or public access to port `6443`.

## 3. Add the public hostname later

The app can deploy before DNS is ready; without `SITE_HOST`, it will have no public Gateway route yet. When ready, add repository variable `SITE_HOST` with a dedicated hostname for this app, such as `app.your-domain.com`. It must not overlap Ozabay's existing hosts. Point its DNS A record to the existing Gateway public IP, `103.190.54.119`.

The existing Gateway's HTTPS listener uses TLS Secret `ozabay-tls` in namespace `gateway`. Its certificate must cover `SITE_HOST`. If it does not, a certificate for the new hostname must be installed and added to the existing Gateway before HTTPS will work. The app workflow only creates namespaced app resources and HTTPRoutes; it does not modify that shared TLS configuration.

## 4. Configure app settings and deploy

Required repository variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Optional variables are `SITE_HOST`, `API_PROXY_URL`, `RAZORPAY_KEY_ID`, `TAWK_CHAT_URL`, `TAWK_EMBED_ID`, `TAWK_WIDGET_ID`, `ADMIN_PATH`, and `MIDDLEWARE_URL`. Set `API_PROXY_URL` only when a backend is available; this repository deploys the frontend only.

If the GHCR image package is private, add secrets `GHCR_USERNAME` and `GHCR_PULL_TOKEN` (a GitHub token with `read:packages`) so Kubernetes can pull the image. Public GHCR images need neither. Do not add `.env` or `KUBE_CONFIG` to GitHub.

Push to `main` or use **Actions → Build and deploy → Run workflow**. The hosted job builds and publishes the image; the self-hosted job deploys it into namespace `infinitive`. If `SITE_HOST` is set, it also attaches its route to `gateway/main-gateway`. After adding `SITE_HOST` and configuring DNS/TLS, manually run the workflow again to enable the public route.

Check from the server:

```bash
KUBECONFIG="$HOME/.kube/config" kubectl -n infinitive get pods,svc,httproutes
KUBECONFIG="$HOME/.kube/config" kubectl -n gateway get gateway main-gateway
```

## Scope

Namespaces separate Kubernetes objects, but share the server's CPU, memory, cluster networking, and Envoy Gateway. The repository deploys only the frontend; it does not include an API backend or Supabase server. `.env` files are excluded from Docker builds and must stay out of Git.
