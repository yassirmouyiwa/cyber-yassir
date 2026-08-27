/**
 * SEUL fichier à éditer pour brancher tes infos réelles.
 * Toute valeur inconnue est laissée à `null` avec un TODO clair —
 * jamais de faux lien, jamais de placeholder inventé sur le site.
 */

export type SocialIconKind = 'github' | 'linkedin' | 'htb' | 'thm' | 'portswigger';

export interface SocialLink {
  label: string;
  href: string;
  icon?: SocialIconKind;
}

export interface Speciality {
  title: string;
  description: string;
}

export interface TimelineEntry {
  year: string;
  title: string;
  description: string;
}

export const SITE = {
  /* ── identité ─────────────────────────────────────────────── */
  name: 'Yassir',
  displayName: 'Yassir Mouyiwa',
  handle: 'yassirmouyiwa',
  headline: 'Étudiant cybersécurité & systèmes embarqués — offensive security / pentest',
  tagline:
    'Je casse des systèmes pour comprendre comment les défendre. Writeups de labs, projets d’outillage, notes de terrain.',
  location: 'Maroc',
  email: 'yassirmoussa754@gmail.com',

  /* ── URL de prod (Cloudflare Pages) ───────────────────────── */
  url: 'https://cyber-yassir.pages.dev',

  /* ── SEO / OG ─────────────────────────────────────────────── */
  defaultOgTitle: 'Yassir — Offensive Security',
  defaultOgDescription:
    'Portfolio & writeups pentest / offensive security. Hack The Box, TryHackMe, PortSwigger, projets.',
  locale: 'fr-FR',

  /* ── liens ────────────────────────────────────────────────── */
  socials: [
    { label: 'GitHub', href: 'https://github.com/yassirmouyiwa', icon: 'github' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/yassir-mouyiwa', icon: 'linkedin' },
    {
      label: 'Hack The Box',
      href: 'https://profile.hackthebox.com/profile/019c6d0e-bd46-7238-8cc9-fa9795f9416d?utm_medium=copy_url',
      icon: 'htb',
    },
    // TODO: TryHackMe profile — remplacer par lien réel quand créé.
    // TODO: root-me / PortSwigger academy — remplacer par lien réel quand créé.
  ] satisfies SocialLink[],

  /* ── CV ───────────────────────────────────────────────────── */
  // Placeholder — dépose ton CV en /public/cv.pdf pour l'activer.
  cvPath: '/cv.pdf',

  /* ── avatar / photo (optionnel) ───────────────────────────── */
  // TODO: dépose /public/images/avatar.webp puis mets le chemin ici.
  avatarPath: null as string | null,

  /* ── spécialités affichées sur /about et /index ───────────── */
  specialities: [
    {
      title: 'SQL Injection',
      description:
        'Chaînes UNION / blind boolean / time-based, contournements WAF, extraction et pivot.',
    },
    {
      title: 'XSS',
      description: 'Reflected / stored / DOM, CSP bypass.',
    },
    {
      title: 'Web exploitation',
      description: 'IDOR, SSRF.',
    },
    {
      title: 'Linux privesc',
      description:
        'SUID/GTFOBins, sudo mal configuré, cron, capabilities, kernel exploits ciblés.',
    },
    {
      title: 'Systèmes embarqués',
      description: 'Analyse firmware, UART/JTAG.',
    },
  ] satisfies Speciality[],

  /* ── timeline (about) ─────────────────────────────────────── */
  timeline: [
    {
      year: '2026',
      title: 'HTB CPTS — en cours',
      description:
        'Parcours HTB Certified Penetration Testing Specialist : pentest réseau, AD, pivoting, reporting.',
    },
    {
      year: 'Juin 2026',
      title: 'HTB CWES — parcours terminé, examen à passer',
      description:
        'Certified Web Exploitation Specialist : SQLi avancé, XSS/CSP bypass, SSRF, IDOR. Pathway complété, examen en préparation.',
    },
    // TODO: ajouter tes autres étapes (école, projets marquants, stages).
  ] satisfies TimelineEntry[],
} as const;

export type Site = typeof SITE;
