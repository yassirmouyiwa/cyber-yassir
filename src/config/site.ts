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

/** Chaîne localisée FR/EN. Titre et libellés d'affichage. */
export interface Localized {
  fr: string;
  en: string;
}

export interface Speciality {
  title: string;
  description: Localized;
}

export interface TimelineEntry {
  year: Localized;
  title: Localized;
  description: Localized;
}

export const SITE = {
  /* ── identité ─────────────────────────────────────────────── */
  name: 'Y455ir',
  displayName: 'Yassir Mouyiwa',
  handle: 'yassirmouyiwa',
  headline: {
    fr: 'Étudiant cybersécurité & systèmes embarqués — offensive security / pentest',
    en: 'Cybersecurity & embedded systems student — offensive security / pentest',
  } satisfies Localized,
  tagline: {
    fr: 'Je casse des systèmes pour comprendre comment les défendre. Writeups de labs, projets d’outillage, notes de terrain.',
    en: 'I break systems to understand how to defend them. Lab writeups, tooling projects, field notes.',
  } satisfies Localized,
  location: 'Maroc',
  email: 'yassirmoussa754@gmail.com',

  /* ── URL de prod (Cloudflare Pages) ───────────────────────── */
  url: 'https://cyber-yassir.pages.dev',

  /* ── SEO / OG ─────────────────────────────────────────────── */
  defaultOgTitle: {
    fr: 'Y455ir — Offensive Security',
    en: 'Y455ir — Offensive Security',
  } satisfies Localized,
  defaultOgDescription: {
    fr: 'Portfolio & writeups pentest / offensive security. Hack The Box, TryHackMe, PortSwigger, projets.',
    en: 'Portfolio & pentest / offensive-security writeups. Hack The Box, TryHackMe, PortSwigger, projects.',
  } satisfies Localized,
  htmlLang: {
    fr: 'fr-FR',
    en: 'en-US',
  } satisfies Localized,

  /* ── liens ────────────────────────────────────────────────── */
  socials: [
    { label: 'GitHub', href: 'https://github.com/yassirmouyiwa', icon: 'github' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/yassir-mouyiwa', icon: 'linkedin' },
    {
      label: 'Hack The Box',
      href: 'https://profile.hackthebox.com/profile/019c6d0e-bd46-7238-8cc9-fa9795f9416d?utm_medium=copy_url',
      icon: 'htb',
    },
  ] satisfies SocialLink[],

  /* ── CV ───────────────────────────────────────────────────── */
  cvPath: '/cv.pdf',

  /* ── avatar ──────────────────────────────────────────────── */
  avatarPath: '/images/avatar.webp',

  /* ── OG image par défaut (LinkedIn, Twitter, Slack…) ───────── */
  // 1200×630, généré via scripts ImageMagick — voir README §8.
  defaultOgImage: '/og-default.png',
  defaultOgImageWidth: 1200,
  defaultOgImageHeight: 630,
  defaultOgImageType: 'image/png',

  /* ── spécialités affichées sur /about et /index ───────────── */
  specialities: [
    {
      title: 'SQL Injection',
      description: {
        fr: 'Chaînes UNION / blind boolean / time-based, contournements WAF, extraction et pivot.',
        en: 'UNION / blind boolean / time-based chains, WAF bypasses, extraction and pivot.',
      },
    },
    {
      title: 'XSS',
      description: {
        fr: 'Reflected / stored / DOM, CSP bypass.',
        en: 'Reflected / stored / DOM, CSP bypass.',
      },
    },
    {
      title: 'Web exploitation',
      description: {
        fr: 'IDOR, SSRF.',
        en: 'IDOR, SSRF.',
      },
    },
    {
      title: 'Linux privesc',
      description: {
        fr: 'SUID/GTFOBins, sudo mal configuré, cron, capabilities, kernel exploits ciblés.',
        en: 'SUID/GTFOBins, misconfigured sudo, cron, capabilities, targeted kernel exploits.',
      },
    },
    {
      title: 'Systèmes embarqués',
      description: {
        fr: 'Analyse firmware, UART/JTAG.',
        en: 'Firmware analysis, UART/JTAG.',
      },
    },
  ] satisfies Speciality[],

  /* ── timeline (about) ─────────────────────────────────────── */
  timeline: [
    {
      year: { fr: '2026', en: '2026' },
      title: {
        fr: 'HTB CPTS — en cours',
        en: 'HTB CPTS — in progress',
      },
      description: {
        fr: 'Parcours HTB Certified Penetration Testing Specialist : pentest réseau, AD, pivoting, reporting.',
        en: 'HTB Certified Penetration Testing Specialist track: network pentesting, AD, pivoting, reporting.',
      },
    },
    {
      year: { fr: 'Juin 2026', en: 'June 2026' },
      title: {
        fr: 'HTB CWES — parcours terminé, examen à passer',
        en: 'HTB CWES — track complete, exam pending',
      },
      description: {
        fr: 'Certified Web Exploitation Specialist : SQLi avancé, XSS/CSP bypass, SSRF, IDOR. Pathway complété, examen en préparation.',
        en: 'Certified Web Exploitation Specialist: advanced SQLi, XSS/CSP bypass, SSRF, IDOR. Pathway complete, exam being prepared.',
      },
    },
  ] satisfies TimelineEntry[],
} as const;

export type Site = typeof SITE;
