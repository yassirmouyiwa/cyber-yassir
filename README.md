# cyber-yassir

Portfolio cybersécurité offensive + blog de writeups.
Astro 5 · MDX · Tailwind v4 · TypeScript strict.

**Site :** https://cyber-yassir.pages.dev — `/` en français, `/en/` en anglais.

Pas de base de données, pas de CMS, pas de back-office. Un writeup est un fichier
`.mdx` validé au build par Zod : s'il est mal formé, c'est le build qui casse, jamais
la prod.

---

## Démarrer

Node ≥ 20, npm ≥ 10.

```bash
npm install
npm run dev        # http://localhost:4321, hot reload sur tout
npm run hooks:install   # une fois par clone : installe le hook anti-fuite
```

---

## Écrire un writeup

Ne pas copier un template à la main — le générateur crée le squelette et valide déjà
le frontmatter.

```bash
npm run new -- --title "Cronos" --platform htb --difficulty medium --os linux --template linux
npm run new -- --title "Attacktive Directory" --platform thm --os windows --template windows-ad
npm run new -- --title "SSRF via URL parser" --platform ps --template web
npm run new -- --title "picoCTF — Nice Netcat" --platform other --difficulty easy --template generic
```

| Flag | Valeurs | Défaut |
|------|---------|--------|
| `--title` | libre (**obligatoire**) | — |
| `--platform` | `htb` \| `thm` \| `ps` \| `vh` \| `pg` \| `other` | `htb` |
| `--difficulty` | `easy` \| `medium` \| `hard` \| `insane` | `medium` |
| `--os` | `linux` \| `windows` \| `other` | optionnel |
| `--template` | `linux` \| `windows-ad` \| `web` \| `generic` | `generic` |
| `--category` / `--tags` | liste `a,b,c` | dépend du template |
| `--force` | écrase un fichier existant | refuse par défaut |

Le fichier atterrit dans `src/content/writeups/<slug>.mdx`, avec `status: WIP`, le
bandeau `lab_only`, les `<Callout>` finding / defense / detection et les imports de
composants déjà en place.

**Captures d'écran :** un sous-dossier par writeup dans `public/images/<slug>/`,
insertion en `<figure>` + `<figcaption>` (voir `coldboxeasy.mdx` et `amaterasu.mdx`).
Les hashes de flag visibles à l'écran se caviardent **avant** le commit — le scanner
ne lit pas les images.

---

## Publier

1. `status: WIP` → `Completed`, `summary` complété.
2. `npm run check:secrets && npm run build` — si les deux passent, c'est bon.
3. `git commit -m "writeup: <slug>"` puis `git push origin main`.

GitHub Actions rejoue le build (`astro check` + `astro build`) et publie `dist/` sur
Cloudflare Pages. Compter 90 secondes. Si `astro check` ou un schéma Zod échoue, rien
n'est publié : le site en ligne reste tel quel.

```bash
gh run watch --repo yassirmouyiwa/cyber-yassir             # suivre le déploiement
gh workflow run deploy.yml --repo yassirmouyiwa/cyber-yassir  # republier sans rien changer
```

RSS et sitemap sont régénérés à chaque build. Chaque branche autre que `main` reçoit
une URL de preview.

Secrets du dépôt : `CLOUDFLARE_API_TOKEN` (portée *Cloudflare Pages — Edit*) et
`CLOUDFLARE_ACCOUNT_ID`. Pour un domaine perso : *Custom domains* côté Cloudflare, puis
mettre à jour `SITE.url` dans `src/config/site.ts`.

---

## Le hook anti-fuite

Installé par `npm run hooks:install`, il bloque **tout commit** touchant un writeup qui
contient un flag CTF (`HTB{…}`, `THM{…}`, `flag{…}`, `user_txt{…}`, `root_txt{…}`), une
clé privée, une clé AWS `AKIA…`, un JWT, un token GitHub `ghp_…`, une clé Google `AIza…`
ou un token Slack `xox…`. Le message donne le fichier, la ligne et le motif.

Pour un exemple pédagogique volontaire, le marqueur `<!-- secrets:allow -->` sur la même
ligne ou la ligne précédente lève le blocage :

```markdown
Structure d'un JWT : <!-- secrets:allow -->
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.abc
```

Scan manuel : `npm run check:secrets`. Il ne lit que le texte, pas les binaires.

---

## Où se trouve quoi

```
src/
  config/site.ts        ← identité : nom, email, socials, spécialités, timeline, CV, avatar
  i18n/ui.ts            ← dictionnaire FR/EN de l'interface
  content/
    writeups/           ← un .mdx = une machine
    projects/           ← un .md = un outil
    certifications/     ← un .md = une certif
    pages/now.md        ← /now      (et now-en.md pour /en/now)
  content.config.ts     ← les schémas Zod
  components/           ← Avatar, Callout, Badge, WriteupCard, WriteupFilters…
  layouts/              ← BaseLayout (shell locale-aware), WriteupLayout
  pages/                ← une page = une route ; pages/en/ = les miroirs anglais
  styles/global.css     ← tokens CSS + @theme Tailwind v4
public/
  cv.pdf · images/avatar.webp · images/<slug>/
scripts/
  new-writeup.mjs · check-secrets.mjs · hooks/pre-commit · install-hooks.sh
```

**Deux fichiers pour l'identité.** `src/config/site.ts` centralise tout ce qui
s'affiche : les champs en clair (`tagline`, `headline`, descriptions, `timeline`,
`defaultOg*`) sont des objets `{ fr, en }` — les deux valeurs se modifient ensemble.
`src/i18n/ui.ts` tient les libellés d'interface : ajouter une clé oblige à remplir
`fr` **et** `en`, TypeScript refuse de compiler sinon.

---

## Scripts npm

| Commande | Effet |
|----------|-------|
| `npm run dev` | serveur de dev sur `:4321`, HMR |
| `npm run build` | `astro check` (types + Zod) puis build statique dans `dist/` |
| `npm run preview` | sert `dist/` en local |
| `npm run new` | générateur de writeup |
| `npm run check:secrets` | scan anti-fuite manuel |
| `npm run hooks:install` | installe le pre-commit dans `.git/hooks/` |

---

## Choix techniques, en trente secondes

- **Astro static + Content Collections + Zod** — la validation est au build, pas au runtime.
- **MDX** — `Callout` et `CodeBlock` réutilisables dans le Markdown, zéro HTML copié-collé.
- **Tailwind v4 CSS-first** — pas de `tailwind.config.js` : tokens dans `:root`, exposés
  via `@theme`. Une seule source de vérité pour couleurs, radius, spacing.
- **@fontsource** — polices bundlées et self-hostées, aucun appel à Google Fonts au runtime.
- **View Transitions natives** (`ClientRouter`) — navigation fluide sans hydratation lourde.
- **i18n natif Astro** — `fr` sans préfixe, `en` sous `/en/`, alternates hreflang, zéro dépendance.
- **Zéro framework client**, hors quelques `<script>` inline (filtres, TOC, barre de lecture).
- **Hook Bash natif** — pas de husky, pas de `.husky/`, une commande pour l'installer.
