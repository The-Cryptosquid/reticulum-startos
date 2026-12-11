#!/bin/sh
set -e

CONFIGDIR="/data/reticulum"

# The config file is written (defaults on first start, then the peering
# settings) by rns-config, which runs before this.

# AutoInterface binds each interface's IPv6 link-local address, and rnsd exits
# if that bind fails. An address still in duplicate address detection
# (IFA_F_TENTATIVE, 0x40 in /proc/net/if_inet6) cannot be bound yet, so give
# fresh addresses up to 10 seconds to settle.
tentative() {
  [ -r /proc/net/if_inet6 ] || return 1
  while read -r _addr _idx _plen _scope flags _ifname; do
    case "$flags" in [4567cdefCDEF]?) return 0 ;; esac
  done < /proc/net/if_inet6
  return 1
}
i=0
while tentative && [ "$i" -lt 20 ]; do
  sleep 0.5
  i=$((i + 1))
done

exec rnsd --config "$CONFIGDIR"
