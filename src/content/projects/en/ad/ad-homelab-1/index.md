---
title: "AD-HOMELAB-1"
description: "Offensive-security homelab focused on Active Directory: building the environment manually, studying protocols, exploiting weaknesses and documenting remediation."
date: 2026-11-20
status: WIP
featured: true
stack: ["Active Directory", "Windows Server 2022", "Windows 11", "KVM/libvirt", "Kali Linux", "Kerberos", "LDAP", "MSRPC"]
---

## Context

This project is a personal offensive-security homelab centered on **Active Directory**. I build the environment **manually**, rather than starting from a preconfigured lab, to understand how AD is structured before attacking it.

Objectives:

1. **Understand** AD architecture by deploying it myself.
2. **Study** the protocols that make it work: Kerberos, LDAP and MSRPC.
3. **Identify and exploit** common weaknesses in the AD ecosystem.
4. **Propose hardening measures** for each weakness.

## Overview

The project starts with a minimal but functional architecture:

- a **Kali Linux host** running the virtual machines with KVM/libvirt;
- **DC01**, a Windows Server acting as domain controller for `corp.lab` (AD DS + DNS);
- **SRV01**, a Windows Server 2022 member server that will host lab services;
- **WS01**, a Windows 11 workstation joined to the domain.

<figure>
  <img src="/images/projects/ad/ad-homelab-1/architecture.svg" alt="Architecture diagram: the Kali host connected to the adlab network, which connects DC01, SRV01 and WS01 in the corp.lab domain" />
  <figcaption>Initial minimal architecture: three Windows machines on the isolated “adlab” virtual network.</figcaption>
</figure>

## Project contents

- [Initial Setup](/en/projects/ad/ad-homelab-1/initial-setup/): host preparation, networking, VM creation, domain controller setup and domain joining.
