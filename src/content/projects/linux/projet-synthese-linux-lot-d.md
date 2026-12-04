---
title: "Projet de synthèse Linux — Lot D"
description: "Noyau et exploitation du serveur : inventaire et réglages persistants du noyau, démon systemd de surveillance du disque de données, délégation des tâches d’administration par rôles sudo (RBAC) et compilation d’un noyau personnalisé."
date: 2026-12-04
status: Active
featured: false
stack: ["Ubuntu Server 24.04", "systemd", "Noyau Linux", "RBAC", "sudo"]
---

Ce lot couvre l’inventaire et le réglage du noyau, la création d’un démon de surveillance, la délégation des tâches d’administration par rôles (RBAC), puis, en option avancée, la compilation d’un noyau personnalisé.

> **Sécurité :** effectuez ces manipulations sur les VM pédagogiques. Pour les modifications système, gardez une console d’administration ouverte et prenez un instantané avant les changements importants.

## Étape 12. Le noyau et ses réglages (TT-12)

### Rappel du cours — chapitre 9 : le noyau

- Le noyau est le seul programme qui parle au matériel ; les programmes passent par des appels système, observables avec `strace`.
- `uname -r` affiche la version. `/boot` contient notamment `vmlinuz`, `initrd.img`, `config` et `System.map` ; `/proc` et `/sys` exposent des informations virtuelles sur le noyau.
- Modules : `lsmod`, `modinfo`, `modprobe` et `modprobe -r`. Dans la configuration du noyau, `y` signifie intégré, `m` signifie module (`.ko`).
- `sysctl` règle le noyau à chaud ; un fichier dans `/etc/sysctl.d/` rend les réglages persistants.

### Question 12.1 (guidée)

Faites l’inventaire du noyau de `srv1` :

```bash
uname -r
ls /boot | grep "$(uname -r)"
grep -E 'CONFIG_(EXT4_FS|E1000|DUMMY)=' "/boot/config-$(uname -r)"
lsmod | tail -n +2 | wc -l
modinfo e1000 | head -3
modinfo ext4 | head -3
cat /proc/cmdline
```

Décodez le numéro de version. Pourquoi `modinfo e1000` affiche-t-il un fichier `.ko` alors que `modinfo ext4` n’en affiche pas ? Pourquoi le support d’ext4 doit-il être intégré (`y`) ?

![Lot D — preuve 5.svg](/images/projects/linux/projet-synthese-linux-lot-d/5.svg)

### Question 12.2 (guidée)

Appliquez les réglages réseau du noyau demandés par l’audit de sécurité :

```bash
sudo nano /etc/sysctl.d/90-tingis.conf
```

Ajoutez dans ce fichier :

```
net.ipv4.ip_forward = 0
net.ipv4.tcp_syncookies = 1
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
```

Chargez-les immédiatement :

```bash
sudo sysctl -p /etc/sysctl.d/90-tingis.conf
```

### Questions 12.3 et 12.4

1. Expliquez chaque réglage en une phrase. Pourquoi `srv1` ne doit-il pas router les paquets (`ip_forward = 0`) ? Vérifiez la persistance après un redémarrage. Aide : recherchez « SYN flood » et « ICMP redirect » ; chaque clé correspond à un fichier sous `/proc/sys/net/`.
2. Comptez les appels système d’une commande simple :

```bash
strace -c ls /srv/data > /dev/null
```

Combien d’appels sont comptés au total ? Pourquoi `ls` ne peut-il pas lire le disque directement ?

### Point de contrôle — étape 12

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Version du noyau | `uname -r` | `6.8.0-xx-generic` ou plus récent | ☐ |
| Module réseau | `lsmod | grep e1000` | `e1000` chargé (carte VirtualBox) | ☐ |
| Réglage actif | `sysctl net.ipv4.tcp_syncookies` | valeur `1` | ☐ |
| Persistance | redémarrer puis `sysctl net.ipv4.conf.all.accept_redirects` | valeur `0` | ☐ |

![Lot D — preuve 26.svg](/images/projects/linux/projet-synthese-linux-lot-d/26.svg)

## Étape 13. Démons et surveillance (TT-13)

### Rappel du cours — chapitre 9 : processus et démons

- Un démon tourne en arrière-plan, sans terminal (`TTY` « ? »), lancé par `systemd` (PID 1, PPID = 1), souvent sous un compte système dédié (`www-data`, `bind`).
- `systemctl start/stop/restart/reload` agit maintenant ; `enable/disable` agit au démarrage ; `enable --now` fait les deux. Après la modification d’une unité, exécutez `daemon-reload`.
- Une unité `.service` comporte les sections `[Unit]`, `[Service]` et `[Install]`.
- Consultez les journaux avec `journalctl -u service` (`-f` en direct, `-b` depuis le démarrage, `-p err` pour les erreurs). Signaux : SIGTERM (15), SIGKILL (9), SIGHUP (1).

### Question 13.1 (guidée)

Observez les démons de `srv1` et complétez le tableau :

```bash
ps -eo pid,ppid,user,tty,comm | grep -E 'PID|named|apache2|cron|sshd'
sudo ss -tulpn
```

| Démon | Utilisateur | PPID | TTY | Port(s) |
| --- | --- | --- | --- | --- |
| `named` |  |  |  |  |
| `apache2` (maître et enfants) |  |  |  |  |
| `cron` |  |  |  |  |
| `sshd` |  |  |  |  |

![Lot D — preuve 8.svg](/images/projects/linux/projet-synthese-linux-lot-d/8.svg)

### Question 13.2 (guidée)

Créez le script de surveillance de `/srv/data` :

```bash
sudo nano /usr/local/bin/tingis-disk-watch.sh
```

Contenu :

```bash
#!/bin/bash
# Démon de surveillance du disque des données /srv/data
SEUIL=${SEUIL:-80}
while true; do
    USAGE=$(df --output=pcent /srv/data | tail -1 | tr -dc '0-9')
    if [ "$USAGE" -ge "$SEUIL" ]; then
        echo "ALERTE : /srv/data utilisé à ${USAGE}% (seuil ${SEUIL}%)"
    else
        echo "OK : /srv/data utilisé à ${USAGE}%"
    fi
    sleep 60
done
```

Créez l’unité systemd :

```bash
sudo chmod 755 /usr/local/bin/tingis-disk-watch.sh
sudo nano /etc/systemd/system/tingis-disk.service
```

```
[Unit]
Description=Surveillance du disque des données (Tingis Transport)
After=local-fs.target

[Service]
Type=simple
ExecStart=/usr/local/bin/tingis-disk-watch.sh
DynamicUser=yes
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Vérifiez et démarrez le service :

```bash
sudo systemd-analyze verify /etc/systemd/system/tingis-disk.service
sudo systemctl daemon-reload
sudo systemctl enable --now tingis-disk
journalctl -u tingis-disk -n 5
```

![Lot D — preuve 11.svg](/images/projects/linux/projet-synthese-linux-lot-d/11.svg)

### Questions 13.3 et 13.4

1. **Crash-test :** relevez le PID (`systemctl show -p MainPID tingis-disk`), tuez le processus avec `sudo kill -9 <PID>`, attendez 6 secondes et relevez le nouveau PID. Recopiez les lignes du journal qui racontent l’incident. Recommencez avec `systemctl stop` : le service est-il relancé ? Pourquoi ? Sous quel utilisateur tourne-t-il (`ps -o user= -p <PID>`) ?
2. **Avancée — timer systemd :** remplacez la ligne cron de la page d’état par un timer, puis comparez les deux solutions.

Créez `/etc/systemd/system/tingis-etat.service` :

```
[Unit]
Description=Page d'état de srv1

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/etat_serveur.sh
```

Créez `/etc/systemd/system/tingis-etat.timer` :

```
[Unit]
Description=Page d'état toutes les 5 minutes

[Timer]
OnBootSec=1min
OnUnitActiveSec=5min

[Install]
WantedBy=timers.target
```

Puis rechargez systemd, activez le timer et vérifiez son prochain déclenchement. Supprimez la ligne `*/5` de la crontab si vous basculez entièrement vers le timer :

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now tingis-etat.timer
systemctl list-timers | grep tingis
sudo crontab -e
```

### Point de contrôle — étape 13

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Activé au démarrage | `systemctl is-enabled tingis-disk` | `enabled` | ☐ |
| Relance automatique | tuer le PID avec `kill -9`, puis `systemctl show -p MainPID tingis-disk` | nouveau PID après quelques secondes | ☐ |
| Journal | `journalctl -u tingis-disk -n 5` | message `OK : /srv/data utilisé à …` | ☐ |
| Moindre privilège | `ps -o user= -p <PID>` | utilisateur dynamique, pas `root` | ☐ |

## Étape 14. Délégation par rôles : RBAC (TT-14)

### Rappel du cours — chapitre 9 : RBAC

- RBAC : les permissions sont attachées à des rôles et les personnes reçoivent des rôles ; sous Linux, un rôle correspond à un groupe et à des règles sudo.
- Une règle sudoers indique QUI, OÙ, EN TANT QUE et QUOI (commandes avec chemins absolus). `Cmnd_Alias` nomme une liste de commandes.
- Utilisez toujours `visudo`, un fichier par politique dans `/etc/sudoers.d/` (nom sans point), et `sudo -l` pour lister les droits.
- Pièges : `ALL`, éditeurs et pagers (par exemple `vim` ou `less`), jokers `*` et scripts modifiables par l’utilisateur.
- Choisissez l’outil le moins permissif qui convient : groupe pour lire, ACL pour écrire, sudo pour une action d’administration.

### Question 14.1 (guidée)

Créez les rôles, affectez les informaticiens et donnez au rôle web l’écriture sur les sites :

```bash
for r in role-web role-dns role-backup; do sudo groupadd "$r"; done
sudo usermod -aG role-web karim
sudo usermod -aG role-dns nadia
sudo usermod -aG role-backup,adm,systemd-journal yassine
sudo setfacl -R -m g:role-web:rwX -m d:g:role-web:rwX /var/www/intranet /var/www/suivi
```

### Question 14.2 (guidée)

Écrivez les règles sudo des rôles avec `visudo`, puis vérifiez la configuration :

```bash
sudo visudo -f /etc/sudoers.d/10-tingis-roles
```

Contenu :

```
# Permissions de chaque rôle
Cmnd_Alias WEB_CMDS = /usr/bin/systemctl reload apache2, \
                      /usr/bin/systemctl restart apache2, \
                      /usr/sbin/apache2ctl configtest, \
                      /usr/sbin/a2ensite, /usr/sbin/a2dissite

Cmnd_Alias DNS_CMDS = /usr/sbin/rndc reload, /usr/sbin/rndc status, \
                      /usr/bin/named-checkconf, /usr/bin/named-checkzone, \
                      sudoedit /etc/bind/db.tingis.internal, \
                      sudoedit /etc/bind/db.192.168.20

Cmnd_Alias BACKUP_CMDS = /usr/local/sbin/sauvegarde.sh

# Affectation des rôles
%role-web ALL = (root) WEB_CMDS
%role-dns ALL = (root) DNS_CMDS
%role-backup ALL = (root) BACKUP_CMDS
```

Validez la syntaxe :

```bash
sudo visudo -c
```

### Question 14.3

Testez chaque rôle. Connectez-vous avec `su - <utilisateur>` pour que les nouveaux groupes soient pris en compte, puis complétez le tableau :

| Utilisateur | Commande | Attendu | Observé |
| --- | --- | --- | --- |
| `karim` | `sudo apache2ctl configtest` | autorisé |  |
| `karim` | `touch /var/www/suivi/test.html` | autorisé (ACL) |  |
| `karim` | `sudo systemctl stop ssh` | refusé |  |
| `nadia` | `sudoedit /etc/bind/db.tingis.internal` | autorisé |  |
| `nadia` | `sudo systemctl reload apache2` | refusé |  |
| `yassine` | `sudo /usr/local/sbin/sauvegarde.sh` | autorisé |  |
| `yassine` | `journalctl -u apache2 -n 5` | autorisé sans sudo |  |
| `yassine` | `sudo crontab -l` | refusé |  |

![Lot D — preuve 19.svg](/images/projects/linux/projet-synthese-linux-lot-d/19.svg)

![Lot D — preuve 20.svg](/images/projects/linux/projet-synthese-linux-lot-d/20.svg)

![Lot D — preuve 21.svg](/images/projects/linux/projet-synthese-linux-lot-d/21.svg)

### Questions 14.4 et 14.5

1. Pourquoi `sauvegarde.sh` doit-il appartenir à `root` et ne pas être modifiable par `yassine` (`ls -l /usr/local/sbin/sauvegarde.sh`) ? Que pourrait-il faire s’il pouvait modifier ce script ? Pourquoi `yassine` n’a-t-il besoin d’aucune règle sudo pour lire les journaux ? Rappel : sudo exécute en root le contenu du fichier tel qu’il existe au moment de l’appel.
2. **Accounting :** retrouvez les refus de la question 14.3 :

```bash
sudo journalctl _COMM=sudo | grep 'not allowed'
```

Recopiez une ligne et identifiez qui, quand, depuis quel terminal et quelle commande. Vérifiez sans vous connecter en tant que `karim` qu’il ne peut pas arrêter SSH :

```bash
sudo -l -U karim /usr/bin/systemctl stop ssh
echo $?
```

Le code `1` indique que la commande est refusée. Ce contrôle pourra être ajouté au script de recette.

### Point de contrôle — étape 14

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Fichier valide | `sudo visudo -c` | `/etc/sudoers.d/10-tingis-roles: parsed OK` | ☐ |
| Droits de Karim | `sudo -l -U karim` | commandes de `WEB_CMDS` | ☐ |
| Refus vérifiable | `sudo -l -U karim /usr/bin/systemctl stop ssh; echo $?` | `1` | ☐ |
| Script protégé | `ls -l /usr/local/sbin/sauvegarde.sh` | propriétaire `root root`, droits `-rwxr-xr-x` | ☐ |
| Traçabilité | `sudo journalctl _COMM=sudo | grep 'not allowed'` | refus horodatés | ☐ |

## Étape 15 (avancée). Compiler un noyau pour le futur matériel (TT-15)

### Rappel du cours — chapitre 9 : compilation du noyau

- Étapes : préparer les outils, télécharger les sources (kernel.org, branche longterm), configurer `.config`, compiler, installer le paquet et redémarrer pour vérifier avec `uname -r`.
- Dans la configuration : `y` = intégré à `vmlinuz`, `m` = module, `n` = absent. Le pilote du disque racine ne doit jamais être absent.
- `localmodconfig` ne conserve que les modules chargés : compilation plus rapide, mais un périphérique absent au moment de la commande risque de ne pas être pris en charge.
- Règle d’or : ne supprimez jamais l’ancien noyau avant que le nouveau ait démarré. Le menu GRUB (« Advanced options ») permet de revenir en arrière.

### Question 15.1 (guidée)

Sur `kernel-lab` (Secure Boot désactivé, 30 Go libres), compilez et installez un noyau suffixé `-tingis`. Remplacez `6.18.44` par la dernière version `6.18.y` disponible indiquée dans le TP :

```bash
sudo apt install -y build-essential libncurses-dev bison flex libssl-dev libelf-dev bc dwarves
VER=6.18.44
wget "https://cdn.kernel.org/pub/linux/kernel/v6.x/linux-${VER}.tar.xz"
tar xf "linux-${VER}.tar.xz"
cd "linux-${VER}"
cp "/boot/config-$(uname -r)" .config
scripts/config --set-str LOCALVERSION "-tingis"
scripts/config --disable SYSTEM_TRUSTED_KEYS --disable SYSTEM_REVOCATION_KEYS
yes "" | make localmodconfig
time make -j"$(nproc)" bindeb-pkg
sudo apt install ../linux-image-"${VER}"-tingis_*.deb
sudo reboot
```

Après redémarrage :

```bash
uname -r
```

![Lot D — preuve 29.svg](/images/projects/linux/projet-synthese-linux-lot-d/29.svg)

### Question 15.2

Affichez le menu GRUB en réglant `GRUB_TIMEOUT_STYLE=menu` et `GRUB_TIMEOUT=5` dans `/etc/default/grub`, puis exécutez `sudo update-grub`. Démarrez sur l’ancien noyau et vérifiez sa version avec `uname -r`, puis revenez au noyau `-tingis`.

Comparez la durée de compilation et le nombre de modules des deux noyaux :

```bash
find /lib/modules/<version> -name '*.ko*' | wc -l
```

### Point de contrôle — étape 15

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Nouveau noyau | `uname -r` | version `6.18.x-tingis` | ☐ |
| Paquet installé | `dpkg -l | grep tingis` | paquet `linux-image-…-tingis` | ☐ |
| Retour possible | menu GRUB → Advanced options | ancien noyau listé et démarrable | ☐ |