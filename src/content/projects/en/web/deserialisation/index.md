---
title: "Insecure Deserialization"
description: "Study and exploitation of insecure deserialization in Python, PHP and Java, from detection to remote code execution."
date: 2026-11-20
status: WIP
featured: true
stack: ["Python", "PHP", "Java", "Burp Suite"]
---

## Context

Insecure deserialization occurs when an application reconstructs an object from user-controlled data without validating it. Depending on the language, this can lead to remote code execution.

<figure>
  <img src="/images/projects/web/deserialisation/schema-deserialisation.png" alt="Insecure deserialization diagram: legitimate object, altered data, deserialization without validation and code execution" />
  <figcaption>General principle of insecure deserialization.</figcaption>
</figure>

This project aims to:

1. **Understand** serialization and deserialization mechanisms in each language.
2. **Detect** vulnerable entry points such as cookies, parameters and files.
3. **Exploit** the weakness to achieve code execution.
4. **Fix** the issue by proposing remediation measures.

## Project contents

- Pickle exploitation (Python) — module currently being written.
