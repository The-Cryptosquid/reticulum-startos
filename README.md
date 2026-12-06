<p align="center">
  <img src="icon.svg" alt="Reticulum Logo" width="21%">
</p>

# Reticulum on StartOS

> Everything not listed in this document should behave the same as upstream
> Reticulum. If a feature, setting, or behavior is not mentioned here,
> the upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

Reticulum is a cryptography-based networking stack for building local and wide-area networks over readily available hardware, working even over very high latency and very low bandwidth links. This package runs `rnsd` as a transport node with a shared instance, reachable by other Reticulum nodes over TCP. Upstream: <https://github.com/markqvist/Reticulum>.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Package Signing](#package-signing)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The image is built from the local `Dockerfile`: the `rns` wheel from PyPI, verified against a pinned sha256, installed on `python:3.11-slim`.

| Property      | Value                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------ |
| Image         | Built from local `Dockerfile` (`python:3.11-slim` + `rns`)                                       |
| Architectures | x86_64, aarch64                                                                                  |
| Subcontainer  | `reticulum-sub`                                                                                  |
| Entrypoint    | `/usr/local/bin/entrypoint.sh`, which `exec`s `rnsd --config /data/reticulum`, logging to stdout |

## Volume and Data Layout

Everything `rnsd` keeps lives in its config directory on the `main` volume.

| Volume | Mount Point | Purpose                                                                                                      |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------ |
| `main` | `/data`     | `/data/reticulum`: the `config` file, the node's identity, and its `storage/` directory (database and cache) |

## File Models

None. The entrypoint writes a default `/data/reticulum/config` on first start, and only if the file does not exist. After that, the file is the user's and the package does not rewrite it, apart from version migrations.

The default config:

- `[reticulum]`: `enable_transport = True`, `share_instance = Yes`
- `[logging]`: `loglevel = 4` (info)
- `[[AutoInterface]]`: enabled
- `[[TCP Server Interface]]`: `listen_ip = ::` with `prefer_ipv6 = Yes` (one dual-stack socket, IPv4 and IPv6), `listen_port = 4242`

## Dependencies

None.

## Network Access and Interfaces

One host, `peer-multi`, binds TCP port 4242 with no TLS and no proxy. The raw Reticulum TCP framing passes straight through to `rnsd`.

| Interface     | ID     | Type  | Port | Purpose                                        |
| ------------- | ------ | ----- | ---- | ---------------------------------------------- |
| TCP Interface | `peer` | `p2p` | 4242 | Peers connect here with a `TCPClientInterface` |

## Installation and First-Run Flow

No setup is required. On first start the entrypoint creates `/data/reticulum/config` and `rnsd` generates its transport identity. On every start the entrypoint first waits, up to 10 seconds, for any IPv6 address still in duplicate address detection: AutoInterface binds link-local addresses, and a failed bind makes `rnsd` exit. `rnsd` also generates network stamps on first start, which costs CPU for a while.

## Actions

None.

## Tasks

None.

## Health Checks

One readiness check covers the daemon.

| Check             | Method                      | Success message                                  |
| ----------------- | --------------------------- | ------------------------------------------------ |
| Reticulum Network | Port 4242 in `LISTEN` state | "Reticulum is running and accepting connections" |

A failing check means the TCP Server Interface did not bind. The service log shows `rnsd`'s output at the configured `loglevel`; look there for a config parse error or a bind error, most often from a hand-edited `listen_ip`.

## Backups and Restore

The whole `main` volume is backed up and restored, including the node identity. A restored node keeps its transport identity.

## Limitations and Differences

1. **No configuration UI.** Interfaces and options are changed by editing `/data/reticulum/config` from a shell into the subcontainer (`start-cli package attach reticulum -n reticulum-sub`), then restarting the service.
2. **AutoInterface is not a reliable way to reach LAN peers.** It multicasts on the service container's own network link rather than on the server's LAN interface; LAN peers should connect over the TCP Interface.
3. **Downgrade is not possible.** Reticulum moves its storage to a database on first start of a newer release, and the package refuses migrations to older versions.

## Package Signing

Builds of this package that I publish on the Cryptosquid Registry are signed with my StartOS package signing key (Ed25519). The key, with a signature of it by my Cryptosquid GPG key and instructions to verify it, is at [The-Cryptosquid/The-Cryptosquid](https://github.com/The-Cryptosquid/The-Cryptosquid#startos-package-signing-key).

---

## Quick Reference for AI Consumers

```yaml
package_id: reticulum
image: built_from_dockerfile
architectures: [x86_64, aarch64]
subcontainers: [reticulum-sub]
volumes:
  main: /data
file_models: []
startos_managed_env_vars: []
dependencies: none
interfaces:
  peer: { type: p2p, port: 4242 }
actions: []
tasks: []
health_checks:
  - primary
```
