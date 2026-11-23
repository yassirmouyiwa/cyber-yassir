---
title: "Désérialisation non sécurisée"
description: "Étude et exploitation de la désérialisation non sécurisée en Python, PHP et Java, de la détection à l'exécution de code à distance."
date: 2026-11-20
status: WIP
featured: true
stack: ["Python", "PHP", "Java", "Burp Suite"]
---

## Contexte

La désérialisation non sécurisée survient quand une application reconstruit un objet à partir de données contrôlées par l'utilisateur sans les valider. Selon le langage, cela peut mener à l'exécution de code à distance.


<figure>
  <img src="/images/projects/web/deserialisation/schema-deserialisation.png" alt="Schéma d'une désérialisation non sécurisée : objet légitime, données altérées, désérialisation sans validation, exécution de code" />
  <figcaption>Principe général d'une désérialisation non sécurisée.</figcaption>
</figure>

Ce projet vise à :

1. **Comprendre** le mécanisme de sérialisation et de désérialisation dans chaque langage.
2. **Détecter** les points d'entrée vulnérables (cookies, paramètres, fichiers).
3. **Exploiter** la faille pour obtenir une exécution de code.
4. **Corriger** : proposer des pistes de remédiation.

## Contenu du projet

- Exploitation de pickle (Python) — module en cours de rédaction.



