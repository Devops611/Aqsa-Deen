# AQSA DEEN (V1.1)

A modular, zero-dependency web application for the **AQSA DEEN** Islamic Companion & 96-module registry review.

## Project Structure

```text
AQSA_DEEN/
├── public/                     # Static web root (safe to serve directly)
│   ├── index.html              # Application entry point
│   └── assets/
│       ├── favicon.svg         # Brand emblem
│       ├── css/
│       │   └── styles.css      # Responsive & themeable stylesheet
│       └── js/
│           ├── app.js          # Application logic & interactive module previews
│           ├── icons.js        # SVG icon paths & service definitions
│           └── registry.js     # Full 96-module & 222-submodule registry data
├── scripts/
│   └── dev-server.mjs          # Hardened static HTTP server (no directory listing)
├── tests/
│   └── verify.mjs              # Automated registry, HTML, and HTTP endpoint tests
├── deploy/
│   └── nginx.conf              # Production Nginx config for VPS hosting
├── package.json
└── .gitignore
```

## Run Locally

Start the application on port `8080`:

```bash
npm start
```

Then open `http://localhost:8080/` in your browser. (You can override the port with `PORT=3000 npm start`.)

Run automated verification tests:

```bash
npm test
```

## Deploy to a VPS

### Option 1: Nginx (Recommended for static production hosting)

1. Clone the repository on your VPS (for example into `/var/www/aqsa-deen`).
2. Copy `deploy/nginx.conf` to `/etc/nginx/sites-available/aqsa-deen`, update `server_name` to your domain or VPS IP, and enable it in `/etc/nginx/sites-enabled/`.
3. Reload Nginx:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### Option 2: Node.js Process (`systemd` / `pm2`)

Run directly with Node 20+:

```bash
PORT=8080 HOST=0.0.0.0 node scripts/dev-server.mjs
```

Health check endpoint: `GET /health` returns `{"status":"ok","app":"aqsa-deen","version":"1.1.0"}`.
