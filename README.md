<p align="center">
  <img src="icon.svg" alt="Reticulum Logo" width="21%">
</p>

# Reticulum on StartOS

> **Upstream repo:** <https://github.com/markqvist/Reticulum>

Reticulum is the cryptography-based networking stack for building local and wide-area networks with readily available hardware. It is self-configuring, encrypted, and resilient — working even with very high latency and extremely low bandwidth links.

This package runs `rnsd` as a shared instance on your StartOS node, providing Reticulum connectivity to other applications and enabling peer-to-peer connectivity with other Reticulum nodes over TCP.

---

## Container Runtime

| Property      | Value                     |
| ------------- | ------------------------- |
| Image         | Built from local Dockerfile (Python 3.11 + `rns`) |
| Architectures | x86_64, aarch64           |
| Entrypoint    | `/usr/local/bin/entrypoint.sh` |

## Volumes

| Volume | Mount Point | Purpose                              |
| ------ | ----------- | ------------------------------------ |
| `main` | `/data`     | Reticulum config and persistent data |

## Network Interfaces

| Interface     | Port | Protocol | Purpose                                   |
| ------------- | ---- | -------- | ----------------------------------------- |
| TCP Interface | 4242 | TCP      | Peer connectivity with other RNS nodes    |

## Actions

None.

## Dependencies

None.

## Backups

The `main` volume is backed up (includes Reticulum identity and config).

## Health Checks

| Check            | Method               | Messages                                       |
| ---------------- | -------------------- | ---------------------------------------------- |
| Reticulum Network | Port listening (4242) | Ready: "Reticulum is running and accepting connections" |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for build instructions and development workflow.

---

## Quick Reference for AI Consumers

```yaml
package_id: reticulum
image: built_from_dockerfile
architectures: [x86_64, aarch64]
volumes:
  main: /data
ports:
  peer: 4242
dependencies: none
actions: []
health_checks:
  - port_listening: 4242
backup_volumes:
  - main
```
