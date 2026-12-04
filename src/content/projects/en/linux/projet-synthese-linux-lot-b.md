---
title: "Linux Capstone Project — Part B"
description: "Hardening and automation for an Ubuntu server: PAM, account locking, SSH, Bash scripts, backups and scheduling with cron and at."
date: 2026-12-04
status: Active
featured: false
stack: ["PAM", "SSH", "Bash", "Cron", "Backups"]
---

## Project overview

Part B builds on the server foundation from Part A. It secures authentication, automates repetitive administration tasks and verifies that scheduled jobs run without manual intervention.

## Documented work

### Access security

- `pam_pwquality` enforces passwords of at least ten characters and three character classes.
- `pam_faillock` locks an account for two minutes after three failed attempts.
- SSH hardening disables direct root login, limits authentication attempts and reduces the login grace period.
- `journalctl`, `last` and `lastb` provide authentication evidence and accounting.
- NSS explains how applications resolve local or directory-backed accounts through one consistent interface.

### Administration scripts

- `creer_comptes.sh` creates employee accounts from a CSV file, generates temporary passwords, forces a first-login change and safely skips existing accounts on subsequent runs.
- Individual quotas are applied consistently to every employee.
- `sauvegarde.sh` creates timestamped tar archives with ACLs, returns useful exit codes and rotates archives older than seven days.
- Restoration is tested outside production to prove that both files and ACLs survive the backup cycle.

### Scheduling

- Cron runs the backup every night at 23:30 and regenerates a server-status page every five minutes.
- Atomic file replacement prevents visitors from reading a partially written status page.
- `at`, `atq` and `atrm` cover one-off jobs and cancellation.
- `/etc/cron.allow` restricts cron access to the intended administrators.

> The complete French field notebook contains the scripts, all 28 screenshots and the checkpoint results. The English page currently provides the structured project summary; the command-by-command translation is still in progress.
