---
title: "Linux Capstone Project — Part E"
description: "Acceptance testing and sign-off for the Tingis Transport server: an automated acceptance script, the TT-01 to TT-16 requirement grid, failure tests and the final project review."
date: 2026-12-04
status: Active
featured: false
stack: ["Bash", "Acceptance testing", "systemd", "Ubuntu Server 24.04"]
---

## Project overview

Part E closes the project: an acceptance script replays the key verifications, the final requirement grid is completed with the client (Mme El Amrani), and the outcome of the whole lab is reviewed honestly, including what remains open.

## Documented work

### Automated acceptance script (TT-16)

- `recette.sh` runs a `verifier` helper that executes each check, appends the result to a timestamped report and keeps `ok` / `ko` counters; the script exits 0 only when every check passes.
- `bash -n` validates the syntax before the first run, and reports are stored under `projet_tingis/rapports/`.
- The script is exercised in three situations (nominal run, failure injection, rerun after correction) to prove it is repeatable.

### Final requirement grid

- One section per requirement, TT-01 to TT-16, records the observed result with the supporting screenshot: static addressing, ext4 data disk, accounts and groups, service directories with ACLs, quotas, SSH hardening, admin scripts, scheduling, internal DNS, SFTP drop area, web sites, kernel, watch daemon, RBAC delegation, custom kernel and the acceptance script itself.
- Evidence is re-used from the earlier parts (`srv1` screenshots for A and B, network services for C, kernel and daemon for D), which shows the grid ties the whole project together.

### Conclusion

- The review summarises the delivered services — hardened accounts, delegated administration, scheduled backups, redundant DNS, jailed SFTP and an HTTPS intranet — and acknowledges the items still open, notably the optional custom-kernel step (TT-15) and a few acceptance results to be re-recorded before declaring every requirement compliant.

> The complete French field notebook contains the full `recette.sh` script, its generated reports, all screenshots and the completed grid. The English page currently provides the structured project summary; the command-by-command translation is still in progress.
