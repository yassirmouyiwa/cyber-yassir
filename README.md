# Yassir — Security Field Journal

Bilingual offensive-security portfolio built with Astro 5, TypeScript, Tailwind CSS 4 and MDX. This rebuilt version uses the existing GitHub repository and Cloudflare Pages deployment workflow.

**Guide complet en français : [GUIDE.md](./GUIDE.md)** — création de contenu, traduction, commandes, Git et déploiement.

## Run locally

```bash
npm install
npm run dev
```

Production validation:

```bash
npm run build
npm run preview
npm run check:secrets
```

## Content

- Personal information and social links: `src/config/site.ts`
- Projects: `src/content/projects/<domain>/<project>/`
- Lab reports: `src/content/writeups/*.mdx`
- Certifications: `src/content/certifications/*.md`
- Current focus: `src/content/pages/now.md` and `now-en.md`
- Shared FR/EN page templates: `src/components/pages/`
- Visual system: `src/styles/portfolio.css`

French routes live at `/`; English routes live at `/en`. Reports and project documentation have complete translations in both languages, with matching detail URLs. Certification statuses intentionally distinguish earned credentials from exams or learning paths still in progress.

## Design and accessibility

The interface uses a security field-journal aesthetic, self-hosted fonts, responsive layouts, semantic landmarks, keyboard focus states, reduced-motion support, URL-synchronized report filters, article tables of contents, and copyable code blocks. It is fully static and has no analytics or trackers.

Deploy the generated `dist/` directory to any static host. Update `SITE.url` before deploying to a different canonical domain.

