# Updating the upstream version

Upstream is the `rns` Python package (Reticulum Network Stack), installed from PyPI by the
local `Dockerfile` on top of `python:3.11-slim`. The base image only supplies the Python
runtime and is not a version pin of its own.

## Determining the upstream version

```sh
gh release list -R markqvist/Reticulum -L 5
curl -s https://pypi.org/pypi/rns/json | jq -r .info.version
```

Upstream publishes to PyPI and GitHub together; use the newest version that is on both.
The current pin is `ARG RNS_VERSION` in `Dockerfile`.

## Applying the bump

In `Dockerfile`, set `RNS_VERSION` and `RNS_SHA256` together. `RNS_SHA256` is the sha256 of
the `rns` wheel (`rns-<version>-…-py3-none-any.whl`, not `rnspure` and not the sdist):

```sh
curl -s https://pypi.org/pypi/rns/<version>/json \
  | jq -r '.urls[] | select(.packagetype=="bdist_wheel") | "\(.filename) \(.digests.sha256)"'
```

Cross-check it against the wheel attached to the GitHub release
(`gh release download <version> -R markqvist/Reticulum -p 'rns-*.whl'` and `sha256sum`). The
PyPI filename can carry a build tag (`rns-1.6.1-0-py3-none-any.whl`) that the GitHub asset
lacks; the bytes must still match.

## Verifying

`docker/rns-tunnel` and `docker/rns-config` use Reticulum's Python API directly (`RawChannelReader`
and `RawChannelWriter`, `Link.identify`, `RNS.vendor.configobj`), so check them against the new
release before it ships:

1. Build the image, run two containers of it on one Docker network, and write each a config with
   `rns-config`; the second peers with the first (`"peers":[{"host":"<first>","port":4242}]`).
   Start `rnsd` in both through the image's entrypoint.
2. In the first, serve a file over HTTP and share it: `rns-tunnel ident` on a new identity file,
   then `rns-tunnel serve` with that identity as an export, trusting the second's node identity.
3. In the second, import the address on a local port with `rns-tunnel serve`, fetch a few MB
   through it, and compare checksums.
4. Restart the first with an empty trust list: the fetch must fail, with a "refused" line in the
   first's log and no request reaching the HTTP server.
5. Check the route verdict: `rns-tunnel status '{"configdir":"/data/reticulum","addresses":["<address>"]}'`
   in the second says `fast`. Then link the two over a `UDPInterface` with `bitrate = 1200` (and
   the TCP peer disabled) instead: it must say `radio`, and the importer's log must warn once.
   Don't set `bitrate` on a TCP interface for this: in rns 1.6.2 that interface fails on every packet.
