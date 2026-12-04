---
title: "Projet de synthèse Linux — Lot B"
description: "Durcissement et automatisation d’un serveur Ubuntu : PAM, verrouillage des comptes, SSH, scripts Bash, sauvegardes et planification avec cron et at."
date: 2026-12-04
status: Active
featured: false
stack: ["PAM", "SSH", "Bash", "Cron", "Sauvegardes"]
---

## Étape 6. Sécuriser l’accès : AAA, PAM, NSS et SSH

> **Demande de l’agence (TT-06) :** les mots de passe doivent être complexes, la connexion SSH directe en root doit être interdite, et les échecs de connexion doivent être journalisés. Le serveur doit ainsi résister au devinage de mots de passe et laisser une trace de chaque tentative.

### Question 6.1 (guidée)

 Imposez une politique de mots de passe (10 caractères minimum, 3 classes de
caractères) et vérifiez-la.

**Explication :** TT-06 exige des mots de passe complexes. Sous Linux, ce contrôle est assuré par PAM : le module `pam_pwquality` est appelé à chaque changement de mot de passe (`passwd`) et refuse ceux qui sont trop faibles. Ici, `minlen = 10` impose 10 caractères minimum et `minclass = 3` impose au moins 3 classes parmi les majuscules, minuscules, chiffres et symboles. `pwscore` permet de tester la qualité d’un mot de passe sans changer celui d’un compte.

### Mise en place

```bash
sudo apt update
sudo apt install -y libpam-pwquality libpwquality-tools
sudo nano /etc/security/pwquality.conf
```

Dans `/etc/security/pwquality.conf`, ajouter ou décommenter :

```
minlen = 10
minclass = 3
```

### Vérification de PAM et des mots de passe

Vérifier que le module est appelé dans la configuration PAM :

```bash
grep -n 'pam_pwquality.so' /etc/pam.d/common-password
```

Si aucune ligne n’apparaît, ajouter `password requisite pam_pwquality.so retry=3` avant la ligne `pam_unix.so` dans `/etc/pam.d/common-password`.

Tester la qualité :

```bash
printf '%s\n' 'court1' | pwscore
printf '%s\n' 'Tingis-2026!' | pwscore
```

Le mot de passe court doit être refusé ou obtenir un score insuffisant. `Tingis-2026!` contient au moins trois classes (majuscules, minuscules, chiffres et symbole).

Pour vérifier le refus par PAM, utilisons un compte de laboratoire (par exemple `salma`) et essayons `abc12` lors du changement de mot de passe.

```bash
su - salma -c passwd # essayez abc12 : refusé
```

![Lot B — preuve 1.png](/images/projects/linux/projet-synthese-linux-lot-b/1.png)

**`motdepasselong`** , aussi échoue car on qu’une seule classe de caractère (miniscule)

### Question 6.2 (guidée, avancée)

 Verrouillez un compte pendant 2 minutes après 3 échecs avec
pam_faillock. `Gardez une console root ouverte pendant toute la manipulation.`

**1. Sauvegarde**

```bash
sudo cp /etc/pam.d/common-auth /root/common-auth.bak
```

Copions le fichier PAM d’origine dans `/root`  pour que si  nous le cassons, nous le restaurons avec `cp /root/common-auth.bak /etc/pam.d/common-auth`. Cette sauvegarde est là pour que notre session root de secours puisse annuler les modifications.

**2. Paramètres de verrouillage**

```bash
sudo nano /etc/security/faillock.conf
```

Ajouter ou décommenter :

- `deny = 3` : le compte est verrouillé après **3 échecs** de mot de passe.
- `unlock_time = 120` : le verrou dure **120 secondes** (2 minutes), puis se lève tout seul.

**3. Branchement dans l’authentification**

```bash
sudo nano /etc/pam.d/common-auth
```

Les lignes forment un sandwich autour de `pam_unix`, qui est la vérification du mot de passe :

![Lot B — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-b/2.png)

| Ligne | Rôle |
| --- | --- |
| `auth requisite pam_faillock.so preauth` | **Avant** la vérification : si le compte est déjà verrouillé, refuse tout de suite, sans même tester le mot de passe |
| `auth [success=1 default=ignore] pam_unix.so nullok` | Vérifie le mot de passe. Cette ligne **existe déjà** : ne pas dupliquer . Si le mot de passe est bon, elle saute 1 ligne (l’`authfail`) |
| `auth [default=die] pam_faillock.so authfail` | Mot de passe faux : enregistre l’**échec** et refuse |
| `auth sufficient pam_faillock.so authsucc` | Mot de passe bon : **remet le compteur d’échecs à zéro** |

**4. Prise en compte du verrou**

bash

```bash
sudo nano /etc/pam.d/common-account
```

Ajouter à la fin `account required pam_faillock.so`. Cette ligne fait appliquer le verrou au moment de valider le compte. Sans elle, le compteur compte les échecs mais la connexion n’est pas bloquée.

Attention : la commande `pam-auth-update` réécrit common-auth ;
refaire la modification après chaque mise à jour de PAM. En cas de blocage, restaurer /root/common-auth.bak depuis la console root.

Depuis poste1, tentez trois connexions ssh
[salma@192.168.20.10](mailto:salma@192.168.20.10) avec un mauvais mot de passe, puis le bon. Que se passe-t-il ? Consultez sudo faillock
--user salma, puis débloquez avec sudo faillock --user salma --reset.

![Lot B — preuve 3.png](/images/projects/linux/projet-synthese-linux-lot-b/3.png)

![Lot B — preuve 4.png](/images/projects/linux/projet-synthese-linux-lot-b/4.png)

![Lot B — preuve 5.png](/images/projects/linux/projet-synthese-linux-lot-b/5.png)

**Notre configuration fonctionne.** Nos captures le montrent, mais notre test a dépassé les 2 minutes.

**Chronologie**

| Heure (UTC) | Événement |
| --- | --- |
| 12:57:27, 12:57:36, 12:57:42 | Les 3 échecs sont enregistrés par `faillock` (le `00:57` de l’affichage est la même heure en format 12 h) |
| 12:57:42 + 120 s = **12:59:42** | Fin du verrou (`unlock_time = 120`) |
| **12:59:57** | notre connexion avec le bon mot de passe, indiquée dans « System information as of … 12:59:57 » |

Notre bonne connexion est arrivée **15 secondes après la fin du verrou**, donc elle a été acceptée normalement. Les 3 lignes `V` dans `faillock` prouvent que `deny = 3` est pris en compte, et le compteur n’est remis à zéro qu’après cette connexion réussie (`authsucc`).

Dans la 1re capture, le message `Permission denied (publickey,password)` après 3 essais est un comportement normal de ssh, qui n’accepte que 3 saisies par connexion. Il ne vient pas du verrou.

![Lot B — preuve 6.png](/images/projects/linux/projet-synthese-linux-lot-b/6.png)

![Lot B — preuve 7.png](/images/projects/linux/projet-synthese-linux-lot-b/7.png)

![Lot B — preuve 8.png](/images/projects/linux/projet-synthese-linux-lot-b/8.png)

**Cette fois-ci nous avons enchaîné 3 connexions fausses suivis de 3 connexions vraies , `mais les 3 connexions vrai ont quand-même échouée`  preuve que le verrou a fonctionné**

### Question 6.3 (guidée)

 Durcissez le serveur SSH dans un fichier séparé.

**1. Créer le fichier de configuration SSH**

```bash
sudo nano /etc/ssh/sshd_config.d/10-tingis.conf
```

Ouvrir (ou créer) un fichier de réglages personnalisé pour le serveur SSH. Les fichiers de `sshd_config.d/` sont lus automatiquement, donc il n’est pas nécessaire de modifier le fichier principal. Y écrire :

- `PermitRootLogin no` : interdire la connexion SSH directe en `root`.
- `MaxAuthTries 3` : limiter à 3 essais de mot de passe par connexion.
- `LoginGraceTime 30` : laisser 30 secondes pour s’authentifier avant de fermer la connexion.

**2. Tester puis redémarrer**

```bash
sudo sshd -t && sudo systemctl restart ssh
```

- `sshd -t` : vérifier la syntaxe de la configuration, sans rien appliquer.
- `&&` : n’exécuter la suite que si le test a réussi.
- `systemctl restart ssh` : redémarrer le service pour appliquer les nouveaux réglages.

**3. Vérifier les valeurs actives**

```bash
sudo sshd -T | grep -E "permitrootlogin|maxauthtries"
```

- `sshd -T` : afficher la configuration réellement appliquée.
- `grep -E` : filtrer les deux lignes utiles.

![Lot B — preuve 9.png](/images/projects/linux/projet-synthese-linux-lot-b/9.png)

Question 6.4

 Traçabilité : retrouvez les échecs de connexion et le refus de root dans **`sudo journalctl -u
ssh -n 30`** (ou /var/log/auth.log). Utilisez aussi last et sudo lastb. Classez ensuite chaque mécanisme de cette étape dans le triplet AAA.

![Lot B — preuve 10.png](/images/projects/linux/projet-synthese-linux-lot-b/10.png)

**Classement AAA**

| Mécanisme  | Triplet AAA | Pourquoi |
| --- | --- | --- |
| `pam_pwquality` (complexité du mot de passe) | **Authentification** | renforce la preuve d’identité |
| `pam_faillock` (verrou après 3 échecs) | **Authentification** | protège contre le devinage de mot de passe |
| `PermitRootLogin no`, `MaxAuthTries`, `LoginGraceTime` | **Authentification** | contrôle la façon de se connecter en SSH |
| `sudo`, droits, ACL (étapes précédentes) | **Autorisation** | décide ce que l’utilisateur a le droit de faire |
| `journalctl`, `/var/log/auth.log`, `last`, `lastb` | **Accounting** (traçabilité) | enregistre qui a fait quoi, quand et d’où |

### Question 6.5

 NSS : quelles sources la commande **`getent passwd salma`** interroge-t-elle (ligne passwd:
de /etc/nsswitch.conf) ? Pourquoi les applications n’ont-elles pas besoin de savoir si un compte vient d’un fichier ou d’un annuaire LDAP ?

La commande intérroge files( /etc/shadow  , puis /etc/passwd) , puis systemd

 Les applications utilisent des fonctions de la bibliothèque C (`getpwnam`...) et ne connaissent pas la source ; NSS, configuré dans `nsswitch.conf`, interroge les sources dans l’ordre (fichiers, puis LDAP) et renvoie un résultat au même format, donc on change de source sans toucher aux applications.

Point de contrôle — étape 6

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| **Mot de passe faible refusé** | `echo "court1" | pwscore` | « shorter than 10 characters » | OK |
| **Verrouillage (avancé)** | `sudo faillock --user salma` | 3 échecs listés ; connexion refusée | OK |
| **Root interdit en SSH** | `sudo sshd -T | grep permitrootlogin` | `permitrootlogin no` | OK |
| **Traçabilité** | `sudo journalctl -u ssh -n 30` | échecs et refus horodatés | OK |

## Étape 7. Scripts d’administration

> **Demande de l’agence (TT-07) :** les comptes des employés doivent être créés automatiquement à partir d’un fichier CSV, sans les saisir un par un. Les données doivent aussi être sauvegardées par un script qui horodate chaque archive et supprime les plus anciennes.

### Question 7.1 (guidée)

 Créez la liste des employés et le script de création de comptes, puis exécutez-le
deux fois de suite.

Le but est de créer les 8 comptes automatiquement à partir d’un fichier CSV. `salma` et `elamrani` existent déjà : le script doit donc les **ignorer** (c’est le test de la 2e exécution).

**1. Le fichier CSV**

bash

```bash
mkdir -p ~/projet_tingis && nano ~/projet_tingis/agents.csv
```

Contenu (une ligne par employé, séparateur `;`) :

```
# login;nom complet;service
salma;Salma Idrissi;compta
omar;Omar Tazi;compta
hamid;Hamid Ouazzani;exploitation
rachid;Rachid Bennani;exploitation
elamrani;Leila El Amrani;direction
karim;Karim Fassi;informatique
nadia;Nadia Chraibi;informatique
yassine;Yassine Alami;informatique
```

**2. Le script**

```bash
sudo nano /usr/local/sbin/creer_comptes.sh
```

```bash
#!/bin/bash
# creer_comptes.sh - crée les comptes de l'agence à partir d'un fichier CSV
# Usage : sudo creer_comptes.sh agents.csv

umask 077                                   # fichiers créés lisibles par root seul

JOURNAL=/var/log/creer_comptes.log
FICHIER=${1:?Usage : $0 fichier.csv} # est ce que $1 existe , sinon usage : ......

[ -r "$FICHIER" ] || { echo "Fichier $FICHIER illisible" >&2; exit 2; } # est ce que le chemin existe
[ "$(id -u)" -eq 0 ] || { echo "À lancer avec sudo" >&2; exit 3; }

crees=0; ignores=0

while IFS=';' read -r login nom groupe; do
    [[ -z "$login" || "$login" == \#* ]] && continue    # lignes vides et commentaires

    if id "$login" >/dev/null 2>&1; then
        echo "$(date +%F_%T) EXISTE  $login" >> "$JOURNAL"
        ignores=$((ignores + 1)); continue
    fi

    mdp=$(openssl rand -base64 12)              # mot de passe provisoire aléatoire
    useradd -m -s /bin/bash -c "$nom" -G "$groupe,personnel" "$login"
    echo "$login:$mdp" | chpasswd
    chage -d 0 -M 90 -W 7 "$login"              # changement imposé à la 1re connexion
    echo "$login ; $mdp" >> /root/mdp_provisoires.txt
    echo "$(date +%F_%T) CRÉÉ    $login ($groupe)" >> "$JOURNAL"
    crees=$((crees + 1))
done < "$FICHIER"

echo "Bilan : $crees compte(s) créé(s), $ignores ignoré(s)."
```

| Bloc | Rôle |
| --- | --- |
| `umask 077` | les fichiers créés (journal, mots de passe) ne sont lisibles que par root |
| `FICHIER=${1:?Usage...}` | exige un argument, sinon affiche le message et s'arrête |
| `[ -r "$FICHIER" ] || { ...; exit 2; }` | quitte avec le code 2 si le CSV est illisible |
| `[ "$(id -u)" -eq 0 ] || { ...; exit 3; }` | quitte avec le code 3 si on n'est pas root |
| `while IFS=';' read -r login nom groupe` | lit le CSV ligne par ligne, en découpant sur `;` |
| `[[ -z "$login" || "$login" == \#* ]] && continue` | saute les lignes vides et les commentaires |
| `if id "$login" ...` | si le compte existe déjà, le journalise (`EXISTE`) et passe au suivant |
| `openssl rand -base64 12` | génère un mot de passe provisoire aléatoire |
| `useradd -m -s /bin/bash -c "$nom" -G "$groupe,personnel"` | crée le compte avec son dossier personnel et ses deux groupes secondaires |
| `chpasswd` | applique le mot de passe |
| `chage -d 0 -M 90 -W 7` | changement obligatoire à la 1re connexion, validité 90 jours, alerte 7 jours |
| `>> /root/mdp_provisoires.txt` | garde les mots de passe provisoires dans un fichier réservé à root |

**3. Droits, syntaxe, exécution**

```bash
sudo chmod 750 /usr/local/sbin/creer_comptes.sh
```

On donne  750 en permissions sur le script  en droit absolue au root , même le groupe propriétaire ne peut pas modifier le script , les autre n’ ont aucun  accès

```bash
sudo bash -n /usr/local/sbin/creer_comptes.sh && echo "syntaxe OK"
```

`bash -n` vérifie la syntaxe sans exécuter le script , si la syntaxe est correcte on obtient syntaxe ok

![Lot B — preuve 11.png](/images/projects/linux/projet-synthese-linux-lot-b/11.png)

```bash
sudo /usr/local/sbin/creer_comptes.sh ~/projet_tingis/agents.csv
```

Première exécution du script

![Lot B — preuve 12.png](/images/projects/linux/projet-synthese-linux-lot-b/12.png)

Le bilan montre 6 comptes crée et 2 ignorés , probablement salma et elamrani

```bash
sudo /usr/local/sbin/creer_comptes.sh ~/projet_tingis/agents.csv   # 2e fois
```

![Lot B — preuve 14.png](/images/projects/linux/projet-synthese-linux-lot-b/14.png)

Le bilan pour la deuxieme exécuttion montre 0  compte crée et 8 ignorés . donc , le scripts ne recrée pas un compte existant

```bash
sudo tail /var/log/creer_comptes.log
```

lister les logs générés par le script

![Lot B — preuve 15.png](/images/projects/linux/projet-synthese-linux-lot-b/15.png)

première exécution:

les logs montrent effectivement EXISTE  pour salma et elamrani horodatés , et CRÉÉ pour les nouveaux comptes .

Et pour la deuxieme exécution les logs montres EXISTE partout. preuve de non répétition.

### Question 7.2

 Expliquez le rôle de `IFS=';' read -r`, de  `[[ "$login" == \#*` , de `open ssl rand` et  `umask 077`  ? Appliquez ensuite les quotas de l’étape 5 à tous les employés.

`IFS=';' read -r`  : cette instruction dit au système de considérer ; comme séparateur pour savoir quelle partie de la ligne mettre dans la variable correspondante

 `[[ "$login" == \#*`  vérifie si  la ligne commence par #

`open ssl rand`  génère des octets  aléatoires

  `umask 077`   : umask par défaut pour les fichier crées par le script , pour permettre au root seul de les lire

**Application des quota aux reste :**

**Explication :** le script `creer_comptes.sh` crée les comptes mais ne fixe aucun quota. Or TT-05 demande 200/250 Mo pour chaque employé, alors que seuls `salma` et `elamrani` avaient été traités à l’étape 5. La boucle `for` applique donc la même limite aux six autres comptes créés par le script.

```bash
for employee in omar hamid rachid karim nadia yassine; do sudo quotatool -u $employee -bq 200M -l 250M /srv/data; done

```

![Lot B — preuve image.png](/images/projects/linux/projet-synthese-linux-lot-b/image.png)

![Lot B — preuve image-1.png](/images/projects/linux/projet-synthese-linux-lot-b/image-1.png)

### Question 7.3

 Écrivez /usr/local/sbin/sauvegarde.sh : il archive /srv/data (ACL comprises) dans
/var/backups/agence sous un nom horodaté, affiche OK ou ÉCHEC, supprime les archives de plus de 7 jours et renvoie un code de retour exploitable.

script :

```bash
#!/bin/bash
# sauvegarde.sh - archive /srv/data (ACL comprises) avec rotation
# Code de retour : 0 = sauvegarde réussie, 1 = échec

SOURCE=/srv/data
DEST=/var/backups/agence
GARDER=7                                     # jours de conservation

ARCHIVE="$DEST/data_$(date +%F_%H%M).tar.gz"

mkdir -p "$DEST" && chmod 700 "$DEST"

if tar --acls -czf "$ARCHIVE" -C "$(dirname "$SOURCE")" "$(basename "$SOURCE")" 2>/dev/null; then
    echo "$(date +%F_%T) OK     $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"
else
    echo "$(date +%F_%T) ÉCHEC  $ARCHIVE" >&2
    rm -f "$ARCHIVE"                         # supprime l'archive incomplète
    exit 1
fi

# Rotation : supprime les archives de plus de $GARDER jours
find "$DEST" -name 'data_*.tar.gz' -mtime +"$GARDER" -print -delete

exit 0
```

dirname  “$SOURCE” = dossier parent  de source —> /srv

basename  “$SOURCE” = dernier élement du chemin —> data

`--acl` inclu les ACL POSIX pour qu’il ne disparaîssent pas à la décompression

 `-print`  Afficher le chemin de l’archive supprimée

 Si `tar` renvoie 0, l'archive est valide. S'il renvoie 1 ou 2 (fichier illisible, disque plein, droits insuffisants), on passe dans le `else`, qui affiche ÉCHEC et fait `exit 1`.

Le script doit appartenir à root et ne pas être modifiable par les autres : sudo chown root:root …, sudo chmod 755

```bash
sudo nano /usr/local/sbin/sauvegarde.sh
sudo chown root:root /usr/local/sbin/sauvegarde.sh
sudo chmod 755 /usr/local/sbin/sauvegarde.sh
sudo /usr/local/sbin/sauvegarde.sh
echo "code de retour : $?"
ls -lh /var/backups/agence
```

![Lot B — preuve image-2.png](/images/projects/linux/projet-synthese-linux-lot-b/image-2.png)

Question 7.4

 Testez la rotation et la restauration : créez une fausse archive ancienne (sudo touch -d
"10 days ago" /var/backups/agence/data_2026-01-01_0000.tar.gz), relancez le script et vérifiez sa
suppression. Restaurez ensuite la dernière archive dans /tmp/restauration (tar --acls -xzpf … -C
/tmp/restauration) et comparez getfacl sur compta avant et après

**Explication :** une sauvegarde n’a de valeur que si on sait la restaurer. Ce test vérifie deux choses : la **rotation** (`touch -d "10 days ago"` fabrique un fichier daté de 10 jours, que `find -mtime +7` doit supprimer) et la **restauration** avec les ACL conservées (options `--acls` et `-p`). On restaure dans `/tmp/restauration` et non dans `/srv/data`, pour ne pas écraser les données en production.

![Lot B — preuve 19.png](/images/projects/linux/projet-synthese-linux-lot-b/19.png)

La fausse archive a bel et bien été supprimée des backups

![Lot B — preuve image-3.png](/images/projects/linux/projet-synthese-linux-lot-b/image-3.png)

Les ACL sont exactement les même après la décompresssion

Point de contrôle

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| **Comptes du CSV** | `getent group personnel` | les 8 employés listés | OK |
| **Changement imposé** | `sudo chage -l rachid` | password must be changed | OK |
| **Script relançable** | 2e exécution du script | Bilan : 0 compte(s) créé(s) | OK |
| **Sauvegarde** | `sudo ls -lh /var/backups/agence` | `data_AAAA-MM-JJ_HHMM.tar.gz` | OK |
| **Rotation** | archive datée de 10 jours | supprimée par le script | OK |

![Lot B — preuve 21.png](/images/projects/linux/projet-synthese-linux-lot-b/21.png)

## Étape 8. Planifier les tâches

> **Demande de l’agence (TT-08) :** la sauvegarde doit se lancer toute seule chaque nuit, et une page d’état du serveur doit être mise à jour toutes les 5 minutes. Plus personne n’a à y penser : le serveur s’en charge.

### Question 8.1 (guidée)

 Créez le script de page d’état du serveur, puis planifiez la sauvegarde chaque
nuit à 23 h 30 et la page d’état toutes les 5 minutes.

script :

```bash
#!/bin/bash
# etat_serveur.sh - page publiée sur http://suivi.tingis.internal/etat.html (étape 11)

PAGE=/var/www/suivi/etat.html

{
  echo "<html><head><meta charset='utf-8'><title>État de srv1</title></head><body>"
  echo "<h1>État du serveur srv1</h1>"
  echo "<p>Mise à jour : $(date '+%d/%m/%Y %H:%M')</p>"
  echo "<p>Allumé depuis : $(uptime -p)</p>"
  echo "<pre>$(df -h /srv/data | tail -1)</pre>"
  echo "</body></html>"
} > "$PAGE.tmp" && mv "$PAGE.tmp" "$PAGE"
```

```bash
sudo mkdir -p /var/www/suivi
sudo nano /usr/local/sbin/etat_serveur.sh
sudo chmod 755 /usr/local/sbin/etat_serveur.sh
sudo crontab -e
```

![Lot B — preuve 22.png](/images/projects/linux/projet-synthese-linux-lot-b/22.png)

```bash
sudo crontab -l
```

pour lister les tâches

**Explication :** TT-08 demande deux tâches automatiques : la sauvegarde de `/srv/data` chaque nuit, sans intervention, et une page d’état toujours à jour, générée par `etat_serveur.sh` et servie par Apache à l’étape 11 (`suivi.tingis.internal`). C’est `cron` qui les lance. Chaque ligne du crontab commence par 5 champs : minute, heure, jour du mois, mois, jour de la semaine. `30 23 * * *` signifie « tous les jours à 23 h 30 » et `*/5 * * * *` « toutes les 5 minutes ». On utilise le crontab de root (`sudo crontab -e`) pour pouvoir lire tout `/srv/data` et écrire dans `/var/www/suivi`.

### Question 8.2

 Pour tester sans attendre la nuit, ajoutez une ligne qui lance la sauvegarde à la minute
suivante, vérifiez le résultat, puis supprimez la ligne. Pourquoi etat_serveur.sh écrit-il dans un fichier
.tmp avant de le renommer ?

Ajout de la ligne

![Lot B — preuve 23.png](/images/projects/linux/projet-synthese-linux-lot-b/23.png)

![Lot B — preuve 24.png](/images/projects/linux/projet-synthese-linux-lot-b/24.png)

La config fonctionne et cron exécute bien notre script à la minute .

 Pourquoi etat_serveur.sh écrit-il dans un fichier
.tmp avant de le renommer ?

Pour que la page ne soit **jamais publiée à moitié écrite**. C'est une écriture « atomique ».

<u>**Le problème sans fichier temporaire**</u>

Si le script écrivait directement dans `etat.html` (`} > "$PAGE"`), le fichier serait d'abord **vidé**, puis rempli ligne par ligne. Pendant ce court instant, un visiteur qui ouvre `http://suivi.tingis.internal/etat.html`  peut recevoir une page vide ou tronquée (par exemple sans la balise `</body>`). Si le script plante en cours de route, la page reste cassée jusqu'au prochain passage de cron, 5 minutes plus tard.

**La solution**

1. Le script écrit tout dans `etat.html.tmp`, que personne ne consulte.
2. Le `&&` ne lance `mv` que si l'écriture a **réussi** ; en cas d'échec, l'ancienne page reste en place.
3. `mv "$PAGE.tmp" "$PAGE"` remplace l'ancienne page en une seule opération. Sur un même système de fichiers, ce renommage est **atomique** : un visiteur voit soit l'ancienne page complète, soit la nouvelle page complète, jamais un état intermédiaire.

**Pourquoi le `.tmp` est dans le même dossier**

Le renommage n'est atomique que sur le **même système de fichiers**. Avec `$PAGE.tmp`, le fichier est créé à côté de la page finale, donc dans `/var/www/suivi`. Un fichier temporaire placé dans `/tmp` (autre partition éventuelle) obligerait `mv` à copier, ce qui n'est plus atomique.

### Question 8.3

 Avec at, programmez une sauvegarde exceptionnelle dans 3 minutes, puis une seconde
que vous annulez avant son exécution.

**Explication :** `cron` sert aux tâches qui se répètent ; `at` sert à une tâche exécutée **une seule fois**, à une heure donnée (ici « dans 3 minutes »), par exemple une sauvegarde exceptionnelle avant une opération risquée. On place la tâche dans la file d’attente avec `at`, on liste les tâches en attente avec `atq` et on en annule une avec `atrm` suivie de son numéro. Le démon `atd` exécute les tâches à l’heure prévue.

![Lot B — preuve 25.png](/images/projects/linux/projet-synthese-linux-lot-b/25.png)

![Lot B — preuve 26.png](/images/projects/linux/projet-synthese-linux-lot-b/26.png)

![Lot B — preuve 28.png](/images/projects/linux/projet-synthese-linux-lot-b/28.png)

### Question 8.4

 Seuls root et karim doivent pouvoir utiliser cron. Mettez en place /etc/cron.allow et
vérifiez le refus pour salma (sudo -u salma crontab -l).

![Lot B — preuve 29.png](/images/projects/linux/projet-synthese-linux-lot-b/29.png)

dans /etc/cron.allow on ajoute root et karim , les seuls autorisés à utiliser cron

Résultat attendu : `no crontab for karim`. Ce message est normal : karim a le droit d'utiliser cron, mais n'a pas encore de tâche planifiée. Pour root, `sudo crontab -l` doit toujours afficher vos deux lignes de la Q8.1.

```bash
sudo chmod 640 /etc/cron.allow
```

Mettre la permission pour permettre qu’au root de modifier le fichier

point de contrôle

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| **Crontab de root** | `sudo crontab -l` | 2 lignes (23:30 et `*/5`) | OK |
| **Exécution réelle** | `journalctl -u cron -n 5` | lignes CMD avec `sauvegarde.sh` | OK |
| **Page d'état** | `ls -l /var/www/suivi/etat.html` | modifiée il y a moins de 5 min | OK |
| **Tâche ponctuelle** | `sudo atq` | tâche listée, puis exécutée | OK |
| **Restriction** | `sudo -u salma crontab -l` | not allowed to use this program | OK |

![Lot B — preuve 30.png](/images/projects/linux/projet-synthese-linux-lot-b/30.png)