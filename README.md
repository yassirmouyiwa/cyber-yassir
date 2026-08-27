# cyber-yassir

Portfolio cybersécurité offensive + blog de writeups.
Astro 5 · MDX · Tailwind v4 · TypeScript strict · déployé sur Cloudflare Pages.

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
- `/` — hero + 5 spécialités + les 2 writeups d'exemple
- `/writeups` — liste filtrable (plateforme / difficulté / catégorie) + tri
- `/writeups/htb-shocker` et `/writeups/portswigger-sqli-login-bypass`
- `/projects` — grille vide → EmptyState soigné
- `/certifications` — timeline avec HTB CWES "En cours"
- `/about`, `/now`, `/404`
- `/rss.xml` — feed des writeups Completed

---

## 2. Écrire un nouveau writeup

**Ne copie jamais un template à la main.** Le générateur fait le squelette et
valide déjà le frontmatter.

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
- `status: WIP` — passe à `Completed` quand c'est prêt
- bandeau `lab_only` en tête
- `<Callout>` finding / defense / detection déjà en place
- imports de composants prêts (`Callout`, `CodeBlock`)

---

## 3. Workflow de publication

1. Écrire le writeup, passer `status: WIP` → `Completed`, compléter `summary`.
2. `npm run check:secrets` (lancé aussi par le hook pre-commit — voir §5).
3. `npm run build` en local pour vérifier que Zod ne râle pas.
4. `git add . && git commit -m "writeup: shocker"`.
5. `git push origin main`.
6. Cloudflare Pages détecte le push, build, publie. Compter ~30 s.

Le RSS et le sitemap sont regénérés automatiquement à chaque build.

---

## 4. Structure du repo

```
src/
  config/site.ts             ← tes infos (nom, email, socials, spécialités, timeline)
  content/
    writeups/                ← un .mdx = une machine
    projects/                ← un .md = un outil
    certifications/          ← un .md = une certif
    pages/now.md             ← la page /now (édite juste ce fichier)
  content.config.ts          ← schémas Zod (validation stricte au build)
  components/                ← Card, Callout, Badge, WriteupFilters, etc.
  layouts/                   ← BaseLayout + WriteupLayout
  pages/                     ← une page = une route
  styles/global.css          ← tokens CSS + @theme Tailwind v4
public/                      ← favicon, noise.svg, cv.pdf, images
scripts/
  new-writeup.mjs            ← générateur multi-template
  check-secrets.mjs          ← scanner anti-leak
  hooks/pre-commit           ← hook natif (0 dépendance)
  install-hooks.sh           ← installe le hook dans .git/hooks/
```

**Tout est mappé sur `src/config/site.ts`.** Ne cherche pas ton email ou tes
liens dans les composants : ils viennent tous de ce fichier.

---

## 5. Sécurité — activer le hook anti-leak

En une commande, après un premier `git init` (fait avant le premier push) :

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
+ motif. Corrige puis re-stage.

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

### Une fois par projet

1. Repo poussé sur GitHub, **public**.
2. Cloudflare Dashboard → *Workers & Pages* → *Create* → *Pages* → *Connect to Git*.
3. Sélectionne le repo `cyber-yassir`.
4. Configuration de build :
   - **Framework preset :** `Astro`
   - **Build command :** `npm run build`
   - **Build output directory :** `dist`
   - **Root directory :** `/` (racine)
   - **Node version :** `20` (variable d'env : `NODE_VERSION=20`)
5. *Save and Deploy*. Le premier build tourne, puis Cloudflare te donne un
   sous-domaine `*.pages.dev`.

### Domaine personnalisé (optionnel)

- *Custom domains* → *Set up a domain* → renseigne le domaine.
- Ajoute le CNAME côté DNS (Cloudflare le fait automatiquement si le DNS est
  chez eux).

### Preview branches (bonus)

Chaque branche non-`main` reçoit une preview URL automatiquement — pratique
pour prévisualiser un writeup avant de merger sur `main`.

---

## 7. Édition rapide de tes infos

Un seul fichier à connaître : `src/config/site.ts`. Il porte :

- nom affiché, headline, tagline, localisation, email
- URL de prod (`cyber-yassir.pages.dev`)
- socials (GitHub / LinkedIn / HTB / TryHackMe…)
- chemin du CV et de l'avatar
- spécialités (grille sur `/` et `/about`)
- timeline (parcours sur `/about`)

Tout est typé (interfaces `SocialLink`, `Speciality`, `TimelineEntry`) →
autocomplétion dans ton IDE.

Pour éditer la page **/now**, un seul fichier aussi : `src/content/pages/now.md`.

---

## 8. Checklist finale — ce qu'il te reste à faire manuellement

Toutes les vraies valeurs sont déjà branchées. Ce qui suit dépend d'assets ou
de comptes que je ne peux pas générer à ta place.

- [ ] **CV** — dépose ton PDF en `public/cv.pdf`. Le bouton *Télécharger le CV*
      sur `/about` pointe déjà dessus.
- [ ] **Avatar** (optionnel) — dépose une image en `public/images/avatar.webp`
      puis renseigne `SITE.avatarPath = '/images/avatar.webp'` dans
      `src/config/site.ts`. Actuellement `null`.
- [ ] **Socials manquants** — dans `src/config/site.ts`, deux `TODO` commentés :
      TryHackMe, root-me / PortSwigger academy. Ajoute-les quand les comptes
      publics sont prêts.
- [ ] **Timeline** — les deux entrées actuelles sont un point de départ.
      Ajoute école, stages, projets marquants dans `SITE.timeline`.
- [ ] **Credential HTB CWES** — dans `src/content/certifications/htb-cwes.md`,
      renseigne `credential_url` quand tu passes l'examen. Le TODO est déjà en
      place.
- [ ] **Domaine perso** (optionnel) — si tu veux autre chose que
      `cyber-yassir.pages.dev`, achète le domaine, ajoute-le côté Cloudflare
      Pages (§6), et mets à jour `SITE.url` dans `src/config/site.ts`.
- [ ] **OG image** (optionnel) — dépose une image `public/images/og-default.png`
      (1200×630) et passe-la en prop `image` sur `<BaseLayout>` ou par défaut
      dans `SITE.defaultOgImage`.
- [ ] **Hook pre-commit** — après le premier `git init`, lance
      `npm run hooks:install` (une seule fois, pas à chaque clone tant que le
      dossier `.git` n'est pas nuké).
- [ ] **Repo public** — quand tu pousses sur GitHub, coche "Public". C'est
      voulu : l'activité de commit fait partie du portfolio.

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
- **Zéro framework client** hors deux `<script>` inline (`WriteupFilters`,
  `ReadingProgress`, TOC). Objectif : Lighthouse perf 100.
- **Hook natif Bash** : pas de husky, pas de `.husky/`. Installation en 1
  commande, fonctionne dans n'importe quel repo git.

---

## 11. Sanity checks avant chaque push

Réflexe court :

```bash
npm run check:secrets && npm run build
```

Si les deux passent, `git push`. Cloudflare fait le reste.
