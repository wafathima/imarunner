# Hosting I'm a Runner on a VPS

Everything runs on one server with Docker: the website, the background worker, PostgreSQL, Redis, automatic HTTPS (Caddy + Let's Encrypt) and daily backups of the database **and** uploaded photos. Photos are kept on the server's disk, so nothing disappears when you update the site.

## 1. What to buy

| | Minimum | Recommended |
|---|---|---|
| CPU / RAM | 2 vCPU, 2 GB (a swap file is added) | **2–4 vCPU, 4 GB** |
| Disk | 40 GB SSD | 80 GB SSD (photos grow over time) |
| OS | Ubuntu 22.04 or 24.04 LTS | Ubuntu 24.04 LTS |
| Region | — | **India (Mumbai / Bangalore)** for the fastest pages for Indian runners |

Any provider works (Hetzner, DigitalOcean, Vultr, Linode, AWS Lightsail, Hostinger, …). Also buy your domain (e.g. from your registrar of choice).

## 2. Point the domain at the server

In your domain's DNS settings, add two records using the server's public IP address:

| Type | Name | Value |
|---|---|---|
| A | `@` | your server IP |
| A | `www` | your server IP |

Wait until `ping yourdomain.in` shows the server IP (usually minutes, sometimes a few hours). HTTPS can't be issued before this works.

## 3. Prepare the server (once)

```bash
ssh root@YOUR_SERVER_IP
git clone <your repository URL> imarunner     # or upload and unzip the project zip into ~/imarunner
cd imarunner
sudo bash deploy/setup-server.sh
```
This installs Docker, turns on the firewall (only SSH, HTTP and HTTPS are open), automatic security updates, SSH brute-force protection and a swap file on small servers.

## 4. Create the settings file (once)

```bash
bash deploy/init-env.sh
```
It asks for your domain and admin email, then creates `.env` with strong random passwords and prints your **first admin login**. Save it in a password manager.

Then open `.env` (`nano .env`) and fill in whatever you have: Amazon/Flipkart affiliate IDs, SMTP for emails, Google sign-in, Anthropic key, Instagram. Everything left blank shows as "Not connected" in the admin, nothing breaks.

## 5. Go live

```bash
./deploy/deploy.sh
```
The first run builds the site (5–10 minutes), creates the database, adds the full catalogue (157 shoes, specs, brands, guides) and your admin account, then starts everything. Open `https://yourdomain.in` — the HTTPS certificate is issued on the first visit.

**Moving the data you already have instead** (reviews, photos, edits): make a backup on the old machine with `npm run backup`, copy the `.dump` file to the server's `backups/` folder, then run `./deploy/restore.sh backups/<file>.dump` after step 5.

## Get found on Google (do this on launch day)

1. **Google Search Console** → add your domain as a "URL prefix" property (`https://yourdomain.in`) → choose the **HTML tag** method → copy only the code inside `content="…"` into `GOOGLE_SITE_VERIFICATION=` in `.env` → `docker compose -f docker-compose.prod.yml up -d` → click **Verify**. Then open **Sitemaps** and submit `sitemap.xml`.
2. **Bing Webmaster Tools** → "Import from Google Search Console" (one click), or add the site and paste the meta-tag code into `BING_SITE_VERIFICATION=`. Bing also powers Yahoo, DuckDuckGo and ChatGPT search.
3. **IndexNow** is already set up by `init-env.sh` (`INDEXNOW_KEY`). Admin → SEO → **Submit all pages now** once after launch; afterwards every shoe you publish or edit is sent automatically.
4. **Google Business Profile / social profiles**: link your Instagram and other profiles to the site, and the site to them. Links from other real sites (running clubs, blogs, Reddit and Strava groups) are what move rankings most after the technical basics, which the site already covers.

The site already has: unique titles and descriptions on every page, canonical URLs, an XML sitemap with shoe photos, robots.txt, Product / Review / FAQ / Breadcrumb / Organization structured data, social preview images, fast mobile pages and HTTPS.

## Everyday tasks

| Task | Command (in `~/imarunner`) |
|---|---|
| Update the site after code changes | `./deploy/deploy.sh` (pulls, rebuilds, restarts with no data loss) |
| Is everything running? | `docker compose -f docker-compose.prod.yml ps` |
| Health check | `curl https://yourdomain.in/api/health` |
| Website logs | `docker compose -f docker-compose.prod.yml logs -f --tail 100 web` |
| Worker logs (price sync, emails) | `docker compose -f docker-compose.prod.yml logs -f --tail 100 worker` |
| Restart | `docker compose -f docker-compose.prod.yml restart web worker` |
| Create another admin | `docker compose -f docker-compose.prod.yml run --rm migrate npx tsx scripts/create-admin.ts` |
| Changed `.env`? | `docker compose -f docker-compose.prod.yml up -d` |

## Backups

- Every day at 02:30 IST the `backup` container saves the **database** and **all uploaded photos** into `~/imarunner/backups/`, with checksums. The newest 14 are kept (`BACKUP_KEEP` in `.env`).
- Make one right now: `docker compose -f docker-compose.prod.yml exec backup sh /backup-loop.sh once`
- **Copy backups off the server** — if the server dies, backups on it die too. The simplest option is your provider's weekly server snapshots (a few rupees a month). Better: also sync `backups/` to cloud storage with `rclone` (Google Drive, Backblaze B2, S3) from a daily cron job.
- Restore (replaces live data, asks you to type RESTORE):
  `./deploy/restore.sh backups/imarunner-db-<time>.dump backups/imarunner-uploads-<time>.tar.gz`

## Security notes

- Only ports 22, 80 and 443 are open. PostgreSQL and Redis have no public ports and use long random passwords.
- `.env` is readable only by its owner and is never copied into the Docker image or the zip. Never commit it.
- After your first login, change the admin password from the account settings, and turn on SSH key login (disable password login) for the server.
- Security headers (HSTS, CSP, frame protection) come from the app; Caddy adds HTTP/2/3 and compression.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Browser says the certificate is invalid | DNS isn't pointing at the server yet, or ports 80/443 are blocked by the provider's own firewall panel. Check, then `docker compose -f docker-compose.prod.yml restart caddy`. |
| `deploy.sh` says the site didn't become healthy | It prints the last logs. Usually a typo in `.env`. Fix it and run `./deploy/deploy.sh` again. |
| Build stops with "killed" | Not enough memory. `setup-server.sh` adds swap on small servers; or use a 4 GB server. |
| Docker says "429 Too Many Requests" while building | Docker Hub's download limit. Wait an hour, or log in with a free Docker account: `docker login`. |
