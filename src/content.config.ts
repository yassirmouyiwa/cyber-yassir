import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Schémas Zod stricts.
 * Toute entrée invalide DOIT casser le build → pas de writeup mal formé en prod.
 */

const platform = z.enum([
  'Hack The Box',
  'TryHackMe',
  'VulnHub',
  'PortSwigger',
  'OffSec Proving Grounds',
  'Other',
]);
const difficulty = z.enum(['Easy', 'Medium', 'Hard', 'Insane']);
const status = z.enum(['Completed', 'WIP']);
const os = z.enum(['Linux', 'Windows', 'Other']);
const certStatus = z.enum(['Obtenue', 'En cours', 'Visée']);

const writeups = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writeups' }),
  schema: z.object({
    title: z.string().min(2),
    platform,
    date: z.coerce.date(),
    difficulty,
    category: z.array(z.string()).min(1),
    tags: z.array(z.string()).default([]),
    status,
    summary: z.string().min(20),
    lab_only: z.boolean().default(true),
    os: os.optional(),
    // Champs optionnels utiles côté SEO / cartes.
    heroImage: z.string().optional(),
    tools: z.array(z.string()).default([]),
    updated: z.coerce.date().optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string().min(2),
    description: z.string().min(10),
    stack: z.array(z.string()).default([]),
    repo_url: z.string().url().optional(),
    date: z.coerce.date(),
    featured: z.boolean().default(false),
    status: z.enum(['Active', 'Archivé', 'WIP']).default('Active'),
    // Ordre d'affichage des pages d'un projet-dossier (menu latéral). Plus petit = plus haut.
    order: z.number().optional(),
  }),
});

const certifications = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx,json}', base: './src/content/certifications' }),
  schema: z.object({
    name: z.string(),
    issuer: z.string(),
    date: z.coerce.date(),
    status: certStatus,
    credential_url: z.string().url().optional(),
    logo: z.string().optional(),
    summary: z.string().optional(),
    summary_en: z.string().optional(),
  }),
});

export const collections = { writeups, projects, certifications };
