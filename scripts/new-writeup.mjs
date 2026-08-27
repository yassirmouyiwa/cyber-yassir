#!/usr/bin/env node
/**
 * new-writeup.mjs — générateur de squelette MDX pour un writeup.
 *
 * Usage :
 *   npm run new -- --title "Forest" --platform htb --difficulty medium --os windows --template windows-ad
 *
 * Flags :
 *   --title <string>        REQUIS
 *   --platform <alias>      htb | thm | ps | vh | other  (défaut : htb)
 *   --difficulty <level>    easy | medium | hard | insane (défaut : medium)
 *   --os <os>               linux | windows | other       (optionnel)
 *   --template <tpl>        linux | windows-ad | web | generic (défaut : generic)
 *   --category <a,b,c>      catégories (défaut : dépend du template)
 *   --tags <a,b,c>          tags libres
 *   --force                 écrase un fichier existant (défaut : refuse)
 *
 * Comportement commun :
 *   - Frontmatter Zod-compatible (validé au build)
 *   - date = aujourd'hui, slug = kebab-case du titre
 *   - status: WIP + lab_only: true
 *   - Bandeau lab_only en tête (rendu aussi par le layout, mais bien de l'avoir en MDX
 *     pour rappel visuel côté source)
 *   - <Callout> pré-placés : finding sous exploitation, defense sous remédiation,
 *     detection sous détection
 *   - Refuse d'écraser un fichier existant sans --force
 */

import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const OUT_DIR = join(REPO_ROOT, 'src', 'content', 'writeups');

/* ── PARSING ARGUMENTS ─────────────────────────────────────── */

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

/* ── HELPERS ───────────────────────────────────────────────── */

function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function fail(msg) {
  console.error(`\x1b[31m✖\x1b[0m ${msg}`);
  process.exit(1);
}

function ok(msg) {
  console.log(`\x1b[32m✔\x1b[0m ${msg}`);
}

/* ── MAPPING PLATEFORMES / DIFFICULTÉ ──────────────────────── */

const PLATFORM_MAP = {
  htb: 'Hack The Box',
  thm: 'TryHackMe',
  ps: 'PortSwigger',
  portswigger: 'PortSwigger',
  vh: 'VulnHub',
  vulnhub: 'VulnHub',
  pg: 'OffSec Proving Grounds',
  offsec: 'OffSec Proving Grounds',
  'offsec-pg': 'OffSec Proving Grounds',
  other: 'Other',
};

const DIFFICULTY_MAP = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  insane: 'Insane',
};

const OS_MAP = {
  linux: 'Linux',
  windows: 'Windows',
  other: 'Other',
};

/* ── FRONTMATTER ───────────────────────────────────────────── */

function frontmatter({ title, platform, difficulty, os, category, tags }) {
  const lines = [
    '---',
    `title: "${title.replace(/"/g, '\\"')}"`,
    `platform: "${platform}"`,
    `date: ${today()}`,
    `difficulty: ${difficulty}`,
    `category: [${category.map((c) => `"${c}"`).join(', ')}]`,
    `tags: [${tags.map((t) => `"${t}"`).join(', ')}]`,
    'status: WIP',
    'summary: "TODO — écris une description en 2 lignes qui donne envie de cliquer (min 20 caractères)."',
    'lab_only: true',
  ];
  if (os) lines.push(`os: ${os}`);
  lines.push('tools: []');
  lines.push('---');
  return lines.join('\n');
}

const IMPORTS = `import Callout from '../../components/Callout.astro';
import CodeBlock from '../../components/CodeBlock.astro';
`;

const LAB_ONLY_HEADER = `
<Callout type="note" title="Lab only">
Cet exercice a été réalisé dans un environnement de laboratoire autorisé. Aucune
information ne cible un système réel en production.
</Callout>
`;

/* ── TEMPLATES ─────────────────────────────────────────────── */

function templateLinux(title) {
  return `
## Contexte & périmètre

Machine cible : \`TODO\`. Périmètre : boîte unique, réseau isolé, pas de pivot.

## Reconnaissance

\`\`\`bash
# scan initial : services + versions
nmap -sC -sV -oA nmap/initial 10.10.10.X
\`\`\`

## Énumération

TODO — services identifiés, points d'attaque envisagés.

## Accès initial

TODO — décris le vecteur d'entrée. Rappelle la version vulnérable et la CVE si applicable.

<Callout type="finding" title="Vecteur d'accès initial">
Résume ici en 2–3 lignes : composant vulnérable, comment il est atteignable, quel
type d'exécution il donne (RCE / read primitive / auth bypass…). Ce bloc doit être
compréhensible sans le reste.
</Callout>

## Stabilisation du shell

\`\`\`bash
# TTY complet
python3 -c 'import pty; pty.spawn("/bin/bash")'
export TERM=xterm-256color
# CTRL-Z puis :
stty raw -echo; fg
\`\`\`

## Élévation de privilèges

Piste par piste — coche celles qui matchent la boîte :

- **SUID / capabilities** : \`find / -perm -4000 2>/dev/null\`, \`getcap -r / 2>/dev/null\`
- **sudo -l** : entrées mal configurées, \`NOPASSWD\` sur binaire abusable
- **cron** : \`cat /etc/crontab\`, tâches écrivant dans un répertoire modifiable
- **GTFOBins** : chemin d'exploit standard pour le binaire trouvé

## Leçons retenues

TODO — 3–5 lignes sur ce que tu retiens (pas ce que tu as tapé, ce que tu as compris).

## Remédiation & détection

<Callout type="defense" title="Remédiation">
Correctif applicable côté défenseur : version à jour, retirer le SUID, restreindre
les sudoers, hardening du service.
</Callout>

<Callout type="detection" title="Détection">
Signal exploitable côté SOC : appels anormaux, écriture dans /tmp par un service,
process enfant inattendu, event log si applicable.
</Callout>

## Outils

\`nmap\`, \`gobuster\`, \`linpeas\`, \`pspy\`.
`;
}

function templateWindowsAD(title) {
  return `
## Contexte & périmètre

Domaine AD cible : \`TODO.local\`. Boîte type : contrôleur de domaine + workstations
membres, comptes de service en configuration réaliste.

## Reconnaissance

\`\`\`bash
nmap -sC -sV -p- --min-rate 2000 10.10.10.X

# énumération SMB / RID
enum4linux-ng -A 10.10.10.X

# LDAP anonyme
ldapsearch -x -H ldap://10.10.10.X -b "DC=TODO,DC=local"
\`\`\`

## Accès initial

Piste par piste (garde uniquement celle qui a marché) :

- **AS-REP roast** — comptes avec \`DONT_REQUIRE_PREAUTH\` :

\`\`\`bash
impacket-GetNPUsers TODO.local/ -no-pass -usersfile users.txt
hashcat -m 18200 hashes.txt rockyou.txt
\`\`\`

- **Kerberoast** — comptes de service avec SPN :

\`\`\`bash
impacket-GetUserSPNs TODO.local/user:pass -dc-ip 10.10.10.X -request
hashcat -m 13100 hashes.txt rockyou.txt
\`\`\`

- **Password spray** — \`kerbrute passwordspray\`, un seul essai par compte.

<Callout type="finding" title="Compte compromis">
Identifiant obtenu + méthode + niveau de privilège initial.
</Callout>

## Stabilisation

\`\`\`bash
# Session interactive
evil-winrm -i 10.10.10.X -u user -p 'pass'
# Ou proxy SOCKS via impacket-psexec / smbclient
\`\`\`

## Mouvement latéral

- **Pass-the-Hash** : \`impacket-psexec -hashes :NTHASH user@10.10.10.X\`
- **WinRM** : \`evil-winrm\` avec creds valides
- **Runas / RDP** avec ticket Kerberos

## Élévation de domaine

Piste par piste — matche BloodHound :

- **ACL abuse** (GenericAll, WriteDacl, ForceChangePassword)
- **Kerberos delegation** (unconstrained / constrained / RBCD)
- **DCSync** avec DS-Replication-Get-Changes

<Callout type="finding" title="Chemin vers DA">
Résume la chaîne d'exploitation (2–4 étapes clés) et le compte final compromis.
</Callout>

## Leçons retenues

TODO — comportements AD mal compris, réflexes à automatiser (Bloodhound queries).

## Remédiation & détection

<Callout type="defense" title="Remédiation">
Kerberos pré-auth activée par défaut, comptes de service avec mots de passe longs,
retrait des ACLs excessives, protection LSA / Credential Guard.
</Callout>

<Callout type="detection" title="Détection (event IDs)">
- 4768 / 4769 — Kerberos TGT / TGS request (spike ou algo faible = Kerberoast)
- 4624 type 3 / 9 — logon réseau anormal
- 4662 — accès à un objet AD (utile pour DCSync)
- 4720 / 4726 — création / suppression de compte
</Callout>

## Outils

\`nmap\`, \`enum4linux-ng\`, \`ldapsearch\`, \`BloodHound\`, \`impacket\`, \`evil-winrm\`, \`kerbrute\`, \`hashcat\`.
`;
}

function templateWeb(title) {
  return `
## Contexte & périmètre

Application cible : \`TODO\`. Périmètre autorisé : \`/\` du sous-domaine, pas de
tests destructifs, pas de fuzzing agressif hors labs.

## Cartographie & recon

- Analyse manuelle du flux : login → dashboard → routes admin.
- Interception Burp complète, sitemap généré.
- \`ffuf -w common.txt -u https://TODO/FUZZ\` pour endpoints cachés.

## Classe de vulnérabilité

TODO — remplace par la classe réelle (SQLi / XSS / SSRF / IDOR / SSTI / deserialization / …)
et explique brièvement pourquoi tu la soupçonnes.

## Analyse & exploitation

\`\`\`http
POST /api/login HTTP/1.1
Host: target.tld
Content-Type: application/json

{"username":"admin' OR 1=1--","password":"x"}
\`\`\`

<Callout type="finding" title="Vulnérabilité confirmée">
Endpoint + paramètre + payload minimal + effet observé. Rester factuel :
"réponse 200 au lieu de 401, cookie de session émis pour l'utilisateur admin".
</Callout>

## Impact

- **Confidentialité** : accès complet à \`TODO\`
- **Intégrité** : possibilité de modifier \`TODO\`
- **Disponibilité** : \`TODO\`

Chaîne d'exploitation observable : \`login bypass\` → \`session admin\` → \`export de données\`.

## Remédiation

<Callout type="defense" title="Correctif secure coding">
- Requêtes préparées / ORM avec bind params (pas de concat SQL).
- Validation stricte côté serveur (allowlist).
- Politique CSP, cookies \`HttpOnly\` + \`SameSite=Strict\`.
</Callout>

## Détection

<Callout type="detection" title="Signal WAF / log applicatif">
- Règle WAF : payloads contenant \`' OR\`, \`UNION SELECT\`, \`--\` sur endpoints d'auth.
- Log applicatif : ratio anormal 401 → 200 sur un même user-agent en < 5 s.
</Callout>

## Outils

\`Burp Suite\`, \`ffuf\`, \`sqlmap\` (en mode passif), \`curl\`.
`;
}

function templateGeneric(title) {
  return `
## Recon

TODO — services, versions, points d'entrée envisagés.

## Énumération

TODO — ce que tu as trouvé et pourquoi ça t'a mis sur la piste.

## Accès

TODO — vecteur d'entrée, ce qu'il donne.

<Callout type="finding" title="Vecteur exploité">
Résume ici en 2–3 lignes.
</Callout>

## Privesc

TODO — piste retenue et étapes.

## Leçons

TODO — ce que tu retiens (pas ce que tu as tapé).

## Remédiation

<Callout type="defense" title="Remédiation">
Résume le correctif attendu côté défenseur.
</Callout>

<Callout type="detection" title="Détection">
Signal exploitable côté SOC.
</Callout>
`;
}

const TEMPLATES = {
  linux: { render: templateLinux, category: ['linux', 'privesc'], tags: ['linux'] },
  'windows-ad': { render: templateWindowsAD, category: ['active-directory', 'windows'], tags: ['ad', 'windows', 'kerberos'] },
  web: { render: templateWeb, category: ['web'], tags: ['web'] },
  generic: { render: templateGeneric, category: ['general'], tags: [] },
};

/* ── MAIN ──────────────────────────────────────────────────── */

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.title || args.title === true) {
    fail('--title requis. Ex : --title "Forest"');
  }

  const platformAlias = String(args.platform ?? 'htb').toLowerCase();
  const platform = PLATFORM_MAP[platformAlias];
  if (!platform) {
    fail(
      `Plateforme inconnue "${platformAlias}". Choix : ${Object.keys(PLATFORM_MAP).join(', ')}`,
    );
  }

  const difficulty = DIFFICULTY_MAP[String(args.difficulty ?? 'medium').toLowerCase()];
  if (!difficulty) {
    fail(
      `Difficulté inconnue. Choix : ${Object.keys(DIFFICULTY_MAP).join(', ')}`,
    );
  }

  const os = args.os ? OS_MAP[String(args.os).toLowerCase()] : undefined;
  if (args.os && !os) {
    fail(`OS inconnu. Choix : ${Object.keys(OS_MAP).join(', ')}`);
  }

  const templateKey = String(args.template ?? 'generic').toLowerCase();
  const tpl = TEMPLATES[templateKey];
  if (!tpl) {
    fail(`Template inconnu. Choix : ${Object.keys(TEMPLATES).join(', ')}`);
  }

  const category = args.category
    ? String(args.category).split(',').map((s) => s.trim()).filter(Boolean)
    : tpl.category;

  const tags = args.tags
    ? String(args.tags).split(',').map((s) => s.trim()).filter(Boolean)
    : tpl.tags;

  const slug = slugify(args.title);
  if (!slug) fail('Impossible de dériver un slug à partir du titre.');

  const filePath = join(OUT_DIR, `${slug}.mdx`);

  if (existsSync(filePath) && !args.force) {
    fail(`Le fichier existe déjà : ${filePath}\n  Ajoute --force pour écraser.`);
  }

  mkdirSync(OUT_DIR, { recursive: true });

  const content =
    frontmatter({
      title: args.title,
      platform,
      difficulty,
      os,
      category,
      tags,
    }) +
    '\n\n' +
    IMPORTS +
    LAB_ONLY_HEADER +
    tpl.render(args.title);

  writeFileSync(filePath, content, 'utf8');

  ok(`Writeup créé : src/content/writeups/${slug}.mdx`);
  console.log(`
Étapes suivantes :
  1. \`code src/content/writeups/${slug}.mdx\`
  2. Complète le champ \`summary\` (≥ 20 caractères).
  3. Passe \`status: WIP\` → \`Completed\` quand c'est fini.
  4. \`npm run check:secrets\` avant de commit.
  5. \`git add . && git commit && git push\` → Cloudflare Pages rebuild.
`);
}

main();
