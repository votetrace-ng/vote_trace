#!/usr/bin/env bash
# VoteTrace Nigeria - 1-Command OVH VPS systemd Installer for Watchtower (51.38.32.8)
# Run on OVH VPS as ubuntu:
#   bash install-watchtower-ovh.sh
set -euo pipefail

INSTALL_DIR="$HOME/watchtower"
mkdir -p "$INSTALL_DIR"
cp -f "$(dirname "$0")/watchtower.py" "$INSTALL_DIR/watchtower.py"
chmod +x "$INSTALL_DIR/watchtower.py"

if [ ! -f "$INSTALL_DIR/.env" ]; then
  cat <<'EOF' > "$INSTALL_DIR/.env"
SUPABASE_URL=https://api.votetrace.ng
SUPABASE_SERVICE_ROLE_KEY=PASTE_SERVICE_ROLE_KEY_HERE
BREVO_API_KEY=PASTE_BREVO_API_KEY_HERE
WATCHTOWER_ALERT_EMAIL=agboola@votetrace.ng
NYM_SOCKS5_ADDR=127.0.0.1:1080
FB_PAGE_ID=
FB_PAGE_ACCESS_TOKEN=
EOF
  chmod 600 "$INSTALL_DIR/.env"
  echo "Created $INSTALL_DIR/.env - populate SUPABASE_SERVICE_ROLE_KEY and BREVO_API_KEY, then re-run or start service."
fi

sudo tee /etc/systemd/system/votetrace-watchtower.service >/dev/null <<EOF
[Unit]
Description=VoteTrace Nigeria 24/7 Passive INEC/IReV & Server Watchtower
After=network-online.target votetrace-nym-socks5.service
Wants=network-online.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$INSTALL_DIR
EnvironmentFile=$INSTALL_DIR/.env
ExecStart=/usr/bin/python3 $INSTALL_DIR/watchtower.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable votetrace-watchtower.service
sudo systemctl restart votetrace-watchtower.service
sudo systemctl status votetrace-watchtower.service --no-pager -n 12
