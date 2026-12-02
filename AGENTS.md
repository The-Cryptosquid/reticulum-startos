# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

- The default branch is `update/040`; there is no `master`.
- `docker_entrypoint.sh` writes `/data/reticulum/config` only when it is missing, so changing
  its default config reaches new installs only. Existing installs need a migration in
  `startos/versions/current.ts` that edits the file in place.
- `rnsd` takes its config directory as `--config`; there is no `--configdir`, and `rnsd` exits on an unknown argument.
