# Guide d’utilisation du portfolio

Ce guide décrit le fonctionnement quotidien du portfolio : création de contenu, traduction, vérification, Git et déploiement.

> **Workspace de travail :** `/home/y4551r/.cline/data/workspaces/chat/cybersecurity-portfolio`
>
> **Ancien projet à ne pas modifier :** `/home/y4551r/cyber-yassir`

## Sommaire

1. [Démarrer le projet](#1-démarrer-le-projet)
2. [Comprendre l’organisation](#2-comprendre-lorganisation)
3. [Créer un writeup](#3-créer-un-writeup)
4. [Créer un projet](#4-créer-un-projet)
5. [Ajouter une certification](#5-ajouter-une-certification)
6. [Images, page Now et informations personnelles](#6-images-page-now-et-informations-personnelles)
7. [Vérifier avant publication](#7-vérifier-avant-publication)
8. [Workflow Git](#8-workflow-git)
9. [Déploiement et dépannage](#9-déploiement-et-dépannage)

## 1. Démarrer le projet

### Prérequis

- Node.js et npm installés ;
- Python 3, facultatif, pour servir simplement le build statique ;
- Git pour versionner le projet.

Ouvre toujours un terminal dans le bon dossier :

```bash
cd /home/y4551r/.cline/data/workspaces/chat/cybersecurity-portfolio
```

Après un nouveau clone ou une réinstallation :

```bash
npm install
```

### Serveur de développement

```bash
npm run dev -- --host 0.0.0.0 --port 4321
```

Astro affiche l’adresse à ouvrir. Si le port est déjà utilisé, choisis-en un autre :

```bash
npm run dev -- --host 0.0.0.0 --port 4322
```

Arrête le serveur avec `Ctrl+C` dans son terminal.

### Voir la version de production

```bash
npm run build
npm run preview -- --host 0.0.0.0 --port 4173
```

Si le serveur Astro pose problème dans l’environnement local, sers directement le dossier généré :

```bash
npm run build
python3 -m http.server 8080 --bind 0.0.0.0 --directory dist
```

Puis ouvre `http://localhost:8080`. Le serveur statique ne recharge pas automatiquement les modifications : relance `npm run build`, puis actualise avec `Ctrl+Shift+R`.

## 2. Comprendre l’organisation

```text
src/
├── components/             # Éléments visuels et pages partagées
├── config/
│   ├── site.ts             # Identité, liens, spécialités, timeline
│   └── project-categories.ts
├── content/
│   ├── writeups/           # Rapports français
│   │   └── en/             # Rapports anglais, mêmes noms de fichiers
│   ├── projects/           # Projets français
│   │   └── en/             # Projets anglais, même arborescence
│   ├── certifications/     # Certifications et résumés FR/EN
│   └── pages/              # now.md et now-en.md
├── layouts/                # Gabarits des pages et articles
├── lib/                    # Chargement des contenus localisés
└── styles/portfolio.css    # Design et responsive

public/images/              # Images publiques
scripts/                    # Générateur et contrôles
dist/                       # Build généré, ignoré par Git
```

Les URLs françaises commencent par `/`, les anglaises par `/en`. Pour que le bouton FR/EN conserve la page courante, les deux versions doivent avoir **le même slug et la même arborescence**.

## 3. Créer un writeup

### Générer le squelette français

Exemple complet :

```bash
npm run new -- --title "Forest" --platform htb --difficulty medium --os windows --template windows-ad
```

Autres exemples :

```bash
npm run new -- --title "ColddBox" --platform pg --difficulty easy --os linux --template linux
npm run new -- --title "API Exploitation" --platform ps --template web --tags api,ssrf,burp
```

Le fichier est créé dans `src/content/writeups/<slug>.mdx`. Le générateur ajoute la date du jour, `status: WIP`, `lab_only: true`, un résumé à remplacer et des sections adaptées au template.

Options disponibles :

| Option | Valeurs |
|---|---|
| `--title` | Titre, obligatoire |
| `--platform` | `htb`, `thm`, `ps`, `portswigger`, `vh`, `pg`, `offsec`, `other` |
| `--difficulty` | `easy`, `medium`, `hard`, `insane` |
| `--os` | `linux`, `windows`, `other` |
| `--template` | `linux`, `windows-ad`, `web`, `generic` |
| `--category` | Liste séparée par des virgules |
| `--tags` | Liste séparée par des virgules |
| `--force` | Écrase le fichier existant — à utiliser avec précaution |

Sans `--force`, le générateur refuse d’écraser un writeup existant.

### Compléter le frontmatter

```yaml
---
title: "Forest"
platform: "Hack The Box"
date: 2026-11-23
difficulty: Medium
category: ["active-directory", "windows"]
tags: ["kerberos", "ad", "privesc"]
status: WIP
summary: "Résumé précis du lab et de la chaîne d’exploitation, en deux phrases."
lab_only: true
os: Windows
tools: ["nmap", "BloodHound", "evil-winrm"]
---
```

Passe `status` à `Completed` uniquement lorsque le rapport est terminé. `summary` doit contenir au moins 20 caractères. Le build valide les champs : une valeur inconnue provoque une erreur explicite.

### Ajouter la version anglaise

Copie le fichier terminé au même nom :

```bash
cp src/content/writeups/forest.mdx src/content/writeups/en/forest.mdx
```

Traduis le résumé, les titres, le texte, les encadrés et les légendes. Conserve les commandes et les preuves techniques. Corrige les imports, car le fichier anglais est un niveau plus profond :

```js
// src/content/writeups/forest.mdx
import Callout from '../../components/Callout.astro';
import CodeBlock from '../../components/CodeBlock.astro';

// src/content/writeups/en/forest.mdx
import Callout from '../../../components/Callout.astro';
import CodeBlock from '../../../components/CodeBlock.astro';
```

Résultat :

- FR : `/writeups/forest/`
- EN : `/en/writeups/forest/`

> Le générateur crée uniquement le squelette français. La traduction anglaise est une étape séparée.

## 4. Créer un projet

Il n’y a pas de générateur de projet : crée les dossiers et fichiers manuellement.

### Projet simple

```text
src/content/projects/web/mon-projet.md
src/content/projects/en/web/mon-projet.md
```

### Projet avec plusieurs pages

`index.md` est obligatoire : il contient la présentation principale.

```text
src/content/projects/ad/ad-homelab-1/
├── index.md
└── initial-setup.md

src/content/projects/en/ad/ad-homelab-1/
├── index.md
└── initial-setup.md
```

Frontmatter principal :

```yaml
---
title: "AD-HOMELAB-1"
description: "Description du lab, de ses objectifs et des techniques étudiées."
date: 2026-11-20
status: WIP
featured: true
stack: ["Active Directory", "Windows Server 2022", "KVM/libvirt"]
---
```

Valeurs de `status` : `Active`, `WIP` ou `Archivé`. Pour les pages secondaires, ajoute `order: 1`, `order: 2`, etc., afin de contrôler leur position dans « DANS CE PROJET ».

Dans le contenu anglais, utilise des liens préfixés par `/en` :

```md
[Initial Setup](/en/projects/ad/ad-homelab-1/initial-setup/)
```

En français :

```md
[Initial Setup](/projects/ad/ad-homelab-1/initial-setup/)
```

### Ajouter une catégorie

Modifie `src/config/project-categories.ts` :

```ts
{
  slug: 'reseaux',
  label: 'RÉSEAUX',
  description: {
    fr: 'Topologies, pivoting et analyse de trafic.',
    en: 'Topologies, pivoting and traffic analysis.',
  },
}
```

Le `slug` doit correspondre exactement au nom du dossier sous `projects/` et `projects/en/`.

## 5. Ajouter une certification

Crée un fichier dans `src/content/certifications/`, par exemple `htb-cpts.md` :

```yaml
---
name: "HTB Certified Penetration Testing Specialist"
issuer: "Hack The Box Academy"
date: 2026-08-08
status: "En cours"
summary: >
  Résumé français du parcours et des compétences validées.
summary_en: >
  English summary of the track and skills covered.
---
```

Statuts autorisés :

- `Obtenue` : certification validée ;
- `En cours` : formation ou examen en cours ;
- `Visée` : objectif futur.

Lorsque le credential existe, ajoute son lien public :

```yaml
credential_url: "https://example.com/certificate/identifiant"
```

Ne mets jamais `Obtenue` pour un simple parcours terminé si l’examen n’est pas validé. `summary_en` est facultatif pour le schéma, mais recommandé pour conserver une page anglaise entièrement traduite.

## 6. Images, page Now et informations personnelles

### Images

Place les captures dans un dossier dédié :

```text
public/images/writeups/forest/01-enumeration.png
public/images/projects/ad/ad-homelab-1/architecture.svg
```

Référence-les avec une URL absolue, identique en français et en anglais :

```md
<figure>
  <img src="/images/writeups/forest/01-enumeration.png" alt="Description précise de la capture" />
  <figcaption>Explication de ce que la preuve démontre.</figcaption>
</figure>
```

Privilégie WebP/PNG pour les captures et SVG pour les schémas. Vérifie qu’elles ne contiennent ni mot de passe, token, clé privée, flag interdit ou information personnelle non publique.

### Page Now

Mets à jour les deux fichiers et leur date :

```text
src/content/pages/now.md
src/content/pages/now-en.md
```

### Identité et liens

Modifie `src/config/site.ts` pour le nom, l’email, les profils sociaux, les spécialités, la timeline et l’URL canonique du site. Ne place aucune clé API ou donnée secrète dans ce fichier : son contenu est public.

## 7. Vérifier avant publication

Dans l’ordre recommandé :

```bash
npm run check:secrets
npm run build
npm run check:links
npm run preview -- --host 0.0.0.0 --port 4173
```

- `check:secrets` recherche des indices de secrets dans les contenus concernés ;
- `build` valide TypeScript, les schémas de contenu et génère toutes les routes ;
- `check:links` vérifie les liens et ressources locales du dossier `dist` ;
- `preview` permet le contrôle visuel final.

`check:links` dépend du build : relance toujours `npm run build` après une modification avant de l’utiliser.

Checklist éditoriale :

- [ ] Les versions FR et EN existent avec le même slug ;
- [ ] Les imports MDX anglais utilisent `../../../components/` ;
- [ ] Le statut est `WIP` ou `Completed` selon l’état réel ;
- [ ] Les liens internes anglais commencent par `/en` ;
- [ ] Les images répondent et leurs textes alternatifs sont utiles ;
- [ ] Aucun flag, mot de passe ou secret n’est publié ;
- [ ] Les pages mobile et ordinateur ont été contrôlées ;
- [ ] Le build et les liens passent sans erreur.

## 8. Workflow Git

### Initialiser Git une seule fois

Le workspace est désormais initialisé et rattaché à `cyber-yassir`. **Ne répète pas ces commandes dans le dépôt actuel.** Pour initialiser un autre workspace destiné à un nouveau dépôt vide :

```bash
cd /home/y4551r/.cline/data/workspaces/chat/cybersecurity-portfolio
git init -b main
npm run build
npm run check:links
npm run hooks:install
```

`hooks:install` copie le hook `pre-commit` dans `.git/hooks/`. Celui-ci analyse les writeups ajoutés ou modifiés avant chaque commit et bloque les contenus suspects. Réinstalle-le après chaque nouveau clone.

Vérifie ton identité Git si nécessaire :

```bash
git config user.name "Ton nom"
git config user.email "ton-email@example.com"
```

Ces commandes sans `--global` configurent uniquement ce dépôt.

Crée ensuite le premier commit :

```bash
git status
git add .
git diff --cached --stat
git commit -m "Initial portfolio rebuild"
```

Les fichiers `node_modules/`, `dist/`, `.astro/` et `.env*` sont déjà ignorés. Ne force pas leur ajout avec `git add -f`.

### Rattacher une reconstruction au dépôt existant

Pour conserver l’historique, les secrets Cloudflare et le domaine du repo `cyber-yassir`, utilise cette méthode qui ne tente pas de remplacer les fichiers locaux par un checkout :

```bash
git init -b main
git remote add origin git@github.com:yassirmouyiwa/cyber-yassir.git
git fetch origin
git reset origin/main
```

Le `git reset` sans option place HEAD et l’index sur l’ancien `main`, mais conserve les fichiers de la reconstruction dans le working tree. Ensuite :

```bash
npm run hooks:install
npm run build
npm run check:links
git add .
git commit -m "Rebuild bilingual cybersecurity portfolio"
git branch -m rebuild-portfolio
git push -u origin rebuild-portfolio
```

Ouvre ensuite la Pull Request vers `main`. Ne fais pas `git switch -c ... origin/main` lorsque les mêmes fichiers existent déjà comme fichiers non suivis : Git refuserait le checkout pour ne pas les écraser.

### Connecter GitHub

Crée d’abord un dépôt vide sur GitHub, sans README ni `.gitignore` pour éviter de fusionner deux historiques. Puis, en remplaçant `VOTRE_REPO` :

```bash
git remote add origin git@github.com:yassirmouyiwa/VOTRE_REPO.git
git push -u origin main
```

Variante HTTPS :

```bash
git remote add origin https://github.com/yassirmouyiwa/VOTRE_REPO.git
git push -u origin main
```

Vérifie le remote avec `git remote -v`.

### Routine recommandée avec une branche

Exemple pour un nouveau writeup :

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/writeup-forest
```

Crée les versions FR/EN, les images et vérifie :

```bash
npm run check:secrets
npm run build
npm run check:links
git status
git diff
git diff --check
```

Ajoute explicitement les fichiers concernés :

```bash
git add src/content/writeups/forest.mdx
git add src/content/writeups/en/forest.mdx
git add public/images/writeups/forest
git diff --cached
git commit -m "Add Forest writeup in French and English"
git push -u origin feat/writeup-forest
```

Ouvre une Pull Request sur GitHub, relis le diff, puis merge. Ensuite :

```bash
git switch main
git pull --ff-only origin main
git branch -d feat/writeup-forest
git push origin --delete feat/writeup-forest
```

Pour une modification personnelle très petite, un commit direct sur `main` est possible, mais les branches gardent un historique plus propre et permettent une revue avant publication.

### Messages de commit utiles

```text
Add Forest writeup in French and English
Document AD homelab initial setup
Add OPSWAT OCFA credential
Fix centered layout for project subpages
Update personal links and current focus
```

### Annuler ou inspecter sans risque

```bash
git status                    # Voir les fichiers modifiés
git diff                      # Modifications non indexées
git diff --cached             # Contenu du prochain commit
git log --oneline --graph -10 # Historique récent
git restore --staged FICHIER  # Retirer un fichier du prochain commit
```

`git restore FICHIER` supprime les modifications locales non commitées de ce fichier : utilise-le uniquement si tu es certain de ne plus en avoir besoin. Évite `git reset --hard` et `git push --force` dans le workflow normal.

## 9. Déploiement et dépannage

### Déploiement statique

Le résultat à publier est le dossier `dist/`, généré avec :

```bash
npm run build
```

Pour Cloudflare Pages ou un hébergeur équivalent :

- **Build command :** `npm run build`
- **Output directory :** `dist`
- **Install command :** `npm install`

Le dossier `dist` ne doit pas être commité. Avant de changer de domaine, mets à jour `SITE.url` dans `src/config/site.ts` pour les URLs canoniques, le sitemap et les métadonnées sociales.

### Problèmes fréquents

**Port déjà utilisé :** choisis un autre port :

```bash
npm run dev -- --host 0.0.0.0 --port 4322
```

**La page ne change pas :** relance `npm run build` si tu utilises le serveur statique, puis fais `Ctrl+Shift+R`.

**La page anglaise est en 404 :** vérifie que le fichier existe sous `content/.../en/`, que son nom et son arborescence correspondent exactement à la version française, puis reconstruis.

**Erreur d’import MDX :** les writeups anglais sont un niveau plus profond et doivent importer avec `../../../components/`.

**Erreur de frontmatter :** lis le message du build et vérifie notamment `platform`, `difficulty`, `status`, les dates et les listes YAML.

**Lien local cassé :** vérifie les majuscules, le slug et le préfixe `/en`, puis exécute :

```bash
npm run build && npm run check:links
```

**Hook absent après un clone :**

```bash
npm run hooks:install
```

### Routine courte à retenir

```bash
cd /home/y4551r/.cline/data/workspaces/chat/cybersecurity-portfolio
git switch -c feat/ma-modification
# Créer ou modifier les contenus FR et EN
npm run check:secrets
npm run build
npm run check:links
git status
git add FICHIERS
git commit -m "Description claire de la modification"
git push -u origin feat/ma-modification
```


