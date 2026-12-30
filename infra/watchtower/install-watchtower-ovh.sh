#!/usr/bin/env bash
# VoteTrace Nigeria - 1-Command Linux systemd Installer for Watchtower
# Usage on VPS:
#   bash install-watchtower-ovh.sh
set -euo pipefail

INSTALL_DIR="$HOME/watchtower"
mkdir -p "$INSTALL_DIR"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_PY="$SCRIPT_DIR/watchtower.py"
DST_PY="$INSTALL_DIR/watchtower.py"

if [ ! -f "$SRC_PY" ]; then
  echo "ERROR: watchtower.py not found in $SCRIPT_DIR" >&2
  exit 1
fi

if [ "$(realpath "$SRC_PY")" != "$(realpath "$DST_PY" 2>/dev/null || echo "$DST_PY")" ]; then
  cp -f "$SRC_PY" "$DST_PY"
fi
chmod 755 "$DST_PY"

if [ ! -f "$INSTALL_DIR/.env" ]; then
  (
    umask 077
    cat <<'EOF' > "$INSTALL_DIR/.env"
SUPABASE_URL=https://api.votetrace.ng
SUPABASE_SERVICE_ROLE_KEY=PASTE_SERVICE_ROLE_KEY_HERE
BREVO_API_KEY=PASTE_BREVO_API_KEY_HERE
WATCHTOWER_ALERT_EMAIL=agboola@votetrace.ng
NYM_SOCKS5_ADDR=127.0.0.1:1080
FB_PAGE_ID=
FB_PAGE_ACCESS_TOKEN=
EOF
  )
fi
chmod 600 "$INSTALL_DIR/.env"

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
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable votetrace-watchtower.service

if grep -q "PASTE_SERVICE_ROLE_KEY_HERE" "$INSTALL_DIR/.env"; then
  echo ""
  echo "Service installed and enabled, waiting for real keys in $INSTALL_DIR/.env."
  echo "Next:"
  echo "  1) nano $INSTALL_DIR/.env"
  echo "  2) sudo systemctl restart votetrace-watchtower.service"
  echo "  3) sudo systemctl status votetrace-watchtower.service --no-pager"
else
  sudo systemctl restart votetrace-watchtower.service
  sudo systemctl status votetrace-watchtower.service --no-pager -n 12
fi
