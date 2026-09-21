# cyber-yassir

Portfolio cybersécurité offensive + blog de writeups.
Astro 5 · MDX · Tailwind v4 · TypeScript strict · déployé sur Cloudflare Pages.

Site : https://cyber-yassir.pages.dev (`/` FR par défaut, `/en/` version anglaise).

**Principe :** `git push` = build + publish. Aucune base de données, aucun CMS,
aucun back-office. Chaque writeup est un fichier `.mdx` validé au build par Zod.

---

## 1. Setup local

Prérequis : **Node ≥ 20**, **npm ≥ 10**, un terminal avec `git`.

```bash
git clone https://github.com/yassirmouyiwa/cyber-yassir.git
cd cyber-yassir
npm install
npm run dev
```

Le site est servi sur `http://localhost:4321`. Hot reload sur tout : styles,
composants, MDX.

**Ce qui doit marcher out-of-the-box :**
- `/` — hero avec portrait viewfinder, 5 spécialités, derniers writeups, contact
- `/writeups` — liste filtrable (plateforme / difficulté / catégorie)
- `/writeups/coldboxeasy` et `/writeups/amaterasu` — writeups OffSec PG complets
- `/projects` — grille vide → EmptyState soigné
- `/certifications` — timeline HTB CWES (en cours) + HTB CPTS (en cours)
- `/about`, `/now`, `/404`
- `/en/` — miroir intégral en anglais, toggle FR/EN dans la nav
- `/rss.xml` — feed des writeups Completed

---

## 2. Écrire un nouveau writeup

Ne pas copier un template à la main. Le générateur crée le squelette et valide
déjà le frontmatter.

```bash
# Boîte Linux HTB, difficulté Medium
npm run new -- --title "Cronos" --platform htb --difficulty medium --os linux --template linux

# Windows AD sur TryHackMe
npm run new -- --title "Attacktive Directory" --platform thm --difficulty medium --os windows --template windows-ad

# Lab PortSwigger web
npm run new -- --title "SSRF via URL parser" --platform ps --difficulty medium --template web

# OffSec Proving Grounds (Windows sans AD)
npm run new -- --title "Nickel" --platform pg --difficulty medium --os windows --template generic --category windows,privesc,web

# Générique (juste un flag/CTF rapide)
npm run new -- --title "picoCTF — Nice Netcat" --platform other --difficulty easy --template generic
```

**Flags disponibles :**

| Flag | Valeurs | Défaut |
|------|---------|--------|
| `--title` | libre (obligatoire) | — |
| `--platform` | `htb` \| `thm` \| `ps` \| `vh` \| `pg` \| `other` | `htb` |
| `--difficulty` | `easy` \| `medium` \| `hard` \| `insane` | `medium` |
| `--os` | `linux` \| `windows` \| `other` | optionnel |
| `--template` | `linux` \| `windows-ad` \| `web` \| `generic` | `generic` |
| `--category` | liste `a,b,c` | dépend du template |
| `--tags` | liste `a,b,c` | dépend du template |
| `--force` | écrase un fichier existant | refuse par défaut |

Le fichier généré est déposé dans `src/content/writeups/<slug>.mdx`, avec :
- frontmatter Zod-compatible (validé au build)
- `status: WIP` — à passer à `Completed` quand le contenu est prêt
- bandeau `lab_only` en tête
- `<Callout>` finding / defense / detection déjà en place
- imports de composants prêts (`Callout`, `CodeBlock`)

### Captures d'écran dans un writeup

Convention : un sous-dossier par writeup sous `public/images/<slug>/`. Insertion
via `<figure>` + `<figcaption>` en MDX (voir `src/content/writeups/coldboxeasy.mdx`
et `amaterasu.mdx` comme références concrètes).

Les hashes de flag / proof visibles dans les captures **doivent être caviardés**
avant commit (bandeau noir via `convert` d'ImageMagick).

---

## 3. Workflow de publication

1. Rédiger le writeup, passer `status: WIP` → `Completed`, compléter `summary`.
2. `npm run check:secrets` (lancé aussi par le hook pre-commit — voir §5).
3. `npm run build` en local pour vérifier que Zod ne râle pas.
4. `git add . && git commit -m "writeup: <slug>"`.
5. `git push origin main`.
6. GitHub Actions build et publie sur Cloudflare Pages. Compter ~90 s.
   Suivi : `gh run watch --repo yassirmouyiwa/cyber-yassir`.

Le RSS et le sitemap sont regénérés automatiquement à chaque build.

---

## 4. Structure du repo

```
src/
  config/site.ts             ← identité (nom, email, socials, spécialités, timeline)
                               ← champs bilingues { fr, en } pour tagline/headline
  i18n/ui.ts                 ← dictionnaire de traduction FR/EN + helpers
  content/
    writeups/                ← un .mdx = une machine (FR)
    projects/                ← un .md = un outil
    certifications/          ← un .md = une certif
    pages/now.md             ← page /now (FR)
    pages/now-en.md          ← page /en/now (EN)
  content.config.ts          ← schémas Zod (validation stricte au build)
  components/
    Avatar.astro             ← portrait rond + halo cyan + anneau rotatif
    Callout, Badge, WriteupCard, WriteupFilters, SocialIcon, …
  layouts/
    BaseLayout.astro         ← shell racine locale-aware
    WriteupLayout.astro      ← layout dédié aux rapports
  pages/                     ← une page = une route (FR à la racine)
  pages/en/                  ← miroirs anglais de chaque page publique
  styles/global.css          ← tokens CSS + @theme Tailwind v4 + prose
public/
  cv.pdf                     ← CV téléchargeable
  images/avatar.webp         ← photo de profil
  images/<slug>/             ← captures d'écran par writeup
scripts/
  new-writeup.mjs            ← générateur multi-template
  check-secrets.mjs          ← scanner anti-leak (texte uniquement, pas les binaires)
  hooks/pre-commit           ← hook natif (0 dépendance)
  install-hooks.sh           ← installe le hook dans .git/hooks/
```

Toute l'identité est centralisée dans `src/config/site.ts` — email, socials,
spécialités et timeline y vivent, avec support bilingue `{ fr, en }` sur les
champs qui s'affichent en clair.

---

## 5. Sécurité — hook anti-leak

Après le premier `git init` (une seule fois par clone) :

```bash
npm run hooks:install
```

À partir de là, **tout `git commit`** qui touche un writeup est scanné pour :

- flags CTF : `HTB{…}`, `THM{…}`, `flag{…}`, `user_txt{…}`, `root_txt{…}`
- clés privées : `-----BEGIN … PRIVATE KEY-----`
- clés AWS access : `AKIA[0-9A-Z]{16}`
- tokens JWT : `eyJ… . … . …`
- tokens GitHub : `ghp_… / gho_… / …`
- clés Google API : `AIza…`
- tokens Slack : `xox[baprs]-…`

Si une occurrence est détectée, le commit **est bloqué**, avec fichier + ligne
+ motif. Corriger puis re-stager.

Le scanner traite **uniquement les fichiers texte** — les hashes visibles dans
une capture d'écran (`.png`) ne sont pas détectés, la revue reste manuelle
(voir §2 sur les captures).

**Whitelist explicite** — pour un usage pédagogique (ex : montrer la structure
d'un JWT dans un writeup) :

```markdown
Cet exemple de JWT est illustratif : <!-- secrets:allow -->
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.abc
```

Le marqueur `<!-- secrets:allow -->` sur la **même ligne** ou la **ligne
précédente** ignore l'occurrence.

**Test manuel du scanner** :

```bash
npm run check:secrets
```

---

## 6. Déploiement Cloudflare Pages

Le déploiement est fait par **GitHub Actions**, pas par l'intégration Git de
Cloudflare : sur ce compte, les webhooks GitHub → Cloudflare ne partent pas, et
un site peut rester figé pendant des jours sans que rien ne le signale. Avec
Actions, chaque push laisse une trace verte ou rouge, lisible depuis le terminal.

### La chaîne

`push sur main` → `.github/workflows/deploy.yml` → `npm ci` → `npm run build`
(`astro check` puis `astro build` → `dist/`) → `wrangler pages deploy dist
--project-name=cyber-yassir`.

Si `astro check` ou le schéma Zod d'un writeup échoue, rien n'est publié et le
site en ligne reste tel quel.

### Une fois par projet

1. Projet Cloudflare Pages nommé `cyber-yassir` (déjà créé : il sert
   `cyber-yassir.pages.dev`). Qu'il soit relié à Git ou non ne change rien —
   `wrangler pages deploy` y crée un déploiement dans les deux cas.
2. Deux secrets dans le dépôt GitHub (*Settings* → *Secrets and variables* →
   *Actions*) :
   - `CLOUDFLARE_API_TOKEN` — jeton d'API Cloudflare, permission
     *Account* → *Cloudflare Pages* → **Edit** ;
   - `CLOUDFLARE_ACCOUNT_ID` — l'identifiant de compte Cloudflare.

### Republier sans rien changer

```bash
gh workflow run deploy.yml --repo yassirmouyiwa/cyber-yassir
```

### Domaine personnalisé (optionnel)

- *Custom domains* → *Set up a domain* → renseigner le domaine.
- Ajouter le CNAME côté DNS (Cloudflare le fait automatiquement si le DNS est
  chez eux).

### Preview branches (bonus)

Chaque branche non-`main` reçoit une preview URL automatiquement — pratique
pour prévisualiser un writeup avant de merger sur `main`.

---

## 7. Éditer l'identité et les traductions

Deux fichiers à connaître :

- **`src/config/site.ts`** — nom affiché, headline, tagline, localisation,
  email, URL de prod, socials, chemin du CV et de l'avatar, spécialités,
  timeline. Les champs qui s'affichent en clair (`tagline`, `headline`,
  `description` des spécialités, entrées de `timeline`, `defaultOg*`) sont des
  objets `{ fr, en }` — les deux valeurs doivent être mises à jour ensemble.

- **`src/i18n/ui.ts`** — dictionnaire de libellés d'interface (nav, boutons,
  headings de section, empty states). Ajouter une clé nécessite de renseigner
  **fr ET en**, TypeScript refuse de compiler sinon.

Tout est typé (interfaces `SocialLink`, `Speciality`, `TimelineEntry`, type
`TranslationKey`) → autocomplétion dans l'IDE.

Pour éditer la page **/now**, un seul fichier par langue :
`src/content/pages/now.md` (FR) et `src/content/pages/now-en.md` (EN).

---

## 8. Fork & customisation — checklist manuelle

Pour repartir de ce repo comme template : ces éléments dépendent d'assets ou
de comptes qu'aucun script ne peut générer.

- [ ] **`src/config/site.ts`** — remplacer nom, email, socials, headline,
      tagline (FR + EN), spécialités, timeline.
- [ ] **CV** — déposer un PDF en `public/cv.pdf`. Le bouton *Télécharger le CV*
      sur `/about` (et `Download CV` sur `/en/about`) pointe déjà dessus.
- [ ] **Avatar** — remplacer `public/images/avatar.webp` par une photo carrée
      (idéalement ≥ 340 × 340 px, format `.webp`).
- [ ] **Timeline** — enrichir `SITE.timeline` avec école, stages, projets
      marquants.
- [ ] **Domaine perso** (optionnel) — acheter le domaine, l'ajouter côté
      Cloudflare Pages (§6), mettre à jour `SITE.url` dans `src/config/site.ts`.
- [ ] **OG image** (optionnel) — déposer une image `public/images/og-default.png`
      (1200 × 630) et la passer en prop `image` sur `<BaseLayout>`.
- [ ] **Hook pre-commit** — après le premier `git clone`, lancer
      `npm run hooks:install` (une fois par machine, pas à chaque clone tant
      que le dossier `.git` reste intact).
- [ ] **Repo public** — coche "Public" sur GitHub. C'est le choix par défaut
      ici : l'activité de commit fait partie du portfolio.

---

## 9. Scripts npm — récap

| Commande | Ce qu'elle fait |
|----------|-----------------|
| `npm run dev` | Serveur de dev sur `:4321`, HMR |
| `npm run build` | `astro check` (types + Zod) + build statique dans `dist/` |
| `npm run preview` | Sert `dist/` en local |
| `npm run new` | Générateur multi-template (voir §2) |
| `npm run check:secrets` | Scan anti-leak manuel |
| `npm run hooks:install` | Installe le pre-commit dans `.git/hooks/` |

---

## 10. Choix techniques en 30 secondes

- **Astro static + Content Collections + Zod** : validation stricte au build
  → un writeup mal formé casse le build, pas la prod.
- **MDX pour les writeups** : composants (`Callout`, `CodeBlock`) réutilisables
  dans le Markdown → pas de HTML brut copié-collé.
- **Tailwind v4 CSS-first** : plus de `tailwind.config.js`. Tokens dans `:root`,
  exposés dans `@theme`. Une seule source de vérité pour les couleurs, radius,
  spacing.
- **@fontsource** : polices bundlées par Vite, self-hostées, **aucun appel
  Google Fonts** au runtime → RGPD, perf, offline-first.
- **View Transitions natives** (Astro 5 `ClientRouter`) : navigation fluide,
  sans reload, sans hydration lourde.
- **i18n natif Astro** : `defaultLocale: 'fr'` sans préfixe, `en` sous `/en/`,
  hreflang alternates, aucune dépendance i18n externe.
- **Zéro framework client** hors quelques `<script>` inline (`WriteupFilters`,
  `ReadingProgress`, TOC). Objectif : Lighthouse perf 100.
- **Hook natif Bash** : pas de husky, pas de `.husky/`. Installation en 1
  commande, fonctionne dans n'importe quel repo git.

---

## 11. Sanity checks avant chaque push

Réflexe court :

```bash
npm run check:secrets && npm run build
```

Si les deux passent, `git push`. GitHub Actions fait le reste — et le dit,
en vert ou en rouge : `gh run list --repo yassirmouyiwa/cyber-yassir --limit 3`.
