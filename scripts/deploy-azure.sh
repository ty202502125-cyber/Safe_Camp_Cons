#!/usr/bin/env bash
# One-shot deploy for Campus Connect on an Ubuntu VM (Azure or any VPS).
# Usage: sudo bash scripts/deploy-azure.sh
# Re-runnable: keeps the existing clone, .env and database.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/ty202502125-cyber/Safe_Camp_Cons.git}"
APP_DIR="${APP_DIR:-/opt/Safe_Camp_Con}"
DB_NAME="${DB_NAME:-Campus_connect_db}"
APP_USER="${SUDO_USER:-$USER}"
DB_PASSWORD="${DB_PASSWORD:-}"

if [[ $EUID -ne 0 ]]; then
  echo "Run with sudo: sudo bash $0"
  exit 1
fi
if [[ -z "$DB_PASSWORD" ]]; then
  read -rsp "Password for the postgres DB user: " DB_PASSWORD
  echo
fi

echo "==> Installing packages (Node 20, git, nginx, postgresql)"
apt-get update
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs git nginx postgresql

echo "==> Ensuring database '$DB_NAME'"
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1; then
  sudo -u postgres psql -c "CREATE DATABASE \"$DB_NAME\";"
fi
sudo -u postgres psql -c "ALTER USER postgres PASSWORD '$DB_PASSWORD';"

echo "==> Fetching code into $APP_DIR"
if [[ -d "$APP_DIR/.git" ]]; then
  git -C "$APP_DIR" pull --ff-only || echo "(pull skipped - local changes)"
else
  mkdir -p "$APP_DIR"
  git clone "$REPO_URL" "$APP_DIR"
fi
chown -R "$APP_USER":"$APP_USER" "$APP_DIR" || true

echo "==> Backend"
cd "$APP_DIR/BACKEND"
[[ -f .env ]] || cp .env.production.example .env
npm install
npm i -g pm2
if pm2 describe campus-api >/dev/null 2>&1; then
  pm2 restart campus-api --update-env
else
  pm2 start src/server.js --name campus-api
fi
pm2 save
pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null 2>&1 || true

echo "==> Frontend"
cd "$APP_DIR/FRONTEND"
npm install
npm run build
rm -rf /var/www/html/*
cp -r dist/* /var/www/html/

echo "==> Nginx reverse proxy"
cat > /etc/nginx/sites-available/default <<'NGINX'
server {
  listen 80 default_server;
  server_name _;
  root /var/www/html;
  index index.html;

  location /api/ {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
  location / {
    try_files $uri /index.html;
  }
}
NGINX
nginx -t
systemctl reload nginx

cat <<INFO

==> Deploy finished.

Next steps:
1) Edit $APP_DIR/BACKEND/.env
   - DB_PASSWORD=$DB_PASSWORD  (DB_USER=postgres, DB_HOST=localhost)
   - JWT_SECRET (openssl rand -hex 32), SUPER_ADMIN_EMAIL/PASSWORD, SMTP values
   - HOST=127.0.0.1, TRUST_PROXY=1, NODE_ENV=production
2) Reload the API:  pm2 restart campus-api --update-env
3) Restore your data:  pg_restore --no-owner --no-acl -d $DB_NAME /home/$APP_USER/backup.dump
4) Open http://<PUBLIC_IP> - the app and API are served by nginx.
5) HTTPS later:  sudo apt install -y certbot python3-certbot-nginx && sudo certbot --nginx
INFO
