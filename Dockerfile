FROM python:3.11-slim

# rns from PyPI, checked against the wheel's sha256 before it is installed.
# Both move together on every bump (see UPDATING.md).
ARG RNS_VERSION=1.6.2
ARG RNS_SHA256=37257114f991c6d7717c94a4969dc549e46d1d1635f1c83e9d03065ddb200e16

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
# rns-config writes rnsd's config; rns-tunnel carries services over Reticulum.
COPY docker/rns-config docker/rns-tunnel /usr/local/bin/
RUN chmod +x /usr/local/bin/entrypoint.sh /usr/local/bin/rns-config /usr/local/bin/rns-tunnel

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
