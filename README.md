<p align="center">
  <img src="icon.png" alt="Reticulum Logo" width="21%">
</p>

# Reticulum Network on StartOS

> Everything not listed in this document should behave the same as upstream
> Reticulum. If a feature, setting, or behavior is not mentioned here,
> the upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

Reticulum is a cryptography-based networking stack for building local and wide-area networks over readily available hardware, working even over very high latency and very low bandwidth links. This package runs `rnsd` as a transport node with a shared instance, and makes it the server's Reticulum hub:

- **Peering.** Actions add the Reticulum nodes it connects to and turn on Reticulum's interface discovery.
- **Reticulum apps on the server.** RRC Hub and Nomad Network can connect to it, so they share its links instead of each keeping their own.
- **Services of any kind, between servers.** Like the Yggdrasil package, it is a StartOS URL plugin: any service interface can get a Reticulum address, and another server running this package reaches that service over Reticulum alone. This is the package's own forwarder (`rns-tunnel`), built on Reticulum's links; upstream Reticulum has no such feature.

Upstream: <https://github.com/markqvist/Reticulum>.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Sharing Services Between Servers](#sharing-services-between-servers)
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

The image is built from the local `Dockerfile`: the `rns` wheel from PyPI, verified against a pinned sha256, installed on `python:3.11-slim`, plus two scripts from `docker/`.

| Property      | Value                                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Image         | Built from local `Dockerfile` (`python:3.11-slim` + `rns` + `docker/rns-config` + `docker/rns-tunnel`)                                                  |
| Architectures | x86_64, aarch64                                                                                                                                         |
| Subcontainers | `peering` (oneshot: `rns-config`), `reticulum-sub` (`rnsd`), `tunnel` (`rns-tunnel serve`, only while a service is shared or a remote service is added) |
| Entrypoint    | `/usr/local/bin/entrypoint.sh` waits for IPv6 duplicate address detection, then `exec`s `rnsd --config /data/reticulum`, logging to stdout              |

All three run in the service's one container, so they share its network: `rns-tunnel` attaches to `rnsd` as a shared-instance client (`require_shared_instance=True`; it never starts a Reticulum instance of its own) and uses every link `rnsd` has.

## Volume and Data Layout

| Volume | Mount Point | Purpose                                                                                                                                                                                                                  |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `main` | `/data`     | `reticulum/`: `rnsd`'s `config`, its transport identity and `storage/`. `tunnel/`: `node.id` (this server's node identity) and `exports/<n>.id` (one identity per shared service). `store.json`: the package's settings. |

## File Models

- **`store.json`** (`startos/fileModels/store.json.ts`): peers, interface discovery, shared services (`exports`), their identity numbers (`identities`, never reused), remote services (`remotes`), trusted nodes, and the node identity's hash.
- **`/data/reticulum/config`** is not a file model. `rns-config` (the `peering` oneshot, before every start of `rnsd`) writes the default config if the file is missing, then applies `store.json`'s peering settings with the ConfigObj parser `rnsd` itself uses. It changes only the `[[StartOS peer: …]]` interfaces and the `discover_interfaces` / `autoconnect_discovered_interfaces` keys of `[reticulum]`; every other section, key and comment stays as it was.

The default config:

- `[reticulum]`: `enable_transport = True`, `share_instance = Yes`
- `[logging]`: `loglevel = 4` (info)
- `[[AutoInterface]]`: enabled
- `[[TCP Server Interface]]`: `listen_ip = ::` with `prefer_ipv6 = Yes` (one dual-stack socket, IPv4 and IPv6), `listen_port = 4242`

## Dependencies

None. RRC Hub and Nomad Network can depend on this package (optional, while their connection to it is on); they connect to host `peer-multi`, internal port 4242, over the StartOS bridge.

## Network Access and Interfaces

| Interface                | ID              | Type          | Port         | Purpose                                                                |
| ------------------------ | --------------- | ------------- | ------------ | ---------------------------------------------------------------------- |
| TCP Interface            | `peer`          | `p2p`         | 4242         | Peers and Reticulum apps connect here with a `TCPClientInterface`      |
| _one per remote service_ | `remote-<port>` | `ui` or `api` | 20000 and up | A service another server shares, reached through Reticulum (see below) |

`peer` (host `peer-multi`) binds TCP 4242 with no TLS and no proxy. A remote service of kind "Web page" binds as `http`, so StartOS serves it over HTTPS like any web interface; kind "Other" is raw TCP. Each remote keeps its port, and so its addresses here, for as long as it is listed.

## Sharing Services Between Servers

The package registers the `url-v0` plugin: every service interface on the server shows **Add Reticulum Address**.

- **Address.** Each shared interface gets a Reticulum identity of its own (`/data/tunnel/exports/<n>.id`), and its address is that identity's `startos.service` destination hash. It reveals nothing about the server or the service, and removing and re-adding the interface brings the same address back. The plugin lists it on the interface page with no port.
- **Connecting.** On the other server, **Remote Services** takes the address and opens a local port. Every TCP connection to it opens one Reticulum link to the address. The connecting side identifies on the link with its node identity (`/data/tunnel/node.id`): a signature over the link ID, so it cannot be replayed on another link.
- **Access.** The sharing side checks that identity before it connects to the service at all; an unidentified or refused link never reaches the service. "Trusted servers only" (the default) accepts the identities in Trusted Nodes; "Anyone" accepts any identified node. The StartOS dashboard can only be "Trusted servers only", and the package's own interfaces cannot be shared.
- **Forwarding.** After the identity is allowed and the service answers, the sharing side sends `OK` on the link; then TCP bytes flow both ways as channel stream 0, and the end of a stream half-closes the TCP connection. The forwarder reaches the service at its StartOS bridge address, plain or HTTPS ("Use HTTPS").
- **Discovery.** Each shared address is announced when the tunnel starts and every 30 minutes, with no app data. The connecting side requests a path when it has none, and waits up to 30 seconds.
- **Speed.** It is as fast as the links between the servers: a few MB/s over TCP or I2P links, and too slow for web pages over LoRa or packet radio. Add Reticulum Address says so in its warning and its result.
- **Route checks.** `rns-tunnel status` (the **Remote Services Status** action, in a temporary subcontainer attached to the running `rnsd`) checks each remote service: it requests a path if there is none (15 s), asks `rnsd` for the hop count and the first link's interface and bitrate (the tunnel's own view of the first hop is only its local link to `rnsd`), and opens a short test link (30 s) to measure the round trip. The verdict is `radio` when the first link is under 64 kbit/s, `slow` when the round trip is over 2.5 s, otherwise `fast`: an estimate, since Reticulum reports only the first link's speed and a slow link further along shows only in the round trip. The tunnel makes the same check on every connection it opens and logs when a remote service's verdict changes.

## Installation and First-Run Flow

No setup is required. On first start `rns-config` creates `/data/reticulum/config` and `rnsd` generates its transport identity. Init creates the node identity (`/data/tunnel/node.id`) with `rns-tunnel ident`, in a temporary subcontainer, and records its hash for **Node Info**. On every start the entrypoint first waits, up to 10 seconds, for any IPv6 address still in duplicate address detection: AutoInterface binds link-local addresses, and a failed bind makes `rnsd` exit. `rnsd` also generates network stamps on first start, which costs CPU for a while.

## Actions

| Action                   | Where                      | What it does                                                                                                                                                                                                          |
| ------------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node Info                | Network                    | Shows the node identity hash that other servers add to Trusted Nodes                                                                                                                                                  |
| Peers                    | Network                    | TCP peers (`TCPClientInterface`), each optionally `bootstrap_only` and with a network name and passphrase (IFAC). Restarts `rnsd`                                                                                     |
| Interface Discovery      | Network                    | Opt-in: `discover_interfaces`, and how many discovered interfaces to keep connected (0–3, default 2). Restarts `rnsd`                                                                                                 |
| Remote Services          | Services                   | Services of other servers: name, address, kind. Each gets an interface here. Restarts only the tunnel                                                                                                                 |
| Remote Services Status   | Services                   | Running only. Checks each remote service now: reachable or not, hops, first link and its speed, round trip, and whether that suits web pages (see [route checks](#sharing-services-between-servers))                  |
| Shared Services          | Services                   | Lists every shared service, its address and access; "Paused" while its interface is unavailable                                                                                                                       |
| Trusted Nodes            | Services                   | Node identities (one per line, optional name) allowed on "Trusted servers only" addresses. Restarts only the tunnel                                                                                                   |
| Add Reticulum Address    | Any service interface page | Warns that web pages need internet or I2P links, not radio. Shares that interface: who can reach it, and HTTPS where the binding offers it. Creates the address's identity at once, even while the service is stopped |
| Remove Reticulum Address | The address, on that page  | Stops sharing it; the identity is kept                                                                                                                                                                                |
| Change Access            | The address, on that page  | Trusted servers only, or anyone                                                                                                                                                                                       |

A service can only manage its own addresses: the plugin actions refuse a caller other than the interface's package or the user.

## Tasks

None.

## Health Checks

| Check                      | Method                                     | Success message                                                                         |
| -------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------- |
| Reticulum Network          | Port 4242 in `LISTEN` state                | "Reticulum is running and accepting connections"                                        |
| Shared and remote services | `rns-tunnel`'s status port 4249 (loopback) | "N shared, M remote service(s) connected through Reticulum" (only while there are some) |

The tunnel opens its status port once it is attached to `rnsd` and every remote port is open. Its log lines start with `rns-tunnel:`: each shared address and its target, each remote port, every refused identity, "no route to this service" when a path request found nothing, and a line whenever a remote service's route changes between radio-speed, slow and fast.

## Backups and Restore

The whole `main` volume is backed up and restored: the transport identity, the node identity and every shared service's identity, so a restored server keeps its Reticulum addresses and stays trusted by other servers.

## Limitations and Differences

1. **The config file is shared with the package.** Peers and discovery are managed by actions; other changes can still be made by editing `/data/reticulum/config` (`start-cli package attach reticulum -n reticulum-sub`) and restarting. Don't name an interface `StartOS peer: …`: `rns-config` removes those that are not in **Peers**.
2. **AutoInterface is not a reliable way to reach LAN peers.** It multicasts on the service container's own network link rather than on the server's LAN interface; LAN peers should connect over the TCP Interface.
3. **Sharing services needs this package on both servers.** The forwarding protocol is the package's own (`rns-tunnel`), not part of Reticulum, so a Reticulum app elsewhere cannot use a shared address.
4. **TCP only.** Shared services carry TCP, not UDP.
5. **Downgrade is not possible.** Reticulum moves its storage to a database on first start of a newer release, and the package refuses migrations to older versions.

## Package Signing

Builds of this package that I publish on the Cryptosquid Registry are signed with my StartOS package signing key (Ed25519). The key, with a signature of it by my Cryptosquid GPG key and instructions to verify it, is at [The-Cryptosquid/The-Cryptosquid](https://github.com/The-Cryptosquid/The-Cryptosquid#startos-package-signing-key).

---

## Quick Reference for AI Consumers

```yaml
package_id: reticulum
title: Reticulum Network
image: built_from_dockerfile
architectures: [x86_64, aarch64]
plugins: [url-v0]
subcontainers: [peering, reticulum-sub, tunnel]
volumes:
  main: /data
file_models: [store.json]
startos_managed_env_vars: []
dependencies: none
interfaces:
  peer: { host: peer-multi, type: p2p, port: 4242 }
  remote-<port>: { type: ui|api, port: 20000+, one per remote service }
actions:
  [
    node-info,
    peers,
    interface-discovery,
    remote-services,
    remote-services-status,
    shared-services,
    trusted-nodes,
  ]
plugin_actions: [add-address, remove-address, set-access]
tasks: []
health_checks:
  - primary
  - tunnel (only with shared or remote services)
```
