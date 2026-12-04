---
title: "Projet de synthèse Linux — Lot C"
description: "Déploiement des services réseau de l’agence : DNS BIND9 maître et secondaire, dépôt SFTP cloisonné, virtual hosts Apache et intranet HTTPS."
date: 2026-12-04
status: WIP
featured: false
stack: ["BIND9", "DNS", "SFTP", "Apache", "HTTPS"]
---

## Étape 9. Le DNS de l’agence

> **Demande de l’agence (TT-09) :** l’agence veut un DNS interne pour son domaine `tingis.internal` : srv1 fait autorité, srv2 en garde une copie mise à jour automatiquement, et tous les noms doivent être résolus par les deux serveurs. Seul srv2 a le droit de copier la zone.

### Question 9.1 (guidée)

 Sur srv1, installez BIND9, définissez la politique d’accès et créez les deux zones.

**1. Installer BIND9**

```bash
sudo apt install -y bind9 bind9-utils bind9-dnsutils
```

Cette installation ajoute le serveur DNS BIND9 et les outils de diagnostic.

**2. Politique d'accès : `/etc/bind/named.conf.options`**

```bash
sudo nano /etc/bind/named.conf.options
```

Remplacez le contenu par :

```bash
options {
    directory "/var/cache/bind";
    listen-on { 127.0.0.1; 192.168.20.10; };
    listen-on-v6 { none; };
    allow-query { localhost; 192.168.20.0/24; };
    recursion yes;
    allow-recursion { localhost; 192.168.20.0/24; };
    allow-transfer { none; };
    forwarders { 8.8.8.8; 1.1.1.1; };
    dnssec-validation auto;
};
```

Les options règlent les interfaces d'écoute, les clients autorisés et la résolution récursive.

**3. Zone directe : `/etc/bind/db.tingis.internal`**

```bash
sudo nano /etc/bind/db.tingis.internal
```

```
$TTL 86400
@        IN SOA  srv1.tingis.internal. admin.tingis.internal. (
                 2026111501  ; serial (AAAAMMJJnn)
                 3600        ; refresh
                 900         ; retry
                 604800      ; expire
                 86400 )     ; cache négatif
@        IN NS     srv1.tingis.internal.
@        IN NS     srv2.tingis.internal.
srv1     IN A      192.168.20.10
srv2     IN A      192.168.20.11
poste1   IN A      192.168.20.50
intranet IN CNAME  srv1
suivi    IN CNAME  srv1
sftp     IN CNAME  srv1
```

@ designe la Zone elle même c’est à dire `admin.tingis.interna` 

Le **serial** est le numéro de version d'une zone DNS. C'est le premier nombre du bloc SOA :

```
2026111501  ; serial (AAAAMMJJnn)
```

Il se lit comme une date suivie d'un compteur : `2026` (année), `11` (mois), `15` (jour), `01` (numéro de modification dans la journée).

**À quoi il sert**

Le serial sert à srv2 (le serveur secondaire) à savoir si sa copie de la zone est à jour. srv2 n'a pas besoin de comparer tous les enregistrements : il compare seulement les deux numéros.

**Pourquoi il faut l'augmenter**

Imaginez que vous ajoutez `imprimante IN A 192.168.20.60` dans la zone sur srv1, mais que vous laissez le serial à `2026111501`. srv2 compare : « 2026111501 contre 2026111501, c'est pareil, rien à copier ». Il garde alors l'ancienne version et ne connaîtra jamais le nouvel enregistrement. Les deux serveurs répondraient différemment.

La zone directe associe les noms des machines et leurs alias à des adresses IP.

**4. Zone inverse : `/etc/bind/db.192.168.20`**

```bash
sudo nano /etc/bind/db.192.168.20
```

```
$TTL 86400
@    IN SOA  srv1.tingis.internal. admin.tingis.internal. (
             2026111501 3600 900 604800 86400 )
@    IN NS   srv1.tingis.internal.
@    IN NS   srv2.tingis.internal.
10   IN PTR  srv1.tingis.internal.
11   IN PTR  srv2.tingis.internal.
50   IN PTR  poste1.tingis.internal.
```

La zone inverse permet de retrouver un nom de machine à partir d'une adresse IP.

**5. Déclarer les deux zones : `/etc/bind/named.conf.local`**

```bash
sudo nano /etc/bind/named.conf.local
```

```
zone "tingis.internal" { type master; file "/etc/bind/db.tingis.internal";
    allow-transfer { 192.168.20.11; }; also-notify { 192.168.20.11; }; };

zone "20.168.192.in-addr.arpa" { type master; file "/etc/bind/db.192.168.20";
    allow-transfer { 192.168.20.11; }; also-notify { 192.168.20.11; }; };
```

**Explication :** `named.conf.local` déclare les zones que srv1 gère et indique où se trouvent leurs données. `type master` fait de srv1 le serveur maître de la zone ; `file` pointe vers le fichier de zone ; `allow-transfer { 192.168.20.11; }` réserve la copie de la zone à srv2 (exigence TT-09) ; `also-notify` prévient srv2 dès que la zone change.

Avant de redémarrer le service, vérifiez la configuration générale puis le contenu de chaque zone.

```bash
sudo named-checkconf
```

```bash
sudo named-checkzone tingis.internal /etc/bind/db.tingis.internal
```

Cette commande vérifie que la zone directe « tingis.internal » est correctement définie.

```bash
sudo named-checkzone 20.168.192.in-addr.arpa /etc/bind/db.192.168.20
```

Ces deux vérifications contrôlent que les zones directe et inverse sont valides. Si elles réussissent, redémarrez BIND pour appliquer la configuration.

```bash
sudo systemctl restart named
```

![Lot C — preuve 1.png](/images/projects/linux/projet-synthese-linux-lot-c/1.png)

Nous avons fait un petit teste vers la fin  où nous avons  fait  interroger le serveur maître sur lui même le nom  correspondant a l’adresse `192.168.20.50` 

### Question 9.2 (guidée)

 **Sur srv2**, déclarez les deux zones en esclave et vérifiez le transfert.

```bash
zone "tingis.internal" {
    type slave;
    masters { 192.168.20.10; };
    file "/var/cache/bind/db.tingis.internal";
};
 
zone "20.168.192.in-addr.arpa" {
    type slave;
    masters { 192.168.20.10; };
    file "/var/cache/bind/db.192.168.20";
};
```

Domaine DNS : `tingis.internal`Type : `slave`Serveur maître : `192.168.20.10`Fichier local de réplication :

`/var/cache/bind/db.tingis.internal`

- Domaine DNS : `tingis.internal`
- Type : `slave`
- Serveur maître : `192.168.20.10`
- Fichier local de réplication :
    
    ```
    /var/cache/bind/db.tingis.internal
    ```
    

Lorsque le serveur DNS esclave démarre, il récupère automatiquement les enregistrements de la zone auprès du serveur maître `192.168.20.10` via un **transfert de zone (AXFR/IXFR)**.

![Lot C — preuve 2.png](/images/projects/linux/projet-synthese-linux-lot-c/2.png)

Avec  `journalctl`  nous avons bien pu  vérifier que le transfert de zones a bien eut lieu entre srv1 et srv2 , srv2  est à jour  avec numéro de modification  `transfer serial 2026111501` et a aussi récupéré les fichiers de configurations des deux zones , puis nous lui avons demander de se s’auto intérroger sur les enrégistrements `SOA` de la zone `tingis.internal`  , puis il a bien répondu avec le `serveur maître srv1` , l’adresse de l’admin puis les options

**Question 9.3**

Configurez **poste1 (et srv1, srv2)** pour utiliser **srv1** puis **srv2** comme serveurs DNS, avec
le domaine de recherche **tingis.interna**l, puis complétez le tableau depuis poste1.

Editer  les fichiers de config réseau des trois machines 

sur srv1 et 2 : 

```bash
ls /etc/netplan/
sudo nano /etc/netplan/50-cloud-init.yaml
```

**Explication :** depuis l’étape 1, les VM interrogent un DNS public (`8.8.8.8`) et ne connaissent donc pas les noms de l’agence (`intranet`, `srv1`...). On les fait maintenant interroger **srv1 en premier, puis srv2** si srv1 ne répond pas : c’est la redondance demandée par TT-09. Le **domaine de recherche** `tingis.internal` permet d’utiliser des noms courts : `host sftp` est complété en `sftp.tingis.internal`. Sur srv1 et srv2, ces réglages sont les clés `nameservers` (`addresses` et `search`) du fichier netplan. Sur poste1 (Kali), la configuration réseau est dans `/etc/network/interfaces` (lignes `dns-nameservers` et `dns-search`).

par exemple sur srv2 :

![Lot C — preuve 3.png](/images/projects/linux/projet-synthese-linux-lot-c/3.png)

apppliquer après :

```bash
sudo netplan apply && resolvectl status
```

![Lot C — preuve 4.png](/images/projects/linux/projet-synthese-linux-lot-c/4.png)

poste1 :

![Lot C — preuve image.png](/images/projects/linux/projet-synthese-linux-lot-c/image.png)

| Test | Commande | Résultat observé | Interprétation |
| --- | --- | --- | --- |
| Alias (CNAME) | `dig +short intranet.tingis.internal` | srv1.tingis.internal.
192.168.20.10
 | `intranet` est un alias de srv1 : le DNS suit le CNAME puis donne l'adresse |
| Inverse (PTR) | `dig +short -x 192.168.20.50` | srv1.tingis.internal.
192.168.20.10
 | la zone inverse associe l'adresse à un nom |
| Nom court | `host sftp` | sftp.tingis.internal is an alias for srv1.tingis.internal.
srv1.tingis.internal has address 192.168.20.10
 | le domaine de recherche `tingis.internal` est ajouté automatiquement à `sftp` |
| Nom inexistant | `dig inconnu.tingis.internal | grep status` | ;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 23871
 | le serveur fait autorité sur la zone et dit que ce nom n'existe pas |
| Nom externe | `dig +short example.com` | 172.66.147.243
104.20.23.154
 | srv1 fait la récursion et transmet aux forwarders (8.8.8.8, 1.1.1.1) |
| Transfert depuis poste1 | `dig @192.168.20.10 tingis.internal AXFR` | ; <<>> DiG 9.20.27-2-Debian <<>> @192.168.20.10 tingis.internal AXFR
; (1 server found)
;; global options: +cmd
`; Transfer failed.`

 | seul srv2 (`192.168.20.11`) peut copier la zone |

### Question 9.4

 Arrêtez named sur srv1 (sudo systemctl stop named). poste1 résout-il encore intranet ?Pourquoi ?

```bash
dig +short intranet.tingis.internal
;; communications error to 192.168.20.10#53: connection refused
;; communications error to 192.168.20.10#53: connection refused
;; communications error to 192.168.20.10#53: connection refused
srv1.tingis.internal.
192.168.20.10
```

OUI poste1 résout encore . dans un premier temps , il a demander le premier serveur dns , puis connection refused comme on peut le voir , puis la résolution a marcher quand il a demander au deuxième serveur .

 Combien de temps srv2 continuerait-il à répondre si srv1 restait arrêté ? Redémarrez
named.

`7 jours`  : c’est la valeur `expire` (`604800` secondes) du SOA de la zone. Tant que srv1 est injoignable, srv2 continue de répondre avec sa copie de la zone pendant 7 jours ; au-delà, il considère sa copie périmée et cesse de répondre. Les autres valeurs du SOA jouent aussi un rôle : `refresh` (3600 s) est la fréquence à laquelle srv2 vérifie le serial de srv1, et `retry` (900 s) le délai avant de réessayer si srv1 ne répond pas. 

point de vérifcation

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| **Zones valides** | `sudo named-checkzone …` | `loaded serial …` puis `OK` | ✅ |
| **Résolution directe** | `dig +short intranet.tingis.internal` | `srv1.tingis.internal.` puis `192.168.20.10` | ✅ |
| **Résolution inverse** | `dig +short -x 192.168.20.50` | `poste1.tingis.internal.` | ✅ |
| **Secondaire à jour** | `dig @192.168.20.11 tingis.internal SOA +short` | même serial que srv1 | ✅ |
| **Transfert interdit** | `dig @192.168.20.10 tingis.internal AXFR` (poste1) | `; Transfer failed.` | ✅ |

## Étape 10. Le dépôt SFTP du partenaire

> **Demande de l’agence (TT-10) :** un transporteur externe doit pouvoir déposer ses fichiers sur srv1, sans voir le reste du serveur et sans pouvoir lancer de commandes. Son espace est limité par un quota, et la connexion passe par SFTP pour que mot de passe et fichiers soient chiffrés.

Question 10.1 (guidée)

Créez le compte du partenaire, son dossier enfermé sur le disque des données,
et la règle SSH correspondante.

```bash
sudo groupadd sftpusers
```

Crée un groupe réservé aux comptes SFTP. La règle SSH s'applique à ce groupe, ce qui permet d'ajouter d'autres partenaires plus tard.

```bash
sudo useradd -M -d /depot -s /usr/sbin/nologin -G sftpusers partenaire
sudo passwd partenaire
```

Crée le compte `partenaire`. `-M` : pas de dossier personnel créé. `-d /depot` : son répertoire d'accueil, vu depuis la cage (donc `/depot` dans son monde). `-s /usr/sbin/nologin` : aucun shell. `-G sftpusers` : il rejoint le groupe. Choisissez ensuite un mot de passe (le sujet propose `Depot-Tanger-26`).

```bash
sudo mkdir -p /srv/data/sftp/partenaire/depot
sudo chown root:root /srv/data/sftp /srv/data/sftp/partenaire
sudo chmod 755 /srv/data/sftp /srv/data/sftp/partenaire
sudo chown partenaire:partenaire /srv/data/sftp/partenaire/depot
```

Crée l'arborescence réelle, avec deux niveaux de droits :

- les dossiers `sftp` et `partenaire` appartiennent à **root**, en `755` (personne d'autre ne peut y écrire) ;
- le sous-dossier `depot` appartient au **partenaire**, qui peut y écrire.

La règle vient de `ChrootDirectory` : le dossier d'enfermement et **tous ses parents** doivent appartenir à root et n'être modifiables par personne d'autre. Sinon SSH refuse la connexion. 

```bash
sudo nano /etc/ssh/sshd_config.d/20-sftp.conf
```

```
Match Group sftpusers
    ChrootDirectory /srv/data/sftp/%u
    ForceCommand internal-sftp
    AllowTcpForwarding no
    X11Forwarding no
```

À écrire dans `/etc/ssh/sshd_config.d/20-sftp.conf`. Cette règle ne s'applique qu'aux membres de `sftpusers`. `%u` est remplacé par le nom de l'utilisateur, donc `/srv/data/sftp/partenaire`. `ForceCommand internal-sftp` ne lui laisse que le transfert de fichiers, et les deux dernières lignes bloquent les tunnels réseau et l'affichage graphique.

```bash
sudo sshd -t && sudo systemctl restart ssh
sudo quotatool -u partenaire -bq 400M -l 500M /srv/data
```

Vérifie la syntaxe puis applique la règle. `quotatool` fixe le quota du partenaire sur `/srv/data` : `-bq` est la limite souple et `-l` la limite stricte.

Question 10.2

Depuis poste1, vérifiez les quatre critères et notez la preuve de chacun :

**Préparation sur poste1**

Créer sur poste1 le fichier a put plus tard 

```bash
echo "Bon de livraison 001" > bon_livraison.txt
```

**(1) sftp partenaire@sftp.tingis.internal arrive dans /depot ;** 

![Lot C — preuve 6.png](/images/projects/linux/projet-synthese-linux-lot-c/6.png)

**(2) put et get fonctionnent dans /depot ;**

![Lot C — preuve 7.png](/images/projects/linux/projet-synthese-linux-lot-c/7.png)

put  pout téleverser un fichier sur le serveur , et get pour télecharger .

 **(3) après cd /, ls ne montre que depot et un `put` à la racine est refusé ;**

![Lot C — preuve 8.png](/images/projects/linux/projet-synthese-linux-lot-c/8.png)

un put  refusée à la racine   prouve l’encloisonnement 

 **(4) ssh partenaire@sftp.tingis.internal répond « This service allows sftp connections only ».**

![Lot C — preuve image-1.png](/images/projects/linux/projet-synthese-linux-lot-c/image-1.png)

Question 10.3

 Après un dépôt, affichez sudo quota -s -u partenaire. Pourquoi avoir placé le dépôt sur
/srv/data plutôt que sur la partition racine ? Pourquoi le dossier partenaire appartient-il à root alors
que depot appartient au partenaire ?

![Lot C — preuve 10.png](/images/projects/linux/projet-synthese-linux-lot-c/10.png)

 Pourquoi avoir placé le dépôt sur /srv/data plutôt que sur la partition racine ?

Le dépôt est sur `/srv/data` car c'est la seule partition où les quotas sont activés : le partenaire est limité à 400/500 Mo, alors que sur la partition racine il pourrait la saturer et bloquer tout le système.

 Pourquoi le dossier partenaire appartient-il à root alors que depot appartient au partenaire ?

`ChrootDirectory` exige que le dossier d'enfermement et ses parents appartiennent à root et ne soient pas modifiables par d'autres, sinon sshd refuse la connexion et le partenaire pourrait manipuler sa cage. Seul `depot` appartient au partenaire : c'est le seul endroit où il peut écrire.

Point de verification 

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| **Connexion SFTP** | `sftp partenaire@sftp.tingis.internal` | `Remote working directory: /depot` | OK |
| **Enfermement** | `cd /` puis `ls` | `depot` uniquement | OK |
| **Pas de shell** | `ssh partenaire@sftp.tingis.internal` | `This service allows sftp connections only.` | OK |
| **Quota appliqué** | `sudo quota -s -u partenaire` | espace utilisé > 0, limite 500M | OK |

## Étape 11. Les sites web intranet et suivi

> **Demande de l’agence (TT-11) :** l’agence souhaite que le site `intranet` soit accessible en HTTPS et qu’une zone soit protégée. Le site `suivi` doit afficher la page d’état.

Un seul serveur Apache sur srv1 doit servir deux sites différents, avec des **virtual hosts**. Les noms `intranet.tingis.internal` et `suivi.tingis.internal` pointent déjà vers srv1 grâce aux CNAME de l'étape 9. Apache lit l'en-tête `Host` de chaque requête pour choisir le bon site.

**1. Installer Apache et créer les pages**

```bash
sudo apt install -y apache2
sudo mkdir -p /var/www/intranet
echo '<h1>Intranet Tingis Transport</h1>' | sudo tee /var/www/intranet/index.html
echo "<h1>Suivi</h1><a href='etat.html'>État du serveur</a>" | sudo tee /var/www/suivi/index.html
```

Le dossier `/var/www/suivi` existe déjà, car il a été créé à l'étape 8 pour la page d'état. La page `index.html` de `suivi` contient un lien vers `etat.html`, que `etat_serveur.sh` régénère toutes les 5 minutes.

**2. Le site intranet**

```bash
sudo nano /etc/apache2/sites-available/intranet.conf
```

```bash
<VirtualHost *:80>    
	ServerName   intranet.tingis.internal
	DocumentRoot /var/www/intranet 
	   <Directory /var/www/intranet> 
		   Options -Indexes        
		   AllowOverride None        
		   Require all granted    
		 </Directory>
	ErrorLog  ${APACHE_LOG_DIR}/intranet_error.log    
	CustomLog ${APACHE_LOG_DIR}/intranet_access.log combined
</VirtualHost>
```

| Ligne | Rôle |
| --- | --- |
| `<VirtualHost *:80>` | ce site écoute sur le port 80 (HTTP) |
| `ServerName` | le nom de site qu'Apache doit reconnaître dans l'en-tête `Host` |
| `DocumentRoot` | le dossier dont Apache sert les fichiers |
| `Options -Indexes` | **n'affiche pas la liste des fichiers** d'un dossier sans `index.html` (sécurité) |
| `AllowOverride None` | ignore les fichiers `.htaccess`, donc la configuration ne peut pas être modifiée depuis le site |
| `Require all granted` | autorise tous les visiteurs |
| `ErrorLog` / `CustomLog` | journaux séparés pour ce site |

**3. Le site suivi, copié depuis intranet**

```bash
sed 's/intranet/suivi/g' /etc/apache2/sites-available/intranet.conf | sudo tee /etc/apache2/sites-available/suivi.conf
```

Le `sed` remplace chaque `intranet` par `suivi` : le résultat a `ServerName suivi.tingis.internal`, `DocumentRoot /var/www/suivi` et ses propres journaux. Le `sudo` est placé après le `|`, car c'est `tee` qui écrit dans `/etc/apache2`.

**4. Activer les sites et régler le nom du serveur**

```bash
sudo a2ensite intranet suivi
echo "ServerName srv1.tingis.internal" | sudo tee /etc/apache2/conf-available/servername.conf
sudo a2enconf servername
sudo apache2ctl configtest && sudo systemctl reload apache2
```

- `a2ensite` crée un lien dans `sites-enabled/` vers le fichier de `sites-available/` : le site est écrit d'un côté, activé de l'autre.
- `servername.conf` donne un nom global à Apache et supprime l'avertissement `Could not reliably determine the server's fully qualified domain name`.
- `configtest` doit afficher `Syntax OK`. Le `&&` ne recharge Apache que si le test réussit.

Petits tests:

Consultation de  suivis.tangis.internal 

![Lot C — preuve 11.png](/images/projects/linux/projet-synthese-linux-lot-c/11.png)

Consultation de intranet.tangis.internal

![Lot C — preuve 12.png](/images/projects/linux/projet-synthese-linux-lot-c/12.png)

### Question 11.2

Passez l’intranet en HTTPS, protégez /admin, redirigez HTTP vers HTTPS et
masquez la version d’Apache.

**1. Activer SSL et créer un certificat auto-signé**

```bash
sudo a2enmod ssl
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
-keyout /etc/ssl/private/intranet.key -out /etc/ssl/certs/intranet.crt \
-subj "/CN=intranet.tingis.internal" \    
-addext "subjectAltName=DNS:intranet.tingis.internal"
```

- `req -x509` : crée directement un certificat (sans demande à une autorité).
- `nodes` : la clé n'est pas protégée par une passphrase, sinon Apache la demanderait à chaque démarrage.
- `days 365` : valable un an ; `newkey rsa:2048` : génère la clé et le certificat en même temps.
- `subj "/CN=..."` et `subjectAltName` : le nom pour lequel le certificat est émis. Les navigateurs modernes lisent le SAN, pas le CN.

Il est **auto-signé** : aucune autorité ne l'a validé. Les navigateurs afficheront un avertissement, ce qui est normal en laboratoire.

**2. La zone `/admin` et son mot de passe**

```bash
sudo mkdir -p /var/www/intranet/admin
echo '<h1>Administration</h1>' | sudo tee /var/www/intranet/admin/index.html
sudo htpasswd -c /etc/apache2/.htpasswd elamrani
```

`htpasswd` demande un mot de passe pour `elamrani` et l'enregistre haché dans `/etc/apache2/.htpasswd`. Le `-c` crée le fichier : pour ajouter un autre utilisateur plus tard, **ne le remettez pas**, sinon le fichier est écrasé.

**3. Le site HTTPS**

```bash
sudo nano /etc/apache2/sites-available/intranet-ssl.conf
```

```bash
<VirtualHost *:443>    
		ServerName   intranet.tingis.internal    
		DocumentRoot /var/www/intranet    
		SSLEngine on    
		SSLCertificateFile    /etc/ssl/certs/intranet.crt    
		SSLCertificateKeyFile /etc/ssl/private/intranet.key    
			<Directory /var/www/intranet/admin>        
				AuthType Basic        
				AuthName "Zone reservee"        
				AuthUserFile /etc/apache2/.htpasswd        
				Require valid-user    
			</Directory>
</VirtualHost>
```

- `:443` : port HTTPS ; `SSLEngine on` active le chiffrement avec le certificat et la clé.
- Le bloc `<Directory .../admin>` n'accepte qu'un utilisateur du fichier `.htpasswd` (authentification Basic). Sous HTTP, ce mot de passe circulerait en clair : c'est pourquoi la zone est dans le site HTTPS.

**4. Rediriger HTTP vers HTTPS**

```bash
sudo nano /etc/apache2/sites-available/intranet.conf
```

Ajoutez dans le bloc `*:80` :

```
    Redirect permanent / https://intranet.tingis.internal/
```

Tapez bien `https://` normalement : le `https\://` du sujet est un artefact de conversion. `permanent` renvoie un code **301**.

**5. Masquer la version d'Apache**

```bash
sudo sed -i 's/^ServerTokens OS/ServerTokens Prod/; s/^ServerSignature On/ServerSignature Off/' /etc/apache2/conf-available/security.conf
```

`ServerTokens Prod` réduit l'en-tête `Server:` à `Apache` (sans version ni système). `ServerSignature Off` retire la ligne de signature des pages d'erreur. Cela limite les informations utiles à un attaquant.

**6. Activer et recharger**

```bash
sudo a2ensite intranet-ssl && sudo apache2ctl configtest && sudo systemctl reload apache2
```

Question 11.3

 Depuis poste1, complétez le tableau, puis ouvrez les deux sites dans un navigateur.

| Test | Commande | Résultat observé | Interprétation |
| --- | --- | --- | --- |
| **Site suivi** | `curl -s http://suivi.tingis.internal/etat.html` | <html><head><meta charset='utf-8'><title>État de srv1</title></head><body>
<h1>État du serveur srv1</h1>
<p>Mise à jour : 22/11/2026 20:30</p>
<p>Allumé depuis : up 3 hours, 41 minutes</p>
<pre>/dev/sdb1       3.9G   76K  3.7G   1% /srv/data</pre>
</body></html>
 | le virtual host `suivi` sert la page générée par `etat_serveur.sh` (lancé par cron). Aucune redirection : ce site reste en HTTP |
| **Redirection** | `curl -sI http://intranet.tingis.internal` | HTTP/1.1 `301 Moved Permanently`
Date: Sun, 22 Nov 2026 20:34:13 GMT
Server: Apache
Location: [https://intranet.tingis.internal/](https://intranet.tingis.internal/)
Content-Type: text/html; charset=iso-8859-1
 | toute requête HTTP sur l'intranet est renvoyée en HTTPS (`Redirect permanent`) |
| **HTTPS sans -k** | `curl https://intranet.tingis.internal/` | curl: (60) SSL certificate problem: self-signed certificate
More details here: `https://curl.se/docs/sslcerts.html`

curl failed to verify the legitimacy of the server and therefore could not
establish a secure connection to it. To learn more about this situation and
how to fix it, please visit the web page mentioned above.
 | le certificat est auto-signé : aucune autorité reconnue ne l'a validé, donc `curl` refuse. Le chiffrement fonctionne, mais l'identité du serveur n'est pas garantie |
| **/admin sans mot de passe** | `curl -k -s -o /dev/null -w "%{http_code}\n" https://intranet.tingis.internal/admin/` | `401` | la zone est protégée : Apache exige une authentification Basic |
| **/admin avec mot de passe** | `curl -k -u elamrani https://intranet.tingis.internal/admin/` | Enter host password for user 'elamrani':
<h1>Administration</h1>
 | l'utilisateur figure dans `.htpasswd` : l'accès est accordé (code 200) |
| **Version masquée** | `curl -kI https://intranet.tingis.internal | grep Server` | `Server: Apache` | `ServerTokens Prod` retire la version et le système (sans lui, on verrait `Apache/2.4.xx (Ubuntu)`) |

**Question 11.4**

 Rechargez etat.html cinq minutes plus tard : qu’est-ce qui a changé et quel mécanisme
l’explique ?

![Lot C — preuve 13.png](/images/projects/linux/projet-synthese-linux-lot-c/13.png)

 

![Lot C — preuve 14.png](/images/projects/linux/projet-synthese-linux-lot-c/14.png)

Ce qui a changé c’est l’uptime ( Commande du script etat_serveur.sh à la ligne  `echo "<p>Allumé depuis : $(uptime -p)</p>”` )   qui en est la cause 

Dans /var/log/apache2/suivi_access.log, nommez les champs d’une ligne. Provoquez un 404
et retrouvez-le.

```bash
cat /var/log/apache2/suivi_access.log
```

exemple de ligne 

```bash
192.168.20.50 - - [22/Nov/2026:19:51:45 +0000] "GET / HTTP/1.1" 200 337 "-" "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0"

```

| Champ | Valeur | Signification |
| --- | --- | --- |
| IP client | `192.168.20.50` | Adresse IP du visiteur |
| Date/heure | `[22/Nov/2026:19:51:45 +0000]` | Date et heure de la requête |
| Requête | `"GET / HTTP/1.1"` | Demande de la page racine `/` |
| Code HTTP | `200` | Succès (OK) |
| Taille | `337` | Nombre d'octets renvoyés dans la réponse |
| Referer | `"-"` | Aucun référent envoyé |
| User-Agent | `Mozilla/5.0 ... Firefox/140.0` | Navigateur Firefox 140 sous Linux |

404 provoqué:

```bash
192.168.20.50 - - [22/Nov/2026:21:14:48 +0000] "GET /xxxx HTTP/1.1" 404 397 "-" "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0"
```

Point de contrôle 

| Vérification | Commande | Résultat attendu | OK ? |
| --- | --- | --- | --- |
| **Deux sites distincts** | `curl -s http://suivi.tingis.internal` | page de suivi (≠ intranet) | OK |
| **Redirection** | `curl -sI http://intranet.tingis.internal` | 301 + `Location: https://…` | OK |
| **Zone protégée** | `curl -k … /admin/` (sans `-u`) | 401 | OK |
| **Version masquée** | `curl -kI https://intranet.tingis.internal` | `Server: Apache` | OK |
| **Page d'état vivante** | `curl -s http://suivi.tingis.internal/etat.html` | date de moins de 5 min | OK |
