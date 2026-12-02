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
