/**
 * Lecture de l'arborescence `src/content/projects/`.
 *
 *   projects/
 *   ├── web/                      ← catégorie (voir config/project-categories.ts)
 *   │   ├── sqli.md               ← projet mono-fichier        → /projects/web/sqli/
 *   │   └── deserialisation/      ← projet multi-pages
 *   │       ├── index.md          ← fiche principale            → /projects/web/deserialisation/
 *   │       └── payloads.md       ← page secondaire             → /projects/web/deserialisation/payloads/
 *   └── ad/
 *
 * Astro donne à `web/deserialisation/index.md` l'id `web/deserialisation` : un projet
 * a donc toujours un id à 2 segments (catégorie/projet) et ses pages secondaires 3 segments.
 * Toute structure hors de ce schéma fait échouer le build avec un message explicite.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { PROJECT_CATEGORIES } from '../config/project-categories.ts';
import type { Locale } from '../i18n/ui.ts';

export type ProjectEntry = CollectionEntry<'projects'>;

export interface Project {
  /** `web/deserialisation` — sert d'URL : /projects/<slug>/ */
  slug: string;
  category: string;
  /** Fiche principale (le .md du projet, ou index.md du dossier). */
  entry: ProjectEntry;
  /** Pages secondaires du dossier, déjà triées. Vide pour un projet mono-fichier. */
  pages: ProjectEntry[];
}

export interface Category {
  slug: string;
  label: string;
  description: { fr: string; en: string };
  projects: Project[];
}

const byOrderThenTitle = (a: ProjectEntry, b: ProjectEntry) =>
  (a.data.order ?? 100) - (b.data.order ?? 100) ||
  a.data.title.localeCompare(b.data.title, 'fr');

export async function getProjectTree(locale: Locale = 'fr'): Promise<Category[]> {
  const entries = (await getCollection('projects'))
    .filter((entry) => locale === 'en' ? entry.id.startsWith('en/') : !entry.id.startsWith('en/'))
    .map((entry) => locale === 'en' ? { ...entry, id: entry.id.slice(3) } : entry);

  const mains = new Map<string, Project>();
  const subPages: ProjectEntry[] = [];

  for (const entry of entries) {
    const parts = entry.id.split('/');
    if (parts.length === 1) {
      throw new Error(
        `[projects] « ${entry.id} » est à la racine de src/content/projects/. ` +
          `Place-le dans un dossier de catégorie (ex. web/${entry.id}.md).`,
      );
    }
    if (parts.length > 3) {
      throw new Error(
        `[projects] « ${entry.id} » est trop profond. Structure admise : ` +
          `catégorie/projet.md ou catégorie/projet/page.md.`,
      );
    }
    if (parts.length === 2) {
      mains.set(entry.id, { slug: entry.id, category: parts[0], entry, pages: [] });
    } else {
      subPages.push(entry);
    }
  }

  for (const page of subPages) {
    const parentSlug = page.id.split('/').slice(0, 2).join('/');
    const parent = mains.get(parentSlug);
    if (!parent) {
      throw new Error(
        `[projects] « ${page.id} » n'a pas de fiche principale. ` +
          `Ajoute src/content/projects/${parentSlug}/index.md.`,
      );
    }
    parent.pages.push(page);
  }
  for (const project of mains.values()) project.pages.sort(byOrderThenTitle);

  // Catégories déclarées d'abord (ordre du fichier de config), puis dossiers inconnus.
  const categories = new Map<string, Category>(
    PROJECT_CATEGORIES.map((c) => [c.slug, { ...c, projects: [] }]),
  );
  for (const project of mains.values()) {
    if (!categories.has(project.category)) {
      categories.set(project.category, {
        slug: project.category,
        label: project.category.toUpperCase(),
        description: { fr: '', en: '' },
        projects: [],
      });
    }
    categories.get(project.category)!.projects.push(project);
  }

  // Projets mis en avant d'abord, puis du plus récent au plus ancien.
  for (const cat of categories.values()) {
    cat.projects.sort(
      (a, b) =>
        Number(b.entry.data.featured) - Number(a.entry.data.featured) ||
        b.entry.data.date.getTime() - a.entry.data.date.getTime(),
    );
  }

  return [...categories.values()];
}
