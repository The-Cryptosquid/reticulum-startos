FROM python:3.11-slim

# rns from PyPI, checked against the wheel's sha256 before it is installed.
# Both move together on every bump (see UPDATING.md).
ARG RNS_VERSION=1.6.1
ARG RNS_SHA256=f276cb7d818df5cfd6ecc59a8a4f3344e47d46acdfdb48e75537400309547959

RUN pip download --no-cache-dir --no-deps --only-binary :all: \
      "rns==${RNS_VERSION}" -d /tmp/rns \
 && set -- /tmp/rns/rns-*.whl \
 && [ "$#" -eq 1 ] \
 && echo "${RNS_SHA256}  $1" | sha256sum -c - \
 && pip install --no-cache-dir "$1" \
 && rm -rf /tmp/rns

# rnsd logs to stdout; unbuffered so nothing is lost if it exits
ENV PYTHONUNBUFFERED=1

COPY docker_entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
