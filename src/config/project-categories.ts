/**
 * Catégories de la page /projects.
 *
 * Une catégorie = un dossier de `src/content/projects/` dont le nom est `slug`
 * (ex. `src/content/projects/web/`). L'ordre de ce tableau est l'ordre d'affichage.
 *
 * Pour ajouter une catégorie : une entrée ici + un dossier du même nom.
 * Un dossier absent de cette liste s'affiche quand même (libellé = nom du dossier en
 * majuscules), mais sans description.
 */
export interface ProjectCategory {
  /** Nom du dossier dans src/content/projects/ — minuscules, sans accent ni espace. */
  slug: string;
  label: string;
  description: { fr: string; en: string };
}

export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  {
    slug: 'web',
    label: 'WEB',
    description: {
      fr: 'Applications web : vulnérabilités, labs et outils.',
      en: 'Web applications: vulnerabilities, labs and tooling.',
    },
  },
  {
    slug: 'ad',
    label: 'AD',
    description: {
      fr: 'Active Directory : énumération, attaques et durcissement.',
      en: 'Active Directory: enumeration, attacks and hardening.',
    },
  },
  {
    slug: 'linux',
    label: 'LINUX',
    description: {
      fr: 'Administration Linux : services, sécurité, automatisation et réseau.',
      en: 'Linux administration: services, security, automation and networking.',
    },
  },
  {
    slug: 'reseaux',
    label: 'RÉSEAUX',
    description: {
      fr: 'Réseaux : topologies, pivoting et analyse de trafic.',
      en: 'Networking: topologies, pivoting and traffic analysis.',
    },
  },
];
