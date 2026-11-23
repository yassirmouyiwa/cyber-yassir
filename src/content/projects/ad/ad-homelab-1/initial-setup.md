---
title: "Active Directory Homelab — Initial Setup"
description: "Mise en place d'un environnement Active directory de Base"
date: 2026-10-10
status: WIP
order: 1
featured: true
stack: ["windows 11", "libvirt", "windows server 2022", "virsh", "qemu/kvm"]
---




Fiche de référence technique du lab AD. Couvre uniquement la mise en place et la configuration : hôte, réseau, VM, promotion du DC, DNS, jonction au domaine, vérifications et dépannage. Ne couvre pas le contenu pédagogique (cours, exercices, programme).

## 1. Topologie

```
                Hôte Kali — 192.168.10.1
        réseau virtuel libvirt "adlab" (NAT, pas de DHCP)
                         │
        ┌────────────────┼────────────────┐
        │                │                │
      DC01             SRV01            WS01
  192.168.10.10    192.168.10.20    192.168.10.30
  Windows Server   Windows Server   Windows 11
  AD DS + DNS      serveur membre   poste client
  domaine corp.lab (NetBIOS CORP-LAB)
```

Hyperviseur : KVM/libvirt, géré via virt-manager. Pas de DHCP sur le réseau du lab : toutes les machines ont une IP statique.

## 2. Préparation de l’hôte

- Système hôte : Kali Linux.
- Outils installés : virt-manager, virt-viewer.
- Les VM sont gérées via virt-manager (connexion `qemu:///system`).

## 3. Réseau virtuel « adlab »

Vérifier l’état et la définition du réseau :

```bash
virsh -c qemu:///system net-list --all
virsh -c qemu:///system net-dumpxml adlab
```

Points à contrôler dans la définition : `<forward mode='nat'/>`, le nom du pont (`virbr-adlab` ou équivalent), l’adresse de l’hôte sur ce réseau (`192.168.10.1/24`), et l’absence de bloc `<dhcp>`.

Côté hôte, vérifier l’interface et le routage IP :

```bash
ip -br addr show
sysctl net.ipv4.ip_forward
```

`net.ipv4.ip_forward` doit valoir `1` pour que les VM sortent sur internet via le NAT.

## 4. Création des VM

Trois VM créées dans virt-manager, connectées au réseau `adlab` :

- DC01 — Windows Server
- SRV01 — Windows Server
- WS01 — Windows 11

## 5. Copier-coller hôte ↔︎ VM (SPICE + virtio-win)

**Côté hôte Kali :**

```bash
sudo apt update
sudo apt install -y virt-viewer gir1.2-spiceclientgtk-3.0 spice-client-gtk
```

**Matériel virtuel de chaque VM** (à vérifier, VM éteinte) :

```bash
virsh -c qemu:///system dumpxml <NOM_VM> | grep -E "graphics|channel|<video|<model type"
```

Doit montrer `<graphics type='spice' ...>` et un `<channel type='spicevmc'>` avec `name='com.redhat.spice.0'`. Sinon, dans virt-manager (VM éteinte, « Show virtual hardware details ») :

- Display → Type = Spice server
- Video → QXL
- Add Hardware → Channel → Name = `com.redhat.spice.0`, Device type = Spice agent (spicevmc)

**Agent dans Windows :**

1. Télécharger l’ISO des pilotes VirtIO : `virtio-win.iso` (projet Fedora, `virtio-win`).
2. Monter l’ISO dans le lecteur CD de la VM (virt-manager : sélectionner le CDROM existant → Browse → Browse Local → choisir le fichier ; ou Add Hardware → Storage → CDROM si aucun lecteur n’existe).
3. Un ISO en lecture seule peut être monté simultanément sur plusieurs VM (accepter l’avertissement « disk already in use by other guests »).
4. Dans Windows, exécuter `virtio-win-guest-tools.exe` depuis le lecteur CD, tout cocher, laisser l’installation se terminer.
5. Redémarrer la VM.
6. Vérifier le service dans PowerShell : `Get-Service | Where-Object { $_.Name -match "spice|vdservice" }` doit afficher un service `Running`.
7. Une fois l’agent installé et validé, éjecter/déconnecter l’ISO du lecteur CD (évite un démarrage accidentel dessus si l’ordre de boot change).

À répéter sur DC01, SRV01 et WS01.

## 6. Configuration IP statique des VM

Sur chaque VM, relever l’index de la carte réseau :

```powershell
Get-NetIPConfiguration
```

Puis, avec `X` = InterfaceIndex relevé :

```powershell
Set-NetIPInterface -InterfaceIndex X -Dhcp Disabled
New-NetIPAddress -InterfaceIndex X -IPAddress <IP> -PrefixLength 24 -DefaultGateway 192.168.10.1
Set-DnsClientServerAddress -InterfaceIndex X -ServerAddresses 1.1.1.1
```

Adresses attribuées :

- DC01 : `192.168.10.10`
- SRV01 : `192.168.10.20`
- WS01 : `192.168.10.30`

Le DNS `1.1.1.1` est provisoire, le temps que DC01 héberge son propre DNS (section 9).

Si `New-NetIPAddress` signale une adresse déjà présente : `Remove-NetIPAddress -InterfaceIndex X -Confirm:$false` puis relancer.

Vérifier le nom de chaque machine (`hostname`) : doit correspondre à DC01 / SRV01 / WS01 (renommer avant la jonction au domaine si besoin, avec `Rename-Computer -NewName <NOM> -Restart`).

## 7. Pare-feu — autoriser le ping entre VM

Sur les trois VM :

```powershell
Enable-NetFirewallRule -DisplayName "File and Printer Sharing (Echo Request - ICMPv4-In)"
```

Si la règle n’existe pas sous ce nom (Windows en français) :

```powershell
Get-NetFirewallRule | Where-Object DisplayName -like "*ICMPv4*" | Select-Object DisplayName
```

## 8. Vérifications réseau

Depuis chaque VM, vers la passerelle, le DC et internet :

```powershell
Test-NetConnection 192.168.10.1
Test-NetConnection 192.168.10.10
Test-NetConnection 1.1.1.1
Test-NetConnection 1.1.1.1 -Port 53
Resolve-DnsName google.com
```

Depuis l’hôte, vers les trois VM :

```bash
ping -c 2 192.168.10.10
ping -c 2 192.168.10.20
ping -c 2 192.168.10.30
```

## 9. Promotion de DC01 (contrôleur de domaine)

**Installation du rôle :**

```powershell
Install-WindowsFeature AD-Domain-Services -IncludeManagementTools
```

**Création de la forêt :**

```powershell
Install-ADDSForest `
  -DomainName "corp.lab" `
  -DomainNetbiosName "CORP-LAB" `
  -ForestMode WinThreshold `
  -DomainMode WinThreshold `
  -InstallDns:$true `
  -CreateDnsDelegation:$false `
  -SafeModeAdministratorPassword (Read-Host -AsSecureString "Mot de passe DSRM") `
  -Force:$true
```

- `WinThreshold` = niveau fonctionnel Windows Server 2016 (compatible 2016/2019/2022).
- Mot de passe DSRM : distinct du mot de passe Administrator du domaine, à noter et conserver séparément.
- La VM redémarre automatiquement en fin de promotion.

**Après redémarrage**, configurer le DNS de DC01 sur lui-même et ajouter un forwarder pour la résolution internet :

```powershell
Set-DnsClientServerAddress -InterfaceIndex <X> -ServerAddresses 192.168.10.10
Add-DnsServerForwarder -IPAddress 1.1.1.1
```

**Vérifications de l’état de l’AD :**

```powershell
Get-ADDomain
Get-ADForest
Get-Service NTDS,Netlogon,DNS,KDC | Format-Table Name,Status
Resolve-DnsName _ldap._tcp.dc._msdcs.corp.lab -Type SRV
nltest /dsgetdc:corp.lab
dcdiag /q
```

**Erreur connue, bénigne :** `dcdiag` peut signaler `DC01 failed test DFSREvent` juste après la promotion (avertissements d’initialisation de la réplication SYSVOL/DFSR, sans conséquence avec un seul DC, disparaît en 24h). Vérification possible :

```powershell
Get-WinEvent -LogName "DFS Replication" -MaxEvents 15 | Format-Table TimeCreated, Id, LevelDisplayName -AutoSize
net share
dfsrmig /getglobalstate
```

`net share` doit lister `SYSVOL` et `NETLOGON`. `dfsrmig /getglobalstate` doit renvoyer l’état « Eliminated ».

## 10. Zone DNS inverse (nécessaire pour Kerberos/LDAP via GSSAPI)

Sur DC01 :

```powershell
Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope Domain -DynamicUpdate Secure
ipconfig /registerdns
```

Crée la zone `10.168.192.in-addr.arpa` et enregistre automatiquement le PTR de DC01. Exécuter aussi `ipconfig /registerdns` sur SRV01 et WS01 pour qu’elles enregistrent leur propre PTR.

Vérification :

```powershell
Resolve-DnsName dc01.corp.lab
```

```bash
dig -x 192.168.10.10 +short   # doit répondre DC01.corp.lab.
```

Sans cette zone, l’authentification GSSAPI (Kerberos) peut échouer car la résolution inverse sert à canonicaliser le nom du service (ex. SPN `ldap/dc01.corp.lab`). Sans elle, le SPN résolu peut être erroné (ex. `ldap/localhost`), provoquant l’erreur « Server not found in Kerberos database ».

## 11. Jonction au domaine (SRV01, WS01)

Pointer le DNS de chaque machine vers DC01 avant toute tentative de jonction :

```powershell
Set-DnsClientServerAddress -InterfaceIndex X -ServerAddresses 192.168.10.10
Resolve-DnsName corp.lab
Resolve-DnsName _ldap._tcp.dc._msdcs.corp.lab -Type SRV
```

Les deux résolutions doivent réussir avant de continuer. Puis :

```powershell
Add-Computer -DomainName corp.lab -Credential CORP-LAB\Administrator -Restart
```

Après redémarrage, vérification :

```powershell
(Get-CimInstance Win32_ComputerSystem).Domain
Test-ComputerSecureChannel
```

Doit renvoyer `corp.lab` puis `True`. Sur DC01 : `Get-ADComputer -Filter *` doit lister les trois machines.

## 12. Configuration DNS côté hôte Kali

**Activer systemd-resolved si besoin :**

```bash
systemctl is-active systemd-resolved
ls -l /etc/resolv.conf
```

Si inactif :

```bash
sudo apt install -y systemd-resolved
sudo systemctl enable --now systemd-resolved
sudo ln -sf /run/systemd/resolve/stub-resolv.conf /etc/resolv.conf
```

**Tester le DC directement :**

```bash
dig @192.168.10.10 corp.lab +short
dig @192.168.10.10 _ldap._tcp.dc._msdcs.corp.lab SRV +short
```

(installer `dig` si absent : `sudo apt install -y dnsutils`)

**Router uniquement `corp.lab` vers DC01 :**

```bash
sudo resolvectl dns virbr-adlab 192.168.10.10
sudo resolvectl domain virbr-adlab '~corp.lab'
resolvectl query dc01.corp.lab
```

`~corp.lab` est un domaine de routage : seules les requêtes pour ce suffixe partent vers DC01, le reste du DNS de l’hôte reste inchangé.

**Rendre la configuration persistante** (hook libvirt, déclenché à chaque démarrage du réseau) :

```bash
sudo mkdir -p /etc/libvirt/hooks
sudo tee /etc/libvirt/hooks/network >/dev/null <<'EOF'
#!/bin/bash
if [ "$1" = "adlab" ] && [ "$2" = "started" ]; then
    resolvectl dns virbr-adlab 192.168.10.10
    resolvectl domain virbr-adlab '~corp.lab'
fi
EOF
sudo chmod +x /etc/libvirt/hooks/network
sudo systemctl restart libvirtd
```

Test de la persistance :

```bash
virsh -c qemu:///system net-destroy adlab
virsh -c qemu:///system net-start adlab
resolvectl status virbr-adlab
```

Doit toujours afficher `192.168.10.10` et `~corp.lab`.

## 13. Vérification Kerberos / LDAP depuis l’hôte

Paquets nécessaires sur Kali : `krb5-user`, `ldap-utils`, `libsasl2-modules-gssapi-mit`.

```bash
kinit Administrator@CORP.LAB
klist
ldapsearch -Y GSSAPI -H ldap://dc01.corp.lab -b "DC=corp,DC=lab" "(objectClass=group)" cn
```

Avec la zone DNS inverse en place (section 10), cette commande fonctionne sans option supplémentaire. En secours, si la résolution inverse pose encore problème :

```bash
echo "SASL_NOCANON on" | sudo tee -a /etc/ldap/ldap.conf
```

## 14. Snapshots

Snapshots internes (VM éteinte, disques qcow2) via virt-manager : ouvrir la VM → icône « Manage VM Snapshots » → `+` → nommer → créer.

Points de sauvegarde recommandés :

- `reseau-ok` : après configuration IP + joignabilité, avant la promotion du DC.
- `domaine-ok` : après promotion de DC01 et jonction de SRV01/WS01.

Particularités constatées :

- DC01 et SRV01 : snapshots internes classiques.
- WS01 (UEFI + TPM virtuel) : le snapshot interne peut être refusé selon la version de libvirt ; utiliser un snapshot externe dans ce cas (disque d’origine figé en lecture seule, écritures dans un fichier overlay séparé). Ne jamais supprimer à la main un fichier de la chaîne de snapshots externes.

Règle de sécurité avec plusieurs DC (pas le cas ici avec un seul DC) : ne jamais restaurer le snapshot d’un seul contrôleur de domaine dans un domaine qui en compte plusieurs (risque de désynchronisation de réplication).
