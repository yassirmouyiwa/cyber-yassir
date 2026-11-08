/**
 * i18n minimal — sans lib. Un dictionnaire par langue + un `t()` typé.
 *
 * Convention :
 *   - Les libellés de chrome (nav, boutons, labels, empty states) vivent ici.
 *   - Le prose long (paragraphes d'article, contenu /now, etc.) est écrit
 *     directement en dur dans chaque page localisée — pas de `t()` par phrase.
 *   - Ajout d'une nouvelle clé : ajoute-la dans `fr` ET `en`. TS gueule si tu oublies.
 */

export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

export const LOCALE_LABELS: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
};

const dict = {
  fr: {
    'nav.writeups': 'Writeups',
    'nav.projects': 'Projets',
    'nav.certifications': 'Certifications',
    'nav.about': 'À propos',
    'nav.now': 'Now',
    'nav.menu': 'Menu',
    'nav.switch_to': 'Passer en anglais',

    'skip.to_content': 'Aller au contenu',

    'footer.links': 'Liens',
    'footer.contact': 'Contact',
    'footer.tagline': 'Site statique, sans tracker.',
    'footer.rss': 'RSS',

    'home.eyebrow': 'Offensive security · Maroc',
    'home.cta.writeups': 'Voir les writeups',
    'home.cta.about': 'À propos',
    'home.section.specialities': 'Spécialités',
    'home.section.specialities_hint': 'Ce que je pratique',
    'home.section.latest': 'Derniers writeups',
    'home.section.see_all': 'Tout voir →',
    'home.section.contact': "Envie d'échanger ?",
    'home.contact.text':
      "Écris-moi pour un stage, une collaboration ou juste discuter d'un challenge que tu bloques. Je réponds vite.",
    'home.contact.email_label': 'Email',
    'home.empty.title': 'Bientôt les premiers rapports.',
    'home.empty.desc':
      'Le premier writeup arrive. En attendant, la config est déjà en place — nouveaux rapports poussés en un git push.',
    'home.empty.cta': "Comment j'écris ces rapports",

    'about.eyebrow': 'À propos',
    'about.h1': 'Je casse pour comprendre.',
    'about.cv': 'Télécharger le CV',
    'about.section.parcours': 'Parcours',
    'about.section.where': 'Où me trouver',
    'about.portrait.role': 'ROLE',
    'about.portrait.role_val': 'offensive-security · student',
    'about.portrait.geo': 'GEO',
    'about.portrait.status': 'STATUS',
    'about.portrait.status_val': 'système opérationnel',

    'now.updated': 'Mise à jour',

    'projects.title': 'Projets',
    'projects.desc': 'Outils, scripts, expérimentations.',
    'projects.empty.title': "Bientôt les premiers projets ici.",
    'projects.empty.desc':
      "Les repos publiables arrivent.",
    'projects.count.one': 'projet',
    'projects.count.other': 'projets',
    'projects.soon': 'Bientôt',
    'projects.in_project': 'Dans ce projet',
    'projects.overview': 'Présentation',
    'projects.repo': 'Voir le dépôt',

    'certifications.title': 'Certifications',
    'certifications.desc':
      "Parcours en cours et complétés.",
    'certifications.empty.title': "Rien de public pour l'instant.",
    'certifications.empty.desc':
      "Les certifications en cours de préparation seront listées ici dès qu'elles sont validées.",
    'certifications.status': 'Statut',
    'certifications.date': 'Date',
    'certifications.value.obtained': 'Obtenue',
    'certifications.value.in_progress': 'En cours',
    'certifications.value.aimed': 'Visée',
    'certifications.credential': 'credential ↗',

    'writeups.title': 'Writeups',
    'writeups.desc':
      "Rapports de labs et de challenges. Chaque écrit est daté, tagué, et lié à sa plateforme.",
    'writeups.empty.title': 'Aucun writeup ne correspond à ce filtre.',
    'writeups.empty.desc': 'Retire un filtre pour voir davantage de rapports.',
    'writeups.filter.all': 'Tout',
    'writeups.filter.platform': 'Plateforme',
    'writeups.filter.difficulty': 'Difficulté',
    'writeups.filter.status': 'Statut',
    'writeups.fr_only':
      'Les rapports détaillés sont rédigés en français. Le reste du site est bilingue.',

    '404.title': 'Page introuvable',
    '404.desc': "Le lien est peut-être cassé, ou la page a été déplacée.",
    '404.home': "Retour à l'accueil",
  },
  en: {
    'nav.writeups': 'Writeups',
    'nav.projects': 'Projects',
    'nav.certifications': 'Certifications',
    'nav.about': 'About',
    'nav.now': 'Now',
    'nav.menu': 'Menu',
    'nav.switch_to': 'Switch to French',

    'skip.to_content': 'Skip to content',

    'footer.links': 'Links',
    'footer.contact': 'Contact',
    'footer.tagline': 'Static site, no trackers.',
    'footer.rss': 'RSS',

    'home.eyebrow': 'Offensive security · Morocco',
    'home.cta.writeups': 'Read writeups',
    'home.cta.about': 'About',
    'home.section.specialities': 'Specialities',
    'home.section.specialities_hint': 'What I practice',
    'home.section.latest': 'Latest writeups',
    'home.section.see_all': 'See all →',
    'home.section.contact': 'Want to talk?',
    'home.contact.text':
      "Reach out for an internship, a collaboration, or just to discuss a challenge you're stuck on. I reply fast.",
    'home.contact.email_label': 'Email',
    'home.empty.title': 'First reports coming soon.',
    'home.empty.desc':
      "The first writeup is on its way. The pipeline is already in place — new reports ship with a single git push.",
    'home.empty.cta': 'How I write these reports',

    'about.eyebrow': 'About',
    'about.h1': 'I break things to understand them.',
    'about.cv': 'Download CV',
    'about.section.parcours': 'Journey',
    'about.section.where': 'Where to find me',
    'about.portrait.role': 'ROLE',
    'about.portrait.role_val': 'offensive-security · student',
    'about.portrait.geo': 'GEO',
    'about.portrait.status': 'STATUS',
    'about.portrait.status_val': 'system online',

    'now.updated': 'Updated',

    'projects.title': 'Projects',
    'projects.desc': 'Tools, scripts, experiments.',
    'projects.empty.title': 'First projects landing here soon.',
    'projects.empty.desc':
      'Publishable repos are on the way.',
    'projects.count.one': 'project',
    'projects.count.other': 'projects',
    'projects.soon': 'Coming soon',
    'projects.in_project': 'In this project',
    'projects.overview': 'Overview',
    'projects.repo': 'View repository',

    'certifications.title': 'Certifications',
    'certifications.desc':
      'In-progress and completed tracks.',
    'certifications.empty.title': 'Nothing public yet.',
    'certifications.empty.desc':
      "Certifications in preparation will be listed here as soon as they're validated.",
    'certifications.status': 'Status',
    'certifications.date': 'Date',
    'certifications.value.obtained': 'Passed',
    'certifications.value.in_progress': 'In progress',
    'certifications.value.aimed': 'Aimed for',
    'certifications.credential': 'credential ↗',

    'writeups.title': 'Writeups',
    'writeups.desc':
      'Lab and challenge reports. Each one is dated, tagged, and linked to its platform.',
    'writeups.empty.title': 'No writeup matches this filter.',
    'writeups.empty.desc': 'Remove a filter to see more reports.',
    'writeups.filter.all': 'All',
    'writeups.filter.platform': 'Platform',
    'writeups.filter.difficulty': 'Difficulty',
    'writeups.filter.status': 'Status',
    'writeups.fr_only':
      'Detailed reports are written in French. The rest of the site is bilingual.',

    '404.title': 'Page not found',
    '404.desc': 'The link may be broken, or the page was moved.',
    '404.home': 'Back to home',
  },
} as const;

export type TranslationKey = keyof (typeof dict)['fr'];

export function useTranslations(locale: Locale) {
  return function t(key: TranslationKey): string {
    return dict[locale][key] ?? dict[DEFAULT_LOCALE][key];
  };
}

/** Extrait la locale de l'URL courante. `/en` ou `/en/…` → 'en'. Sinon 'fr'. */
export function getLocale(url: URL): Locale {
  const p = url.pathname;
  return p === '/en' || p.startsWith('/en/') ? 'en' : 'fr';
}

/** Retourne le chemin sans son préfixe de locale (ex : `/en/about` → `/about`). */
export function stripLocalePrefix(pathname: string): string {
  if (pathname === '/en' || pathname === '/en/') return '/';
  if (pathname.startsWith('/en/')) return pathname.slice(3);
  return pathname;
}

/**
 * Calcule l'URL équivalente dans l'autre langue pour un chemin donné.
 * Les writeup detail pages n'existent qu'en FR : le toggle renvoie alors sur
 * `/en/writeups` (listing) plutôt qu'un 404.
 */
export function alternateLocaleUrl(url: URL, target: Locale): string {
  const raw = stripLocalePrefix(url.pathname);
  const bare = raw.replace(/\/$/, '') || '/';

  const isWriteupDetail = /^\/writeups\/[^/]+/.test(bare);
  if (target === 'en' && isWriteupDetail) return '/en/writeups';

  if (target === 'en') {
    return bare === '/' ? '/en/' : `/en${bare}`;
  }
  return bare === '/' ? '/' : bare;
}
