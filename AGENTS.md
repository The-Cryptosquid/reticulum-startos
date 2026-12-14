# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

- The default branch is `update/040`; there is no `master`. The `branches:` lists in the build and
  sync-next workflows must say so, or they never run; restore that after copying them from the template.
- There is no `tagAndRelease.yml` on purpose: releases are made by `startos-publish` (the
  Cryptosquid Registry, from the sideload-tested build), as for the other packages, and that
  workflow fails on every push without a `REFERENCE_REGISTRY`. Published since 1.6.2:4.
- `rns-config` (the `peering` oneshot) writes `/data/reticulum/config` when it is missing, so
  changing its `DEFAULT_CONFIG` reaches new installs only; existing installs need a migration in
  `startos/versions/current.ts`. Keep `peering` a requirement of `primary`: `rnsd` started without
  a config writes upstream's own defaults instead.
- In `docker/rns-tunnel`, a shared service must never be reached before `allowed()` has accepted
  the link's identified identity: connect to the target only from the remote-identified callback.
  Reticulum delivers links before identification, so moving the connect earlier opens every
  "trusted servers only" service to anyone who knows its address.
- `rns-tunnel` sends with `RawChannelWriter` and `is_ready_to_send()`, not `Buffer`'s
  `BufferedWriter`: the raw writer returns 0 while the channel is full, and `BufferedWriter` spins
  on that.
- `rns-tunnel` is a shared-instance client, so `RNS.Transport.next_hop_interface()` and its
  bitrate there describe only the local link to `rnsd`. Route checks must ask `rnsd`
  (`get_next_hop_if_name`, `get_interface_stats`, `get_path_table`), as `route()` does.
- `rnsd` takes its config directory as `--config`; there is no `--configdir`, and `rnsd` exits on an unknown argument.
