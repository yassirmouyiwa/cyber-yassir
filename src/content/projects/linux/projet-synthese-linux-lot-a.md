---
title: "Projet de synthèse Linux — Lot A"
description: "Mise en service du socle d’un serveur de PME sous Ubuntu Server : réseau fixe, stockage ext4, comptes, permissions ACL et quotas disque."
date: 2026-12-04
status: WIP
featured: true
stack: ["Ubuntu Server 24.04", "Netplan", "ext4", "ACL POSIX", "Quotas"]
---

## Mettre en service le serveur d’une PME

### Objectifs
- mobiliser dans un projet unique toutes les notions Linux du module : réseau, systèmes de fichiers, comptes,
droits, quotas, sécurité (AAA, PAM, NSS, ACL), scripts, planification, DNS, SFTP, Apache, noyau, démons
et RBAC ;
- construire un serveur d’entreprise étape par étape, en validant chaque étape à l’aide d’un point de contrôle ;
- relier chaque commande à la notion du cours qui la justifie, en ouvrant chaque étape par un rappel ;
- automatiser l’administration à l’aide de scripts planifiés : création de comptes, sauvegarde, page d’état
et recette ;
- livrer le serveur et le défendre devant un « client » à l’aide d’une grille de recette et d’une soutenance.

## Contexte professionnel : Tingis Transport SARL

Tingis Transport, filiale de Rif Logistique, ouvre une agence à Tanger : douze salariés répartis entre la
direction, la comptabilité, l’exploitation (planification des tournées) et l’informatique. Les trois machines
sont installées avec Ubuntu Server 24.04, sans aucune configuration. La directrice, Mme El Amrani, vous
confie la mise en service complète du serveur srv1. Le domaine interne sera tingis.internal (suffixe réservé
par l’ICANN aux réseaux privés).

| Login | Nom | Service | Particularité |
| --- | --- | --- | --- |
| elamrani | Leila El Amrani | direction | lit les dossiers de la comptabilité |
| salma, omar | Salma Idrissi, Omar Tazi | compta | dossier partagé de la comptabilité |
| hamid, rachid | Hamid Ouazzani, Rachid Bennani | exploitation | quota de groupe |
| karim | Karim Fassi | informatique | webmaster (rôle web) |
| nadia | Nadia Chraibi | informatique | responsable réseau (rôle DNS) |
| yassine | Yassine Alami | informatique | stagiaire (rôle sauvegarde, lecture des journaux) |
| partenaire | transporteur | partenaire externe | dépôt SFTP uniquement |

| Exigence | Demande | Critère d’acceptation |
| --- | --- | --- |
| TT-01 | Adresses fixes | chaque VM garde son IP après redémarrage et joint les deux autres. |
| TT-02 | Disque des données | un second disque ext4 est monté sur /srv/data à chaque démarrage. |
| TT-03 | Comptes et groupes | les groupes de service existent ; changement de mot de passe imposé. |
| TT-04 | Dossiers de service | chaque service n’accède qu’à son dossier ; la direction lit la compta. |
| TT-05 | Quotas | 200/250 Mo par employé ; « Disk quota exceeded » au-delà. |
| TT-06 | Sécurité des accès | mots de passe complexes ; root interdit en SSH ; échecs journalisés. |
| TT-07 | Scripts d’administration | comptes créés depuis un CSV ; sauvegarde horodatée avec rotation. |
| TT-08 | Planification | sauvegarde chaque nuit ; page d’état toutes les 5 minutes. |
| TT-09 | DNS interne | srv1 et srv2 résolvent tous les noms ; transferts réservés à srv2. |
| TT-10 | Dépôt SFTP | le partenaire dépose ses fichiers, enfermé, sans shell, sous quota. |
| TT-11 | Sites web | intranet en HTTPS avec zone protégée ; suivi affiche la page d’état. |
| TT-12 | Noyau | inventaire réalisé ; réglages réseau du noyau persistants. |
| TT-13 | Surveillance | un démon surveille /srv/data et redémarre seul après un plantage. |
| TT-14 | Délégation (RBAC) | chaque informaticien a exactement les droits de son rôle ; refus tracés. |
| TT-15 | Noyau personnalisé (avancé) | un noyau « -tingis » démarre ; retour arrière démontré. |

## Architecture du laboratoire

| VM / nom d’hôte | Rôle | IP |
| --- | --- | --- |
| srv1 | Serveur principal : partages, DNS maître, SFTP, Apache, sauvegardes, surveillance | 192.168.20.10 |
| srv2 | DNS secondaire (copie automatique de la zone) | 192.168.20.11 |
| poste1 | Poste d’un employé : tests avec dig, curl, sftp, ssh et le navigateur | 192.168.20.50 |
| kernel-lab | Clone de srv1 pour la compilation du noyau (étape 15, avancée) | 192.168.20.12 |

**Le réseau est configurer en NAT**  

## Étape 1. Réseau : des adresses fixes

> **Demande de l’agence (TT-01) :** chaque VM doit garder la même adresse IP après un redémarrage et pouvoir joindre les deux autres. Tous les services de l’agence (DNS, partages, dépôt SFTP) seront retrouvés par leur adresse : elle ne doit donc jamais changer.

### Question 1.1 (guidée)

 Donnez son nom à chaque VM, puis fixez l’adresse de srv1 avec netplan.

```bash
sudo hostnamectl set-hostname srv1
```

**Explication :** `hostnamectl set-hostname` donne à la VM son nom d’hôte (`srv1`, `srv2`, `poste1`). Ce nom permet de reconnaître chaque machine dans l’invite du terminal, dans les journaux et, plus tard, dans le DNS interne (étape 9).

```bash
sudo nano /etc/netplan/50-cloud-init.yaml
```

![Lot A — preuve 1.png](/images/projects/linux/projet-synthese-linux-lot-a/1.png)

```bash
sudo netplan try
```

**Explication :** l’exigence TT-01 demande que chaque VM garde la même IP après un redémarrage. Avec une adresse obtenue par DHCP, elle peut changer ; le fichier YAML de netplan (`/etc/netplan/50-cloud-init.yaml`) permet de la fixer, avec la passerelle et les serveurs DNS. `netplan try` applique la configuration pendant 120 secondes puis revient automatiquement en arrière si on ne la confirme pas : on ne perd donc pas l’accès à la VM en cas d’erreur. `netplan apply`, lui, applique directement, sans filet de sécurité.

**Faire pareil avec poste1 et srv2**

### Question 1.2

Depuis chaque VM, vérifiez que les deux autres et Internet sont joignables.

**srv1**

![Lot A — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-a/2.png)

**srv2**

![Lot A — preuve 3.png](/images/projects/linux/projet-synthese-linux-lot-a/3.png)

**poste1**

![Lot A — preuve 4.png](/images/projects/linux/projet-synthese-linux-lot-a/4.png)

**Le serveur DNS 8.8.8.8 sera remplacé
par srv1 à l’étape 9.**

### Question 1.3

 Calculez l’adresse du réseau, l’adresse de diffusion et le nombre d’hôtes possibles pour
192.168.20.10/24.

 Pourquoi un serveur doit-il avoir une adresse fixe ?

```bash
sudo apt install -y ipcalc && ipcalc 192.168.20.10/24
```

```bash
Address:   192.168.20.10        11000000.10101000.00010100. 00001010
Netmask:   255.255.255.0 = 24   11111111.11111111.11111111. 00000000
Wildcard:  0.0.0.255            00000000.00000000.00000000. 11111111
=>
Network:   192.168.20.0/24      11000000.10101000.00010100. 00000000
HostMin:   192.168.20.1         11000000.10101000.00010100. 00000001
HostMax:   192.168.20.254       11000000.10101000.00010100. 11111110
Broadcast: 192.168.20.255       11000000.10101000.00010100. 11111111
Hosts/Net: 254                   Class C, Private Internet
```

L’adresse réseau: **Network:   192.168.20.0/24;**

L’adresse de diffusion:  **Broadcast: 192.168.20.255**

Nombre d’hôte possible : **Hosts/Net: 254** 

Un serveur doit avoir une adresse fixe pour permettre aux autres services d’internet de pouvoir le joindre au même endroit , beaucoup de scripts sont configurés avec l’adresse du serveur en dur , donc si le serveur change d’adresse ne serais-ce qu’une seule fois , ces scripts tomberont en panne.

## Étape 2. Le disque des données de l’agence

> **Demande de l’agence (TT-02) :** les données de l’agence doivent être séparées du système. Elles seront stockées sur un second disque en ext4, monté automatiquement sur `/srv/data` à chaque démarrage.

### Question 2.1 (guidée)

 VM srv1 éteinte, ajoutez un second disque de 4 Go (VirtualBox : Configuration
→ Stockage). Démarrez, puis partitionnez, formatez et montez ce disque.

**Ajout du second disque de 4 Go**

![Lot A — preuve 5.png](/images/projects/linux/projet-synthese-linux-lot-a/5.png)

Le disque virtuel de 4 Go est un nouveau périphérique ajouté à la VM, distinct du disque système. Après le démarrage, vérifiez son nom avec `lsblk`. Dans ce TP, il apparaît comme `/dev/sdb`, mais ce nom peut varier selon la configuration. Le disque entier (`/dev/sdb`) ne doit pas être confondu avec la partition qui sera créée (`/dev/sdb1`).

**Partitionnement**

![Lot A — preuve 6.png](/images/projects/linux/projet-synthese-linux-lot-a/6.png)

Le partitionnement crée une partition, ici `/dev/sdb1`, sur le disque `/dev/sdb`. Le disque est le périphérique complet ; la partition est l’espace découpé dessus. À ce stade, la partition n’a pas encore de système de fichiers : elle n’est pas prête à recevoir les dossiers et fichiers de l’agence.

**Formatage en ext4**

![Lot A — preuve 7.png](/images/projects/linux/projet-synthese-linux-lot-a/7.png)

Le formatage crée un système de fichiers ext4 sur `/dev/sdb1`. C’est cette structure qui permet à Linux d’organiser les fichiers, leurs répertoires et leurs métadonnées. Vérifiez toujours le périphérique ciblé avant de formater : cette opération peut effacer les données qui s’y trouvent.

**Montage** 

![Lot A — preuve 8.png](/images/projects/linux/projet-synthese-linux-lot-a/8.png)

Le montage rattache le système de fichiers de `/dev/sdb1` au répertoire `/srv/data`, appelé point de montage. Une fois monté, les fichiers enregistrés dans `/srv/data` sont stockés sur le nouveau disque. La commande `df -hT /srv/data` permet de vérifier le périphérique et le type ext4.

Pour retrouver ce montage après un redémarrage, il faut l’inscrire dans `/etc/fstab`, de préférence en utilisant l’UUID de la partition (visible avec `sudo blkid /dev/sdb1`) plutôt que son nom `/dev/sdb1`, qui peut changer. Exemple de ligne :

```bash
UUID=<UUID_DE_LA_PARTITION> /srv/data ext4 defaults 0 2
```

![Lot A — preuve 9.png](/images/projects/linux/projet-synthese-linux-lot-a/9.png)

La commande `sudo mount -a` permet de vérifier la configuration sans redémarrer.

### Question 2.2

Que signifient les deux derniers champs de la ligne fstab (0 et 2) ? Pourquoi la partition
racine porte-t-elle la valeur 1 ?

- Le champ Numero 5 —> (0)
    
    ancien flag indiquant si le système de fichiers doit être inclus dans une sauvegarde via l’outil `dump` 
    
    0 —> ne pas inclure dans la sauvegarde (recommandé aujourd’hui)
    
- Le champ Numero 6 —> (2)
    
    ordre de vérification (et non du montage) du système de fichiers par l’outil `fsck` au démarrage
    
    - valeurs possibles
        - `0` → ne pas vérifier (`fsck` sauté)
        - `1` → vérifier en premier (pour la racine `/`)
        - `2` → vérifier après la racine

La partion racine  a la valeur 1  car elle est la plus importante et dois être vérifiée en premier 

### Question 2.3

 Créez un fichier dans /srv/data, affichez son inode (ls -li), puis créez un lien physique et
un lien symbolique vers lui. Comparez les numéros d’inode et le compteur de liens. Expliquez.

**création du fichier `file` et des liens** 

lien physique  `sudo ln /srv/data/file  /srv/data/pfile`

 lien symbolique  `sudo ln   -s  /srv/data/file  sfile`

![Lot A — preuve 10.png](/images/projects/linux/projet-synthese-linux-lot-a/10.png)

**Comparaisons** 

![Lot A — preuve 11.png](/images/projects/linux/projet-synthese-linux-lot-a/11.png)

`pfile` et `file` ont le meme numéro d’inode , c’est la preuve que `pfile`  c’est un lien physique de file ,  c’est exactement  le  deuxième nom du même fichier réel  c’est pour cela que `le compteur d’inode` s’est incrémenté de 1 

`sfile` (lien symbolique) , lui est un fichier carrément différent qui pointe seulement vers file c’est pour cela que son numéro d’inode est  différent  de celui de `file` 

### Question 2.4

Combien d’inodes le système de fichiers peut-il contenir, et combien sont utilisés (df -i
/srv/data) ? Pourquoi un disque peut-il être « plein » alors qu’il reste de l’espace ?

![Lot A — preuve 12.png](/images/projects/linux/projet-synthese-linux-lot-a/12.png)

Le système  de fichier peut contenir jusqu’a `262144`  inodes

Un disque est plein alors qu’il reste encore  de l’espace  car le nombre d’inode est saturé  

**Point  de contrôle étape 2** 

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Partition créée | `lsblk /dev/sdb` | `sdb1` d’environ 4G | OK |
| Type et montage | `df -hT /srv/data` | `ext4` monté sur `/srv/data` | OK |
| Montage par UUID | `grep /srv/data /etc/fstab` | Ligne commençant par `UUID=` | OK |
| Test sans risque | `sudo mount -a` | Aucun message d’erreur | OK |
| Persistance | `sudo reboot` puis `findmnt /srv/data` | `/dev/sdb1` monté | OK |

![Lot A — preuve 13.png](/images/projects/linux/projet-synthese-linux-lot-a/13.png)

![Lot A — preuve 14.png](/images/projects/linux/projet-synthese-linux-lot-a/14.png)

## Étape 3. Les comptes et les groupes de l’agence

> **Demande de l’agence (TT-03) :** les groupes de service (direction, compta, exploitation, informatique) et un groupe commun doivent exister. Chaque employé doit être obligé de changer son mot de passe provisoire dès sa première connexion.

Question 3.1 (guidée)

Créez les groupes de service et le groupe commun, personnalisez /etc/skel, puis
créez les deux premiers comptes.

Les groupes correspondent aux services de l’agence. Le groupe `personnel` est commun aux employés ; les groupes `direction`, `compta`, `exploitation` et `informatique` serviront à attribuer des accès selon le service.

```bash
for g in direction compta exploitation informatique personnel; do sudo groupadd $g; done
```

La boucle crée un groupe pour chaque nom de la liste. `groupadd` ajoute ces groupes au système afin qu’ils puissent ensuite être attribués aux comptes et utilisés pour gérer les droits d’accès.

```bash

echo "Bienvenue chez Tingis Transport. Vos dossiers sont dans /srv/data." | sudo tee /etc/skel/LISEZMOI.txt
```

Le répertoire `/etc/skel` sert de modèle pour les nouveaux répertoires personnels. Comme les comptes sont créés avec `useradd -m`, son contenu est copié dans chaque nouveau home. Le fichier `LISEZMOI.txt` sera donc présent dans le répertoire personnel des utilisateurs créés.

```bash
sudo useradd -m -s /bin/bash -c "Leila El Amrani, direction" -G direction,personnel elamrani
```

`-m` crée le répertoire personnel, `-s /bin/bash` définit le shell, `-c` ajoute une description du compte et `-G` indique les groupes secondaires. Leila rejoint ici `direction` et `personnel`.

```bash
sudo useradd -m -s /bin/bash -c "Salma Idrissi, comptabilite" -G compta,personnel salma
```

Salma est créée avec les mêmes options, mais rejoint les groupes `compta` et `personnel`. Les groupes indiqués par `-G` sont secondaires ; le système crée aussi automatiquement un groupe principal portant le nom de chaque utilisateur.

```bash
sudo passwd elamrani ; sudo passwd salma
```

```bash
sudo chage -d 0 -M 90 -W 7 salma
```

`chage` règle la durée de vie du mot de passe de Salma : `-d 0` impose son changement à la prochaine connexion, `-M 90` fixe une durée maximale de 90 jours et `-W 7` affiche un avertissement 7 jours avant l’expiration.

```bash
getent passwd salma ; id salma
```

`getent passwd salma` vérifie que le compte est résolu par le système. `id salma` affiche son UID, son groupe principal et ses groupes secondaires ; on peut ainsi contrôler que `compta` et `personnel` sont bien associés au compte.

![Lot A — preuve 15.png](/images/projects/linux/projet-synthese-linux-lot-a/15.png)

```bash
sudo chage -l salma | head -2
```

![Lot A — preuve 16.png](/images/projects/linux/projet-synthese-linux-lot-a/16.png)

password must be change s’affiche —> l’utilisateur doit changer son motdpass à la prochaine connexion 

```bash
ls -a /home/salma
```

![Lot A — preuve 17.png](/images/projects/linux/projet-synthese-linux-lot-a/17.png)

**On voit bien LISEZMOI.txt dans son home** 

### Question 3.2

Affichez la ligne de salma dans /etc/shadow (sudo grep salma /etc/shadow). Repérez
l’algorithme de hachage et les champs d’expiration. Que se passe-t-il à sa première connexion ? Testez avec su - salma.

```bash
sudo grep salma /etc/shadow
```

![Lot A — preuve 18.png](/images/projects/linux/projet-synthese-linux-lot-a/18.png)

L ‘algorithme utilisé est du `yescrypt`   car $y$ : identifiant d’algorithme yescrypt 

La structure se lit ainsi :

- `$y$` : identifiant de l’algorithme (yescrypt)
- `j9T` : paramètres de coût (force du hachage)
- `$JovENtMnmvv...` : le sel  aléatoire
- `$LlCcsLB6yM1bk...` : le hash du mot de passe

Champs d’expiration: 

`:0:0:90:7:::`

- `0` : dernier changement = 0, donc changement de mot de passe **obligatoire à la première connexion** (c’est l’effet de `chage -d 0`)

![Lot A — preuve image.png](/images/projects/linux/projet-synthese-linux-lot-a/image.png)

Le changement à été fait par nous  si non nous n’aurions pas pu lister le home 

- `0` : durée minimale avant un nouveau changement
- `90` : durée maximale de validité (`M 90`)
- `7` : avertissement 7 jours avant l’expiration (`W 7`)
- les deux champs suivants (inactivité et expiration du compte) sont vides

### Question 3.3

 Quelle est la différence entre le groupe principal et les groupes secondaires de salma ?
Pourquoi un groupe « salma » a-t-il été créé automatiquement ?

![Lot A — preuve image-1.png](/images/projects/linux/projet-synthese-linux-lot-a/image-1.png)

**Le gid=** dans  `id salma`  est l’identifiant du **group principal** de salma , enrégistré dans /etc/passwd,  il est attribué aux fichiers que salma crée . par exemple un  `touch fichier` donnera `salma:salma` 

**Groupes secondaires** : ce sont ceux listés après `groups=` et passés avec l’option `-G` dans `useradd` (ici `compta` et `personnel`). Ils sont enregistrés dans `/etc/group`. Ils donnent à salma des **droits d’accès** supplémentaires, par exemple entrer dans `/srv/data/compta` même si ce dernier n’est pas encore crée  mais ils ne servent pas de groupe propriétaire par défaut.

**Pourquoi un groupe « salma » a-t-il été créé ?**

L’option `-g`  n’a pas été spécifiée dans la commande `useradd` , ubuntu  applique alors la politique User Private Group . Il crée automatiquement un groupe portant le même nom de l’utilisateur, et le définit comme groupe principal . Ce comportement est activé par le paramètre `USERGROUPS_ENAB` dans  `/etc/login.defs`

### Question 3.4

 Dans /etc/nsswitch.conf, dans quel ordre le système cherche-t-il les comptes (ligne
passwd:) et les noms de machines (ligne hosts:) ? Comment brancher plus tard un annuaire LDAP
sans modifier les applications ?

NSS (Name Service Switch) indique, pour chaque type d’information, **où chercher et dans quel ordre**. Les sources sont lues de gauche à droite, et la recherche s’arrête dès qu’une source donne la réponse.

![Lot A — preuve 21.png](/images/projects/linux/projet-synthese-linux-lot-a/21.png)

ICI :

- pour les comptes , le système cherche d’abord dans `files` (**/etc/passwd et /etc/shadow**) puis dans systemd (comptes gérés par systemd
- pour les domaines  ( hosts:) , le system cherche d’abord dans files (**/etc/hosts**) , puis dns

**Brancher LDAP sans modifier les applications**

Il suffit d’ajouter la source `ldap` dans la ligne concernée, après `files` :

quelquechose du genre :

`passwd:   files ldap systemd`

### Point de contrôle — étape 3

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Groupes créés | `getent group compta personnel` | Deux lignes affichées | OK |
| Compte et groupes | `id salma` | `compta` et `personnel` dans `groups=` | OK |
| Modèle `/etc/skel` | `ls /home/salma` | `LISEZMOI.txt` présent | OK |
| Changement imposé | `sudo chage -l salma` | « password must be changed » | OK |

![Lot A — preuve image-2.png](/images/projects/linux/projet-synthese-linux-lot-a/image-2.png)

 password must be changed n’apparaît pas car on a eu a se connecter dans le compte de salma 

## Étape 4. Les dossiers de service et les droits

> **Demande de l’agence (TT-04) :** chaque service ne doit accéder qu’à son propre dossier, et la direction doit pouvoir lire les dossiers de la comptabilité sans les modifier. Un dossier commun reste ouvert à tout le personnel.

**Question 4.1 (guidée)**

 Créez les dossiers et appliquez la politique de partage demandée par la
direction.

```bash
sudo mkdir -p /srv/data/{direction,compta,exploitation,commun}
```

Cette commande crée les quatre dossiers de service. L’option `-p` crée les répertoires parents nécessaires et évite une erreur si le dossier existe déjà.

```bash
for d in direction compta exploitation; do
  sudo chown root:$d /srv/data/$d
  sudo chmod 2770 /srv/data/$d
done
```

La boucle applique les mêmes réglages aux trois dossiers de service. `chown` attribue chaque dossier à `root` et au groupe correspondant ; `chmod 2770` donne les droits de lecture, écriture et traversée au propriétaire et au groupe, aucun droit aux autres, 

et le bit setgid fait hériter aux nouveaux fichiers le groupe du dossier.

```bash
sudo chown root:personnel /srv/data/commun
```

Pour le dossier commun, cette commande attribue le groupe `personnel` comme groupe propriétaire.

```bash
sudo chmod 3770 /srv/data/commun
```

Le mode `3770` donne les droits complets à `root` et au groupe `personnel`, aucun droit aux autres, active le bit setgid et le sticky bit. Ce dernier limite la suppression ou le renommage des fichiers à leur propriétaire, au propriétaire du dossier et à `root`.

```bash
sudo setfacl -m g:direction:rx -m d:g:direction:rx /srv/data/compta
```

Cette commande donne à la **direction** le droit de **lire** le dossier `/srv/data/compta`, sans lui donner le droit d’écrire. Elle répond à l’exigence TT-04 : « la direction lit la compta ».

- `setfacl` : modifie les ACL POSIX, des droits supplémentaires en plus du trio classique propriétaire/groupe/autres.
- `m` : *modify*, ajoute ou modifie une entrée (ici utilisée deux fois).
- `g:direction:rx` : **ACL d’accès**. Le groupe `direction` reçoit `r` (lister le contenu) et `x` (traverser le dossier), mais pas `w`. Ce droit s’applique au dossier lui-même.
- `d:g:direction:rx` : **ACL par défaut** (le préfixe `d:` signifie *default*). C’est un modèle qui sera **hérité par les fichiers et sous-dossiers créés plus tard** dans `compta`. Sans lui, la direction pourrait lire le dossier mais pas les nouvelles factures que salma y crée.
- `/srv/data/compta` : le dossier cible.

**Pourquoi c’est nécessaire**

Le dossier `compta` est en `2770` avec le groupe `compta` : seul ce groupe y a accès. La direction n’est pas dans `compta`, donc sans ACL elle serait refusée. L’ACL ajoute le groupe `direction` en lecture seule, sans la mettre dans `compta` (ce qui lui donnerait aussi l’écriture).

```bash
sudo setfacl -m d:g:compta:rwx /srv/data/compta
```

Cette commande ajoute une ACL **par défaut** sur `/srv/data/compta`. Elle fait en sorte que tout fichier ou sous-dossier créé plus tard dans `compta` donne automatiquement au groupe `compta` les droits `rwx`.

**Pourquoi elle est nécessaire**

 L’ACL par défaut impose que les nouveaux fichiers soient accessibles en écriture à tout le groupe `compta`, quel que soit le umask de celui qui les crée.

Elle se combine avec le SGID (`2770`) : le SGID fait hériter du **groupe** `compta`, et l’ACL par défaut fait hériter des **droits** du groupe.

```bash
ls -ld /srv/data/* 
```

Cette commande affiche les permissions et propriétaires des dossiers de service et du dossier commun.

![Lot A — preuve image-3.png](/images/projects/linux/projet-synthese-linux-lot-a/image-3.png)

```bash
getfacl /srv/data/compta
```

Enfin, `getfacl` affiche les ACL de `/srv/data/compta`, y compris les entrées par défaut.

![Lot A — preuve 24.png](/images/projects/linux/projet-synthese-linux-lot-a/24.png)

Le dossier `/srv/data/compta` appartient à `root:compta` avec SGID, le groupe `compta` y lit et écrit (y compris sur les futurs fichiers), la direction n’a que la lecture, et les autres n’ont aucun accès.

Question 4.2

 Traduisez en français la politique appliquée à chaque dossier : qui peut lire, écrire,
supprimer ? Que signifient le s et le T dans drwxrws--T ?

![Lot A — preuve image-4.png](/images/projects/linux/projet-synthese-linux-lot-a/image-4.png)

**Politique par dossier**

| Dossier | Lire / lister | Écrire (créer) | Supprimer |
| --- | --- | --- | --- |
| `direction` (`root:direction`, 2770) | membres de `direction` | membres de `direction` | tout membre de `direction`, y compris les fichiers des autres |
| `compta` (`root:compta`, 2770 + ACL) | `compta` **et** `direction` (ACL `r-x`) | `compta` seulement | `compta` seulement (la direction ne peut ni créer ni supprimer) |
| `exploitation` (`root:exploitation`, 2770) | membres d’`exploitation` | membres d’`exploitation` | tout membre d’`exploitation`, y compris les fichiers des autres |
| `commun` (`root:personnel`, 3770) | membres de `personnel` | membres de `personnel` | **chacun seulement ses propres fichiers** (sticky bit) |

Dans les quatre dossiers, les « autres » (`---`) n’ont aucun accès. Le propriétaire est `root` partout, donc l’accès passe uniquement par l’appartenance aux groupes.

**Le `s` et le `T` dans `drwxrws--T`**

Ce sont les droits de `commun`, qui est en `3770` :

- **`s`** (à la place du `x` du groupe) : le **SGID**. Les fichiers créés dans le dossier prennent le groupe du dossier (`personnel`) et non le groupe principal de leur créateur. Il est en minuscule car le groupe a aussi le droit `x`.
- **`T`** (à la place du `x` des autres) : le **sticky bit**. Dans ce dossier, seul le propriétaire d’un fichier (ou `root`) peut le supprimer ou le renommer, même si les autres membres du groupe ont `w` sur le dossier. Il est en majuscule car les « autres » n’ont pas le droit `x` : le sticky bit est actif, mais il n’y a pas de `x` à côté.

### Question 4.3

 Testez la politique et complétez le tableau.

| Test | Commande | Résultat attendu | Observé |
| --- | --- | --- | --- |
| Salma crée une facture | `sudo -u salma touch /srv/data/compta/facture_001.txt` | Autorisé ; le fichier appartient au groupe `compta` | vérifiée |
| La direction lit la compta | `sudo -u elamrani ls /srv/data/compta` | Autorisé par l’ACL (lecture seule) | Vérifiée |
| La direction tente de modifier la compta | `sudo -u elamrani touch /srv/data/compta/facture_001.txt` | Refusé : pas de droit d’écriture | Vérifiée |
| Salma ouvre le dossier exploitation | `sudo -u salma ls /srv/data/exploitation` | Refusé : Salma n’appartient pas au groupe `exploitation` | Vérifiée |
| Elamrani tente de supprimer la note de Salma | `sudo -u elamrani rm /srv/data/commun/note.txt` | Refusé par le sticky bit | Vérifiée |

![Lot A — preuve 25.png](/images/projects/linux/projet-synthese-linux-lot-a/25.png)

### Question 4.4

 Affichez l’umask de salma et celui de root. Calculez les droits d’un fichier créé avec
umask 022, puis 027. Pourquoi les fichiers créés dans compta sont-ils modifiables par tout le groupe ?

**1. Afficher les umask**

```bash
sudo -u salma bash -c umask
```

Cette commande affiche l’umask de `salma` en exécutant `bash` sous son compte.

```bash
sudo bash -c umask
```

Cette seconde commande affiche l’umask de `root`.

![Lot A — preuve 26.png](/images/projects/linux/projet-synthese-linux-lot-a/26.png)

**2. Calcul des droits**

Le umask **retire** des droits à ceux demandés à la création. Un fichier part de `666` (jamais `x` par défaut) et un dossier de `777`.

| umask | Fichier (666 - umask) | Dossier (777 - umask) |
| --- | --- | --- |
| `022` | `644` = `rw-r--r--` | `755` = `rwxr-xr-x` |
| `027` | `640` = `rw-r-----` | `750` = `rwxr-x---` |
- `022` retire l’écriture au groupe et aux autres.
- `027` retire en plus tout accès aux autres.

Avec le umask `0002` de salma, le groupe aurait déjà `rw-` par défaut. Mais ce n’est pas ce qui garantit la règle. Si un autre membre de `compta` avait un umask `0022`, ses fichiers ne seraient pas modifiables par le groupe. C’est l’ACL par défaut `d:g:compta:rwx` qui l’assure pour tout le monde, quel que soit le umask, et le SGID qui donne le groupe `compta`.

### Point de contrôle — étape 4

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Héritage du groupe | `ls -l /srv/data/compta` | Les fichiers appartiennent au groupe `compta` | OK |
| ACL de la direction | `getfacl /srv/data/compta` | L’entrée `group:direction:r-x` est présente | OK |
| Cloisonnement | `sudo -u salma ls /srv/data/exploitation` | `Permission denied` | OK |
| Sticky bit | `ls -ld /srv/data/commun` | `drwxrws--T` | OK |

![Lot A — preuve 27.png](/images/projects/linux/projet-synthese-linux-lot-a/27.png)

## Étape 5. Les quotas disque

> **Demande de l’agence (TT-05) :** chaque employé reçoit un quota de 200 Mo (souple) et 250 Mo (strict) sur le disque des données. Au-delà, l’écriture doit être refusée avec le message « Disk quota exceeded », pour qu’un seul utilisateur ne puisse pas remplir le disque.

### Question 5.1 (guidée)

 Activez les quotas sur /srv/data.

```bash
sudo apt install -y quota quotatool
```

Cette commande installe les outils nécessaires pour vérifier et gérer les quotas disque.

```bash
sudo nano /etc/fstab
```

Dans la ligne correspondant à `/srv/data`, ajoutez `usrquota,grpquota` aux options existantes, par exemple `defaults,usrquota,grpquota`. Cela prépare l’activation des quotas pour les utilisateurs et les groupes.

![Lot A — preuve 28.png](/images/projects/linux/projet-synthese-linux-lot-a/28.png)

```bash
sudo mount -o remount /srv/data
```

Cette commande remonte `/srv/data` avec les options mises à jour dans `/etc/fstab`, sans redémarrer la VM.

```bash
findmnt -no OPTIONS /srv/data
```

Elle affiche les options actuellement actives pour `/srv/data`. Vérifiez que `usrquota` et `grpquota` y figurent.

![Lot A — preuve 29.png](/images/projects/linux/projet-synthese-linux-lot-a/29.png)

```bash
sudo quotacheck -cugm /srv/data
```

Cette commande analyse l’utilisation du disque et crée ou actualise les fichiers de suivi des quotas. `-u` concerne les utilisateurs, `-g` les groupes, `-c` crée les fichiers s’ils n’existent pas et `-m` évite de remonter le système de fichiers en lecture seule.

```bash
sudo quotaon -v /srv/data
```

Elle active les quotas sur `/srv/data` et affiche les systèmes de fichiers concernés.

```bash
ls /srv/data
```

Cette dernière commande permet de vérifier la présence des fichiers de quota créés, notamment `aquota.user` et `aquota.group`.

**Explication :** les quotas (TT-05) empêchent un employé de remplir le disque des données. Si `quotaon` affiche un avertissement sur les *external quota files* « deprecated », ce n’est pas une erreur : le noyau sait gérer les quotas ext4 en natif, mais le TP utilise l’ancienne méthode avec les fichiers `aquota.*`. Les lignes « user quotas turned on » et « group quotas turned on » confirment que l’activation a réussi.

![Lot A — preuve 30.png](/images/projects/linux/projet-synthese-linux-lot-a/30.png)

### Question 5.2

 Fixez les quotas suivants : 200 Mo (soft) et 250 Mo (hard) pour chaque employé ; 500 Mo
et 600 Mo pour le groupe exploitation.

```bash
sudo quotatool -u salma -bq 200M -l 250M /srv/data && sudo quotatool -u elamrani -bq 200M -l 250M /srv/data
```

- b:  block limit —> quota au niveau du disk
- q:  soft limit   —> soft limit
- l :  hard limit
- u : user

```bash
sudo quotatool -g exploitation -bq 500M -l 600M /srv/data
```

**Explication :** TT-05 prévoit deux niveaux de quota. Par employé, une limite souple de 200 Mo (`-bq`), dépassable temporairement pendant un délai de grâce, et une limite stricte de 250 Mo (`-l`), jamais dépassable. Pour le groupe, `-g exploitation` limite l’espace total utilisé par ses membres (hamid et rachid) à 500 Mo en souple et 600 Mo en strict, en plus de leurs quotas individuels. Grâce au SGID de l’étape 4, les fichiers créés dans `/srv/data/exploitation` appartiennent au groupe `exploitation` et comptent donc dans ce quota. Un quota s’applique toujours à une partition entière (ici `/srv/data`), jamais à un dossier.

### Question 5.3

Prouvez la hard limit : `sudo -u salma dd if=/dev/zero of=/srv/data/compta/gros bs=1M
count=300`. Que répond `dd` ? Affichez `sudo quota -s -u salma` : que signifient l’astérisque et la colonne grace ? Supprimez ensuite le fichier.

Création de gros fichier pour le test 

![Lot A — preuve 31.png](/images/projects/linux/projet-synthese-linux-lot-a/31.png)

**dd** répond  :   `Disk quota exceeded`   on a dépasser la hard limite d’utilisation de l’espace disk pour salam qui était de 250 M , et que 250 M on seulement été écrit sur le disque

L’astérisque  signifie que  salma a dépassé sa `limite souple` de 200M 

La colonne grace indique la période de grace restant: 
le temps pendant lequel salma peut rester au-dessus de la limite souple (200M) sans être bloquée. Elle n’apparaît que lorsque la limite souple est dépassée. Ici il reste `6days`. La valeur par défaut est de 7 jours, d’où le chiffre proche.

`Question 5.4`

Fixez le délai de grâce à 2 jours (sudo setquota -t 172800 172800 /srv/data) et affichez le
rapport complet (sudo repquota -s /srv/data). Pourquoi le quota de salma compte-t-il ses fichiers dans tous les dossiers de la partition ?

![Lot A — preuve 32.png](/images/projects/linux/projet-synthese-linux-lot-a/32.png)

Le quota de salma compte ses fichiers dans les dossiers  de la partition car :

Le compteur est attaché à l’**UID du propriétaire du fichier** (champ propriétaire de l’inode), et non à l’endroit où il est rangé. À chaque écriture, le noyau regarde « à qui appartient ce fichier ? » puis met à jour le compteur de cet utilisateur sur cette partition.

Conséquences pour salma :

- ses fichiers dans `/srv/data/compta`, `/srv/data/commun` ou tout autre dossier de `/srv/data` comptent **ensemble** dans le même total ;
- ses fichiers dans `/home/salma` ne comptent **pas** : `/home` est sur une autre partition, où les quotas ne sont pas activés.

**Explication :** `setquota -t 172800 172800 /srv/data` règle le délai de grâce, c’est-à-dire le temps pendant lequel un utilisateur peut rester au-dessus de sa limite souple : 172 800 secondes, soit 2 jours (au lieu de 7 par défaut). Passé ce délai, la limite souple devient bloquante. `repquota -s` dresse le bilan des quotas de la partition, un utilisateur ou un groupe par ligne.

### Point de contrôle — étape 5

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| Options de montage | `findmnt -no OPTIONS /srv/data` | `usrquota,grpquota présents` | OK |
| Fichiers de quotas | `ls /srv/data` | `aquota.user et aquota.group` | OK |
| Quota de salma | `sudo quota -s -u salma` | `limites 200M et 250M` | OK |
| Hard limit | `dd … count=300 (en tant que salma)` | `Disk quota exceeded` | OK |
