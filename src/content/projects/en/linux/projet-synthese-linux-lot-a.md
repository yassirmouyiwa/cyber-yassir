---
title: "Linux Capstone Project — Part A"
description: "Building the foundation of an Ubuntu Server for a small business: static networking, ext4 storage, accounts, ACL permissions and disk quotas."
date: 2026-12-04
status: Active
featured: true
stack: ["Ubuntu Server 24.04", "Netplan", "ext4", "POSIX ACLs", "Quotas"]
---

## Project overview

This first part documents the foundation of `srv1`, the main server for the fictional Tingis Transport agency. The lab uses Ubuntu Server 24.04 and the private domain `tingis.internal`.

### Objectives

- Apply Linux networking, filesystem, account, permission and quota concepts in one coherent project.
- Build the server step by step and validate each stage with reproducible checkpoints.
- Explain the purpose of every command and preserve command-line or screenshot evidence.
- Prepare the foundation for the security, automation and network-service stages.

## Lab architecture

| Host | Role | IP address |
| --- | --- | --- |
| `srv1` | Main server: shares, primary DNS, SFTP, Apache and backups | `192.168.20.10` |
| `srv2` | Secondary DNS server | `192.168.20.11` |
| `poste1` | Employee workstation used for tests | `192.168.20.50` |
| `kernel-lab` | Clone reserved for kernel work | `192.168.20.12` |

## Documented work

1. **Static networking:** hostnames, Netplan configuration, connectivity checks and IPv4 calculations.
2. **Data storage:** a second 4 GB disk, partitioning, ext4 formatting and persistent mounting on `/srv/data` with an inode practical exercise.
3. **Accounts and groups:** service groups, `/etc/skel`, password expiration, yescrypt, user private groups and NSS.
4. **Service directories:** ownership, SGID, sticky bit and POSIX ACLs isolating each department while granting read-only accounting access to management.
5. **Disk quotas:** user and group quotas, soft and hard limits, grace periods and full-partition accounting.

> The complete French field notebook contains every command, all 33 screenshots and the validation tables. The English page currently provides the structured project summary; the command-by-command translation is still in progress.
