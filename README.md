# PHP Playground

A public site where students pick a number (1–50) and get their own PHP workspace:
a browser IDE (Monaco: syntax highlighting + PHP autocomplete), multiple files, live
preview tabs, and a private MySQL database pre-loaded with sample data.

Each environment starts with:

| File | Purpose |
|---|---|
| `database.php` | provides `database()`, a `mysqli` connection to the student's own DB |
| `index.php` | HTML5 boilerplate starter page |

Sample tables in every database: `customers`, `products`, `orders` (see `db/sample.sql`).

## Deploy with Portainer

Prerequisite: the external Docker network `proxy_network` must already exist
(`docker network create proxy_network`).

1. Portainer → **Stacks → Add stack → Repository**.
2. Repository URL: this repo; compose path: `docker-compose.yml`.
3. Add environment variables (see `.env.example`):
   - `MYSQL_ROOT_PASSWORD` – long random string
   - `SLOT_SECRET` – another long random string (derives per-slot DB passwords)
4. **Deploy the stack.** The first start builds four images and creates the 50 databases
   (about a minute).

The site is served on **port 5040** and nginx is attached to `proxy_network` (reachable there
as `php-playground-web:5040`). Use *Repository* deployment, not the web editor: the stack builds images from this repo.

Local run: `cp .env.example .env`, edit, then `docker compose up -d --build` → http://localhost:5040

## Architecture

```
browser ─► nginx :5040 ─┬─ /run/N/*.php ─► php-fpm   (per-slot open_basedir jail)
                        ├─ /run/N/*      ─► static files from the slot
                        └─ everything else ─► node app (IDE + file API)
                                                 │
                         php-fpm, node ──────────┴─► mysql (slot_N DB, student_N user)
```

Only nginx is on `proxy_network`. `php`, `app` and `mysql` sit on an `internal: true` network, so
student code has **no internet access**.

## Security model (the site is public and runs student code)

- Each slot is jailed to `/workspaces/N/` via `open_basedir` (set by nginx per request; PHP code can
  only tighten it).
- Dangerous functions disabled (`exec`, `system`, `proc_open`, `fsockopen`, `curl_exec`, …),
  `allow_url_fopen` off, uploads off, 5 s execution limit, 64 MB memory.
- php container: read-only root fs, all capabilities dropped (except SETUID/SETGID), 1 GB RAM,
  1 CPU by default (`PHP_CPUS`), 256 PIDs. nginx rate-limits requests per IP.
- Each slot's MySQL user can only access its own database (max 5 connections).
- The file API restricts names to a safe pattern and extension allow-list, refuses symlinks,
  caps file size (256 KB) and count (100).

Known limitations:
- **No login.** Anyone who picks number N can see and edit workspace N. Students are expected to
  choose unused numbers (the picker marks recently used ones).
- `open_basedir` + `disable_functions` is hardening, not a perfect sandbox. For hostile audiences,
  put the php service in gVisor/Kata or use one container per slot.
- Students can fill their database or workspace volume; monitor disk usage.
- Preview iframes are same-origin with the IDE, so a student's page could script the IDE tab
  it is embedded in.
- Students can reset their own files/database from the **Menu**.
