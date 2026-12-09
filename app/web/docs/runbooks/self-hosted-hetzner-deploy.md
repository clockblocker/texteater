# Self-hosted Hetzner deployment (Docker Compose + Caddy)

Repeatable procedure to deploy Textfresser's self-hosted Convex backend (with
automatic HTTPS via Caddy and Google OAuth via Better Auth) on a Hetzner Cloud
VPS, paired with a static frontend on Cloudflare Pages or Vercel.

## Prerequisites

- A Hetzner Cloud Ubuntu 24.04 VPS (Falkenstein or Nuremberg, e.g. CX22/CX32)
  with Docker Engine and the Docker Compose plugin installed.
- A domain managed in Vercel DNS (or another DNS provider).
- A Google Cloud OAuth 2.0 Web Client (for Better Auth Google sign-in).
- `OPENAI_API_KEY` and `TYPESAFE_API_KEY`.

## 1. Configure Hetzner firewall and Vercel DNS

1. In Hetzner Cloud Firewall, allow inbound TCP ports `22` (SSH), `80` (HTTP),
   and `443` (HTTPS), plus UDP `443` (HTTP/3). Leave `3210` and `3211` closed.
2. In Vercel Dashboard → Domains → `<yourdomain>` → DNS Records, add two `A`
   records pointing to the VPS IPv4 address:
   - `api` → `<hetzner-ipv4>` (Convex Cloud/WebSocket API)
   - `auth` → `<hetzner-ipv4>` (Convex HTTP actions + Better Auth endpoints)

Verify DNS propagation before starting Caddy:

```sh
dig +short api.<yourdomain> auth.<yourdomain>
```

Both records must resolve to `<hetzner-ipv4>`.

## 2. Boot Convex + Caddy on the VPS

Copy `infra/self-hosted-convex/` to `/opt/textfresser/infra/self-hosted-convex/`
on the VPS, then configure `.env`:

```sh
cd /opt/textfresser/infra/self-hosted-convex
cp .env.example .env
chmod 600 .env
openssl rand -hex 32   # paste into INSTANCE_SECRET in .env
```

Edit `.env` with `CONVEX_API_DOMAIN=api.<yourdomain>`,
`CONVEX_SITE_DOMAIN=auth.<yourdomain>`, and `INSTANCE_SECRET`, then start:

```sh
docker compose up -d
```

Verify TLS and health:

```sh
curl -fsS https://api.<yourdomain>/version
```

Caddy fetches and auto-renews Let's Encrypt certificates automatically.

## 3. Generate the Convex admin key

Run once on the VPS:

```sh
docker compose exec convex-backend ./generate_admin_key.sh
```

Store the printed admin key securely (never commit it).

## 4. Configure Google OAuth

In Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs:

- **Authorized JavaScript origins:**
  - `https://<frontend-domain>` (e.g. `https://app.<yourdomain>`)
- **Authorized redirect URIs:**
  - `https://auth.<yourdomain>/api/auth/callback/google`

## 5. Push Convex environment variables and deploy backend

From `app/web` on your workstation (or CI):

```sh
export CONVEX_SELF_HOSTED_URL="https://api.<yourdomain>"
export CONVEX_SELF_HOSTED_ADMIN_KEY="<admin-key>"

npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set SITE_URL "https://<frontend-domain>"
npx convex env set GOOGLE_CLIENT_ID "<google-client-id>"
npx convex env set GOOGLE_CLIENT_SECRET "<google-client-secret>"
npx convex env set OPENAI_API_KEY "<openai-key>"
npx convex env set TYPESAFE_API_KEY "<typesafe-key>"
npx convex env set CLICK_CALL_DEADLINE_MS "15000"
npx convex env set TF_KNOWLEDGE_PRODUCTION "1"
```

Leave `TF_ADMIN`, `TF_INSPECTION`, and `TF_ALLOW_ANONYMOUS` **unset** on
production so authentication is strictly enforced and global wipes stay closed.

Deploy functions and seed shared reference data:

```sh
npx convex deploy
npx convex run authoredCatalogSync:syncAuthoredCatalog
npx convex run starterShelf:seedStarterShelf
```

## 6. Deploy the static frontend

Deploy `app/web` (`bun run build:package`, output `app/web/dist`) to Cloudflare
Pages or Vercel with:

- `VITE_CONVEX_URL=https://api.<yourdomain>`
- `VITE_CONVEX_SITE_URL=https://auth.<yourdomain>`

## 7. Enable daily backups

On the VPS, install a daily cron entry (optionally set `RCLONE_TARGET` in
`.env` to sync backups off-site to Cloudflare R2 or a Hetzner Storage Box):

```cron
15 3 * * * /opt/textfresser/infra/self-hosted-convex/backup.sh >> /var/log/textfresser-backup.log 2>&1
```

## Completion checks

- `curl -fsS https://api.<yourdomain>/version` returns HTTP 200 over HTTPS.
- Opening `https://<frontend-domain>` shows the Google sign-in gate and rejects
  unauthenticated Convex requests.
- Signing in with Google completes the callback, loads the Starter Shelf, and
  persists a private paste/book visible only to that account while sharing
  resolved dictionary words across accounts.
- Running `/opt/textfresser/infra/self-hosted-convex/backup.sh` creates a
  non-empty `convex.sqlite3.gz` snapshot in `/var/backups/textfresser-convex/`.
