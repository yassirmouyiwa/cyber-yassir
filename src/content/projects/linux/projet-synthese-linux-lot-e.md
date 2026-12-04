---
title: "Projet de synthèse Linux — Lot E"
description: "Recette et validation du serveur Tingis Transport : script de recette automatique, grille de validation des exigences TT-01 à TT-16, tests de panne et bilan de mise en service."
date: 2026-12-04
status: Active
featured: false
stack: ["Bash", "Recette", "systemd", "Ubuntu Server 24.04"]
---

## Étape 16. Recette automatique et grille de recette (TT-16)

> **Demande de l’agence (TT-16) :** vérifier les exigences du projet avec un script de recette entièrement vert, produire les rapports de test et compléter la grille finale avec Mme El Amrani.

### Question 16.1 (guidée)

Créez le squelette du script de recette et exécutez-le :

```bash
mkdir -p ~/projet_tingis
nano ~/projet_tingis/recette.sh
```

Contenu initial :

```bash
#!/bin/bash
# recette.sh — recette automatique du serveur srv1 (Tingis Transport)
# Usage : sudo ./recette.sh [IP_DNS_SECONDAIRE]

NS2=${1:-192.168.20.11}
USER_HOME=$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)
RAPPORT="$USER_HOME/projet_tingis/rapports/recette_$(date +%F_%H%M%S).txt"
mkdir -p "$(dirname "$RAPPORT")"

ok=0
ko=0

note() {
    echo "$*" | tee -a "$RAPPORT"
}

verifier() {
    local libelle=$1
    shift
    if "$@" >/dev/null 2>&1; then
        note "OK     $libelle"
        ok=$((ok + 1))
    else
        note "ÉCHEC  $libelle"
        ko=$((ko + 1))
    fi
}

note "Recette de srv1 — $(date '+%d/%m/%Y %H:%M')"
verifier "Disque /srv/data monté" findmnt /srv/data
verifier "Groupe compta existe" getent group compta
verifier "Dossier compta en 2770 (SGID)" test "$(stat -c %a /srv/data/compta)" = 2770

# Les tests des étapes suivantes seront ajoutés ici.

note "Bilan : $ok réussi(s), $ko échec(s)"
[ "$ko" -eq 0 ]
```

Rendez le script exécutable, vérifiez-le et lancez-le :

```bash
chmod +x ~/projet_tingis/recette.sh
bash -n ~/projet_tingis/recette.sh
sudo ~/projet_tingis/recette.sh
echo $?
```

**Explication :** la fonction `verifier` exécute la commande passée en argument, ajoute le résultat au rapport et met à jour les compteurs `ok` et `ko`. Le script renvoie `0` uniquement si aucun contrôle n’a échoué.

**Résultat  :** la capture déjà présente ci-dessous montre l’exécution du squelette et ses trois contrôles initiaux. Complétez ensuite le script avec les vérifications demandées.

![Lot E — preuve 1.png](/images/projects/linux/projet-synthese-linux-lot-e/1.png)

### Question 16.2 — compléter le script

Ajoutez au moins un test par étape. Les commandes comportant un pipe doivent être passées à `bash -c` afin que le résultat du pipeline soit correctement interprété :

| Étape | Contrôle | Commande à placer après `verifier "…"` |
| --- | --- | --- |
| 1 | IP fixe de srv1 | `bash -c 'ip -br addr | grep -q 192.168.20.10'` |
| 3 | Compte salma | `id salma` |
| 5 | Quotas actifs | `bash -c 'quotaon -p /srv/data | grep -q "is on"'` |
| 6 | Root interdit en SSH | `bash -c 'sshd -T | grep -q "permitrootlogin no"'` |
| 7 | Sauvegarde de moins de 24 h | `bash -c 'find /var/backups/agence -name "data_*" -mtime -1 | grep -q .'` |
| 8 | Sauvegarde planifiée | `bash -c 'crontab -l | grep -q sauvegarde.sh'` |
| 9 | srv2 résout suivi | `bash -c "dig +short @$NS2 suivi.tingis.internal | grep -q 192.168.20.10"` |
| 10 | Chroot du partenaire | `test "$(stat -c %U /srv/data/sftp/partenaire)" = root` |
| 11 | Redirection HTTP | `bash -c 'curl -s -o /dev/null -w "%{http_code}" http://intranet.tingis.internal | grep -q 301'` |
| 11 | Zone /admin protégée | `bash -c 'curl -ks -o /dev/null -w "%{http_code}" https://intranet.tingis.internal/admin/ | grep -q 401'` |
| 12 | SYN cookies actifs | `bash -c 'sysctl -n net.ipv4.tcp_syncookies | grep -qx 1'` |
| 13 | Démon de surveillance | `systemctl is-active --quiet tingis-disk` |
| 14 | Refus RBAC vérifié | `bash -c '! sudo -l -U karim /usr/bin/systemctl stop ssh'` |

```bash
#!/bin/bash
# recette.sh — recette automatique du serveur srv1 (Tingis Transport)
# Usage : sudo ./recette.sh [IP_DNS_SECONDAIRE]

NS2=${1:-192.168.20.11}

# Récupérer le répertoire personnel de l'utilisateur qui lance sudo
USER_HOME=$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)

RAPPORT="$USER_HOME/projet_tingis/rapports/recette_$(date +%F_%H%M%S).txt"

mkdir -p "$(dirname "$RAPPORT")"

ok=0
ko=0

note() {
    echo "$*" | tee -a "$RAPPORT"
}

verifier() {
    # verifier "libellé" commande [arguments...]

    local libelle=$1
    shift

    if "$@" >/dev/null 2>&1; then
        note "OK     $libelle"
        ok=$((ok + 1))
    else
        note "ÉCHEC  $libelle"
        ko=$((ko + 1))
    fi
}

note "Recette de srv1 — $(date '+%d/%m/%Y %H:%M')"

# Étape 1 : Configuration réseau
verifier "Disque /srv/data monté" findmnt /srv/data
verifier "IP fixe de srv1" bash -c 'ip -br addr | grep -q 192.168.20.10'

# Étape 2 : Groupes et permissions
verifier "Groupe compta existe" getent group compta
verifier "Dossier compta en 2770 (SGID)" test "$(stat -c %a /srv/data/compta)" = 2770

# Étape 3 : Comptes utilisateurs
verifier "Compte salma existe" id salma

# Étape 5 : Quotas
verifier "Quotas actifs" bash -c 'quotaon -p /srv/data | grep -q "is on"'

# Étape 6 : Sécurité SSH
verifier "Root interdit en SSH" bash -c 'sshd -T | grep -q "permitrootlogin no"'

# Étape 7 : Sauvegardes
verifier "Sauvegarde de moins de 24 h" bash -c 'find /var/backups/agence -name "data_*" -mtime -1 | grep -q .'

# Étape 8 : Planification automatique
verifier "Sauvegarde planifiée" bash -c 'crontab -l | grep -q sauvegarde.sh'

# Étape 9 : DNS secondaire
verifier "srv2 résout suivi" bash -c "dig +short @$NS2 suivi.tingis.internal | grep -q 192.168.20.10"

# Étape 10 : Chroot SFTP

```

### Question 16.3 — essais dans trois situations

Lancez la recette dans les trois scénarios, conservez les rapports horodatés et notez quels contrôles changent :

| Situation | Manipulation | Résultat à relever |
| --- | --- | --- |
| Fonctionnement normal | `sudo ~/projet_tingis/recette.sh` | bilan et code de retour |
| Apache arrêté | `sudo systemctl stop apache2`, puis relancer la recette | contrôles web en échec ; les autres continuent |
| Démon arrêté | `sudo systemctl stop tingis-disk`, puis relancer la recette | contrôle de surveillance du disk en échec |

**TEST 1 : Fonctionnement normal**

![Lot E — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-e/2.png)

**TEST 2 : Arrêt du serveur apache2**

![Lot E — preuve 3.png](/images/projects/linux/projet-synthese-linux-lot-e/3.png)

**TEST 3 : Arrêt du démon de surveillance du disque**

![Lot E — preuve 4.png](/images/projects/linux/projet-synthese-linux-lot-e/4.png)

Pourquoi le squelette n’utilise-t-il pas « { … } | tee rapport » pour tout le script ?

Parce qu'un pipeline peut exécuter le script dans un sous-shell : les variables `ok` et `ko` risquent alors de ne pas être récupérées correctement dans le shell parent. De plus, `tee` ne permet pas à lui seul de gérer proprement les résultats individuels des tests.

### J16.4 — grille de recette finale

Complétez la grille avec Mme El Amrani. Pour chaque exigence, inscrivez la commande, le résultat effectivement observé et un verdict (`Oui`, `Non` ou `Non testé`). Ajoutez les captures ou rapports qui constituent vos preuves.

### TT-01 — Adresses fixes

Tests consignés : `ip -br addr`, `ip route` et pings. Adresses prévues : srv1 `192.168.20.10`, srv2 `192.168.20.11`, poste1 `192.168.20.50`. Captures des pings présentes.

![Lot E — preuve 25.png](/images/projects/linux/projet-synthese-linux-lot-e/25.png)

![Lot E — preuve 24.png](/images/projects/linux/projet-synthese-linux-lot-e/24.png)

![Lot E — preuve 23.png](/images/projects/linux/projet-synthese-linux-lot-e/23.png)

![Lot A — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-a/2.png)

![Lot A — preuve 3.png](/images/projects/linux/projet-synthese-linux-lot-a/3.png)

![Lot A — preuve 4.png](/images/projects/linux/projet-synthese-linux-lot-a/4.png)

### TT-02 — Disque des données

Résultat consigné : `/dev/sdb1` en ext4 est monté sur `/srv/data`, le montage par UUID est configuré et la persistance après redémarrage est marquée OK.

![Lot A — preuve 13.png](/images/projects/linux/projet-synthese-linux-lot-a/13.png)

![Lot A — preuve 14.png](/images/projects/linux/projet-synthese-linux-lot-a/14.png)

### TT-03 — Comptes et groupes

Résultat consigné : les groupes `compta` et `personnel` existent, `salma` est dans ces groupes, `LISEZMOI.txt` est présent dans son home et le changement de mot de passe à la première connexion est documenté.

![Lot A — preuve 15.png](/images/projects/linux/projet-synthese-linux-lot-a/15.png)

![Lot A — preuve 16.png](/images/projects/linux/projet-synthese-linux-lot-a/16.png)

![Lot A — preuve 17.png](/images/projects/linux/projet-synthese-linux-lot-a/17.png)

### TT-04 — Dossiers de service

Résultat consigné : les dossiers sont cloisonnés ; l’ACL donne la lecture de la comptabilité à la direction, Salma est refusée dans exploitation et le sticky bit protège les fichiers du dossier commun.

![Lot A — preuve 24.png](/images/projects/linux/projet-synthese-linux-lot-a/24.png)

![Lot A — preuve 25.png](/images/projects/linux/projet-synthese-linux-lot-a/25.png)

### TT-05 — Quotas

Résultat consigné : limites de 200 Mo (souple) et 250 Mo (stricte) pour Salma ; le test de dépassement rapporte `Disk quota exceeded`.

![Lot A — preuve 31.png](/images/projects/linux/projet-synthese-linux-lot-a/31.png)

![Lot A — preuve 32.png](/images/projects/linux/projet-synthese-linux-lot-a/32.png)

### TT-06 — Sécurité des accès

Résultat consigné : mot de passe faible refusé, `permitrootlogin no` actif et échecs SSH journalisés.

![Lot B — preuve 1.png](/images/projects/linux/projet-synthese-linux-lot-b/1.png)

![Lot B — preuve 9.png](/images/projects/linux/projet-synthese-linux-lot-b/9.png)

![Lot B — preuve 10.png](/images/projects/linux/projet-synthese-linux-lot-b/10.png)

### TT-07 — Scripts d’administration

Résultat consigné : première exécution du script CSV, 6 comptes créés et 2 ignorés ; deuxième exécution, 0 créé et 8 ignorés. La sauvegarde horodatée, la rotation des archives anciennes et la restauration des ACL sont montrées.

![Lot B — preuve 12.png](/images/projects/linux/projet-synthese-linux-lot-b/12.png)

![Lot B — preuve 14.png](/images/projects/linux/projet-synthese-linux-lot-b/14.png)

![Lot B — preuve image-2.png](/images/projects/linux/projet-synthese-linux-lot-b/image-2.png)

![Lot B — preuve 19.png](/images/projects/linux/projet-synthese-linux-lot-b/19.png)

### TT-08 — Planification

Résultat consigné : crontab avec sauvegarde quotidienne à 23 h 30 et page d’état toutes les 5 minutes ; exécution réelle de cron documentée.

![Lot B — preuve 22.png](/images/projects/linux/projet-synthese-linux-lot-b/22.png)

![Lot B — preuve 24.png](/images/projects/linux/projet-synthese-linux-lot-b/24.png)

### TT-09 — DNS interne

Résultats consignés : `intranet` résout vers srv1 (`192.168.20.10`), le transfert AXFR depuis poste1 est refusé, srv2 a reçu le serial `2026111501` et la résolution de secours fonctionne lorsque srv1 est arrêté.

![Lot C — preuve 1.png](/images/projects/linux/projet-synthese-linux-lot-c/1.png)

![Lot C — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-c/2.png)

![Lot C — preuve image.png](/images/projects/linux/projet-synthese-linux-lot-c/image.png)

### TT-10 — Dépôt SFTP

Résultats consignés : connexion dans `/depot`, `put`/`get` fonctionnent, seul `depot` est visible, l’écriture à la racine est refusée et SSH n’offre que SFTP. Le quota partenaire est de 400/500 Mo.

![Lot C — preuve 6.png](/images/projects/linux/projet-synthese-linux-lot-c/6.png)

![Lot C — preuve 7.png](/images/projects/linux/projet-synthese-linux-lot-c/7.png)

![Lot C — preuve 8.png](/images/projects/linux/projet-synthese-linux-lot-c/8.png)

![Lot C — preuve 10.png](/images/projects/linux/projet-synthese-linux-lot-c/10.png)

### TT-11 — Sites web

Résultats consignés : le site suivi sert la page d’état ; l’intranet renvoie une redirection 301 vers HTTPS ; le certificat est auto-signé ; `/admin` renvoie 401 sans identifiants puis autorise l’accès authentifié ; l’en-tête indique `Server: Apache`.

![Lot C — preuve 11.png](/images/projects/linux/projet-synthese-linux-lot-c/11.png)

![Lot C — preuve 12.png](/images/projects/linux/projet-synthese-linux-lot-c/12.png)

![Lot C — preuve 13.png](/images/projects/linux/projet-synthese-linux-lot-c/13.png)

![Lot C — preuve 14.png](/images/projects/linux/projet-synthese-linux-lot-c/14.png)

### TT-12 — Noyau

Le point de contrôle du rapport indique `tcp_syncookies=1` et `accept_redirects=0` après redémarrage. La version exacte affichée par `uname -r` n’est pas recopiée dans le texte.

![Lot D — preuve 5.png](/images/projects/linux/projet-synthese-linux-lot-d/5.png)

![Lot D — preuve 26.png](/images/projects/linux/projet-synthese-linux-lot-d/26.png)

### TT-13 — Surveillance

Processus et ports relevés et surveillance du disk

![Lot D — preuve 8.jpg](/images/projects/linux/projet-synthese-linux-lot-d/8.jpg)

![Lot D — preuve 11.png](/images/projects/linux/projet-synthese-linux-lot-d/11.png)

### TT-14 — Délégation (RBAC)

Les captures des essais de Karim, Nadia et Yassine sont présentes dans le rapport ; les résultats textuels n’étaient pas recopiés dans les lignes de test.

![Lot D — preuve 19.png](/images/projects/linux/projet-synthese-linux-lot-d/19.png)

![Lot D — preuve 20.png](/images/projects/linux/projet-synthese-linux-lot-d/20.png)

![Lot D — preuve 21.png](/images/projects/linux/projet-synthese-linux-lot-d/21.png)

### TT-15 — Noyau personnalisé (avancé)

installation du noyau avec personnalisation

![Lot D — preuve 29.jpg](/images/projects/linux/projet-synthese-linux-lot-d/29.jpg)

### TT-16 — Recette

Les captures des trois scénarios de recette sont reprises ci-dessous : fonctionnement normal, Apache arrêté, puis démon de surveillance arrêté. Les décomptes et codes de retour ne sont pas retranscrits dans le texte.

![Lot E — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-e/2.png)

![Lot E — preuve 3.png](/images/projects/linux/projet-synthese-linux-lot-e/3.png)

![Lot E — preuve 4.png](/images/projects/linux/projet-synthese-linux-lot-e/4.png)

## Conclusion

Ce projet de synthèse a permis de construire et d’administrer progressivement l’infrastructure Linux de Tingis Transport. Les travaux couvrent la configuration réseau et du stockage, la gestion des comptes, des groupes, des droits et des quotas, ainsi que la sécurisation des accès et l’automatisation de tâches d’administration et de sauvegarde.

Les services réseau et applicatifs ont ensuite été mis en place : DNS interne redondant avec transfert de zone réservé à srv2, dépôt SFTP cloisonné et limité par quota, sites web Apache avec redirection HTTPS et protection de la zone d’administration. Le projet aborde également le durcissement du noyau, la surveillance du disque avec systemd, la délégation des privilèges par rôles (RBAC) et la recette automatisée. Les commandes de vérification, journaux et captures réunis dans le rapport constituent des preuves des essais réalisés en environnement pédagogique.

Le bilan montre l’importance de combiner configuration, contrôle des permissions, journalisation, sauvegarde et tests de panne pour obtenir des services plus sûrs et plus faciles à maintenir. Certaines preuves ou valeurs restent à compléter dans le rapport, notamment les résultats détaillés de certains contrôles de recette et l’étape avancée de compilation du noyau personnalisé (TT-15). Ces points doivent être vérifiés avant de déclarer toutes les exigences conformes.