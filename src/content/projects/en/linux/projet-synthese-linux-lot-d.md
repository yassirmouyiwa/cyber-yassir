---
title: "Linux Capstone Project — Part D"
description: "Kernel work and service operation: kernel inventory and persistent tuning, a systemd watch daemon for the data disk, role-based sudo delegation (RBAC) and an optional custom kernel build."
date: 2026-12-04
status: Active
featured: false
stack: ["Ubuntu Server 24.04", "systemd", "Linux kernel", "RBAC", "sudo"]
---

## Project overview

Part D moves from configuration to operation: the kernel is inspected and tuned, a daemon keeps watch over the data disk, and administration is delegated through restricted sudo roles instead of sharing the root password.

## Documented work

### Kernel inventory and tuning (TT-12)

- `uname -r`, `/boot` contents (`vmlinuz`, `initrd.img`, `config`, `System.map`) and `lsmod` / `modinfo` document the running kernel and its modules.
- Network tuning parameters are persisted in `/etc/sysctl.d/90-tingis.conf` and re-applied at boot, so the settings survive restarts.
- The checkpoint verifies that a custom sysctl file loads without errors and that module information is retrievable.

### Watch daemon for the data disk (TT-13)

- A dedicated script `/usr/local/bin/tingis-disk-watch.sh` monitors `/srv/data` and logs its health.
- A systemd unit (`tingis-disk.service`) runs it continuously; `systemd-analyze verify` validates the unit before enabling it.
- Crash tests kill the daemon process and stop the unit: systemd restarts the service automatically, and `journalctl` captures the whole incident, including the user the daemon runs as.

### Role-based delegation (TT-14)

- Each information-service role (webmaster, DNS manager, backup operator) receives a dedicated sudo profile under `/etc/sudoers.d/` instead of full root access.
- A permission table lists, for every role, the commands that are allowed and everything that stays off-limits.
- The checkpoint confirms that each account can run only its role commands and that sudo attempts are logged.

### Advanced option — custom kernel (TT-15)

- The compilation walkthrough documents the prerequisites, the `tingis` local version suffix and the GRUB fallback to the stock kernel.
- This optional step is still being validated: its checkpoint boxes are deliberately left unchecked in the French field notebook.

> The complete French field notebook contains every command, all 8 screenshots and the checkpoint tables. The English page currently provides the structured project summary; the command-by-command translation is still in progress.
