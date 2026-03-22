#!/bin/sh
set -e

CONFIGDIR="/data/reticulum"
mkdir -p "$CONFIGDIR"

if [ ! -f "$CONFIGDIR/config" ]; then
  cat > "$CONFIGDIR/config" << 'EOF'
[reticulum]
enable_transport = True
share_instance = Yes

[logging]
loglevel = 4

[interfaces]

  [[AutoInterface]]
    type = AutoInterface
    enabled = Yes

  [[TCP Server Interface]]
    type = TCPServerInterface
    interface_enabled = True
    listen_ip = 0.0.0.0
    listen_port = 4242
EOF
fi

exec rnsd --service --configdir "$CONFIGDIR"
