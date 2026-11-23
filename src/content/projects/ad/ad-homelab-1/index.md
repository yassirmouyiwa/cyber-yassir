---
title: "AD-HOMELAB-1"
description: "Homelab de sécurité offensive autour d'Active Directory : construction manuelle de l'environnement, étude des protocoles, exploitation des failles et pistes de remédiation."
date: 2026-11-20
status: WIP
featured: true
stack: ["Active Directory", "Windows Server 2022", "Windows 11", "KVM/libvirt", "Kali Linux", "Kerberos", "LDAP", "MSRPC"]
---

## Contexte

Ce projet est un homelab personnel de sécurité offensive centré sur **Active Directory**. Je construis l'environnement **à la main**, sans partir d'un lab préconfiguré, pour comprendre comment AD est structuré avant de l'attaquer.

Objectifs :

1. **Comprendre** l'architecture d'AD en la déployant moi-même.
2. **Étudier** les protocoles qui le font fonctionner : Kerberos, LDAP, MSRPC.
3. **Identifier et exploiter** les failles classiques de l'écosystème AD.
4. **Proposer des pistes de durcissement** pour chacune d'elles.

## Vue d'ensemble

Le projet démarre avec une architecture minimale mais fonctionnelle :

- un **hôte Kali Linux** qui fait tourner les machines virtuelles (KVM/libvirt) ;
- **DC01**, un Windows Server, contrôleur du domaine `corp.lab` (AD DS + DNS) ;
- **SRV01**, un Windows Server 2022, serveur membre qui hébergera les services du lab ;
- **WS01**, un poste client Windows 11 joint au domaine.

<figure>
  <img src="/images/projects/ad/ad-homelab-1/architecture.svg" alt="Schéma de l'architecture : l'hôte Kali relié au réseau adlab, qui connecte DC01, SRV01 et WS01 dans le domaine corp.lab" />
  <figcaption>Architecture minimale de départ : trois machines Windows sur le réseau virtuel isolé « adlab ».</figcaption>
</figure>

## Contenu du projet

- [Initial Setup](/projects/ad/ad-homelab-1/initial-setup/) : préparation de l'hôte, réseau, création des VM, mise en place du contrôleur de domaine et jonction au domaine.
