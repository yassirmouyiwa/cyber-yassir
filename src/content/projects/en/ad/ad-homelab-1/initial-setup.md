---
title: "Active Directory Homelab — Initial Setup"
description: "Setting up a foundational Active Directory environment"
date: 2026-10-10
status: WIP
order: 1
featured: true
stack: ["windows 11", "libvirt", "windows server 2022", "virsh", "qemu/kvm"]
---

Technical reference sheet for the AD lab. It covers setup and configuration only: host, network, VMs, DC promotion, DNS, domain joining, verification and troubleshooting. It does not cover teaching materials such as courses, exercises or a curriculum.

## 1. Topology

```
                Kali host — 192.168.10.1
        libvirt virtual network "adlab" (NAT, no DHCP)
                         │
        ┌────────────────┼────────────────┐
        │                │                │
      DC01             SRV01            WS01
  192.168.10.10    192.168.10.20    192.168.10.30
  Windows Server   Windows Server   Windows 11
  AD DS + DNS      member server    workstation
  corp.lab domain (NetBIOS CORP-LAB)
```

Hypervisor: KVM/libvirt, managed through virt-manager. There is no DHCP on the lab network: every machine has a static IP address.

## 2. Host preparation

- Host operating system: Kali Linux.
- Installed tools: virt-manager and virt-viewer.
- VMs are managed through virt-manager using the `qemu:///system` connection.

## 3. “adlab” virtual network

Check the network status and definition:

```bash
virsh -c qemu:///system net-list --all
virsh -c qemu:///system net-dumpxml adlab
```

Check the definition for `<forward mode='nat'/>`, the bridge name (`virbr-adlab` or equivalent), the host address on this network (`192.168.10.1/24`), and the absence of a `<dhcp>` block.

On the host, check the interface and IP routing:

```bash
ip -br addr show
sysctl net.ipv4.ip_forward
```

`net.ipv4.ip_forward` must be `1` so the VMs can reach the internet through NAT.

## 4. VM creation

Three VMs created in virt-manager and connected to the `adlab` network:

- DC01 — Windows Server
- SRV01 — Windows Server
- WS01 — Windows 11

## 5. Host ↔ VM clipboard (SPICE + virtio-win)

**On the Kali host:**

```bash
sudo apt update
sudo apt install -y virt-viewer gir1.2-spiceclientgtk-3.0 spice-client-gtk
```

**Virtual hardware for each VM** (check while the VM is powered off):

```bash
virsh -c qemu:///system dumpxml <VM_NAME> | grep -E "graphics|channel|<video|<model type"
```

It should show `<graphics type='spice' ...>` and a `<channel type='spicevmc'>` with `name='com.redhat.spice.0'`. Otherwise, in virt-manager with the VM powered off, select “Show virtual hardware details”:

- Display → Type = Spice server
- Video → QXL
- Add Hardware → Channel → Name = `com.redhat.spice.0`, Device type = Spice agent (spicevmc)

**Agent inside Windows:**

1. Download the VirtIO driver ISO: `virtio-win.iso` from the Fedora `virtio-win` project.
2. Mount the ISO in the VM's CD drive. In virt-manager, select the existing CDROM → Browse → Browse Local → choose the file, or use Add Hardware → Storage → CDROM if no drive exists.
3. A read-only ISO can be mounted on several VMs simultaneously; accept the “disk already in use by other guests” warning.
4. In Windows, run `virtio-win-guest-tools.exe` from the CD drive, select everything and let the installation finish.
5. Restart the VM.
6. Check the service in PowerShell: `Get-Service | Where-Object { $_.Name -match "spice|vdservice" }` should show a `Running` service.
7. Once the agent is installed and verified, eject or disconnect the ISO to prevent an accidental boot if the boot order changes.

Repeat these steps on DC01, SRV01 and WS01.

## 6. Static IP configuration on the VMs

On each VM, find the network interface index:

```powershell
Get-NetIPConfiguration
```

Then, with `X` as the InterfaceIndex you found:

```powershell
Set-NetIPInterface -InterfaceIndex X -Dhcp Disabled
New-NetIPAddress -InterfaceIndex X -IPAddress <IP> -PrefixLength 24 -DefaultGateway 192.168.10.1
Set-DnsClientServerAddress -InterfaceIndex X -ServerAddresses 1.1.1.1
```

Assigned addresses:

- DC01: `192.168.10.10`
- SRV01: `192.168.10.20`
- WS01: `192.168.10.30`

The `1.1.1.1` DNS server is temporary, until DC01 hosts its own DNS service in section 9.

If `New-NetIPAddress` reports that the address already exists, run `Remove-NetIPAddress -InterfaceIndex X -Confirm:$false` and try again.

Check each machine name with `hostname`: it must match DC01, SRV01 or WS01. Rename machines before joining the domain if necessary with `Rename-Computer -NewName <NAME> -Restart`.

## 7. Firewall — allow ping between VMs

On all three VMs:

```powershell
Enable-NetFirewallRule -DisplayName "File and Printer Sharing (Echo Request - ICMPv4-In)"
```

If the rule does not exist under this name, for example on a French Windows installation:

```powershell
Get-NetFirewallRule | Where-Object DisplayName -like "*ICMPv4*" | Select-Object DisplayName
```

## 8. Network verification

From each VM, test the gateway, DC and internet:

```powershell
Test-NetConnection 192.168.10.1
Test-NetConnection 192.168.10.10
Test-NetConnection 1.1.1.1
Test-NetConnection 1.1.1.1 -Port 53
Resolve-DnsName google.com
```

From the host, test all three VMs:

```bash
ping -c 2 192.168.10.10
ping -c 2 192.168.10.20
ping -c 2 192.168.10.30
```

## 9. DC01 promotion (domain controller)

**Install the role:**

```powershell
Install-WindowsFeature AD-Domain-Services -IncludeManagementTools
```

**Create the forest:**

```powershell
Install-ADDSForest `
  -DomainName "corp.lab" `
  -DomainNetbiosName "CORP-LAB" `
  -ForestMode WinThreshold `
  -DomainMode WinThreshold `
  -InstallDns:$true `
  -CreateDnsDelegation:$false `
  -SafeModeAdministratorPassword (Read-Host -AsSecureString "DSRM password") `
  -Force:$true
```

- `WinThreshold` means the Windows Server 2016 functional level, compatible with 2016/2019/2022.
- The DSRM password must be different from the domain Administrator password and stored separately.
- The VM restarts automatically at the end of promotion.

**After reboot**, point DC01's DNS client to itself and add a forwarder for internet resolution:

```powershell
Set-DnsClientServerAddress -InterfaceIndex <X> -ServerAddresses 192.168.10.10
Add-DnsServerForwarder -IPAddress 1.1.1.1
```

**Check AD health:**

```powershell
Get-ADDomain
Get-ADForest
Get-Service NTDS,Netlogon,DNS,KDC | Format-Table Name,Status
Resolve-DnsName _ldap._tcp.dc._msdcs.corp.lab -Type SRV
nltest /dsgetdc:corp.lab
dcdiag /q
```

**Known benign error:** immediately after promotion, `dcdiag` may report `DC01 failed test DFSREvent`. These are SYSVOL/DFSR replication initialization warnings with no impact on a single-DC domain and normally disappear within 24 hours. You can investigate with:

```powershell
Get-WinEvent -LogName "DFS Replication" -MaxEvents 15 | Format-Table TimeCreated, Id, LevelDisplayName -AutoSize
net share
dfsrmig /getglobalstate
```

`net share` must list `SYSVOL` and `NETLOGON`. `dfsrmig /getglobalstate` must return the `Eliminated` state.

## 10. Reverse DNS zone (required for Kerberos/LDAP through GSSAPI)

On DC01:

```powershell
Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope Domain -DynamicUpdate Secure
ipconfig /registerdns
```

This creates the `10.168.192.in-addr.arpa` zone and automatically registers DC01's PTR record. Also run `ipconfig /registerdns` on SRV01 and WS01 so they register their own PTR records.

Verification:

```powershell
Resolve-DnsName dc01.corp.lab
```

```bash
dig -x 192.168.10.10 +short   # should return DC01.corp.lab.
```

Without this zone, GSSAPI (Kerberos) authentication may fail because reverse resolution is used to canonicalize the service name, for example the SPN `ldap/dc01.corp.lab`. Without it, the resolved SPN may be incorrect, such as `ldap/localhost`, causing the error “Server not found in Kerberos database”.

## 11. Domain joining (SRV01, WS01)

Point each machine's DNS client to DC01 before attempting to join the domain:

```powershell
Set-DnsClientServerAddress -InterfaceIndex X -ServerAddresses 192.168.10.10
Resolve-DnsName corp.lab
Resolve-DnsName _ldap._tcp.dc._msdcs.corp.lab -Type SRV
```

Both resolutions must succeed before continuing. Then run:

```powershell
Add-Computer -DomainName corp.lab -Credential CORP-LAB\Administrator -Restart
```

After reboot, verify the domain and secure channel:

```powershell
(Get-CimInstance Win32_ComputerSystem).Domain
Test-ComputerSecureChannel
```

These should return `corp.lab` and `True`. On DC01, `Get-ADComputer -Filter *` must list all three machines.

## 12. DNS configuration on the Kali host

**Enable systemd-resolved if needed:**

```bash
systemctl is-active systemd-resolved
ls -l /etc/resolv.conf
```

If it is inactive:

```bash
sudo apt install -y systemd-resolved
sudo systemctl enable --now systemd-resolved
sudo ln -sf /run/systemd/resolve/stub-resolv.conf /etc/resolv.conf
```

**Query the DC directly:**

```bash
dig @192.168.10.10 corp.lab +short
dig @192.168.10.10 _ldap._tcp.dc._msdcs.corp.lab SRV +short
```

Install `dig` if necessary with `sudo apt install -y dnsutils`.

**Route only `corp.lab` queries to DC01:**

```bash
sudo resolvectl dns virbr-adlab 192.168.10.10
sudo resolvectl domain virbr-adlab '~corp.lab'
resolvectl query dc01.corp.lab
```

`~corp.lab` is a routing domain: only queries for this suffix go to DC01, while the host's other DNS traffic remains unchanged.

**Make the configuration persistent** with a libvirt hook triggered whenever the network starts:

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

Test persistence:

```bash
virsh -c qemu:///system net-destroy adlab
virsh -c qemu:///system net-start adlab
resolvectl status virbr-adlab
```

The output should still show `192.168.10.10` and `~corp.lab`.

## 13. Kerberos / LDAP verification from the host

Required Kali packages: `krb5-user`, `ldap-utils` and `libsasl2-modules-gssapi-mit`.

```bash
kinit Administrator@CORP.LAB
klist
ldapsearch -Y GSSAPI -H ldap://dc01.corp.lab -b "DC=corp,DC=lab" "(objectClass=group)" cn
```

With the reverse DNS zone from section 10 in place, this command works without additional options. As a fallback, if reverse resolution still causes problems:

```bash
echo "SASL_NOCANON on" | sudo tee -a /etc/ldap/ldap.conf
```

## 14. Snapshots

Create internal snapshots with the VM powered off and using qcow2 disks through virt-manager: open the VM → “Manage VM Snapshots” icon → `+` → name → create.

Recommended restore points:

- `network-ok`: after IP configuration and connectivity checks, before DC promotion.
- `domain-ok`: after DC01 promotion and SRV01/WS01 domain joining.

Observed behavior:

- DC01 and SRV01: standard internal snapshots.
- WS01 (UEFI + virtual TPM): depending on the libvirt version, internal snapshots may be rejected. Use an external snapshot in that case; the original disk becomes read-only and writes go to a separate overlay file. Never manually delete a file from an external snapshot chain.

Safety rule for domains with multiple DCs, which is not the case in this single-DC lab: never restore a snapshot of only one domain controller in a multi-DC domain, as this risks replication desynchronization.



